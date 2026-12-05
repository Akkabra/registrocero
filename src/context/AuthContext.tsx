import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { auth } from '../services/firebase';
import {
  UserProfileRecord,
  userWorkspaceService,
} from '../services/userWorkspace.service';

interface AuthContextValue {
  user: User | null;
  profile: UserProfileRecord | null;
  authReady: boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  registerWithEmail: (
    displayName: string,
    email: string,
    password: string
  ) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'El formato del correo electrónico no es válido.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Correo o contraseña incorrectos.';
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta registrada con ese correo electrónico.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos fallidos. Espera unos minutos antes de reintentar.';
    case 'auth/operation-not-allowed':
      return 'El proveedor Correo/Contraseña aún no está habilitado en Firebase Console (Authentication → Sign-in method → Email/Password).';
    case 'auth/unauthorized-domain':
      return 'Este dominio aún no está autorizado en Firebase Console (Authentication → Settings → Authorized domains).';
    case 'auth/popup-closed-by-user':
      return 'Se cerró la ventana de acceso antes de completar la autenticación.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana emergente de Google. Permite ventanas emergentes e inténtalo de nuevo.';
    case 'auth/network-request-failed':
      return 'Sin conexión de red al intentar autenticar con Firebase.';
    default:
      return error instanceof Error
        ? error.message
        : 'No se pudo completar la operación de autenticación.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const ensured = await userWorkspaceService.ensureUserProfile(
            firebaseUser.uid,
            firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Observador',
            firebaseUser.email || ''
          );
          setProfile(ensured);
        } catch (err) {
          console.error('Error syncing private user profile:', err);
          setProfile({
            uid: firebaseUser.uid,
            displayName:
              firebaseUser.displayName ||
              firebaseUser.email?.split('@')[0] ||
              'Observador',
            email: firebaseUser.email || '',
          });
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }, []);

  const registerWithEmail = useCallback(
    async (displayName: string, email: string, password: string) => {
      const cleanName = displayName.trim();
      const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      if (cleanName) {
        await updateProfile(credential.user, { displayName: cleanName });
      }
      const ensured = await userWorkspaceService.ensureUserProfile(
        credential.user.uid,
        cleanName || email.trim().split('@')[0] || 'Observador',
        credential.user.email || email.trim()
      );
      setProfile(ensured);
      // Envío discreto de verificación de correo sin bloquear el acceso inicial
      try {
        await sendEmailVerification(credential.user);
      } catch {
        // Silencioso si el dominio o cuota de correo no está disponible
      }
    },
    []
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const updateDisplayName = useCallback(async (displayName: string) => {
    if (!auth.currentUser) return;
    const savedName = await userWorkspaceService.updateUserDisplayName(
      auth.currentUser.uid,
      displayName,
      auth.currentUser.email || ''
    );
    try {
      await updateProfile(auth.currentUser, { displayName: savedName });
    } catch {
      // No bloquear si updateProfile falla con red limitada
    }
    setProfile((prev) =>
      prev
        ? { ...prev, displayName: savedName }
        : {
            uid: auth.currentUser!.uid,
            displayName: savedName,
            email: auth.currentUser!.email || '',
          }
    );
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        signInWithEmail,
        signInWithGoogle,
        registerWithEmail,
        requestPasswordReset,
        updateDisplayName,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider.');
  }
  return ctx;
}
