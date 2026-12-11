const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./database');
const router = express.Router();
const SECRET = process.env.JWT_SECRET || 'development_secret_change_me';

function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Please sign in to continue.' });
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch { return res.status(401).json({ error: 'Your session has expired. Please sign in again.' }); }
}
function safeUser(user) {
  return { id: user.id, name: user.name, username: user.username, bio: user.bio || '', avatar: user.avatar || '',
    followers: db.prepare('SELECT COUNT(*) n FROM follows WHERE following_id=?').get(user.id).n,
    following: db.prepare('SELECT COUNT(*) n FROM follows WHERE follower_id=?').get(user.id).n };
}
function postShape(post, viewerId) {
  const comments = db.prepare(`SELECT c.id,c.content,c.created_at,u.id user_id,u.name,u.username,u.avatar
    FROM comments c JOIN users u ON u.id=c.user_id WHERE c.post_id=? ORDER BY c.id ASC`).all(post.id);
  return { ...post, likes: db.prepare('SELECT COUNT(*) n FROM likes WHERE post_id=?').get(post.id).n,
    liked: !!db.prepare('SELECT 1 FROM likes WHERE post_id=? AND user_id=?').get(post.id, viewerId),
    comments, comment_count: comments.length };
}
router.post('/auth/register', async (req,res) => {
  try {
    const { name, username, email, password } = req.body;
    if (!name || !username || !email || !password) return res.status(400).json({error:'Please fill in all fields.'});
    if (password.length < 6) return res.status(400).json({error:'Password must be at least 6 characters.'});
    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_.]/g,'');
    if (cleanUsername.length < 3) return res.status(400).json({error:'Username must contain at least 3 letters or numbers.'});
    const hash = await bcrypt.hash(password, 10);
    const info = db.prepare('INSERT INTO users(name,username,email,password) VALUES(?,?,?,?)').run(name.trim(),cleanUsername,email.trim().toLowerCase(),hash);
    const token = jwt.sign({id:info.lastInsertRowid}, SECRET, {expiresIn:'7d'});
    res.status(201).json({token,user:safeUser(db.prepare('SELECT * FROM users WHERE id=?').get(info.lastInsertRowid))});
  } catch(e) { res.status(400).json({error:e.code==='SQLITE_CONSTRAINT_UNIQUE'?'That email or username is already registered.':'Could not create account.'}); }
});
router.post('/auth/login', async (req,res) => {
  const {email,password}=req.body;
  const user=db.prepare('SELECT * FROM users WHERE email=? OR username=?').get(String(email||'').toLowerCase(),String(email||'').toLowerCase());
  if(!user || !(await bcrypt.compare(password||'',user.password))) return res.status(401).json({error:'Incorrect email/username or password.'});
  res.json({token:jwt.sign({id:user.id},SECRET,{expiresIn:'7d'}),user:safeUser(user)});
});
router.get('/me',auth,(req,res)=>res.json(safeUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id))));
router.put('/me',auth,(req,res)=>{
  const {name,bio,avatar}=req.body;
  if(!name || name.trim().length>50 || String(bio||'').length>160) return res.status(400).json({error:'Name is required (max 50 characters) and bio must be under 160 characters.'});
  db.prepare('UPDATE users SET name=?,bio=?,avatar=? WHERE id=?').run(name.trim(),bio||'',avatar||'',req.user.id);
  res.json(safeUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)));
});
router.get('/users',auth,(req,res)=>{
  const q=`%${String(req.query.q||'').trim()}%`;
  const users=db.prepare(`SELECT * FROM users WHERE id != ? AND (name LIKE ? OR username LIKE ?) ORDER BY name LIMIT 12`).all(req.user.id,q,q);
  res.json(users.map(u => ({ ...safeUser(u), following_me: Boolean(db.prepare('SELECT 1 FROM follows WHERE follower_id=? AND following_id=?').get(req.user.id, u.id)) })))
});
router.get('/users/:username',auth,(req,res)=>{
  const user=db.prepare('SELECT * FROM users WHERE username=?').get(req.params.username.toLowerCase());
  if(!user) return res.status(404).json({error:'User not found.'});
  const profile=safeUser(user);
  profile.is_following=!!db.prepare('SELECT 1 FROM follows WHERE follower_id=? AND following_id=?').get(req.user.id,user.id);
  profile.posts=db.prepare(`SELECT p.*,u.name,u.username,u.avatar FROM posts p JOIN users u ON u.id=p.user_id WHERE p.user_id=? ORDER BY p.id DESC`).all(user.id).map(p=>postShape(p,req.user.id));
  res.json(profile);
});
router.post('/users/:id/follow',auth,(req,res)=>{
  const id=Number(req.params.id);
  if(id===req.user.id) return res.status(400).json({error:'You cannot follow yourself.'});
  if(!db.prepare('SELECT id FROM users WHERE id=?').get(id)) return res.status(404).json({error:'User not found.'});
  const exists=db.prepare('SELECT 1 FROM follows WHERE follower_id=? AND following_id=?').get(req.user.id,id);
  if(exists) db.prepare('DELETE FROM follows WHERE follower_id=? AND following_id=?').run(req.user.id,id);
  else db.prepare('INSERT INTO follows(follower_id,following_id) VALUES(?,?)').run(req.user.id,id);
  res.json({following:!exists});
});
router.get('/posts',auth,(req,res)=>{
  const posts=db.prepare(`SELECT p.*,u.name,u.username,u.avatar FROM posts p JOIN users u ON u.id=p.user_id
    ORDER BY p.id DESC LIMIT 80`).all();
  res.json(posts.map(p=>postShape(p,req.user.id)));
});
router.post('/posts',auth,(req,res)=>{
  const content=String(req.body.content||'').trim(); const image=String(req.body.image_url||'').trim();
  if(!content && !image) return res.status(400).json({error:'Write something or add an image URL.'});
  if(content.length>1000) return res.status(400).json({error:'Post must be under 1000 characters.'});
  if(image && !/^https?:\/\//i.test(image)) return res.status(400).json({error:'Image URL must start with http:// or https://'});
  const info=db.prepare('INSERT INTO posts(user_id,content,image_url) VALUES(?,?,?)').run(req.user.id,content,image);
  const post=db.prepare('SELECT p.*,u.name,u.username,u.avatar FROM posts p JOIN users u ON u.id=p.user_id WHERE p.id=?').get(info.lastInsertRowid);
  res.status(201).json(postShape(post,req.user.id));
});
router.delete('/posts/:id',auth,(req,res)=>{
  const result=db.prepare('DELETE FROM posts WHERE id=? AND user_id=?').run(req.params.id,req.user.id);
  if(!result.changes) return res.status(404).json({error:'Post not found or you do not own it.'});
  res.json({success:true});
});
router.post('/posts/:id/like',auth,(req,res)=>{
  const id=Number(req.params.id);
  if(!db.prepare('SELECT id FROM posts WHERE id=?').get(id)) return res.status(404).json({error:'Post not found.'});
  const exists=db.prepare('SELECT 1 FROM likes WHERE user_id=? AND post_id=?').get(req.user.id,id);
  if(exists) db.prepare('DELETE FROM likes WHERE user_id=? AND post_id=?').run(req.user.id,id);
  else db.prepare('INSERT INTO likes(user_id,post_id) VALUES(?,?)').run(req.user.id,id);
  res.json({liked:!exists,likes:db.prepare('SELECT COUNT(*) n FROM likes WHERE post_id=?').get(id).n});
});
router.post('/posts/:id/comments',auth,(req,res)=>{
  const content=String(req.body.content||'').trim();
  if(!content || content.length>300) return res.status(400).json({error:'Comment must be between 1 and 300 characters.'});
  if(!db.prepare('SELECT id FROM posts WHERE id=?').get(req.params.id)) return res.status(404).json({error:'Post not found.'});
  const info=db.prepare('INSERT INTO comments(post_id,user_id,content) VALUES(?,?,?)').run(req.params.id,req.user.id,content);
  const comment=db.prepare(`SELECT c.id,c.content,c.created_at,u.id user_id,u.name,u.username,u.avatar FROM comments c JOIN users u ON u.id=c.user_id WHERE c.id=?`).get(info.lastInsertRowid);
  res.status(201).json(comment);
});
module.exports=router;
