import { initializeApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Primary Firebase app (project & hosting: nova-encuesta)
const app = initializeApp(firebaseConfig);
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;
export const db = getFirestore(app);

// Secondary Firebase app (external Firestore source for survey definitions: novamenuonline)
const surveysFirebaseConfig = {
  apiKey: 'AIzaSyBZ61zOqYwrut89FuAsytlmo2t8XjI5Em8',
  authDomain: 'novamenuonline.firebaseapp.com',
  projectId: 'novamenuonline',
  storageBucket: 'novamenuonline.firebasestorage.app',
  messagingSenderId: '645824935246',
  appId: '1:645824935246:web:4f2686e52dad3a79ab9a1f',
  measurementId: 'G-4KPTQVWPHV',
};

const surveysApp = initializeApp(surveysFirebaseConfig, 'novamenuonline');
export const surveysDb = getFirestore(surveysApp);
