# Logistics Manager — HW4 Fullstack Web Application

A Dockerized logistics management application with React frontend, Flask REST API, PostgreSQL, JWT authentication and protected routes.

## Stack
- Frontend: React, Vite, React Router
- Backend: Python 3.12, Flask, Flask-SQLAlchemy, Flask-JWT-Extended
- Database: PostgreSQL 16
- Deployment: Docker Compose, Nginx, Gunicorn

## Run with Docker Compose
Requirements: Docker Desktop (or Docker Engine) with Compose.

```bash
git clone https://github.com/YOUR_USERNAME/LogisticsManagerHW4.git
cd LogisticsManagerHW4
docker compose up --build
```

Open **http://localhost:5173**. API: **http://localhost:5000/api/health**.

To stop: `docker compose down`. To remove the database volume as well: `docker compose down -v`.

## Demo account
The database is pre-populated on first startup. Login with:
- Username: `demo_user_1`
- Password: `Password123!`

Ten demo users, profiles, deliveries and tags are seeded; the many-to-many join table is also populated. Signup creates a new user and matching profile.

## Data model and relationships
- **User ↔ Profile**: one-to-one (`profiles.user_id` is unique).
- **User → Delivery**: one-to-many (one user owns multiple deliveries).
- **Delivery ↔ Tag**: many-to-many through `delivery_tags`.
- Tables: `users`, `profiles`, `deliveries`, `tags`, `delivery_tags`.

## Main frontend routes
- `/login` and `/signup`: public authentication screens.
- `/profile`: protected profile page; shows account information and supports username/password changes.
- `/deliveries`: protected REST feature; create, list, change shipment status and delete the current user's shipments.

The frontend checks for a stored JWT before rendering protected routes. The API validates the JWT on protected endpoints. The token is sent in the `Authorization: Bearer <token>` header. API failures are displayed in the UI and loading states are shown during requests.

## API overview
Base URL: `http://localhost:5000/api`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Health check |
| POST | `/auth/signup` | Public | Register account |
| POST | `/auth/login` | Public | Login and receive JWT |
| GET | `/auth/me` | JWT | Current user and profile |
| PATCH | `/auth/username` | JWT | Update username |
| PATCH | `/auth/password` | JWT | Change password |
| GET | `/deliveries` | Public | List deliveries |
| POST | `/deliveries` | JWT | Create delivery |
| GET | `/deliveries/{id}` | JWT optional | Read one delivery |
| PUT/PATCH | `/deliveries/{id}` | JWT | Update own delivery |
| DELETE | `/deliveries/{id}` | JWT | Delete own delivery |
| GET | `/tags` | Public | List tags |
| POST | `/tags` | JWT | Create tag |
| PUT/PATCH/DELETE | `/tags/{id}` | JWT | Update/delete tag |
| GET/POST/PUT/PATCH/DELETE | `/profile` | JWT | Read/create/update/delete work profile |
| DELETE | `/auth/account` | JWT | Delete current account and owned data |

For delivery and tag mutations, include `Authorization: Bearer <token>`. A user may modify only deliveries they own.

## Postman
Import `postman/LogisticsManager-HW4.postman_collection.json` into Postman. The collection includes health, signup, login, profile, delivery CRUD and tag requests. After login/signup, copy the returned access token into the collection's `jwt` variable (or set it manually in collection variables).

## Security notes
This is an academic demo. Before production, set a strong random `JWT_SECRET_KEY`, restrict CORS, use HTTPS, add database migrations and rate limiting, and avoid committing real credentials. Demo credentials are intentionally included for evaluation.
