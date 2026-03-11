# Brightnest Cleaning Service

Modern, responsive website with a full booking flow and an admin dashboard to manage customers and gallery uploads.

## Features
- Residential, office, outdoor cleaning, and gardening services
- Booking form with service selection and live price estimate
- Gallery showcase with admin uploads
- Admin dashboard with login, booking management, and CSV export
- Secure session-based authentication
- SQLite database for bookings and gallery items

## Tech Stack
- Node.js + Express
- SQLite
- Vanilla HTML/CSS/JS

## Quick Start
```bash
# install dependencies
npm install

# start the server
npm start
```

Open the site:
- Customer site: `http://localhost:3000/`
- Admin panel: `http://localhost:3000/admin.html`

## Admin Login (Default)
Set these in `.env` (see `.env.example`):
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `SESSION_SECRET`

Example defaults:
```
ADMIN_EMAIL=admin@brightnestcleaning.com
ADMIN_PASSWORD=brightnest123
SESSION_SECRET=change-this-secret
```

## Project Structure
```
public/           # frontend (customer + admin)
uploads/          # uploaded gallery images
server.js         # API + server
package.json
```

## Notes
- Uploaded images are stored in `/uploads`.
- Bookings and gallery metadata are stored in `data.db` (SQLite).
- Do not commit `.env`, `uploads/`, or `data.db`.

## Deployment
Use any Node-friendly host. Set the environment variables and persist the `/uploads` directory and `data.db`.

---

Maintained for Brightnest Cleaning Service.
