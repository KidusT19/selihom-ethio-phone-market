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
