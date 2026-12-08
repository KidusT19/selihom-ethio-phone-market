# Super Phone Market (`@SuperPhoneMarket`)

A full-stack web app built for **Super Phone Market (Adama)** to upgrade the Telegram channel workflow into a searchable, real-time marketplace with seller submissions and an admin dashboard.

## Features
- **Buyer Marketplace**: Live `Available`, `Reserved`, and `Sold` badges, price in `ብር`, search & filters (Brand, Storage, Status, Hide Sold, Saved Favorites), side-by-side 2-phone comparison, photo zoom, and one-tap Call / Telegram / WhatsApp inquiry.
- **Bilingual UI (`EN / አማርኛ`)**: Instant switch between English and Amharic.
- **Sell Your Phone Portal**: Sellers submit specs, condition checklist, Adama neighborhood, private phone/Telegram contact, and photos (with optional automatic `"Super Phone Market"` watermark badge).
- **Admin Control Center** (default PIN: `2026`):
  - Review pending seller submissions -> edit price & **Approve & Publish** or **Reject**.
  - One-click **Available / Reserved / Sold** status updates.
  - Commission & Sold Volume analytics.
  - Manage Buyer "Notify Me" alerts.
  - **Telegram Auto-Sync / Formatter**: Generates ready-to-post `@SuperPhoneMarket` messages and can auto-post/edit via Telegram Bot API when `TELEGRAM_BOT_TOKEN` is added to `.env`.

## Run Locally
```bash
npm install
npm --prefix client install
npm run build
npm start
```
- **Public Buyer & Seller Storefront**: `http://localhost:4000/` (no admin UI or admin API)
- **Isolated Admin Panel (separate port)**: `http://localhost:5000/` (Demo PIN: `2026`)

## Deploy to Render (Free Test Hosting)
1. Push to GitHub (`render.yaml` is included).
2. On [Render](https://render.com), click **New + -> Blueprint** (or **Web Service**) and connect `KidusT19/selihom-ethio-phone-market`.
3. Once live:
   - User Storefront: `https://<your-app>.onrender.com/`
   - Admin Panel: `https://<your-app>.onrender.com/admin-portal` (PIN `2026`, configurable via `ADMIN_PIN` & `ADMIN_PATH` in Render Environment Variables)
