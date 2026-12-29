# MomentumEd

One classroom for advisors, teachers and students. Notes, assignments and doubts sit inside the subject they belong to, next to the week's timetable.

Live site: https://momentum-ed.vercel.app

## What each role can do

| Role | Can do |
|---|---|
| Class advisor | Create a class and share its six-character code, publish the timetable, post announcements and polls, remove members |
| Teacher | Join with the code and a subject name, add study materials, set assignments, see every submission |
| Student | Join with the code, read materials, submit work as a link, ask and answer doubts, vote in polls |
| Admin | Approve teacher and advisor accounts before they can sign in |

## How it is built

- `frontend/`: React 19, Vite, Tailwind CSS, React Router. The landing page is served at `/`, the app at `/dashboard`.
- `backend/`: Express 5, MongoDB through Mongoose, JWT sign-in.

## Run it locally

You need Node.js 20.19 or newer and a MongoDB database (local or Atlas).

**1. Backend**

```bash
cd backend
npm install
cp .env.example .env   # then fill it in
npm run dev
```

| Variable | Purpose |
|---|---|
| `PORT` | Port for the API, 5000 by default |
| `MONGO_URI` | MongoDB connection string (required) |
| `JWT_SECRET` | Long random string used to sign sessions (required) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Creates the first admin if that email has no account. An existing account is never changed. |

**2. Frontend**

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

`VITE_API_URL` is the backend address including `/api`. If you leave it unset, the frontend uses the deployed backend.

## Tests and checks

```bash
cd backend && npm test
cd frontend && npm run lint && npm run build
```

The backend tests run against a temporary in-memory MongoDB. The first run downloads its binary (close to 1 GB); later runs use the cached copy.

## API

All routes are under `/api` and need a `Bearer` token, apart from register, login and health.

| Path | Purpose |
|---|---|
| `/auth` | Register and log in |
| `/classes` | Classes, joining, timetable, materials, announcements and polls |
| `/assignments` | Set, list, submit and delete assignments |
| `/doubts` | Questions, answers and replies |
| `/users` | Change password, delete account |
| `/admin` | List and approve waiting accounts |
| `/health` | Health check |

## Deployment

The frontend is on Vercel (root directory `frontend`) and the backend on Render (root directory `backend`, start command `npm start`). Set the backend variables above in Render before deploying: the server will not start without `MONGO_URI` and `JWT_SECRET`.
