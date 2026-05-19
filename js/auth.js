import { auth, db } from './firebase-config.js';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js";

export const ADMIN_EMAIL = "admin@vikram.com";

// Expose globally for inline onclick handlers
window.authLogout = async function () {
  await signOut(auth);
  window.location.href = "login.html";
};

export function requireAuth(callback) {
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = "login.html";
    } else {
      callback(user);
    }
  });
}

export function requireAdmin(callback) {
  onAuthStateChanged(auth, (user) => {
    if (!user || user.email !== ADMIN_EMAIL) {
      window.location.href = "login.html";
    } else {
      callback(user);
    }
  });
}

// ---- Login page logic ----
if (document.getElementById('btn-login')) {
  document.getElementById('go-to-register').addEventListener('click', () => {
    document.getElementById('login-box').style.display = 'none';
    document.getElementById('register-box').style.display = 'block';
  });
  document.getElementById('go-to-login').addEventListener('click', () => {
    document.getElementById('register-box').style.display = 'none';
    document.getElementById('login-box').style.display = 'block';
  });

  document.getElementById('btn-login').addEventListener('click', async () => {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-pass').value;
    const errEl = document.getElementById('login-error');
    errEl.textContent = '';
    try {
      await signInWithEmailAndPassword(auth, email, password);
      window.location.href = (email === ADMIN_EMAIL) ? "admin.html" : "index.html";
    } catch (err) {
      errEl.textContent = "Login failed: " + err.message;
    }
  });

  document.getElementById('btn-register').addEventListener('click', async () => {
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const mobile = document.getElementById('reg-mobile').value.trim();
    const password = document.getElementById('reg-pass').value;
    const errEl = document.getElementById('register-error');
    errEl.textContent = '';
    if (!name || !email || !password) { errEl.textContent = "Please fill all fields."; return; }
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, "users", cred.user.uid), {
        name, email, mobile, createdAt: new Date().toISOString()
      });
      window.location.href = "index.html";
    } catch (err) {
      errEl.textContent = err.message;
    }
  });

  document.getElementById('btn-forgot').addEventListener('click', async () => {
    const email = document.getElementById('login-email').value.trim();
    if (!email) { alert("Enter your email first."); return; }
    await sendPasswordResetEmail(auth, email);
    alert("Password reset link sent!");
  });
}
