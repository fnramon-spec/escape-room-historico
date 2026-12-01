import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAc2NgsKliHnO99KNzJH9EiyWly6Jxfp8g",
  authDomain: "escape-room-historico.firebaseapp.com",
  databaseURL: "https://escape-room-historico-default-rtdb.firebaseio.com",
  projectId: "escape-room-historico",
  storageBucket: "escape-room-historico.firebasestorage.app",
  messagingSenderId: "1042996387422",
  appId: "1:1042996387422:web:4068bc5abd798d08111ecf"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);

// Cada dispositivo recebe uma identidade anônima do Firebase.
// A identidade não substitui as regras de autorização do banco.
export const authReady = signInAnonymously(auth);
