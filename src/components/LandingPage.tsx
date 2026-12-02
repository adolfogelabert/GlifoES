import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Pencil,
  Play,
  Ruler,
  ScanSearch,
} from 'lucide-react';
import { GlifoESLogo } from './GlifoESLogo';
import { CaptchaField } from './CaptchaField';
import { useAuthForm } from '../hooks/useAuthForm';

interface LandingPageProps {
  onOpenEditorGuest: () => void;
  onOpenLoginModal: () => void;
  onDirectLogin: (email: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenEditorGuest,
  onOpenLoginModal,
  onDirectLogin,
}) => {
  const [highlightNodes, setHighlightNodes] = useState(true);
  const auth = useAuthForm(onDirectLogin);

  return (
    <div className="min-h-screen bg-[#0B0F17] text-[#F8FAFC] flex flex-col overflow-y-auto">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#1E293B] bg-[#0B0F17]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <a href="#inicio" className="shrink-0 focus-visible:outline-2 focus-visible:outline-[#3B82F6] rounded">
            <GlifoESLogo size="md" />
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#94A3B8]">
            <a
              href="#caracteristicas"
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Características
            </a>
            <a
              href="#flujo"
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Flujo de trabajo
            </a>
            <a
              href="#tecnologia"
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Tecnología
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenLoginModal}
              className="rounded-lg border border-[#1E293B] bg-[#131A26] px-4 py-2 text-xs font-medium text-[#F8FAFC] hover:border-slate-600 hover:bg-slate-800/80 transition-colors whitespace-nowrap shrink-0"
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={onOpenEditorGuest}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B82F6] transition-colors whitespace-nowrap shrink-0"
            >
              Abrir Editor
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="inicio" className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-5xl px-6 pt-16 pb-20 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#1E293B] bg-[#131A26] px-3.5 py-1.5 text-xs font-mono text-[#94A3B8] mb-7">
            <span className="h-2 w-2 rounded-full bg-cyan-400" aria-hidden="true" />
            <span>v1.0 · Localización Tipográfica Web</span>
          </div>

          <h1
            className="mx-auto max-w-4xl text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-[#F8FAFC] leading-[1.08]"
            style={{ textWrap: 'balance' }}
          >
            Completa tus fuentes tipográficas para el español en minutos.
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-sm sm:text-base leading-relaxed text-[#94A3B8]">
            Detecta automáticamente los 16 caracteres esenciales faltantes (ñ, Ñ, á, é, í, ó, ú,
            Á, É, Í, Ó, Ú, ü, Ü, ¿, ¡), clona glifos base, importa vectores SVG y exporta
            archivos .TTF listos para usar.
          </p>

          {/* Primary CTAs */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={onOpenEditorGuest}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3B82F6] transition-colors whitespace-nowrap"
            >
              <Pencil className="h-4 w-4" />
              Comenzar a editar
            </button>
            <button
              type="button"
              onClick={onOpenEditorGuest}
              className="inline-flex items-center gap-2 rounded-lg border border-[#1E293B] bg-[#131A26] px-6 py-3 text-sm font-medium text-[#F8FAFC] hover:border-slate-600 hover:bg-slate-800/80 transition-colors whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5 text-cyan-400" />
              Probar modo invitado
            </button>
          </div>

          {/* Interactive Vector Canvas Mockup Window */}
          <div className="mx-auto mt-14 max-w-4xl overflow-hidden rounded-xl border border-[#1E293B] bg-[#0E1420] text-left shadow-2xl shadow-black/50">
            {/* Mockup top chrome */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E293B] bg-[#131A26] px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                </div>
                <span className="font-mono text-xs tabular-nums text-[#94A3B8]">
                  U+00F1 · ntilde · AW: 560 u
                </span>
              </div>

              <div className="flex items-center gap-4 text-[11px] font-mono text-[#94A3B8]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-cyan-400" />
                  Ascendente
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  x-height
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  Baseline
                </span>
                <button
                  type="button"
                  onClick={() => setHighlightNodes((v) => !v)}
                  className="ml-1 rounded border border-[#1E293B] bg-[#0B0F17] px-2 py-0.5 text-[11px] text-slate-300 hover:border-[#3B82F6] hover:text-white transition-colors"
                >
                  {highlightNodes ? 'Ocultar nodos' : 'Mostrar nodos'}
                </button>
              </div>
            </div>

            {/* Interactive SVG Glyph Preview of "ñ" */}
            <div
              onClick={onOpenEditorGuest}
              title="Haz clic para abrir el editor real con DemoSans"
              className="relative cursor-pointer bg-[#0B0F17] p-4 sm:p-6 group"
            >
              <svg
                viewBox="0 0 860 360"
                className="w-full h-auto max-h-[340px]"
                role="img"
                aria-label="Previsualización vectorial del glifo ñ con líneas guía Ascendente, x-height, Baseline y nodos Bézier"
              >
                {/* Subtle drafting grid */}
                <defs>
                  <pattern id="hero-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                    <path
                      d="M 32 0 L 0 0 0 32"
                      fill="none"
                      stroke="rgba(148, 163, 184, 0.05)"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect x="0" y="0" width="860" height="360" fill="url(#hero-grid)" />

                {/* Vertical X=0 and Advance Width (AW: 560) lines */}
                <line
                  x1="305"
                  y1="20"
                  x2="305"
                  y2="345"
                  stroke="rgba(148, 163, 184, 0.2)"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <line
                  x1="555"
                  y1="20"
                  x2="555"
                  y2="345"
                  stroke="#38BDF8"
                  strokeOpacity="0.6"
                  strokeDasharray="5 4"
                  strokeWidth="1.2"
                />
                <text
                  x="564"
                  y="42"
                  fill="#94A3B8"
                  fontSize="12"
                  fontFamily="'JetBrains Mono', monospace"
                >
                  AW: 560
                </text>

                {/* Ascendente (800) - Cyan */}
                <line x1="36" y1="68" x2="824" y2="68" stroke="#06B6D4" strokeOpacity="0.65" strokeWidth="1.2" />
                <text
                  x="44"
                  y="60"
                  fill="#22D3EE"
                  fontSize="12"
                  fontFamily="'JetBrains Mono', monospace"
                >
                  Ascendente (800)
                </text>

                {/* x-height (520) - Green */}
                <line
                  x1="36"
                  y1="158"
                  x2="824"
                  y2="158"
                  stroke="#10B981"
                  strokeOpacity="0.65"
                  strokeDasharray="5 4"
                  strokeWidth="1.2"
                />
                <text
                  x="44"
                  y="150"
                  fill="#10B981"
                  fontSize="12"
                  fontFamily="'JetBrains Mono', monospace"
                >
                  x-height (520)
                </text>

                {/* Baseline (0) - Amber */}
                <line x1="36" y1="312" x2="824" y2="312" stroke="#F59E0B" strokeOpacity="0.8" strokeWidth="1.4" />
                <text
                  x="44"
                  y="304"
                  fill="#F59E0B"
                  fontSize="12"
                  fontFamily="'JetBrains Mono', monospace"
                >
                  Baseline (0)
                </text>

                {/* Base lowercase "n" outline */}
                <path
                  d="M 336 312 L 336 158 L 372 158 L 372 182 C 387 161, 412 152, 440 152 C 488 152, 514 182, 514 234 L 514 312 L 478 312 L 478 238 C 478 202, 462 184, 430 184 C 397 184, 372 204, 372 242 L 372 312 Z"
                  fill="rgba(248, 250, 252, 0.03)"
                  stroke="#F8FAFC"
                  strokeWidth="2.2"
                />

                {/* Blue Virgulilla (~) */}
                <path
                  d="M 358 112 C 378 78, 412 78, 434 99 C 452 116, 474 116, 492 92 L 508 106 C 486 138, 452 140, 424 116 C 406 101, 386 101, 372 125 Z"
                  fill="rgba(59, 130, 246, 0.25)"
                  stroke="#3B82F6"
                  strokeWidth="2.5"
                />

                {/* Visible Bezier anchor nodes & handles */}
                {highlightNodes && (
                  <g>
                    {/* Tangent handles on tilde */}
                    <line x1="358" y1="112" x2="378" y2="78" stroke="#60A5FA" strokeWidth="1.2" />
                    <line x1="434" y1="99" x2="412" y2="78" stroke="#60A5FA" strokeWidth="1.2" />
                    <line x1="492" y1="92" x2="474" y2="116" stroke="#60A5FA" strokeWidth="1.2" />
                    <circle cx="378" cy="78" r="3.5" fill="#0B0F17" stroke="#38BDF8" strokeWidth="1.6" />
                    <circle cx="412" cy="78" r="3.5" fill="#0B0F17" stroke="#38BDF8" strokeWidth="1.6" />
                    <circle cx="474" cy="116" r="3.5" fill="#0B0F17" stroke="#38BDF8" strokeWidth="1.6" />

                    {/* On-curve nodes on tilde */}
                    {[
                      [358, 112],
                      [434, 99],
                      [492, 92],
                      [508, 106],
                      [424, 116],
                      [372, 125],
                    ].map(([nx, ny], i) => (
                      <circle
                        key={`tn-${i}`}
                        cx={nx}
                        cy={ny}
                        r="4"
                        fill="#38BDF8"
                        stroke="#0B0F17"
                        strokeWidth="1.5"
                      />
                    ))}

                    {/* Corner nodes on "n" */}
                    {[
                      [336, 158],
                      [372, 158],
                      [336, 312],
                      [372, 312],
                      [478, 312],
                      [514, 312],
                    ].map(([nx, ny], i) => (
                      <rect
                        key={`nn-${i}`}
                        x={nx - 3.5}
                        y={ny - 3.5}
                        width="7"
                        height="7"
                        fill="#F8FAFC"
                        stroke="#0B0F17"
                        strokeWidth="1.5"
                      />
                    ))}
                  </g>
                )}
              </svg>

              <div className="pointer-events-none absolute bottom-3 right-4 text-[11px] font-mono text-slate-500 group-hover:text-blue-400 transition-colors">
                Haz clic para abrir el estudio →
              </div>
            </div>
          </div>
        </section>

        {/* Section: 3 Características */}
        <section
          id="caracteristicas"
          className="border-t border-[#1E293B] bg-[#0D121C] py-20"
        >
          <div className="mx-auto max-w-6xl px-6">
            <p className="text-xs font-mono font-semibold tracking-wider text-[#3B82F6] uppercase">
              Herramientas de precisión
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
              Todo lo necesario para localizar fuentes al español
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              <article className="rounded-xl border border-[#1E293B] bg-[#131A26] p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/10 text-amber-400">
                  <ScanSearch className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-base font-semibold text-[#F8FAFC]">
                  Auditoría Instantánea ES
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Escanea archivos .TTF, .OTF y .WOFF para detectar y resaltar al instante los
                  glifos en español vacíos.
                </p>
              </article>

              <article className="rounded-xl border border-[#1E293B] bg-[#131A26] p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-blue-500/25 bg-blue-500/10 text-[#3B82F6]">
                  <GitBranch className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-base font-semibold text-[#F8FAFC]">
                  Clonado e Importación SVG
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Duplica letras base (&apos;n&apos; o &apos;?&apos;), añade tildes y virgulillas con un clic
                  o sube tus propios trazados SVG.
                </p>
              </article>

              <article className="rounded-xl border border-[#1E293B] bg-[#131A26] p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
                  <Ruler className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-base font-semibold text-[#F8FAFC]">
                  Métricas y Exportación Real
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Ajusta el ancho de avance, centra el glifo en su caja tipográfica y descarga la
                  fuente compilada.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Section: Quick Access & Embedded Login */}
        <section id="flujo" className="border-t border-[#1E293B] bg-[#0B0F17] py-20">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 lg:grid-cols-2">
            {/* Left column */}
            <div>
              <p className="text-xs font-mono font-semibold tracking-wider text-cyan-400 uppercase">
                Espacio de trabajo personal
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC] leading-tight">
                Guarda tus proyectos y retoma donde lo dejaste
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#94A3B8] max-w-lg">
                Centraliza tus familias tipográficas localizadas y sincroniza métricas
                personalizadas sin perder ningún ajuste.
              </p>

              <ul className="mt-7 space-y-3.5 text-sm text-slate-200">
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Historial de versiones en .TTF</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Biblioteca personal de diacríticos SVG</span>
                </li>
                <li className="flex items-center gap-3">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Soporte técnico mediante tickets</span>
                </li>
              </ul>
            </div>

            {/* Right column: Embedded Login Card */}
            <div className="rounded-xl border border-[#1E293B] bg-[#131A26] p-7">
              <h3 className="text-lg font-bold text-[#F8FAFC]">
                {auth.mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta nueva'}
              </h3>

              {/* Tabs: Iniciar sesión | Crear cuenta */}
              <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg border border-[#1E293B] bg-[#0B0F17] p-1">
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
                  <span className="font-mono"> src/config/integrations.ts</span>). Puedes continuar
                  en modo invitado mientras tanto.
                </p>
              )}

              <form onSubmit={auth.submit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="landing-email"
                    className="block text-xs font-medium text-[#94A3B8] mb-1.5"
                  >
                    Correo
                  </label>
                  <input
                    id="landing-email"
                    type="email"
                    value={auth.email}
                    onChange={(e) => auth.setEmail(e.target.value)}
                    placeholder="usuario@correo.com"
                    autoComplete="email"
                    className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-slate-500 focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="landing-pass"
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
                  <input
                    id="landing-pass"
                    type="password"
                    value={auth.password}
                    onChange={(e) => auth.setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    autoComplete={auth.mode === 'login' ? 'current-password' : 'new-password'}
                    className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-slate-500 focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>

                {auth.mode === 'register' && (
                  <div>
                    <label
                      htmlFor="landing-pass-confirm"
                      className="block text-xs font-medium text-[#94A3B8] mb-1.5"
                    >
                      Repite la contraseña
                    </label>
                    <input
                      id="landing-pass-confirm"
                      type="password"
                      value={auth.confirmPassword}
                      onChange={(e) => auth.setConfirmPassword(e.target.value)}
                      placeholder="••••••••••••"
                      autoComplete="new-password"
                      className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder-slate-500 focus:border-[#3B82F6] focus:outline-none"
                    />
                  </div>
                )}

                <CaptchaField
                  challenge={auth.challenge}
                  value={auth.captchaAnswer}
                  onValueChange={auth.setCaptchaAnswer}
                  onRefresh={auth.refreshCaptcha}
                  honeypotValue={auth.honeypot}
                  onHoneypotChange={auth.setHoneypot}
                  idPrefix="landing"
                />

                {auth.error && <p className="text-xs text-red-400">{auth.error}</p>}
                {auth.notice && <p className="text-xs text-emerald-400">{auth.notice}</p>}

                <button
                  type="submit"
                  disabled={auth.busy}
                  className="w-full rounded-lg bg-[#2563EB] py-2.5 text-sm font-semibold text-white hover:bg-[#3B82F6] transition-colors disabled:opacity-50"
                >
                  {auth.busy
                    ? 'Procesando...'
                    : auth.mode === 'login'
                      ? 'Entrar'
                      : 'Crear mi cuenta'}
                </button>
              </form>

              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={onOpenEditorGuest}
                  className="text-xs font-medium text-[#3B82F6] hover:text-blue-400 transition-colors"
                >
                  Continuar como invitado
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Landing Footer (3 columns) */}
      <footer id="tecnologia" className="border-t border-[#1E293B] bg-[#0D121C] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-6 md:flex-row md:items-center">
          <div>
            <GlifoESLogo size="sm" />
            <p className="mt-2 text-xs text-[#94A3B8]">
              Desarrollado por Adolfo Gelabert · Active Creative Studios
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="rounded border border-[#1E293B] bg-[#131A26] px-2.5 py-1 text-slate-300">
              HTML5
            </span>
            <span className="rounded border border-[#1E293B] bg-[#131A26] px-2.5 py-1 text-slate-300">
              Tailwind CSS
            </span>
            <span className="rounded border border-[#1E293B] bg-[#131A26] px-2.5 py-1 text-slate-300">
              JavaScript
            </span>
            <span className="rounded border border-cyan-500/30 bg-cyan-950/30 px-2.5 py-1 text-cyan-300">
              opentype.js
            </span>
          </div>

          <p className="text-xs text-[#94A3B8] font-mono tabular-nums">
            GlifoES v1.0.0 · © 2026 Todos los derechos reservados
          </p>
        </div>
      </footer>
    </div>
  );
};
