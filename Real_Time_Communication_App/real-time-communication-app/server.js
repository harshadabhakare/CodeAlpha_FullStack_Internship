const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 8e6 });
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret-before-deployment-' + crypto.randomBytes(16).toString('hex');
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, '[]');
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function readUsers() { try { return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')); } catch { return []; } }
function writeUsers(users) { fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2)); }
function createToken(user) { return jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' }); }
function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { res.status(401).json({ message: 'Please log in again.' }); }
}

app.post('/api/register', async (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return res.status(400).json({ message: 'Username must be 3–20 characters (letters, numbers or underscore).' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must contain at least 6 characters.' });
  const users = readUsers();
  if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) return res.status(409).json({ message: 'This username is already registered.' });
  const user = { id: crypto.randomUUID(), username, passwordHash: await bcrypt.hash(password, 12), createdAt: new Date().toISOString() };
  users.push(user); writeUsers(users);
  res.status(201).json({ token: createToken(user), user: { id: user.id, username: user.username } });
});

app.post('/api/login', async (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  const user = readUsers().find(u => u.username.toLowerCase() === username.toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ message: 'Incorrect username or password.' });
  res.json({ token: createToken(user), user: { id: user.id, username: user.username } });
});
app.get('/api/me', auth, (req, res) => res.json({ user: { id: req.user.id, username: req.user.username } }));

const roomMembers = new Map(); // roomId -> Map(socketId, username)
function safeRoom(room) { return String(room || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24); }
io.use((socket, next) => {
  try { socket.user = jwt.verify(socket.handshake.auth.token, JWT_SECRET); next(); }
  catch { next(new Error('Authentication required')); }
});
io.on('connection', socket => {
  socket.on('join-room', ({ roomId }) => {
    roomId = safeRoom(roomId);
    if (!roomId || roomId.length < 3) return socket.emit('app-error', 'Enter a room code with at least 3 characters.');
    if (socket.data.roomId) leaveRoom(socket);
    const members = roomMembers.get(roomId) || new Map();
    if (members.size >= 8) return socket.emit('app-error', 'This room is full (maximum 8 participants).');
    const peers = [...members.entries()].map(([id, username]) => ({ id, username }));
    members.set(socket.id, socket.user.username);
    roomMembers.set(roomId, members);
    socket.data.roomId = roomId;
    socket.join(roomId);
    socket.emit('room-joined', { roomId, peers, username: socket.user.username });
    socket.to(roomId).emit('peer-joined', { id: socket.id, username: socket.user.username });
    io.to(roomId).emit('participants', [...members.entries()].map(([id, username]) => ({ id, username })));
  });
  socket.on('signal', ({ to, signal }) => {
    if (typeof to === 'string' && signal && socket.data.roomId) io.to(to).emit('signal', { from: socket.id, signal });
  });
  socket.on('chat-message', payload => {
    if (!socket.data.roomId || !payload || typeof payload.ciphertext !== 'string' || payload.ciphertext.length > 12000) return;
    io.to(socket.data.roomId).emit('chat-message', { username: socket.user.username, ciphertext: payload.ciphertext, iv: payload.iv, sentAt: new Date().toISOString() });
  });
  socket.on('file-share', payload => {
    if (!socket.data.roomId || !payload || typeof payload.data !== 'string' || payload.data.length > 7_000_000) return;
    socket.to(socket.data.roomId).emit('file-share', { username: socket.user.username, name: String(payload.name || 'shared-file').slice(0, 120), type: String(payload.type || 'application/octet-stream').slice(0, 100), data: payload.data, iv: payload.iv, sentAt: new Date().toISOString() });
  });
  socket.on('whiteboard-draw', data => { if (socket.data.roomId) socket.to(socket.data.roomId).emit('whiteboard-draw', data); });
  socket.on('whiteboard-clear', () => { if (socket.data.roomId) socket.to(socket.data.roomId).emit('whiteboard-clear'); });
  socket.on('disconnect', () => leaveRoom(socket));
});
function leaveRoom(socket) {
  const roomId = socket.data.roomId;
  if (!roomId) return;
  const members = roomMembers.get(roomId);
  if (members) {
    members.delete(socket.id);
    if (members.size === 0) roomMembers.delete(roomId);
    else {
      io.to(roomId).emit('peer-left', { id: socket.id, username: socket.user.username });
      io.to(roomId).emit('participants', [...members.entries()].map(([id, username]) => ({ id, username })));
    }
  }
  socket.leave(roomId); socket.data.roomId = null;
}

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
server.listen(PORT, () => console.log(`Real-Time Communication App running at http://localhost:${PORT}`));
