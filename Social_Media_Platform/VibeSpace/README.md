# VibeSpace — Social Media Platform

A responsive mini social media application built for the CodeAlpha Full Stack Development **Task 2: Social Media Platform**.

## Features
- User registration and login (passwords hashed with bcrypt)
- Personal profiles with display name, bio and avatar URL
- Create text posts and posts with an image URL
- Like and unlike posts
- Comment on posts
- Follow and unfollow users
- Explore and search community members
- Personal profile page with post/follower/following counts
- SQLite database for users, posts, comments, likes and followers
- Responsive desktop and mobile interface

## Tech stack
- Frontend: HTML5, CSS3, Vanilla JavaScript
- Backend: Node.js and Express.js
- Database: SQLite (`better-sqlite3`)
- Authentication: JSON Web Token and bcryptjs

## Requirements
- Node.js 18 or newer
- npm

## Run locally (Windows PowerShell / VS Code terminal)
1. Extract the ZIP file.
2. Open the extracted `vibespace-social-platform` folder in VS Code.
3. Open the terminal in that folder.
4. Install dependencies:

   ```bash
   npm install
   ```

5. (Recommended) Copy `.env.example` to `.env` and set a long random `JWT_SECRET`.
6. Start the server:

   ```bash
   npm start
   ```

7. Open **http://localhost:5000** in your browser.
8. Create an account and start posting.

The SQLite database is created automatically at `data/vibespace.db` on first run. Keep this file if you want to retain your local data.

## Main API routes
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/me` | Get signed-in profile |
| PUT | `/api/me` | Update profile |
| GET | `/api/users?q=` | Search users |
| GET | `/api/users/:username` | View a profile |
| POST | `/api/users/:id/follow` | Follow / unfollow |
| GET | `/api/posts` | Get feed |
| POST | `/api/posts` | Create a post |
| DELETE | `/api/posts/:id` | Delete your own post |
| POST | `/api/posts/:id/like` | Like / unlike |
| POST | `/api/posts/:id/comments` | Add a comment |

All routes other than register, login and health require `Authorization: Bearer <token>`.

## Project structure
```text
vibespace-social-platform/
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── src/
│   ├── database.js
│   └── routes.js
├── data/                 # created automatically; SQLite database
├── .env.example
├── .gitignore
├── package.json
├── server.js
└── README.md
```

## Notes
- Image posts currently accept a public image URL. This keeps the starter project simple to run without a separate file-storage service.
- This is an internship/demo project. Before public production deployment, add rate limiting, email verification, moderation/reporting, secure HTTPS hosting, stronger validation and managed image storage.
- Change the development JWT secret before deployment. Never commit `.env` or your database file to a public repository.


## Demo community accounts
The first server start automatically adds seven sample profiles and sample posts (with likes, comments and follows) to the local SQLite database. Demo content is added safely if missing, including when upgrading an existing local database.

All demo accounts use password `Demo@123`:
- `aarav@vibespace.demo`
- `ananya@vibespace.demo`
- `rohan@vibespace.demo`
- `meera@vibespace.demo`
- `kabir@vibespace.demo`
- `isha@vibespace.demo`
- `vihaan@vibespace.demo`

Register your own account to interact with the demo community. Posts created by any registered user appear in the shared Home feed. Demo image/avatar URLs require an internet connection.
