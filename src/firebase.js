import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore"; // Kita butuh ini untuk Database

const firebaseConfig = {
  apiKey: "AIzaSyD76DYTuybp3Zn5jfRBBIZxY84RSNvVw1Y",
  authDomain: "sistem-laporan-bama.firebaseapp.com",
  projectId: "sistem-laporan-bama",
  storageBucket: "sistem-laporan-bama.firebasestorage.app",
  messagingSenderId: "914550724927",
  appId: "1:914550724927:web:cbba27b2cbc91737f79b8a",
  measurementId: "G-277R42WCGS"
};

const app = initializeApp(firebaseConfig);

// Ini yang paling penting untuk aplikasi keuangan Anda:
export const db = getFirestore(app);