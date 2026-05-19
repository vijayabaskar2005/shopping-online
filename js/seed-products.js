/**
 * seed-products.js
 * Run this ONCE from admin panel or paste into browser console while logged in as admin.
 * It adds 12 sample perfume products to your Firestore "inventory" collection.
 */

import { db } from './firebase-config.js';
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js";

const products = [
  {
    title: "Rose Noir EDP",
    category: "For Her",
    price: 3499,
    quantity: 30,
    description: "An intoxicating blend of Bulgarian rose, black oud, and sandalwood. Rich, mysterious, and endlessly feminine. 50ml Eau de Parfum.",
    imageUrl: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=400&q=80",
    status: "active"
  },
  {
    title: "Oud Royale EDP",
    category: "For Him",
    price: 4999,
    quantity: 20,
    description: "A commanding oud-forward fragrance with notes of amber, leather, and smoked wood. Bold, luxurious, and unforgettable. 75ml Eau de Parfum.",
    imageUrl: "https://images.unsplash.com/photo-1615634260167-c8cdede054de?w=400&q=80",
    status: "active"
  },
  {
    title: "White Jasmine EDT",
    category: "For Her",
    price: 1999,
    quantity: 50,
    description: "A fresh, airy jasmine soliflore lifted by bergamot and soft musks. Perfect for daytime wear. 100ml Eau de Toilette.",
    imageUrl: "https://images.unsplash.com/photo-1541643600914-78b084683702?w=400&q=80",
    status: "active"
  },
  {
    title: "Citrus Grove EDT",
    category: "Unisex",
    price: 2299,
    quantity: 40,
    description: "A sparkling burst of Sicilian lemon, grapefruit, and neroli dried down with vetiver and cedarwood. Effortlessly fresh. 100ml.",
    imageUrl: "https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=400&q=80",
    status: "active"
  },
  {
    title: "Amber Dusk EDP",
    category: "Unisex",
    price: 3999,
    quantity: 25,
    description: "Warm amber resin meets vanilla orchid and aged patchouli. A cozy, skin-close scent that lingers beautifully. 50ml Eau de Parfum.",
    imageUrl: "https://images.unsplash.com/photo-1619994121345-b61cd610c5a6?w=400&q=80",
    status: "active"
  },
  {
    title: "Midnight Noir EDP",
    category: "For Him",
    price: 2799,
    quantity: 35,
    description: "Dark spices, iris root, and vetiver create an assured, sophisticated masculine scent. Built for evenings. 75ml Eau de Parfum.",
    imageUrl: "https://images.unsplash.com/photo-1563170351-be82bc888aa4?w=400&q=80",
    status: "active"
  },
  {
    title: "Peony Blush EDP",
    category: "For Her",
    price: 2499,
    quantity: 45,
    description: "A bouquet of fresh peony, pink pepper, and raspberry over a soft musk base. Light, romantic, and utterly charming. 50ml.",
    imageUrl: "https://images.unsplash.com/photo-1547887538-047f18b5cfcf?w=400&q=80",
    status: "active"
  },
  {
    title: "Cedar & Smoke EDP",
    category: "For Him",
    price: 3299,
    quantity: 18,
    description: "Virginia cedar, smoked birch, and black pepper with a whisper of sweet tobacco. Raw and elemental. 75ml Eau de Parfum.",
    imageUrl: "https://images.unsplash.com/photo-1590156562745-5d4b1f08a673?w=400&q=80",
    status: "active"
  },
  {
    title: "Velvet Sandalwood EDP",
    category: "Unisex",
    price: 4499,
    quantity: 15,
    description: "Creamy Mysore sandalwood layered with coconut milk, iris, and light benzoin. Sensual and meditative. 50ml Eau de Parfum.",
    imageUrl: "https://images.unsplash.com/photo-1575657359693-35f7ef72e2e5?w=400&q=80",
    status: "active"
  },
  {
    title: "Aqua Marine EDT",
    category: "For Him",
    price: 1799,
    quantity: 60,
    description: "An oceanic freshie with sea salt, aquatic accords, and driftwood. Clean, breezy, and all-day wearable. 100ml Eau de Toilette.",
    imageUrl: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=400&q=80",
    status: "active"
  },
  {
    title: "Signature Gift Set",
    category: "Gift Set",
    price: 5999,
    quantity: 10,
    description: "Four of our bestsellers in 15ml travel sizes — Rose Noir, Oud Royale, Citrus Grove & Amber Dusk — beautifully boxed. Perfect gift.",
    imageUrl: "https://images.unsplash.com/photo-1512572525676-f9b59951929e?w=400&q=80",
    status: "active"
  },
  {
    title: "Oud & Roses Discovery Set",
    category: "Gift Set",
    price: 3799,
    quantity: 12,
    description: "A curated trio of our oriental rose and oud blends in 10ml flacons. Ideal for the fragrance curious. Includes velvet pouch.",
    imageUrl: "https://images.unsplash.com/photo-1600612253971-2c55cac02a50?w=400&q=80",
    status: "active"
  }
];

export async function seedProducts() {
  let count = 0;
  for (const product of products) {
    await addDoc(collection(db, "inventory"), {
      ...product,
      createdAt: serverTimestamp()
    });
    count++;
    console.log(`✅ Added: ${product.title}`);
  }
  console.log(`\n🎉 Done! ${count} products added to Firestore.`);
  return count;
}
