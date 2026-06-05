import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
const firebaseConfig = {
    apiKey: "AIzaSyAMa5I5lOstzZEwTd6CEtqrdP0laWzssoE",
    authDomain: "ai-startup-validator-40f36.firebaseapp.com",
    projectId: "ai-startup-validator-40f36",
    storageBucket: "ai-startup-validator-40f36.firebasestorage.app",
    messagingSenderId: "96788240793",
    appId: "1:96788240793:web:f46211a22d743f94d89b08",
    measurementId: "G-4JH2JW2K8T"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);