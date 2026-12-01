import React, { useState } from 'react';
import { Eye, EyeOff, Lock, LogIn, Mail, X } from 'lucide-react';
import { GlifoESLogo } from './GlifoESLogo';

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
  const [email, setEmail] = useState('tipografia@estudio.es');
  const [password, setPassword] = useState('••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [error, setError] = useState('');
  const [resetNotice, setResetNotice] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Introduce un correo electrónico válido.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Introduce una contraseña de al menos 4 caracteres.');
      return;
    }
    setError('');
    onLoginSuccess(trimmed, keepSignedIn);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F17]/85 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-[#1E293B] bg-[#131A26] p-7 shadow-2xl shadow-black/60"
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
            Acceder a GlifoES
          </h2>
          <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#94A3B8]">
            Inicia sesión para guardar tus fuentes localizadas y gestionar proyectos tipográficos.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tipografia@estudio.es"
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
              <button
                type="button"
                onClick={() =>
                  setResetNotice(
                    `Si existe una cuenta para ${email || 'tu correo'}, enviaremos un enlace de recuperación.`
                  )
                }
                className="text-xs font-medium text-[#3B82F6] hover:text-blue-400 transition-colors"
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="modal-login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

          <label className="flex items-center gap-2.5 text-xs text-[#94A3B8] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={keepSignedIn}
              onChange={(e) => setKeepSignedIn(e.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-[#0B0F17] accent-[#2563EB]"
            />
            <span>Mantener sesión iniciada</span>
          </label>

          {error && <p className="text-xs text-red-400">{error}</p>}
          {resetNotice && <p className="text-xs text-emerald-400">{resetNotice}</p>}

          <div className="space-y-2.5 pt-1">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] py-2.5 text-sm font-semibold text-white hover:bg-[#3B82F6] transition-colors"
            >
              <LogIn className="h-4 w-4" />
              Acceder al estudio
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
