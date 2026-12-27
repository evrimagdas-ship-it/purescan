import {initializeApp, getApps, getApp} from 'firebase/app';
import {getAuth} from 'firebase/auth';
import {getFirestore} from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyDPgEle7OuhgzZWEScK5zIzrMvvuTUcH0w',
  authDomain: 'purescan-e8f5b.firebaseapp.com',
  projectId: 'purescan-e8f5b',
  storageBucket: 'purescan-e8f5b.firebasestorage.app',
  messagingSenderId: '1005172223259',
  appId: '1:1005172223259:web:179ada68dcd0c30ab6f7be',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !firebaseConfig.apiKey.startsWith('YOUR_') &&
    !firebaseConfig.projectId.startsWith('YOUR_'),
);

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);