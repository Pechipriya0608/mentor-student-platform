
# System Architecture – 1-on-1 Mentor–Student Platform

## 1. Overview
The application connects one mentor and one student through a private online session.

## 2. Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS

Responsibilities:
- Display the user interface.
- Allow mentors and students to access sessions.
- Display the chat and collaborative code editor.
- Provide the video call interface.

## 3. Backend
- Node.js
- Express.js

Responsibilities:
- Handle API requests.
- Manage session-related operations.
- Communicate with the database.

## 4. Real-time Communication
- Socket.io: Real-time chat and collaborative code synchronization.
- WebRTC: One-on-one video and audio communication.

## 5. Database
- PostgreSQL
- Supabase

Minimum tables:
- users
- profiles
- sessions
- messages
- code_snapshots (optional)

## 6. Deployment
- Frontend: Vercel
- Backend: Railway or Render

## 7. Architecture Diagram

```mermaid
flowchart TD
    A["Mentor"] --> F["Next.js Frontend"]
    B["Student"] --> F
    F -->|"API Requests"| C["Express.js Backend"]
    C --> D[("PostgreSQL / Supabase")]
    F <-->|"Chat and Code Sync"| E["Socket.io"]
    E <-->|"Signaling"| C
    F <-->|"Video and Audio"| G["WebRTC"]
```
