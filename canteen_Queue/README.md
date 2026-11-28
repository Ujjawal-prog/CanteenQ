# CanteenQ — Canteen Ordering with Live Token

A full-stack MERN capstone starter with student ordering, pickup slots, live kitchen updates, staff menu/order management and admin reporting.

## Requirements
- Node.js 18+
- MongoDB running locally or a MongoDB Atlas cluster
- npm

## 1. Configure MongoDB
For a local MongoDB server, the example URI is ready to use:
`mongodb://127.0.0.1:27017/canteenq`

For MongoDB Atlas:
1. Create a free MongoDB Atlas cluster.
2. Create a database user and allow your development IP in Network Access.
3. Copy the Node.js connection string.
4. Copy `server/.env.example` to `server/.env`.
5. Replace `MONGODB_URI` with your Atlas URI and set long random JWT secrets. Replace every placeholder in the URI, and URL-encode special characters in the database password.
6. Set `CLIENT_URL=http://localhost:5173`.

Never commit `.env` or share your Atlas password.

## 2. Install and run
Open two terminals:

### Backend
```bash
cd server
npm install
cp .env.example .env
# Edit .env and add your Atlas connection string
npm run dev
```
API: http://localhost:5000/api/health

### Frontend
```bash
cd client
npm install
# Optional: create .env with VITE_API_URL=http://localhost:5000/api
npm run dev
```
Open http://localhost:5173

## 3. Roles / first admin
Public registration always creates a `student` account. To create staff/admin access, register normally, then promote the account directly in MongoDB Atlas:
```javascript
db.users.updateOne({ email: "your-email@example.com" }, { $set: { role: "admin" } })
```
Then sign out and sign back in. Admin can subsequently assign roles in the Users page.

## 4. Main API
- `POST /api/auth/register`, `/login`, `/refresh`, `/logout`
- `GET /api/menu`; staff/admin: `POST`, `PUT /:id`, `DELETE /:id`
- Authenticated: `GET /api/orders/slots`, `POST /api/orders`, `GET /api/orders/mine`
- Staff/admin: `GET /api/orders/board`, `PATCH /api/orders/:id/status`
- Admin: `GET /api/admin/reports?from=YYYY-MM-DD&to=YYYY-MM-DD`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/role`

## 5. Notes / capstone demonstration
- The backend recalculates order totals from current database prices; client totals are never trusted.
- Pickup slots have a capacity of 10 active orders per slot per day.
- Menu availability and order status changes are broadcast through Socket.io.
- Admin reports use MongoDB aggregation pipelines.
- Order tokens are sequential per calendar date. For a high-concurrency production deployment, replace the simple last-token lookup with an atomic counter collection / transaction.
- Refresh token is stored as a hash in the user record. For a production deployment, store refresh tokens in secure, httpOnly cookies and support multiple device sessions.
- Images can be supplied as HTTPS image URLs in the staff menu form.
- Payment is intentionally out of scope; checkout is pay-at-pickup.

## 6. Suggested viva points
Explain authentication vs authorization, bcrypt password hashing, JWT access/refresh token lifecycle, RBAC middleware, Mongoose schemas, CRUD, aggregation (`$match`, `$unwind`, `$group`, `$sort`, `$limit`), Socket.io events, server-side validation, and pickup slot capacity checks.
