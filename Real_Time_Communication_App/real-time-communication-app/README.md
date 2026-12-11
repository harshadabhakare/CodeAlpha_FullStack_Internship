# ConnectRoom — CodeAlpha Task 4

A full-stack real-time communication and collaboration application built with HTML, CSS, JavaScript, Node.js, Express, Socket.IO and WebRTC.

## Features

- User registration and login (bcrypt password hashing + JWT authentication)
- Multi-user audio/video calls using WebRTC peer connections
- Screen sharing
- Real-time room chat using Socket.IO
- Encrypted chat messages and file sharing using browser Web Crypto API (AES-GCM)
- File sharing (maximum 5 MB per file)
- Collaborative whiteboard with color and brush-size controls
- Participant list, room codes, invite copying and responsive layout
- Room capacity limited to 8 participants

## Requirements

- Node.js 18 or later
- npm
- A modern browser (Chrome or Edge recommended)
- Camera and microphone for calls

## Run locally

1. Extract the ZIP file.
2. Open the extracted `real-time-communication-app` folder in VS Code.
3. Open the terminal in that folder.
4. Install packages:

   ```bash
   npm install
   ```

5. Start the server:

   ```bash
   npm start
   ```

6. Open **http://localhost:3000** in Chrome or Edge.
7. Register an account, create a room and share the room code with another user.
8. All participants must enter the same room passphrase when prompted to decrypt chat and shared files.

## Testing with two users

- Open the app in two separate browser windows (or one normal and one incognito window).
- Register two different usernames.
- Create a room in one window and join using the same room code in the other.
- Enter the same room passphrase in both windows.
- Allow camera and microphone access.
- Test video/audio, chat, screen sharing, file sharing and whiteboard drawing.

## Important notes

- WebRTC uses public STUN servers for peer discovery. Some networks require a TURN server for reliable connections. For production use, configure a trusted TURN service in `public/app.js`.
- Camera and microphone access require HTTPS on deployed websites. `localhost` is treated as a secure context by modern browsers.
- The room passphrase is not stored on the server. It is used to derive an AES-256-GCM key in each participant's browser. Share it with intended participants through a separate trusted channel. If users enter different passphrases, encrypted chat/files cannot be read.
- The current project is a learning/demo implementation. Before public deployment, set a strong persistent `JWT_SECRET` (see `.env.example`), add rate limiting and stronger validation, use HTTPS, configure TURN, and consider persistent room/chat storage.
- User account data is stored in `data/users.json`. Keep this file private and do not commit real user data to a public repository.

## Project structure

```text
real-time-communication-app/
├── data/
│   └── users.json
├── public/
│   ├── app.js
│   ├── index.html
│   └── styles.css
├── .env.example
├── .gitignore
├── package.json
├── README.md
└── server.js
```

## Technology stack

- Frontend: HTML5, CSS3, JavaScript
- Backend: Node.js, Express.js
- Real-time events: Socket.IO
- Audio/video and screen sharing: WebRTC
- Authentication: JSON Web Token (JWT), bcryptjs
- Encryption: Web Crypto API, PBKDF2 and AES-GCM
