# Scent Haus — E-Commerce Perfume Store

## Project Structure
```
perfume-store/
├── index.html          ← Customer shop (products, cart, checkout, order history)
├── login.html          ← Login + Register
├── admin.html          ← Admin dashboard (CRUD, orders)
├── firebase.json       ← Firebase hosting config
├── css/
│   └── style.css
└── js/
    ├── firebase-config.js   ← 🔑 Put your Firebase config here
    ├── auth.js              ← Login / Register / Logout logic
    ├── app.js               ← Customer-facing store logic
    ├── admin.js             ← Admin panel logic
    └── payment.js           ← Payment blackbox (swap internals for real gateway)
```

---

## Setup

### 1. Firebase Console
1. Create a Firebase project at https://console.firebase.google.com
2. Enable **Authentication → Email/Password**
3. Enable **Firestore Database** (start in test mode, then add rules below)
4. Go to Project Settings → Your Apps → Web App → copy config into `js/firebase-config.js`

### 2. Admin Account
- Create a user in Firebase Auth with email `admin@scenthaus.com`
- Or change `ADMIN_EMAIL` in `js/auth.js` and `js/firebase-config.js`

### 3. Firestore Collections

#### `inventory` (products)
| Field       | Type      | Notes                          |
|-------------|-----------|--------------------------------|
| title       | string    | Product name                   |
| category    | string    | For Her / For Him / Unisex / Gift Set |
| price       | number    | Price in ₹                     |
| quantity    | number    | Stock count                    |
| description | string    | Fragrance notes, size          |
| imageUrl    | string    | Direct image URL               |
| status      | string    | `active` or `deleted`          |
| createdAt   | timestamp | serverTimestamp()              |

#### `customers` (auto-created on register)
| Field     | Type   |
|-----------|--------|
| name      | string |
| email     | string |
| mobile    | string |
| createdAt | string |

#### `orders` (auto-created on checkout)
| Field         | Type      |
|---------------|-----------|
| customerId    | string    |
| customerEmail | string    |
| items         | array     |
| totalAmount   | number    |
| paymentMethod | string    |
| transactionId | string    |
| status        | string    |
| billText      | string    |
| createdAt     | timestamp |

### 4. Firestore Security Rules
Paste into Firestore → Rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Anyone can read active inventory
    match /inventory/{id} {
      allow read: if resource.data.status == 'active';
      allow write: if request.auth != null &&
                   request.auth.token.email == 'admin@scenthaus.com';
    }

    // Customers can read/write their own data
    match /customers/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }

    // Orders: customers see only theirs; admin sees all
    match /orders/{id} {
      allow create: if request.auth != null;
      allow read: if request.auth != null &&
                  (resource.data.customerId == request.auth.uid ||
                   request.auth.token.email == 'admin@scenthaus.com');
      allow update: if request.auth != null;
    }
  }
}
```

### 5. Deploy
```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # select your project
firebase deploy
```

Or open `index.html` via a local HTTP server:
```bash
npx serve .
```

---

## Features

| Feature                  | Where            |
|--------------------------|------------------|
| Login / Register / Logout | login.html       |
| Product catalog + images  | index.html       |
| Search by name/category   | index.html       |
| Filter by category        | index.html       |
| Add to cart + qty control | index.html       |
| Checkout + payment        | index.html       |
| Bill generation           | index.html       |
| Order history             | index.html       |
| Add / Edit products       | admin.html       |
| Soft-delete (hidden from users but preserved) | admin.html |
| Restore deleted products  | admin.html       |
| View all orders + bills   | admin.html       |

## Key Design Decisions

- **Soft delete**: Admin "removing" a product sets `status = 'deleted'`. Customers only see `status == 'active'`. Existing orders are never broken.
- **Payment blackbox**: `js/payment.js` simulates a gateway. Swap the internals for Razorpay/Stripe without touching any other file.
- **Bill stored in Firestore**: Every order document gets a `billText` field (pre-formatted receipt). Both customer history and admin orders can display it.
- **No localStorage for auth**: Firebase Auth handles sessions natively via `onAuthStateChanged`.
- **Axios note**: The project uses Firebase SDK directly (which uses its own XHR internally). If you need Axios for custom REST calls (e.g., Cloud Functions), add it via CDN and call from `payment.js`.
