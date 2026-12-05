import { ExternalLink, Eye, EyeOff, Lock } from 'lucide-react';
import { FormEvent, useState } from 'react';
import firebaseConfig from '../../../firebase-applet-config.json';
import { BrandMark } from '../../components/brand/BrandMark';
import { NodoFigure } from '../../components/brand/NodoFigure';
import { mapFirebaseAuthError, useAuth } from '../../context/AuthContext';

type AuthMode = 'login' | 'register' | 'reset';

const FIREBASE_PROVIDERS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;
const FIREBASE_DOMAINS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

export function AuthView() {
  const {
    signInWithEmail,
    signInWithGoogle,
    registerWithEmail,
    requestPasswordReset,
  } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [needsEmailSetup, setNeedsEmailSetup] = useState(false);
  const [needsDomainSetup, setNeedsDomainSetup] = useState(false);
  const [notice, setNotice] = useState('');

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setNeedsEmailSetup(false);
    setNeedsDomainSetup(false);
    setNotice('');
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setNeedsEmailSetup(false);
    setNeedsDomainSetup(false);
    setNotice('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      setNeedsDomainSetup(code === 'auth/unauthorized-domain');
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNeedsEmailSetup(false);
    setNotice('');

    if (!email.trim()) {
      setError('Introduce un correo electrónico válido.');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await requestPasswordReset(email);
        setNotice(
          'Si existe una cuenta asociada, recibirás un enlace para restablecer tu contraseña.'
        );
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code: unknown }).code)
            : '';
        setNeedsEmailSetup(code === 'auth/operation-not-allowed');
        setError(mapFirebaseAuthError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe contener al menos 6 caracteres.');
      return;
    }

    if (mode === 'register') {
      if (!displayName.trim()) {
        setError('Indica un nombre o identificador para tu espacio personal.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Las contraseñas no coinciden.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else {
        await registerWithEmail(displayName, email, password);
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      setNeedsEmailSetup(code === 'auth/operation-not-allowed');
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F2F0E9] flex flex-col justify-between">
      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 border border-[#F2F0E9]/15 bg-[#111111]">
          {/* Columna editorial izquierda: Identidad REGISTRO CERO + NODO */}
          <div className="lg:col-span-5 p-8 sm:p-10 border-b lg:border-b-0 lg:border-r border-[#F2F0E9]/10 bg-[#0D0D0D] flex flex-col justify-between gap-8">
            <div>
              <BrandMark variant="wordmark" className="h-11 w-auto max-w-full" />
              <p className="mt-6 font-mono text-[11px] text-[#777777] tracking-[0.12em]">
                ARCHIVO PRIVADO · ACCESO PROTEGIDO
              </p>
              <h1 className="mt-3 font-sans text-xl sm:text-2xl font-semibold text-[#F2F0E9] leading-snug text-balance">
                Dejar de perseguir. Empezar a observar.
              </h1>
              <p className="mt-3 text-xs text-[#777777] leading-relaxed">
                Cada sesión protege tus entradas personales, proyectos y avances bajo
                autenticación por usuario y reglas aisladas en Cloud Firestore.
              </p>
            </div>

            <div className="pt-6 border-t border-[#F2F0E9]/10 flex items-center justify-between gap-4">
              <NodoFigure variant="observing" size="md" />
              <div className="text-right font-mono text-[11px] text-[#777777] space-y-1">
                <p className="text-[#F2F0E9]">NODO · 00</p>
                <p>ESPACIO PERSONAL</p>
                <p className="text-[#F5C400]">ACCESO PRIVADO</p>
              </div>
            </div>
          </div>

          {/* Columna derecha: Formulario de acceso / registro */}
          <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
            {mode !== 'reset' ? (
              <div
                role="tablist"
                aria-label="Modo de acceso"
                className="grid grid-cols-2 p-1 bg-[#0A0A0A] border border-[#F2F0E9]/10 mb-7"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`py-2.5 text-xs font-mono transition-colors ${
                    mode === 'login'
                      ? 'bg-[#181818] text-[#F5C400] border border-[#F5C400]/30 font-bold'
                      : 'text-[#777777] hover:text-[#F2F0E9]'
                  }`}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                  className={`py-2.5 text-xs font-mono transition-colors ${
                    mode === 'register'
                      ? 'bg-[#181818] text-[#F5C400] border border-[#F5C400]/30 font-bold'
                      : 'text-[#777777] hover:text-[#F2F0E9]'
                  }`}
                >
                  Crear cuenta
                </button>
              </div>
            ) : (
              <div className="mb-6 pb-4 border-b border-[#F2F0E9]/10 flex items-center justify-between">
                <span className="font-mono text-xs text-[#F5C400]">
                  RECUPERAR ACCESO
                </span>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-mono text-xs text-[#777777] hover:text-[#F2F0E9]"
                >
                  ← Volver
                </button>
              </div>
            )}

            <div className="mb-6">
              <h2 className="font-sans text-lg font-semibold text-[#F2F0E9]">
                {mode === 'login'
                  ? 'Entrar en tu archivo'
                  : mode === 'register'
                    ? 'Registrar nuevo observador'
                    : 'Restablecer contraseña'}
              </h2>
              <p className="mt-1 text-xs text-[#777777]">
                {mode === 'login'
                  ? 'Accede con Google o con tus credenciales de correo y contraseña.'
                  : mode === 'register'
                    ? 'Crea una cuenta privada para sincronizar tus registros en la nube.'
                    : 'Te enviaremos un enlace de recuperación a tu correo registrado.'}
              </p>
            </div>

            {mode !== 'reset' && (
              <div className="mb-5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleSignIn}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 min-h-[46px] border border-[#F2F0E9]/20 bg-[#0A0A0A] text-xs font-semibold text-[#F2F0E9] hover:border-[#F5C400] hover:text-[#F5C400] disabled:opacity-50 transition-colors"
                >
                  <span className="font-mono text-[#F5C400] font-bold">G</span>
                  <span>Continuar con Google</span>
                </button>

                <div className="mt-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-[#F2F0E9]/10" />
                  <span className="font-mono text-[10px] text-[#777777]">
                    O CON CORREO Y CONTRASEÑA
                  </span>
                  <div className="h-px flex-1 bg-[#F2F0E9]/10" />
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block font-mono text-[11px] text-[#777777] mb-1.5"
                  >
                    NOMBRE O ALIAS
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ej. Observador 01"
                    className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3.5 py-2.5 min-h-[44px] text-sm text-[#F2F0E9] placeholder:text-[#777777]/60 focus:outline-none focus:border-[#F5C400]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block font-mono text-[11px] text-[#777777] mb-1.5"
                >
                  CORREO ELECTRÓNICO
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  maxLength={160}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@dominio.com"
                  className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3.5 py-2.5 min-h-[44px] text-sm text-[#F2F0E9] placeholder:text-[#777777]/60 focus:outline-none focus:border-[#F5C400]"
                />
              </div>

              {mode !== 'reset' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="auth-password"
                      className="block font-mono text-[11px] text-[#777777]"
                    >
                      CONTRASEÑA
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="font-mono text-[11px] text-[#777777] hover:text-[#F5C400] transition-colors"
                      >
                        ¿Olvidaste tu contraseña?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        mode === 'login' ? 'current-password' : 'new-password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3.5 py-2.5 pr-11 min-h-[44px] text-sm text-[#F2F0E9] placeholder:text-[#777777]/60 focus:outline-none focus:border-[#F5C400]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? 'Ocultar contraseña'
                          : 'Mostrar contraseña'
                      }
                      className="absolute right-0 top-0 h-full w-11 inline-flex items-center justify-center text-[#777777] hover:text-[#F2F0E9]"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-confirm"
                    className="block font-mono text-[11px] text-[#777777] mb-1.5"
                  >
                    CONFIRMAR CONTRASEÑA
                  </label>
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repite la contraseña"
                    className="w-full bg-[#0A0A0A] border border-[#F2F0E9]/15 px-3.5 py-2.5 min-h-[44px] text-sm text-[#F2F0E9] placeholder:text-[#777777]/60 focus:outline-none focus:border-[#F5C400]"
                  />
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="p-3 border border-[#F5C400]/40 bg-[#1A1608] text-xs font-mono text-[#F5C400] leading-relaxed space-y-2"
                >
                  <p>{error}</p>
                  {needsEmailSetup && (
                    <a
                      href={FIREBASE_PROVIDERS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#F2F0E9] underline hover:text-[#F5C400]"
                    >
                      <span>Abrir proveedores de Firebase Console</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {needsDomainSetup && (
                    <div className="space-y-1.5 text-[#F2F0E9]">
                      <p>
                        Añade el dominio{' '}
                        <span className="text-[#F5C400]">
                          {typeof window !== 'undefined'
                            ? window.location.hostname
                            : ''}
                        </span>{' '}
                        en Authorized domains:
                      </p>
                      <a
                        href={FIREBASE_DOMAINS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 underline hover:text-[#F5C400]"
                      >
                        <span>Abrir Authorized domains en Firebase Console</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="p-3 border border-[#F2F0E9]/25 bg-[#0A0A0A] text-xs font-mono text-[#F2F0E9] leading-relaxed"
                >
                  {notice}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] bg-[#F5C400] text-[#0A0A0A] text-xs font-semibold tracking-wide hover:bg-[#F2F0E9] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                <span>
                  {submitting
                    ? 'Verificando...'
                    : mode === 'login'
                      ? 'Acceder al sistema'
                      : mode === 'register'
                        ? 'Crear cuenta privada'
                        : 'Enviar enlace de recuperación'}
                </span>
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
