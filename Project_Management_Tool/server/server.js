require('dotenv').config();
const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', methods: ['GET','POST','PATCH','DELETE'] } });

app.set('io', io);
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection failed:', err.message));

io.on('connection', socket => {
  socket.on('join-user', userId => socket.join(`user:${userId}`));
  socket.on('join-project', projectId => socket.join(`project:${projectId}`));
});

app.get('/api/health', (_req,res) => res.json({status:'ok'}));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/notifications', require('./routes/notifications'));

app.use((err,_req,res,_next) => {
  console.error(err);
  res.status(err.status || 500).json({message:err.message || 'Server error'});
});

const PORT = process.env.PORT || 5003;
server.listen(PORT, () => console.log(`Project Management API running on ${PORT}`));
