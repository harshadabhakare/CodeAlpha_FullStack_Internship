const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const db = new Database(path.join(dataDir, 'vibespace.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, username TEXT NOT NULL UNIQUE,
 email TEXT NOT NULL UNIQUE, password TEXT NOT NULL, bio TEXT DEFAULT '', avatar TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS posts (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 content TEXT NOT NULL, image_url TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS comments (
 id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, content TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS likes (
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
 PRIMARY KEY(user_id, post_id)
);
CREATE TABLE IF NOT EXISTS follows (
 follower_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 following_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(follower_id, following_id), CHECK(follower_id != following_id)
);
CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
`);

// Seed a small public demo community so Explore and the feed are populated
// immediately on a fresh install. This is idempotent and also repairs an
// existing local database that was created before demo content was added.
const bcrypt = require('bcryptjs');
const demoPassword = bcrypt.hashSync('Demo@123', 10);
const demoUsers = [
  ['Aarav Sharma','aarav.sharma','aarav@vibespace.demo','Travel lover | Finding stories everywhere','https://i.pravatar.cc/150?img=12'],
  ['Ananya Patil','ananya.patil','ananya@vibespace.demo','Coffee, books and little moments','https://i.pravatar.cc/150?img=47'],
  ['Rohan Deshmukh','rohan.deshmukh','rohan@vibespace.demo','Developer by day, photographer by weekend','https://i.pravatar.cc/150?img=13'],
  ['Meera Joshi','meera.joshi','meera@vibespace.demo','Designing a colourful life','https://i.pravatar.cc/150?img=44'],
  ['Kabir Khan','kabir.khan','kabir@vibespace.demo','Music, fitness and good vibes','https://i.pravatar.cc/150?img=60'],
  ['Isha Kulkarni','isha.kulkarni','isha@vibespace.demo','Foodie | Exploring new places','https://i.pravatar.cc/150?img=45'],
  ['Vihaan Shah','vihaan.shah','vihaan@vibespace.demo','Into tech, cricket and photography','https://i.pravatar.cc/150?img=14']
];
const insertDemoUser = db.prepare('INSERT OR IGNORE INTO users(name,username,email,password,bio,avatar) VALUES(?,?,?,?,?,?)');
for (const u of demoUsers) insertDemoUser.run(u[0],u[1],u[2],demoPassword,u[3],u[4]);
const demoIds = Object.fromEntries(demoUsers.map(u => [u[1], db.prepare('SELECT id FROM users WHERE username=?').get(u[1]).id]));
const demoPosts = [
  ['aarav.sharma','Chasing sunsets and collecting memories. Some views stay with you forever.','https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=1100&auto=format&fit=crop'],
  ['ananya.patil','Slow mornings, a good cup of coffee, and a book I cannot put down. What is everyone reading lately?','https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1100&auto=format&fit=crop'],
  ['rohan.deshmukh','A little reminder: progress is progress, even when it feels small. Keep building!','https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1100&auto=format&fit=crop'],
  ['meera.joshi','A few colours can completely change the mood of a space. Weekend creative time!','https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1100&auto=format&fit=crop'],
  ['kabir.khan','Good music, fresh air, and a long walk. Reset your mind and start again.','https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1100&auto=format&fit=crop'],
  ['isha.kulkarni','Found a new favourite spot for weekend brunch. Little adventures make the best memories.','https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=1100&auto=format&fit=crop'],
  ['vihaan.shah','Weekend scenes: a camera, a little sunshine, and no plans.','https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=1100&auto=format&fit=crop'],
  ['ananya.patil','Reminder to take a break, stretch, drink some water, and be kind to yourself.',''],
  ['aarav.sharma','New places teach you to see the world a little differently. Where should I go next?','https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1100&auto=format&fit=crop']
];
const insertDemoPost = db.prepare('INSERT INTO posts(user_id,content,image_url) SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM posts WHERE user_id=? AND content=?)');
for (const p of demoPosts) insertDemoPost.run(demoIds[p[0]],p[1],p[2],demoIds[p[0]],p[1]);
const followDemo = db.prepare('INSERT OR IGNORE INTO follows(follower_id,following_id) VALUES(?,?)');
[['aarav.sharma','ananya.patil'],['aarav.sharma','rohan.deshmukh'],['ananya.patil','aarav.sharma'],['ananya.patil','meera.joshi'],['rohan.deshmukh','aarav.sharma'],['rohan.deshmukh','kabir.khan'],['meera.joshi','aarav.sharma'],['kabir.khan','ananya.patil'],['isha.kulkarni','meera.joshi'],['vihaan.shah','aarav.sharma']].forEach(([a,b])=>followDemo.run(demoIds[a],demoIds[b]));
const likeDemo = db.prepare('INSERT OR IGNORE INTO likes(user_id,post_id) VALUES(?,?)');
const postId = (username, content) => db.prepare('SELECT id FROM posts WHERE user_id=? AND content=?').get(demoIds[username],content)?.id;
const likes = [
 ['ananya.patil','aarav.sharma',demoPosts[0][1]],['rohan.deshmukh','aarav.sharma',demoPosts[0][1]],['meera.joshi','aarav.sharma',demoPosts[0][1]],
 ['aarav.sharma','ananya.patil',demoPosts[1][1]],['rohan.deshmukh','ananya.patil',demoPosts[1][1]],['aarav.sharma','rohan.deshmukh',demoPosts[2][1]],
 ['kabir.khan','rohan.deshmukh',demoPosts[2][1]],['ananya.patil','meera.joshi',demoPosts[3][1]],['rohan.deshmukh','kabir.khan',demoPosts[4][1]]
];
for (const [liker,owner,content] of likes) { const pid=postId(owner,content); if(pid) likeDemo.run(demoIds[liker],pid); }
const commentDemo = db.prepare('INSERT INTO comments(post_id,user_id,content) SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM comments WHERE post_id=? AND user_id=? AND content=?)');
const addComment = (owner,content,author,message) => { const pid=postId(owner,content); if(pid) commentDemo.run(pid,demoIds[author],message,pid,demoIds[author],message); };
addComment('aarav.sharma',demoPosts[0][1],'ananya.patil','This view is beautiful!');
addComment('aarav.sharma',demoPosts[0][1],'rohan.deshmukh','Adding this place to my bucket list.');
addComment('ananya.patil',demoPosts[1][1],'meera.joshi','That sounds like the perfect morning.');
addComment('rohan.deshmukh',demoPosts[2][1],'kabir.khan','Needed this reminder today!');

module.exports = db;
