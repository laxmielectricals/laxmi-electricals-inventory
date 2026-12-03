# Laxmi Electricals — Inventory & Billing Portal

A zero-dependency, bilingual (**English + मराठी**) Inventory Management & GST Billing Portal built for **Laxmi Electricals** (`@laxmi_electricals09`).
Supports **both** local SQLite (Windows/Mac PC) and **24×7 Free Cloud Hosting** using **Render (Free) + Turso (Free)**.

---

## Option A: 24×7 Free Cloud Hosting (Render + Turso)

Use this to access your shop portal anytime from your **mobile (4G/5G)** and **shop PC**:

### 1. Create a Free Turso Database (SQLite in the Cloud)
1. Sign up at [turso.tech](https://turso.tech) (free tier: 5 GB storage, no 30-day expiry).
2. Create a database (e.g., `laxmi-inventory`).
3. Copy your **Database URL** (`libsql://...turso.io`) and generate a **Read & Write Auth Token**.

### 2. Deploy on Render (Free Web Service)
1. Push this `laxmi-electricals-inventory` folder to a private GitHub repository.
2. Sign in to [render.com](https://render.com) → **New + → Web Service** (or Blueprint using `render.yaml`) and connect your repo.
3. Set these **Environment Variables** in Render:
   - `NODE_VERSION` = `24`
   - `TURSO_DATABASE_URL` = `libsql://your-db-name.turso.io`
   - `TURSO_AUTH_TOKEN` = `your-turso-auth-token`
   - `HIDE_DEMO_LOGIN` = `true`
   - `DEFAULT_OWNER_PASSWORD` = *(set your strong owner password)*
   - `DEFAULT_STAFF_PASSWORD` = *(set your staff password)*
4. Deploy! Render sets `PORT` automatically and checks `/api/health`.
5. Open your Render `https://...onrender.com` URL on your mobile or PC!

*(Note: On Render's free tier, the server sleeps after 15 minutes of inactivity and takes ~1 minute to wake up on the first visit, while your data in Turso stays permanently safe.)*

---

## Option B: Windows PC Local Setup (Offline / Fast Shop Counter)
1. Install **Node.js v24 LTS** (or v22.13+) from [nodejs.org](https://nodejs.org/).
2. Extract `Laxmi-Electricals-Windows.zip` to a local folder (e.g., `D:\LaxmiElectricals\`).
3. Double-click **`start-laxmi.bat`** — opens the app window at `http://localhost:3456`.
4. Optional: Double-click **`Create-Desktop-Shortcut.bat`** to add a Desktop icon.

---

## Run Tests

```bash
node --test test.js
```
