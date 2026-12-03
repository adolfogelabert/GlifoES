import { useCallback, useState, type FormEvent } from 'react';
import { generateCaptcha, isCaptchaCorrect, type CaptchaChallenge } from '../lib/captcha';
import { IntegrationNotConfiguredError, sendPasswordReset, signIn, signUp } from '../lib/firebase';
import { isFirebaseConfigured } from '../config/integrations';

export type AuthMode = 'login' | 'register';

export interface AuthFormState {
  mode: AuthMode;
  email: string;
  password: string;
  confirmPassword: string;
  challenge: CaptchaChallenge;
  captchaAnswer: string;
  honeypot: string;
  error: string;
  notice: string;
  busy: boolean;
  firebaseReady: boolean;
  setEmail: (v: string) => void;
  setPassword: (v: string) => void;
  setConfirmPassword: (v: string) => void;
  setCaptchaAnswer: (v: string) => void;
  setHoneypot: (v: string) => void;
  switchMode: (mode: AuthMode) => void;
  refreshCaptcha: () => void;
  submit: (e: FormEvent) => Promise<void>;
  requestReset: () => Promise<void>;
}

/**
 * Lógica compartida de los formularios de acceso (Landing y Modal):
 * validación, captcha anti-bots + honeypot y llamadas a Firebase Auth
 * (iniciar sesión / crear cuenta / recuperar contraseña).
 */
export function useAuthForm(onSuccess: (email: string) => void): AuthFormState {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [challenge, setChallenge] = useState<CaptchaChallenge>(() => generateCaptcha());
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const refreshCaptcha = useCallback(() => {
    setChallenge(generateCaptcha());
    setCaptchaAnswer('');
  }, []);

  const switchMode = useCallback(
    (next: AuthMode) => {
      setMode(next);
      setError('');
      setNotice('');
      refreshCaptcha();
    },
    [refreshCaptcha]
  );

  const guardAgainstBots = useCallback((): boolean => {
    if (honeypot.trim() !== '') {
      // Honeypot rellenado: muy probablemente un bot. Se bloquea el envío.
      setError('No se pudo enviar el formulario. Inténtalo de nuevo.');
      refreshCaptcha();
      return false;
    }
    return true;
  }, [honeypot, refreshCaptcha]);

  const submit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      setError('');
      setNotice('');
      if (!guardAgainstBots()) return;

      const trimmedEmail = email.trim();
      if (!trimmedEmail || !trimmedEmail.includes('@')) {
        setError('Introduce un correo electrónico válido.');
        return;
      }
      if (password.length < 6) {
        setError('La contraseña debe tener al menos 6 caracteres.');
        return;
      }
      if (mode === 'register' && password !== confirmPassword) {
        setError('Las contraseñas no coinciden.');
        return;
      }
      if (!isCaptchaCorrect(challenge, captchaAnswer)) {
        setError('La respuesta de verificación es incorrecta.');
        refreshCaptcha();
        return;
      }

      setBusy(true);
      try {
        if (mode === 'login') {
          await signIn(trimmedEmail, password);
        } else {
          await signUp(trimmedEmail, password);
        }
        refreshCaptcha();
        onSuccess(trimmedEmail);
      } catch (err) {
        const msg =
          err instanceof IntegrationNotConfiguredError
            ? 'La autenticación con Firebase aún no está configurada. Edita src/config/integrations.ts. El acceso al editor requiere iniciar sesión.'
            : err instanceof Error
              ? err.message
              : 'No se pudo completar la operación.';
        setError(msg);
        refreshCaptcha();
      } finally {
        setBusy(false);
      }
    },
    [guardAgainstBots, email, password, confirmPassword, mode, challenge, captchaAnswer, refreshCaptcha, onSuccess]
  );

  const requestReset = useCallback(async () => {
    setError('');
    setNotice('');
    if (!guardAgainstBots()) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Introduce tu correo electrónico para recuperar la contraseña.');
      return;
    }
    if (!isCaptchaCorrect(challenge, captchaAnswer)) {
      setError('La respuesta de verificación es incorrecta.');
      refreshCaptcha();
      return;
    }

    setBusy(true);
    try {
      await sendPasswordReset(trimmedEmail);
      setNotice(`Si existe una cuenta para ${trimmedEmail}, enviaremos un enlace de recuperación.`);
      refreshCaptcha();
    } catch (err) {
      const msg =
        err instanceof IntegrationNotConfiguredError
          ? 'La recuperación de contraseña requiere Firebase configurado. Edita src/config/integrations.ts.'
          : err instanceof Error
            ? err.message
            : 'No se pudo enviar el enlace de recuperación.';
      setError(msg);
      refreshCaptcha();
    } finally {
      setBusy(false);
    }
  }, [guardAgainstBots, email, challenge, captchaAnswer, refreshCaptcha]);

  return {
    mode,
    email,
    password,
    confirmPassword,
    challenge,
    captchaAnswer,
    honeypot,
    error,
    notice,
    busy,
    firebaseReady: isFirebaseConfigured(),
    setEmail,
    setPassword,
    setConfirmPassword,
    setCaptchaAnswer,
    setHoneypot,
    switchMode,
    refreshCaptcha,
    submit,
    requestReset,
  };
}
