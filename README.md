# TaskFlow — Team Task Manager

A full-stack task management app with role-based access control.

## Live Demo
- **Frontend**: https://your-frontend.railway.app
- **API**: https://your-backend.railway.app/api/health

## Features
- JWT Authentication (Signup / Login)
- Create & manage Projects
- Kanban board (To Do / In Progress / Done)
- Role-based access: Admin vs Member
- Task assignment, priority, due dates
- Dashboard with overdue tracking

## Tech Stack
- **Frontend**: React + Vite + React Router
- **Backend**: Node.js + Express
- **Database**: PostgreSQL
- **Auth**: JWT + bcryptjs
- **Deployment**: Railway

## Local Setup
### Backend
```bash
cd backend && npm install
# Set DATABASE_URL in .env
npm run dev
```
### Frontend
```bash
cd frontend && npm install
# Set VITE_API_URL in .env
npm run dev
```

## API Endpoints
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/auth/signup | No | Register |
| POST | /api/auth/login | No | Login |
| GET | /api/projects | Yes | List projects |
| POST | /api/projects | Yes | Create project |
| GET | /api/projects/:id | Yes | Project + members |
| POST | /api/projects/:id/members | Admin | Add member |
| GET | /api/tasks/project/:id | Yes | Project tasks |
| POST | /api/tasks/project/:id | Admin | Create task |
| PATCH | /api/tasks/:id | Yes | Update task |
| DELETE | /api/tasks/:id | Admin | Delete task |
| GET | /api/tasks/dashboard/me | Yes | Dashboard tasks |
