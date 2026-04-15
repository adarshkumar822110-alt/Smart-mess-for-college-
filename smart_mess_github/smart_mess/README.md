# Smart Mess 🍽️

A full-stack **college cafeteria management system** built with Node.js/Express and React. Designed to streamline meal management, QR-based attendance tracking, student feedback, and polls for college institutions.

---

## ✨ Features

| Module | Description |
|---|---|
| **Dishes** | Manage cafeteria dishes with categories (breakfast, lunch, dinner, snacks, drinks) |
| **Menus** | Create and schedule daily/weekly menus |
| **QR Attendance** | Generate QR codes for students; scan to record meal attendance |
| **Ratings** | Students rate meals; admins view aggregated feedback |
| **Polls** | Admin-created meal polls with auto-computed closing times and student voting |
| **Users** | Role-based access (admin / student) with JWT authentication |
| **Dashboard** | Stats and analytics overview |

---

## 🗂️ Project Structure

```
smart-mess/
├── backend/          # Node.js + Express REST API
│   ├── src/
│   │   ├── config/       # DB, auth, Swagger config
│   │   ├── controllers/  # Route handlers
│   │   ├── middlewares/  # Auth, validation, error handling
│   │   ├── models/       # Mongoose models
│   │   ├── routes/       # API routes
│   │   ├── services/     # Business logic
│   │   └── utils/        # Helpers (AppError, dates, pagination)
│   ├── scripts/
│   │   └── seed.js       # Database seeder
│   ├── index.js          # App entry point
│   └── .env.example      # Environment variable template
│
└── frontend/         # React + Vite SPA
    └── src/
        ├── api/          # Axios client
        ├── components/   # Shared UI components
        ├── context/      # Auth & Toast context
        ├── hooks/        # Custom hooks
        └── pages/        # Dashboard, Dishes, Menus, Polls, QR, etc.
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MongoDB Atlas account (or local MongoDB)

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/smart-mess.git
cd smart-mess
```

### 2. Set up the Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secrets
npm run dev
```

The API will be running at `http://localhost:4000`.  
Swagger docs available at `http://localhost:4000/api-docs`.

### 3. Set up the Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend will be running at `http://localhost:5173`.

### 4. Seed the Database (optional)

```bash
cd backend
node scripts/seed.js
```

---

## ⚙️ Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in the values:

| Variable | Description |
|---|---|
| `PORT` | Port for the backend server (default: 4000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key for access tokens |
| `JWT_REFRESH_SECRET` | Secret key for refresh tokens |
| `CORS_ORIGIN` | Frontend URL for CORS (e.g. `http://localhost:5173`) |
| `NODE_ENV` | `development` or `production` |

---

## 🛠️ Tech Stack

**Backend**
- Express 5, Mongoose, MongoDB
- JWT (access + refresh tokens), bcryptjs
- express-validator, helmet, compression, morgan
- Swagger UI for API docs

**Frontend**
- React 18, React Router v6, Vite
- Recharts for analytics
- jsQR + QRCode for QR generation/scanning
- CSS Modules + custom glassmorphic UI

---

## 📡 API Overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/login` | Login and receive tokens |
| GET | `/api/dishes` | List all dishes |
| GET/POST | `/api/menus` | Manage menus |
| GET/POST | `/api/polls` | Manage polls |
| POST | `/api/polls/:id/vote` | Submit a poll vote |
| GET | `/api/qr-scans` | View attendance records |
| POST | `/api/qr-scans/scan` | Record a QR scan |
| GET | `/api/ratings` | View ratings |
| GET | `/api/users` | Manage users (admin only) |

Full interactive API documentation: `/api-docs` (Swagger UI)

---

## 🤝 Contributing

1. Fork the repo
2. Create your feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes (`git commit -m 'Add some feature'`)
4. Push to the branch (`git push origin feature/your-feature`)
5. Open a Pull Request

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.
