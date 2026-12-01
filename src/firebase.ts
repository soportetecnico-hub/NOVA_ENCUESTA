import { initializeApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

// Primary Firebase app (project & hosting: nova-encuesta)
const app = initializeApp(firebaseConfig);
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;
export const db = getFirestore(app);
export const auth = getAuth(app);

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

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    console.error('Firestore connection test failed:', error);
    return false;
  }
}
