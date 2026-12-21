# Database ER Diagram – 1-on-1 Mentor-Student Platform

## 1. Overview

The database stores mentor and student profiles, mentoring sessions, chat messages, collaborative code snapshots, and shared code execution outputs.

The application uses Supabase PostgreSQL as its database.

## 2. Database Tables

### 1. profiles
Stores additional information about mentors and students.

- `id` – UUID, Primary Key
- `created_at` – Timestamp
- `full_name` – User's full name
- `role` – Mentor or student

### 2. sessions
Stores mentoring session details.

- `id` – UUID, Primary Key
- `mentor_id` – UUID, Foreign Key referencing `profiles.id`
- `student_id` – UUID, Foreign Key referencing `profiles.id`
- `scheduled_at` – Scheduled session date and time
- `status` – Session status
- `created_at` – Creation timestamp
- `join_token` – Session joining token
- `started_at` – Session start time
- `ended_at` – Session end time
- `title` – Session title

### 3. messages
Stores messages exchanged between mentors and students.

- `id` – UUID, Primary Key
- `session_id` – UUID, Foreign Key referencing `sessions.id`
- `sender_id` – UUID, Foreign Key referencing `profiles.id`
- `content` – Message content
- `created_at` – Message timestamp

### 4. code_snapshots
Stores collaborative editor code snapshots.

- `id` – UUID, Primary Key
- `session_id` – UUID, Foreign Key referencing `sessions.id`
- `code` – Source code
- `language` – Programming language
- `updated_by` – UUID, Foreign Key referencing `profiles.id`
- `created_at` – Creation timestamp
- `updated_at` – Last update timestamp

### 5. session_outputs
Stores shared code execution outputs.

- `id` – UUID, Primary Key
- `session_id` – UUID, Foreign Key referencing `sessions.id`
- `output` – Program execution output
- `updated_by` – UUID, Foreign Key referencing `auth.users.id`
- `updated_at` – Last update timestamp

## 3. Relationships

The following foreign-key relationships are confirmed in Supabase:

1. `sessions.mentor_id` references `profiles.id`.
2. `sessions.student_id` references `profiles.id`.
3. `messages.sender_id` references `profiles.id`.
4. `messages.session_id` references `sessions.id`.
5. `code_snapshots.session_id` references `sessions.id`.
6. `code_snapshots.updated_by` references `profiles.id`.
7. `session_outputs.session_id` references `sessions.id`.
8. `session_outputs.updated_by` references `auth.users.id`.

## 4. ER Diagram

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
    }

    PROFILES {
        uuid id PK
        timestamptz created_at
        text full_name
        text role
    }

    SESSIONS {
        uuid id PK
        uuid mentor_id FK
        uuid student_id FK
        timestamptz scheduled_at
        text status
        timestamptz created_at
        uuid join_token
        timestamptz started_at
        timestamptz ended_at
        text title
    }

    MESSAGES {
        uuid id PK
        uuid session_id FK
        uuid sender_id FK
        text content
        timestamptz created_at
    }

    CODE_SNAPSHOTS {
        uuid id PK
        uuid session_id FK
        text code
        text language
        uuid updated_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    SESSION_OUTPUTS {
        uuid id PK
        uuid session_id FK
        text output
        uuid updated_by FK
        timestamptz updated_at
    }

    PROFILES ||--o{ SESSIONS : mentors
    PROFILES ||--o{ SESSIONS : students
    PROFILES ||--o{ MESSAGES : sends
    SESSIONS ||--o{ MESSAGES : contains
    SESSIONS ||--o{ CODE_SNAPSHOTS : stores
    PROFILES ||--o{ CODE_SNAPSHOTS : updates
    SESSIONS ||--o{ SESSION_OUTPUTS : stores
    AUTH_USERS ||--o{ SESSION_OUTPUTS : updates
```

**Note:** The diagram shows confirmed foreign-key relationships. The one-to-many notation does not establish additional uniqueness constraints.

## 5. Database Technology

- PostgreSQL
- Supabase
- Supabase Authentication