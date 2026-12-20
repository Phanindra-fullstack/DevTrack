# DevTrack — Developer Task & Issue Management System

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) web application for software development teams to manage projects, assign tasks, track bugs, collaborate with comments, and monitor live progress across role-based workspaces.

Built as a **Software Developer Internship** technical assessment project.

---

## 1. Problem Statement

Software development teams often struggle to coordinate multiple projects, assign ownership clearly, monitor deadlines, track bugs through resolution, and preserve communication history inside a single tool. Spreadsheets and scattered chat messages make it difficult to see what is overdue, who owns a task, or how much progress a project has actually made.

## 2. Project Overview

**DevTrack** centralizes project delivery into one clean, role-aware platform featuring:
- **Role-Based Access Control (RBAC)** for `Admin`, `Project Manager`, and `Developer` accounts.
- **Live MongoDB Dashboards** aggregating project status, task distribution, overdue items, open bugs, and chronological activity logs.
- **Structured Workflows** with atomic task/bug keys (`DTK-1`, `BUG-1`), automatic project progress recalculation, safe deletion guards, and comment threads.

---

## 3. Core Features

- **Authentication & Authorization**: Register, login, logout, JWT (`httpOnly` cookie + Bearer header support for Postman), `bcryptjs` password hashing, rate limiting, protected frontend routes, and object-level ownership checks.
- **Dashboard**: Real-time KPI cards, task status distribution stacked bar, overdue task list, and recent team activities served from MongoDB aggregations.
- **Project Management**: Unique uppercase `projectKey`, start/end date validation, status lifecycle, assigned Project Manager, team member management, auto-calculated progress, and `409 Conflict` delete guard when linked tasks/bugs exist.
- **Task Management**: Auto-generated sequential keys, priority (`Low`–`Critical`), status (`To Do` → `In Progress` → `In Review` → `Completed`), progress (`0–100%`), deadlines, field-level permissions for Developers, and auto-updating parent project progress.
- **Bug & Issue Tracking**: Report bugs in accessible projects, link optional tasks, set severity, assign owners, track resolution notes/timestamps, and progress from `Open` → `Assigned` → `In Progress` → `Resolved` → `Closed`.
- **Comments & Collaboration**: Chronological discussion threads on every task with author role badges and relative timestamps.
- **Activity Tracking**: Automatic audit logging for project creation/updates/deletions, task creation/assignments/status changes, bug reports/resolutions, and comments.
- **Search, Filtering, Sorting & Pagination**: Backend-powered debounced search, status/priority/severity/assignee/project filters, deadline date-range filtering, overdue filter, sorting, and pagination.

---

## 4. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 6, JavaScript (ES6+), Tailwind CSS 3, React Router 6, Axios, Lucide React |
| **Backend** | Node.js (v18+), Express.js 4, REST APIs, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize` |
| **Database** | MongoDB, Mongoose ODM 8 |
| **Testing & Tooling** | Jest, Supertest, Postman, Git & GitHub, VS Code / Antigravity, Code0 extension |

---

## 5. Architecture Diagram

```mermaid
flowchart LR
    User["User (Browser)"] --> React["React + Tailwind Frontend (Vite)"]
    React -->|"Axios REST JSON + httpOnly Cookie"| Middleware["Express Middleware (Helmet, CORS, Sanitize, Auth, RBAC, Validate)"]
    Middleware --> Routes["Express Routes (/api/*)"]
    Routes --> Controllers["Controllers (HTTP Req / Res)"]
    Controllers --> Services["Services (Business Logic & Activity Logger)"]
    Services --> Models["Mongoose Models"]
    Models --> Mongo[("MongoDB Database")]
```

---

## 6. Folder Structure

```text
devTrack/
├── README.md
├── docs/
│   ├── AI-DEVELOPMENT-LOG.md
│   └── DevTrack.postman_collection.json
├── backend/
│   ├── config/          # env.js, db.js
│   ├── controllers/     # auth, user, project, task, bug, comment, activity, dashboard
│   ├── middleware/      # auth, role, validate, error, notFound
│   ├── models/          # User, Project, Task, Bug, Comment, Activity, Counter
│   ├── routes/          # index.js + feature routes
│   ├── services/        # Business logic & MongoDB aggregations
│   ├── scripts/         # seedAdmin.js
│   ├── tests/           # 7 Jest + Supertest suites
│   ├── utils/           # ApiError, apiResponse, asyncHandler, accessControl, keyGenerator, pagination, constants
│   ├── validators/      # express-validator rules
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/  # common, data-display, dashboard, projects, tasks, bugs
    │   ├── context/     # AuthContext, ToastContext
    │   ├── hooks/       # useAuth, useToast, useDebounce
    │   ├── layouts/     # AuthLayout, DashboardLayout
    │   ├── pages/       # 11 pages (Login, Register, Dashboard, Projects, ProjectDetails, Tasks, TaskDetails, Bugs, TeamMembers, Profile, NotFound)
    │   ├── routes/      # AppRoutes, ProtectedRoute, RoleRoute
    │   ├── services/    # Axios client & API modules
    │   ├── utils/       # constants, formatters
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    ├── vite.config.js
    └── package.json
```

---

## 7. Database Design Overview

| Collection | Key Fields & Relationships |
|---|---|
| **`users`** | `name`, unique lowercase `email`, hashed `password` (`select: false`), `role`, `jobTitle`, `isActive` |
| **`projects`** | unique uppercase `projectKey`, `name`, `description`, `status`, `startDate`, `endDate`, `projectManager` (ref `User`), `members[]` (ref `User`), `createdBy` (ref `User`), computed `progress` |
| **`tasks`** | unique `taskKey`, `project` (ref `Project`), `title`, `description`, `status`, `priority`, `progress`, `dueDate`, `assignee` (ref `User`), `createdBy` (ref `User`) |
| **`bugs`** | unique `bugKey`, `project` (ref `Project`), optional `linkedTask` (ref `Task`), `title`, `description`, `severity`, `status`, `reportedBy` (ref `User`), `assignedTo` (ref `User`), `reportedDate`, `resolvedAt`, `resolutionNotes` |
| **`comments`** | `task` (ref `Task`), `author` (ref `User`), `content`, timestamps |
| **`activities`** | `project` (ref `Project`), `actor` (ref `User`), `action`, `entityType`, `entityId`, `summary`, `metadata`, timestamps |
| **`counters`** | `_id` (prefix e.g. `DTK`, `BUG`), atomic `seq` counter for collision-free keys |

---

## 8. API Documentation

Base URL: `http://localhost:5000/api`

### Health & Authentication
- `GET    /health` — Server and MongoDB status check
- `POST   /auth/register` — Register a new user (always assigned `Developer` role)
- `POST   /auth/login` — Authenticate and receive JWT (`httpOnly` cookie + token)
- `POST   /auth/logout` — Clear authentication cookie
- `GET    /auth/me` — Fetch current authenticated user

### Users
- `GET    /users` — List users (`Admin`, `Project Manager`)
- `GET    /users/:id` — Get user profile (`Admin`, `Project Manager`, or self)
- `PATCH  /users/:id` — Update profile (self) or role/active status (`Admin`)
- `DELETE /users/:id` — Soft-deactivate user (`Admin`)

### Projects
- `POST   /projects` — Create project (`Admin`, `Project Manager`)
- `GET    /projects` — List accessible projects (`?search=&status=&sortBy=&order=&page=&limit=`)
- `GET    /projects/:id` — Get project details & summary counts
- `PATCH  /projects/:id` — Edit project / members (`Admin`, owning `Project Manager`)
- `DELETE /projects/:id` — Delete project (`Admin`; blocked with `409` if tasks/bugs exist)

### Tasks
- `POST   /tasks` — Create & assign task (`Admin`, owning `Project Manager`)
- `GET    /tasks` — Filter/search tasks (`?project=&status=&priority=&assignee=&dueAfter=&dueBefore=&overdue=true&search=&sortBy=&order=&page=&limit=`)
- `GET    /tasks/:id` — Get task details
- `PATCH  /tasks/:id` — Update task (assigned `Developer`: `status` & `progress` only)
- `DELETE /tasks/:id` — Delete task & linked comments (`Admin`, owning `Project Manager`)

### Bugs
- `POST   /bugs` — Report bug (any project member)
- `GET    /bugs` — Filter/search bugs (`?project=&status=&severity=&assignedTo=&search=&sortBy=&order=&page=&limit=`)
- `GET    /bugs/:id` — Get bug details
- `PATCH  /bugs/:id` — Update/resolve bug (`Developer`: status except `Closed` & `resolutionNotes`)
- `DELETE /bugs/:id` — Delete bug (`Admin`, owning `Project Manager`)

### Comments, Activities & Dashboard
- `POST   /comments` — Add comment to a task
- `GET    /comments/:taskId` — Get chronological comments for a task
- `GET    /activities` — List role-scoped chronological activities
- `GET    /dashboard/summary` — Live MongoDB KPI aggregations, distribution, overdue list & recent activities

Import [`docs/DevTrack.postman_collection.json`](docs/DevTrack.postman_collection.json) into Postman for quick testing.

---

## 9. Installation Instructions

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd devTrack

# 2. Install backend dependencies
cd backend
npm install

# 3. Install frontend dependencies
cd ../frontend
npm install
```

---

## 10. Environment Configuration

Copy each `.env.example` to `.env` (never commit `.env` files):

### Backend (`backend/.env`)
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/devtrack
MONGODB_TEST_URI=mongodb://127.0.0.1:27017/devtrack_test
JWT_SECRET=replace_with_a_strong_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Used only by `npm run seed:admin`
ADMIN_NAME=DevTrack Admin
ADMIN_EMAIL=admin@devtrack.local
ADMIN_PASSWORD=replace_with_strong_admin_password
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL=http://localhost:5000/api
```

---

## 11. Running Frontend & Backend

```bash
# Terminal 1 — Seed initial Admin (one time after configuring backend/.env)
cd backend
npm run seed:admin

# Terminal 1 — Start backend dev server (http://localhost:5000)
npm run dev

# Terminal 2 — Start frontend dev server (http://localhost:5173)
cd frontend
npm run dev
```

Vite proxies `/api` requests automatically to `http://localhost:5000` during local development.

For a production frontend build:
```bash
cd frontend
npm run build
```

---

## 12. Screenshots

*(Add real screenshots from your running application in `docs/screenshots/` and link them here before final submission.)*

- Login / Register
- Role-based Dashboard
- Projects & Project Details
- Tasks & Task Details (with Comments)
- Bug Tracker & Team Management

---

## 13. Testing Instructions

```bash
# Run automated backend tests (Jest + Supertest)
cd backend
npm test
```

Latest verified test output:
- **7/7 test suites passed — 35/35 tests passed** covering `/api/health`, `404` handling, auth validation, auth guards (`401`), `helmet` headers, NoSQL sanitization, RBAC/ownership helpers, `authorizeRoles`, `errorMiddleware`, and pagination utilities.
- **Manual API testing**: Import `docs/DevTrack.postman_collection.json`, run `POST /auth/login`, copy the returned token into the collection's `token` variable, and exercise every endpoint.

---

## 14. Known Limitations

- **Live MongoDB E2E integration tests**: Automated test suites currently verify routing, middleware, validation, security headers, sanitization, and RBAC unit logic without requiring a live MongoDB instance. Run full end-to-end CRUD verification against your configured `MONGODB_URI` / Atlas cluster using Postman or the React UI.
- **Major dependency upgrades flagged by `npm audit --omit=dev`**:
  - Backend: `mongoose@8.9.5` pulls `mongodb` driver advisories fixed in `mongoose@9.x` (breaking major upgrade).
  - Frontend: `react-router-dom@6.28.1` pulls `react-router` advisories fixed in `react-router-dom@7.x` (breaking major upgrade; practical exposure is low in this client-side SPA with no SSR hydration or user-controlled redirect URLs).
- No real-time WebSocket updates, file attachments, or email notifications in this version.

---

## 15. Future Enhancements

- Upgrade `mongoose` to v9 and `react-router-dom` to v7 with regression testing.
- Full MongoDB Memory Server / Atlas CI integration tests for all CRUD flows.
- Real-time notifications via Socket.IO for assignments and comments.
- Kanban drag-and-drop board view for Tasks.
- File attachments for bug screenshots and task specs.
- Email digests for approaching deadlines and overdue tasks.

---

## 16. AI Development Experience

Actual development sessions performed using the **Code0 VS Code extension** are documented in [`docs/AI-DEVELOPMENT-LOG.md`](docs/AI-DEVELOPMENT-LOG.md). Only verified, real sessions are recorded there — no fabricated entries.
