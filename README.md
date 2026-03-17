# Crop Price Tracker

A modern MERN agri-tech demo for Telangana markets with responsive farmer-friendly screens, admin tools, market insights, and a simple built-in forecast assistant.

## Features
- Farmer-first landing page with location-aware market selection
- District, mandi, category, and crop filters
- Price cards, historical charts, and 7-day forecast preview
- Saved alert watchlist for crop-market pairs
- Admin dashboard with market, crop, and price management
- Telangana-focused seeded markets and crops

## Tech Stack
- Frontend: React + Vite + Tailwind CSS + Recharts
- Backend: Node.js + Express + MongoDB + Mongoose
- Auth: JWT for admin login only

## Project Structure
- `frontend/` - Vite React client
- `backend/` - Express API, models, controllers, seed script

## Environment setup
Create `backend/.env` using `backend/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/CropDB
JWT_SECRET=replace_with_a_secure_secret
JWT_EXPIRE=30d
```

Optionally create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

## Install
### Backend
```bash
cd backend
npm install
```

### Frontend
```bash
cd frontend
npm install
```

## Seed data
```bash
cd backend
node seed.js
```

## Run locally
### Start backend
```bash
cd backend
npm run dev
```

### Start frontend
```bash
cd frontend
npm run dev
```

Frontend runs at the Vite URL shown in terminal, usually `http://localhost:5173`.

## Admin login
- Email: `admin@example.com`
- Password: `admin123`

## Notes
- Farmers do not need login.
- Device location is used only in the browser to pick nearby markets.
- The forecast assistant uses a lightweight trend model based on historical prices.
