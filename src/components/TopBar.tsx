import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  FolderOpen,
  LayoutGrid,
  LogOut,
  Pencil,
  PenTool,
  RotateCcw,
  Save,
  Upload,
  UserCircle2,
  X,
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
  onLogout: () => void;
  onRenameFont: (familyName: string) => void;
  onSaveProject: () => void;
  onOpenProjects: () => void;
  isSavingProject: boolean;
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
  onLogout,
  onRenameFont,
  onSaveProject,
  onOpenProjects,
  isSavingProject,
  onUploadFile,
  onDownloadTtf,
  isExporting,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(font.familyName);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = '';
  };

  const startEditingName = () => {
    setNameDraft(font.familyName);
    setIsEditingName(true);
  };

  const commitName = () => {
    const next = nameDraft.trim();
    setIsEditingName(false);
    if (next && next !== font.familyName) {
      onRenameFont(next);
    }
  };

  const cancelNameEdit = () => {
    setNameDraft(font.familyName);
    setIsEditingName(false);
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
            {isEditingName ? (
              <span className="flex items-center gap-1">
                <input
                  autoFocus
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitName();
                    if (e.key === 'Escape') cancelNameEdit();
                  }}
                  onBlur={commitName}
                  maxLength={48}
                  aria-label="Nombre de la fuente"
                  className="w-36 rounded border border-[#3B82F6] bg-[#0B0F17] px-1.5 py-0.5 text-xs font-semibold text-[#F8FAFC] focus:outline-none"
                />
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={commitName}
                  title="Guardar nombre"
                  aria-label="Guardar nombre de la fuente"
                  className="rounded p-1 text-emerald-400 hover:bg-slate-800 transition-colors"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={cancelNameEdit}
                  title="Cancelar"
                  aria-label="Cancelar edición del nombre"
                  className="rounded p-1 text-[#94A3B8] hover:bg-slate-800 hover:text-white transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-[#F8FAFC] truncate max-w-[140px]">
                  {font.familyName}
                </span>
                <button
                  type="button"
                  onClick={startEditingName}
                  title="Personalizar nombre de la fuente"
                  aria-label="Personalizar nombre de la fuente"
                  className="rounded p-0.5 text-[#94A3B8] hover:bg-slate-800 hover:text-[#3B82F6] transition-colors shrink-0"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </span>
            )}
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

        {/* Right: Cloud Projects + Back to Home + User Session */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSaveProject}
            disabled={!userEmail || isSavingProject}
            title={
              userEmail
                ? 'Guardar la fuente actual en la nube'
                : 'Inicia sesión para guardar en la nube'
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#131A26] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/60 hover:text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:hover:border-[#1E293B] disabled:hover:text-slate-200"
          >
            <Save className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden lg:inline">
              {isSavingProject ? 'Guardando...' : 'Guardar en la nube'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenProjects}
            title="Ver mis proyectos guardados"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#131A26] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#3B82F6]/60 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <FolderOpen className="h-3.5 w-3.5 text-[#3B82F6]" />
            <span className="hidden lg:inline">Mis proyectos</span>
          </button>

          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#131A26] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:border-slate-600 hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Volver al Inicio</span>
          </button>

          {userEmail ? (
            <>
              <span
                title={userEmail}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#131A26] px-3 py-1.5 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0"
              >
                <UserCircle2 className="h-3.5 w-3.5 text-[#3B82F6]" />
                <span className="max-w-[140px] truncate">{userEmail}</span>
              </span>
              <button
                type="button"
                onClick={onLogout}
                title="Cerrar sesión"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#131A26] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:border-red-500/50 hover:text-red-300 transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Cerrar sesión</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#131A26] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#3B82F6]/60 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <UserCircle2 className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>Iniciar sesión</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
