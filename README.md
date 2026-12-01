# Sportinuity Shop Manager

Separate manager app for Merchandise & Commerce. Deploy it on its own subdomain (for example `shopmanager.sportinuity.com`).

- `npm install`, copy `.env.example` to `.env.local`, then `npm run dev` (port 3002).
- Set `NEXT_PUBLIC_API_URL` to the Sportinuity API.
- Add this app's address to `CORS_ORIGIN` on the API.
- Sign in with a shop staff account (created by a full manager under Staff, or `POST /api/shop/admin/staff`) or a full manager account.
