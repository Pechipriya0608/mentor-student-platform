# 1-on-1 Mentor-Student Platform

## Project Overview

The 1-on-1 Mentor-Student Platform is a web-based application designed to connect mentors and students through private online learning sessions.

It provides a collaborative environment where mentors and students can communicate, share code, execute programs, and interact through real-time video and audio calls.

## Main Features

- Mentor and Student Authentication
- Role-based dashboards
- Mentor session creation with title and scheduled date/time
- Student session joining using a unique session link
- Real-time collaborative code editor
- Support for six programming languages:
  - JavaScript
  - TypeScript
  - Python
  - Java
  - C
  - C++
- Online code execution
- Real-time session-based chat
- One-to-one video calling
- Microphone and camera controls
- Session management

## Technology Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Monaco Code Editor

### Backend
- Node.js
- Express.js
- Socket.IO
- WebRTC

### Database and Authentication
- Supabase
- PostgreSQL
- Supabase Authentication

### Code Execution
- JDoodle API

### Deployment
- Vercel - Frontend
- Render - Backend
- GitHub - Source Code Management

## Project Structure

```text
mentor-student-platform/
|-- frontend/
|   |-- src/
|   |-- public/
|   |-- package.json
|   |-- README.md
|
|-- backend/
|   |-- src/
|   |-- package.json
|
|-- docs/
|   |-- architecture diagram.md
|   |-- er.erdiagram.md
|
|-- .gitignore
|-- README.md
```

## Project Documentation

- [Architecture Diagram](docs/architecture%20diagram.md)
- [Database ER Diagram](docs/er.erdiagram.md)
## Live Application

- **Frontend:** https://mentor-student-platform-black.vercel.app
- **Backend:** https://mentor-student-platform-zevn.onrender.com
- **GitHub Repository:** https://github.com/Pechipriya0608/mentor-student-platform

## Local Installation and Setup

### Prerequisites

- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Pechipriya0608/mentor-student-platform.git
cd mentor-student-platform
```

### 2. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 3. Configure Frontend Environment Variables

Create a `.env.local` file inside the frontend folder and configure the required Supabase and backend URL environment variables.

### 4. Install Backend Dependencies

Open another terminal and run:

```bash
cd mentor-student-platform/backend
npm install
```

Configure the required backend environment variables, including Supabase and JDoodle credentials, in the backend `.env` file.

**Important:** Never upload `.env` or `.env.local` files containing secret credentials to GitHub.

### 5. Start the Backend

From the backend folder, run:

```bash
npm run dev
```

### 6. Start the Frontend

Open another terminal and run:

```bash
cd mentor-student-platform/frontend
npm run dev
```

Open http://localhost:3000 in your browser.

## Project Outcome

The platform provides a one-to-one online mentoring environment with real-time communication, collaborative programming, and online code execution facilities.

## Future Enhancements

- Screen sharing
- Session feedback and ratings
- Learning progress tracking
- AI-based coding assistance

## Author

Developed as part of an internship project.