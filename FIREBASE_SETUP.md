# 🔥 Firebase Setup Guide — Scent Haus

Follow these steps exactly to get your perfume store live.

---

## Step 1 — Create a Firebase Project

1. Go to https://console.firebase.google.com
2. Click **"Add project"**
3. Name it (e.g. `scent-haus`) → Continue → Disable Google Analytics (optional) → **Create project**

---

## Step 2 — Enable Authentication

1. In the Firebase console sidebar → **Authentication** → **Get started**
2. Click **Sign-in method** tab
3. Enable **Email/Password** → Save

---

## Step 3 — Create Firestore Database

1. Sidebar → **Firestore Database** → **Create database**
2. Choose **"Start in production mode"** → Next
3. Pick your region (e.g. `asia-south1` for India) → **Enable**

### Set Firestore Security Rules

Go to **Firestore → Rules** tab and paste:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Anyone authenticated can read products
    match /inventory/{doc} {
      allow read: if request.auth != null;
      allow write: if request.auth != null
        && request.auth.token.email == "admin@vikram.com";
    }

    // Users can only read/write their own orders
    match /orders/{doc} {
      allow read: if request.auth != null
        && (request.auth.uid == resource.data.customerId
            || request.auth.token.email == "admin@vikram.com");
      allow create: if request.auth != null;
      allow update: if request.auth != null
        && request.auth.token.email == "admin@vikram.com";
    }

    // Users can only read/write their own customer doc
    match /customers/{userId} {
      allow read, write: if request.auth != null
        && request.auth.uid == userId;
    }
  }
}
```

Click **Publish**.

### Create Required Indexes

Go to **Firestore → Indexes** → **Composite** → **Add index**:

**Index 1 — Active products feed:**
- Collection: `inventory`
- Fields: `status` (Ascending), `createdAt` (Descending)
- Query scope: Collection
→ Click **Save**

**Index 2 — Customer order history:**
- Collection: `orders`
- Fields: `customerId` (Ascending), `createdAt` (Descending)
- Query scope: Collection
→ Click **Save**

> ⏳ Indexes take 1–2 minutes to build. The app will throw an error until they're ready.
> Firebase will show you a direct link to create the index if you open the browser console — click it!

---

## Step 4 — Register Your Web App

1. Project Overview → click the **`</>`** (Web) icon
2. App nickname: `scent-haus-web` → **Register app**
3. Copy the `firebaseConfig` object shown

Paste it into `js/firebase-config.js` replacing the existing config:

```js
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

---

## Step 5 — Create the Admin Account

1. Firebase console → **Authentication → Users → Add user**
2. Email: `admin@vikram.com`
3. Password: choose a strong password
4. Click **Add user**

> ⚠️ To change the admin email, update `ADMIN_EMAIL` in `js/auth.js` AND update the Firestore rules above.

---

## Step 6 — Add Sample Products (Seed)

1. Open your site and log in as `admin@vikram.com`
2. You'll land on the **Admin panel**
3. Click the **"🌱 Seed Sample Products"** button
4. Confirm — 12 perfume products will be added automatically

You can also add products manually using the **Add New Product** form.

---

## Step 7 — Deploy (Firebase Hosting)

```bash
npm install -g firebase-tools
firebase login
firebase init hosting
# Public directory: . (root)
# Single-page app: No
# Overwrite index.html: No
firebase deploy
```

Your site will be live at: `https://YOUR_PROJECT.web.app`

---

## Firestore Collections Summary

| Collection  | Purpose                          |
|-------------|----------------------------------|
| `inventory` | Products (title, price, qty, …)  |
| `orders`    | Customer purchases + bill text   |
| `customers` | User profiles (name, email, mob) |

---

## Common Issues

| Problem | Fix |
|---------|-----|
| "Missing index" error in console | Click the link in the error to auto-create the index |
| Admin redirects to login | Make sure you used `admin@vikram.com` exactly |
| Products don't load | Check Firestore rules and that indexes are built |
| Images not showing | Use direct public image URLs (Unsplash, your own CDN) |

