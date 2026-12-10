# JobTrack

A full-stack job application tracker with user accounts. Manage every application on a drag-and-drop Kanban board, get follow-up reminders, see analytics, and install it on your phone as an app.

**Live demo:** https://jobtrack-server.vercel.app

**Demo login** (no sign-up needed)
- Email: `demo@jobtrack.app`
- Password: `demo1234`

> The first load can take a few seconds while the free server wakes up.

![JobTrack dashboard](screenshots/dashboard.png)

| Analytics | Dark mode |
|-----------|-----------|
| ![Analytics](screenshots/analytics.png) | ![Dark mode](screenshots/dark.png) |

## Features

- Register and log in with JWT authentication; passwords are hashed with bcrypt
- Every user sees only their own applications
- Kanban board (Applied, Interview, Offer, Rejected) with drag and drop
- Add, edit, move and delete applications
- Follow-up reminders: overdue and due-today highlights, a dedicated Follow-ups view and a sidebar badge
- Analytics page: interview rate, offer rate, status breakdown and applications per month
- Search by job title or company, and sort by newest, oldest or company name
- Dark mode that remembers your choice
- Responsive layout: sidebar on desktop, bottom navigation bar on phones
- Installable on Android and iPhone as a Progressive Web App (PWA)

## Tech stack

- **Frontend:** HTML, CSS, vanilla JavaScript, Chart.js, SortableJS
- **Backend:** Node.js, Express
- **Database:** MongoDB Atlas with Mongoose
- **Auth:** JSON Web Tokens (jsonwebtoken), bcryptjs
- **Hosting:** Vercel (serverless functions + static frontend)

## API

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Create an account | No |
| POST | `/api/auth/login` | Log in and receive a token | No |
| GET | `/api/jobs` | List my applications | Yes |
| POST | `/api/jobs` | Add an application | Yes |
| PUT | `/api/jobs/:id` | Update an application | Yes |
| DELETE | `/api/jobs/:id` | Delete an application | Yes |

## Run locally

1. Clone the repo and install dependencies:
   ```
   git clone https://github.com/Efaf-Waseem/jobtrack.git
   cd jobtrack/server
   npm install
   ```
2. Create `server/.env` with:
   ```
   MONGO_URI=your_mongodb_atlas_connection_string
   JWT_SECRET=any_long_random_string
   ```
3. Start the server:
   ```
   node server.js
   ```
4. Open `index.html` with a local server such as VS Code Live Server.

## Author

Ifaf Waseem