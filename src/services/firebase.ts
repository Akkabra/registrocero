import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export interface BackendConnectionState {
  phase: number;
  projectId: string;
  firestoreDatabaseId: string;
  authConfigured: boolean;
  firestoreConfigured: boolean;
  storageConfigured: boolean;
  capacitorReady: boolean;
}

export const BACKEND_STATE: BackendConnectionState = {
  phase: 2,
  projectId: firebaseConfig.projectId,
  firestoreDatabaseId: firebaseConfig.firestoreDatabaseId,
  authConfigured: true,
  firestoreConfigured: true,
  storageConfigured: false,
  capacitorReady: false,
};

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
