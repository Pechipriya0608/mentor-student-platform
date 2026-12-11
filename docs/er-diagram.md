
# Database ER Diagram – 1-on-1 Mentor–Student Platform

## 1. Overview
The database stores user information, profiles, mentoring sessions, messages and optional code snapshots.

## 2. Database Tables

### users
Stores account information and user roles.

### profiles
Stores additional mentor and student profile information.

### sessions
Stores mentor-student session details, including status.

### messages
Stores messages exchanged during a session.

### code_snapshots (Optional)
Stores saved code from collaborative editing sessions.

## 3. Relationships
- One user has one profile.
- One mentor can create multiple sessions.
- One student can join multiple sessions.
- One session can contain multiple messages.
- One user can send multiple messages.
- One session can have multiple code snapshots.

## 4. ER Diagram

```mermaid
erDiagram
    USERS ||--o| PROFILES : has
    USERS ||--o{ SESSIONS : mentors
    USERS ||--o{ SESSIONS : students
    SESSIONS ||--o{ MESSAGES : contains
    USERS ||--o{ MESSAGES : sends
    SESSIONS ||--o{ CODE_SNAPSHOTS : stores
```

## 5. Database Technology
- PostgreSQL
- Supabase
