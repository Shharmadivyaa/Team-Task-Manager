# Team Task Manager

Full-stack project for managing projects, teams, and tasks with role-based access control.

## Tech stack
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: SQLite
- Auth: JWT

## Local setup

### 1) Backend
```bash
cd backend
npm install
copy .env.example .env   # on Windows
# or: cp .env.example .env
npm run dev
```

### 2) Frontend
```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and backend on `http://localhost:5000`.

## Default flow
1. Sign up as Admin or Member.
2. Admin can create projects and tasks.
3. Members can view assigned projects/tasks.
4. Dashboard shows task totals, overdue tasks, and status breakdown.

## Railway deployment
Deploy backend and frontend as separate services or deploy frontend as static build.
Set:
- `JWT_SECRET`
- `CLIENT_URL`
- `PORT`
- `DB_PATH`

For production, you can keep SQLite for a small demo or switch to PostgreSQL if required.

## Demo video checklist
- Signup/Login
- Create project
- Create task
- Assign task
- Update task status
- Show dashboard stats