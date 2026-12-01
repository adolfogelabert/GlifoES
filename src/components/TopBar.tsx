import React, { useRef } from 'react';
import {
  ArrowLeft,
  Download,
  LayoutGrid,
  PenTool,
  RotateCcw,
  Upload,
  UserCircle2,
} from 'lucide-react';
import type { EditableFont } from '../types/font';
import { DEFAULT_PREVIEW_TEXT } from '../utils/spanishChars';
import { GlifoESLogo } from './GlifoESLogo';

export type StudioTab = 'editor' | 'svg_trace';

interface TopBarProps {
  font: EditableFont;
  liveFontFamily: string | null;
  previewText: string;
  onPreviewTextChange: (value: string) => void;
  activeTab: StudioTab;
  onActiveTabChange: (tab: StudioTab) => void;
  userEmail: string | null;
  onBackToLanding: () => void;
  onOpenLogin: () => void;
  onUploadFile: (file: File) => void;
  onDownloadTtf: () => void;
  isExporting: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  font,
  liveFontFamily,
  previewText,
  onPreviewTextChange,
  activeTab,
  onActiveTabChange,
  userEmail,
  onBackToLanding,
  onOpenLogin,
  onUploadFile,
  onDownloadTtf,
  isExporting,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = '';
  };

  return (
    <header className="shrink-0 border-b border-[#1E293B] bg-[#131A26]">
      {/* Global Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E293B] px-4 py-2.5">
        {/* Left: Official Logo + Loaded Font Info */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBackToLanding}
            title="Volver al inicio"
            className="focus-visible:outline-2 focus-visible:outline-[#3B82F6] rounded"
          >
            <GlifoESLogo size="sm" />
          </button>
          <div className="hidden sm:flex flex-col leading-tight border-l border-[#1E293B] pl-3">
            <span className="text-xs font-semibold text-[#F8FAFC] truncate max-w-[140px]">
              {font.familyName}
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
              {font.glyphs.length} glifos
            </span>
          </div>
        </div>

        {/* Upload Font Button */}
        <div className="shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".ttf,.otf,.woff"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3 py-2 text-xs font-medium text-slate-200 hover:border-slate-600 hover:bg-slate-800/80 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5 text-[#94A3B8]" />
            <span>Cargar fuente (.ttf/.otf/.woff)</span>
          </button>
        </div>

        {/* Live Spanish Preview Input */}
        <div className="flex flex-1 min-w-[240px] items-center gap-2 rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3 py-1 focus-within:border-[#3B82F6]">
          <label
            htmlFor="live-preview-input"
            className="text-[11px] font-medium text-[#94A3B8] whitespace-nowrap shrink-0 select-none"
          >
            Prueba en vivo
          </label>
          <input
            id="live-preview-input"
            type="text"
            value={previewText}
            onChange={(e) => onPreviewTextChange(e.target.value)}
            spellCheck={false}
            placeholder={DEFAULT_PREVIEW_TEXT}
            style={{
              fontFamily: liveFontFamily ? `"${liveFontFamily}", sans-serif` : undefined,
              fontSize: '20px',
              lineHeight: 1.35,
            }}
            className="w-full bg-transparent text-[#F8FAFC] placeholder-slate-600 focus:outline-none min-w-0"
          />
          {previewText !== DEFAULT_PREVIEW_TEXT && (
            <button
              type="button"
              onClick={() => onPreviewTextChange(DEFAULT_PREVIEW_TEXT)}
              title="Restablecer frase por defecto"
              className="rounded p-1 text-[#94A3B8] hover:bg-slate-800 hover:text-white transition-colors shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Primary Download .ttf CTA */}
        <button
          type="button"
          onClick={onDownloadTtf}
          disabled={isExporting}
          className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B82F6] active:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          {isExporting ? 'Compilando...' : 'Descargar .ttf'}
        </button>
      </div>

      {/* Sub-Bar: Studio Navigation Tabs + Back to Landing + Auth Status */}
      <div className="flex h-11 items-center justify-between gap-4 bg-[#0F1522] px-4">
        {/* Tabs */}
        <nav className="flex items-center gap-1.5" aria-label="Vistas del estudio">
          <button
            type="button"
            onClick={() => onActiveTabChange('editor')}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'editor'
                ? 'bg-[#2563EB]/20 text-blue-200 ring-1 ring-inset ring-[#3B82F6]/45'
                : 'text-[#94A3B8] hover:bg-[#131A26] hover:text-[#F8FAFC]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Editor de Glifos
          </button>

          <button
            type="button"
            onClick={() => onActiveTabChange('svg_trace')}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'svg_trace'
                ? 'bg-[#2563EB]/20 text-blue-200 ring-1 ring-inset ring-[#3B82F6]/45'
                : 'text-[#94A3B8] hover:bg-[#131A26] hover:text-[#F8FAFC]'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            Importación SVG y Trazado
          </button>
        </nav>

        {/* Right: Back to Home + User Session */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#131A26] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:border-slate-600 hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Volver al Inicio</span>
          </button>

          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#131A26] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#3B82F6]/60 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <UserCircle2 className="h-3.5 w-3.5 text-[#3B82F6]" />
            <span className="max-w-[140px] truncate">
              {userEmail ? userEmail : 'Iniciar sesión'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
