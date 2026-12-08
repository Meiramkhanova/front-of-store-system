# ATELIER — Store Management System

Full-stack store-management coursework application for a small clothing shop: React + Vite frontend, Flask REST API, PostgreSQL database, JWT authentication, and Docker Compose. Managers can track inventory, record customer orders, and update order statuses.

## Architecture

- **Frontend:** React, React Router, Vite (`http://localhost:5173`)
- **Backend:** Flask, Flask-SQLAlchemy, Flask-JWT-Extended (`http://localhost:5000`)
- **Database:** PostgreSQL 16 (`localhost:5432`)

## Database entities and relationships

- `User` — account credentials and identity.
- `Profile` — one profile per user (**User 1:1 Profile**, unique `user_id`).
- `Order` — a manager account can record multiple customer orders (**User 1:N Order**). Orders include an optional customer name.
- `OrderItem` — an order contains multiple line items; each line item references one product.
- `Product` — clothing catalogue.
- `Tag` — reusable product labels.
- `product_tags` — association table implementing **Product M:N Tag**.

On a clean database, startup seeds at least 10 records in every entity/association table. Demo accounts use the password `Password123!` and emails `customer1@example.com` through `customer10@example.com` (usernames `customer1` through `customer10`).

## Run the complete application

Requires Docker Desktop with Docker Compose.

```bash
docker compose up --build
```

Open:
- Frontend: http://localhost:5173
- Backend health: http://localhost:5000/api/health
- Public catalogue API: http://localhost:5000/api/products

Stop:

```bash
docker compose down
```

To reset the database and re-create all seeded demo data (this deletes local database data):

```bash
docker compose down -v
docker compose up --build
```

## Authentication and security

- Signup: `POST /api/auth/signup` (public by design)
- Login: `POST /api/auth/login` (public by design)
- Successful authentication returns an access JWT.
- Protected requests must include `Authorization: Bearer <access_token>`.
- The frontend stores the token in `localStorage`, attaches it to protected API calls, and redirects guests away from protected routes.
- Protected frontend routes: `/dashboard`, `/profile`, and `/orders`.
- Public frontend routes: `/products`, `/login`, `/signup`.
- `GET /api/products`, `GET /api/products/<id>`, `GET /api/tags`, and `GET /api/health` are public. Data-changing product/tag/order operations require JWT. Signup/login are the necessary public authentication exceptions to the POST rule.
- Passwords are stored as Werkzeug password hashes, never as plaintext.

## Main API endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/signup` | Public | Register account |
| POST | `/api/auth/login` | Public | Login and receive JWT |
| GET | `/api/auth/me` | JWT | Current user and profile |
| PUT/PATCH | `/api/auth/profile` | JWT | Update username/name |
| DELETE | `/api/auth/account` | JWT | Delete current account |
| POST | `/api/auth/change-password` | JWT | Change password |
| GET | `/api/products` | Public | List products |
| GET | `/api/products/<id>` | Public | Product details |
| POST | `/api/products` | JWT | Create product |
| PUT/PATCH | `/api/products/<id>` | JWT | Update product |
| DELETE | `/api/products/<id>` | JWT | Delete product |
| GET | `/api/tags` | Public | List tags |
| GET | `/api/tags/<id>` | Public | Tag details |
| POST | `/api/tags` | JWT | Create tag |
| PUT/PATCH | `/api/tags/<id>` | JWT | Update tag |
| DELETE | `/api/tags/<id>` | JWT | Delete tag |
| GET | `/api/orders` | JWT | All store orders for authenticated managers |
| GET | `/api/orders/<id>` | JWT | One store order |
| POST | `/api/orders` | JWT | Create order |
| PUT/PATCH | `/api/orders/<id>` | JWT | Update order status |
| DELETE | `/api/orders/<id>` | JWT | Delete a store order and restore its stock |

### Signup example

```json
{
  "username": "alima",
  "name": "Alima",
  "email": "alima@example.com",
  "password": "StrongPass123"
}
```

### Login example

```json
{ "email": "customer1@example.com", "password": "Password123!" }
```

### Create product example (JWT required)

```json
{
  "name": "Linen Shirt",
  "description": "Relaxed fit linen shirt",
  "price": 12900,
  "stock": 15,
  "category": "Shirts",
  "tags": ["New", "Casual"]
}
```

### Create order example (JWT required)

```json
{ "customer_name": "Aigerim", "items": [{ "product_id": 1, "quantity": 2 }] }
```

## Frontend features

- Signup and login forms with API validation errors.
- Dashboard with inventory totals, low-stock alerts, and recent orders.
- Product inventory loaded from the public REST API, with authenticated create, edit, and delete operations.
- Protected Profile page showing current account information, username update, and password change.
- Protected Orders List page showing all store orders, recording customer orders, updating order status, and deleting orders. Stock is reduced when an order is recorded and restored if the order is deleted.
- Loading and error states; JWT is attached as a Bearer token. Invalid/expired token responses clear the local session.

## Postman

Import `postman/Online_Clothing_Store_API.postman_collection.json` into Postman. The collection includes signup/login, protected profile operations, public product reads, protected product CRUD, tags, and orders. Set `baseUrl` to `http://localhost:5000/api`; login requests save the returned JWT to the `token` collection variable.

## Project structure

```text
Web_HW3-main/
├── app/                 # Flask application, models, routes, seed data
├── frontend/            # React/Vite application and Dockerfile
├── postman/             # Postman collection
├── Dockerfile           # Backend image
├── compose.yaml         # db + backend + frontend services
├── requirements.txt
└── run.py
```

## Notes

This is a local educational project. Replace the example JWT secret and database credentials before any public deployment. The frontend currently uses `localStorage` for the JWT to meet the coursework requirements; production applications should assess secure cookie-based token storage and additional security controls.
