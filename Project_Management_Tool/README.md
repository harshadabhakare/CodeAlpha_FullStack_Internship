# CodeAlpha Task 3 – Project Management Tool

A full-stack project management application with:
- Register / login (JWT + bcrypt password hashing)
- Dashboard with project and task statistics
- Create, view, edit and delete projects
- Add/remove project members by registered email
- Create, edit, delete and assign tasks
- Task status: To Do, In Progress, Review, Done
- Task priority: Low, Medium, High, Urgent
- Due dates and overdue indicators
- Task comments and activity history
- Search and filter tasks
- In-app real-time notifications with Socket.IO
- Responsive React interface

## Technology
React, JavaScript, HTML, CSS, Node.js, Express.js, MongoDB, Mongoose, Socket.IO.

## Requirements
- Node.js 18 or newer
- MongoDB local service or MongoDB Atlas URI

## Run locally

### 1. Backend
```bash
cd server
cp .env.example .env
```
Edit `server/.env` and set your MongoDB URI and a private JWT secret.

Then:
```bash
npm install
npm run dev
```
Backend: http://localhost:5003

### 2. Frontend (new terminal)
```bash
cd client
npm install
npm run dev
```
Open the Vite URL printed in the terminal (normally http://localhost:5173).

### 3. Use the app
Register a user. To add teammates, first ask them to register, then add their registered email from the project Members section.

## API overview
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET/POST /api/projects`
- `GET/PATCH/DELETE /api/projects/:projectId`
- `POST/DELETE /api/projects/:projectId/members`
- `GET/POST /api/projects/:projectId/tasks`
- `GET/PATCH/DELETE /api/tasks/:taskId`
- `POST /api/tasks/:taskId/comments`
- `GET /api/notifications`

## Notes
- Notifications are delivered live to connected project members through Socket.IO and are also saved in MongoDB.
- File attachment fields are represented in the task model as URLs. For real uploads, connect Cloudinary, S3, or another storage provider; never store large files directly in MongoDB.
- This is an educational internship project. Before production use, add rate limiting, email verification/password reset, stronger input validation, audit/security review, HTTPS, and managed file storage.
