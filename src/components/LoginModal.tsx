import React from 'react';
import { Eye, EyeOff, Lock, LogIn, Mail, UserPlus, X } from 'lucide-react';
import { GlifoESLogo } from './GlifoESLogo';
import { CaptchaField } from './CaptchaField';
import { useAuthForm } from '../hooks/useAuthForm';

interface LoginModalProps {
  onLoginSuccess: (email: string, remember: boolean) => void;
  onContinueGuest: () => void;
  onClose: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  onLoginSuccess,
  onContinueGuest,
  onClose,
}) => {
  const [showPassword, setShowPassword] = React.useState(false);
  const [keepSignedIn, setKeepSignedIn] = React.useState(true);

  const auth = useAuthForm((email) => onLoginSuccess(email, keepSignedIn));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F17]/85 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-[#1E293B] bg-[#131A26] p-7 shadow-2xl shadow-black/60 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ventana de acceso"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-white transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Official isotipo */}
        <div className="flex flex-col items-center text-center">
          <GlifoESLogo showWordmark={false} size="lg" />
          <h2 className="mt-4 text-xl font-bold tracking-tight text-[#F8FAFC]">
            {auth.mode === 'login' ? 'Acceder a GlifoES' : 'Crear cuenta nueva'}
          </h2>
          <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#94A3B8]">
            {auth.mode === 'login'
              ? 'Inicia sesión para guardar tus fuentes localizadas y gestionar proyectos tipográficos.'
              : 'Crea tu cuenta para guardar proyectos tipográficos en la nube.'}
          </p>
        </div>

        {/* Tabs: Iniciar sesión | Crear cuenta */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg border border-[#1E293B] bg-[#0B0F17] p-1">
          <button
            type="button"
            onClick={() => auth.switchMode('login')}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
              auth.mode === 'login'
                ? 'bg-[#1C2436] text-[#F8FAFC]'
                : 'text-[#94A3B8] hover:text-slate-200'
            }`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => auth.switchMode('register')}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
              auth.mode === 'register'
                ? 'bg-[#1C2436] text-[#F8FAFC]'
                : 'text-[#94A3B8] hover:text-slate-200'
            }`}
          >
            Crear cuenta nueva
          </button>
        </div>

        {!auth.firebaseReady && (
          <p className="mt-4 rounded-lg border border-amber-500/40 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-200">
            Firebase Auth no está configurado (valores placeholder en
            <span className="font-mono"> src/config/integrations.ts</span>). Puedes continuar en
            modo invitado mientras tanto.
          </p>
        )}

        <form onSubmit={auth.submit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="modal-login-email"
              className="block text-xs font-medium text-[#94A3B8] mb-1.5"
            >
              Correo electrónico
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="modal-login-email"
                type="email"
                value={auth.email}
                onChange={(e) => auth.setEmail(e.target.value)}
                placeholder="usuario@correo.com"
                autoComplete="email"
                className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] py-2.5 pl-9 pr-3 text-sm text-[#F8FAFC] placeholder-slate-500 focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="modal-login-password"
                className="text-xs font-medium text-[#94A3B8]"
              >
                Contraseña
              </label>
              {auth.mode === 'login' && (
                <button
                  type="button"
                  onClick={auth.requestReset}
                  className="text-xs font-medium text-[#3B82F6] hover:text-blue-400 transition-colors"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="modal-login-password"
                type={showPassword ? 'text' : 'password'}
                value={auth.password}
                onChange={(e) => auth.setPassword(e.target.value)}
                placeholder="••••••••••••"
                autoComplete={auth.mode === 'login' ? 'current-password' : 'new-password'}
                className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] py-2.5 pl-9 pr-10 text-sm text-[#F8FAFC] placeholder-slate-500 focus:border-[#3B82F6] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {auth.mode === 'register' && (
            <div>
              <label
                htmlFor="modal-login-confirm"
                className="block text-xs font-medium text-[#94A3B8] mb-1.5"
              >
                Repite la contraseña
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="modal-login-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={auth.confirmPassword}
                  onChange={(e) => auth.setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] py-2.5 pl-9 pr-3 text-sm text-[#F8FAFC] placeholder-slate-500 focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            </div>
          )}

          <CaptchaField
            challenge={auth.challenge}
            value={auth.captchaAnswer}
            onValueChange={auth.setCaptchaAnswer}
            onRefresh={auth.refreshCaptcha}
            honeypotValue={auth.honeypot}
            onHoneypotChange={auth.setHoneypot}
            idPrefix="modal-login"
          />

          {auth.mode === 'login' && (
            <label className="flex items-center gap-2.5 text-xs text-[#94A3B8] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={keepSignedIn}
                onChange={(e) => setKeepSignedIn(e.target.checked)}
                className="h-4 w-4 rounded border-slate-700 bg-[#0B0F17] accent-[#2563EB]"
              />
              <span>Mantener sesión iniciada</span>
            </label>
          )}

          {auth.error && <p className="text-xs text-red-400">{auth.error}</p>}
          {auth.notice && <p className="text-xs text-emerald-400">{auth.notice}</p>}

          <div className="space-y-2.5 pt-1">
            <button
              type="submit"
              disabled={auth.busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] py-2.5 text-sm font-semibold text-white hover:bg-[#3B82F6] transition-colors disabled:opacity-50"
            >
              {auth.mode === 'login' ? (
                <>
                  <LogIn className="h-4 w-4" />
                  {auth.busy ? 'Accediendo...' : 'Acceder al estudio'}
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  {auth.busy ? 'Creando cuenta...' : 'Crear mi cuenta'}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onContinueGuest}
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] py-2.5 text-sm font-medium text-slate-200 hover:border-slate-600 hover:bg-slate-800/70 transition-colors"
            >
              Continuar en modo invitado
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
