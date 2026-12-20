import { initializeApp, getApps, getApp } from 'firebase/app';

import {
  getAuth,
  GoogleAuthProvider,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyDoGPfkmdZQUrcdzbVBFMGe6q04XYxbIw8",
  authDomain: "sunspot-9f60b.firebaseapp.com",
  projectId: "sunspot-9f60b",
  storageBucket: "sunspot-9f60b.firebasestorage.app",
  messagingSenderId: "135560482901",
  appId: "1:135560482901:web:1ff128125020966f04c4dc",
  measurementId: "G-TMW0V4E09M"
};

const app = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export default app;
