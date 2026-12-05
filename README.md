
# Quiz Race

## Overview

Quiz Race is a full-stack JavaScript web application that turns uploaded PDFs into AI-generated quizzes and allows users to compete in real-time multiplayer races.

Users can create or join a room, generate a new quiz or select a previously saved quiz, and compete in multiplayer sessions supporting up to 8 players. Users can also compete for positions on a global leaderboard.

Developed for the COMP 1800 course at BCIT, this project applies User-Centred Design practices and agile project management while demonstrating full-stack web development, database integration, user authentication, and artificial intelligence integration.

---

## Features

- Generate quizzes from uploaded PDF documents using AI.
- Customize quiz generation settings, including difficulty and question types.
- Create and join multiplayer rooms using unique room codes.
- Compete against other players in real-time quiz races.
- Communicate with other players through room-based chat.
- Answer multiple-choice, true-or-false, and written questions.
- Earn points based on answer accuracy and quiz difficulty.
- View multiplayer results and global leaderboard rankings.
- Save, access, and delete previously generated quizzes.
- Create an account and log in securely.
- Switch between light and dark mode.
- Responsive design for desktop and mobile devices.

---

## Technologies Used

- **Frontend**: HTML, CSS, JavaScript
- **CSS Framework**: [Bootstrap 5](https://getbootstrap.com/)
- **Icons**: [Bootstrap Icons](https://icons.getbootstrap.com/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Backend**: [Node.js](https://nodejs.org/) and [Express.js](https://expressjs.com/)
- **Database**: [Cloud Firestore](https://firebase.google.com/docs/firestore)
- **Authentication**: [Firebase Authentication](https://firebase.google.com/docs/auth)
- **File Uploads**: [Multer](https://github.com/expressjs/multer)
- **AI Integration**: [DeepSeek API](https://platform.deepseek.com/)
- **Frontend Hosting**: [Firebase Hosting](https://firebase.google.com/docs/hosting)
- **Backend Hosting**: [Hostinger VPS](https://www.hostinger.com/)
- **Version Control**: Git and GitHub

---


## Usage

### Prerequisites

- Node.js and npm
- Firebase project with Authentication and Cloud Firestore enabled
- A valid DeepSeek API key

### Running the Application Locally

1. Clone the repository.
2. Navigate to the project root directory.
3. Install all dependencies:

   ```bash
   npm install
   ```

4. Create a .env file in the project root using .env_template as a reference, and populate the required environment variables. For production builds, configure .env.production as instructed.
5. Start the application:

   ```bash
   npm run dev
   ```

   This automatically launches both the frontend and backend development servers.

6. Open the frontend URL displayed in the terminal.

Do not commit private API keys or sensitive credentials to the repository.

### Using the Application

1. Register an account or log in.
2. Create or join a multiplayer room.
3. Generate a quiz from an uploaded PDF or select a previously saved quiz.
4. Start the quiz as the room host.
5. Answer questions and compete against other participants.
6. View quiz results and leaderboard rankings.

---

## Project Structure

```
Quiz Race/
├── public/
│   └── images/               # Image assets
├── server/
│   └── index.js              # Express backend and AI quiz generation
├── src/
│   ├── components/           # Reusable navbar and footer components
│   ├── styles/               # Stylesheets and dark mode
│   ├── api.js                # Backend API communication
│   ├── app.js                # Application initialization
│   ├── authentication.js     # Authentication logic
│   ├── firebaseConfig.js     # Firebase configuration
│   ├── gen-settings.js       # Quiz generation settings
│   ├── globalleaderboard.js  # Global leaderboard
│   ├── main.js               # Main application page
│   ├── quiz-results.js       # Quiz results
│   ├── rooms.js              # Multiplayer room management
│   ├── template.js           # Quiz gameplay
│   ├── upload.js             # PDF uploads
│   └── ...                   # Additional page scripts
├── *.html                    # Application pages
├── .env_template             # Environment variable template
├── .gitignore
├── firebase.json             # Firebase hosting configuration
├── package.json              # Dependencies and development scripts
├── vite.config.js            # Vite configuration
└── README.md
```
---

## Project Architecture

The application is divided into three primary components:

### Frontend

The frontend handles the user interface, authentication, quiz gameplay, multiplayer rooms, chat, saved quizzes, and application settings.

### Backend

The Node.js and Express backend handles PDF uploads and communication with the DeepSeek API for quiz generation. Temporary uploaded files are cleaned up to reduce unnecessary storage usage.

### Firebase Services

Firebase Authentication manages user accounts, while Cloud Firestore stores multiplayer rooms, chat messages, scores, and saved quizzes. Firestore's real-time capabilities allow multiplayer participants to receive updates throughout a quiz session.

Firebase Hosting serves the deployed frontend.

---

## Contributors

- **Ranvir Kahlon** - BCIT CST Student with a passion for computing and problem solving.
- **Arshaan** - BCIT CST Student with a passion for programming, story building and woodworking. Fun fact: I am currently building a world along with a few other writers, which is intended to be the background for a game in the future.
- **Tejjvir Singh** - BCIT CST Student with a passion for programming and learning more about technology. Fun fact: Loves playing badminton and listening to music.

---

## Acknowledgments

- Developed as part of the COMP 1800 course at BCIT.
- User interface components and icons are provided by Bootstrap and Bootstrap Icons.
- AI-generated quiz content is provided through the DeepSeek API.
- Authentication, database, and frontend hosting services are provided by Firebase.

---

## Limitations and Future Work

### Limitations

- Multiplayer rooms currently support a maximum of 8 players.
- Uploaded PDF files are limited to 10 MB.
- AI-generated questions and answers may occasionally contain inaccuracies.
- Quiz generation depends on the availability of the backend server and DeepSeek API.
- The deployed backend server may not be continuously online due to API usage and hosting considerations.
- Accessibility features and mobile usability can be further improved.

### Future Work

- Improve the accuracy and consistency of AI-generated questions.
- Introduce additional question types and quiz customization options.
- Expand multiplayer functionality and room customization.
- Provide more detailed performance statistics and learning analytics.
- Improve accessibility and responsive design.
- Implement additional backend security, rate limiting, and API usage controls.

---

