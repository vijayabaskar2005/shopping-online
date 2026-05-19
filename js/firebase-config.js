import { initializeApp } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js";

// ⚠️ Replace with your Firebase project config
const firebaseConfig = {
  apiKey: "AIzaSyDixCe6kgYGpqjNfWRPY8hK2burzyAhsjc",
  authDomain: "ecommerce-app-4628e.firebaseapp.com",
  projectId: "ecommerce-app-4628e",
  storageBucket: "ecommerce-app-4628e.firebasestorage.app",
  messagingSenderId: "1012275284041",
  appId: "1:1012275284041:web:fcb383f25b81a5159cd798"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
