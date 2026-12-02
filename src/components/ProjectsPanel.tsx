import React from 'react';
import { Cloud, FolderOpen, Trash2, X } from 'lucide-react';
import type { CloudProjectSummary } from '../lib/firebase';
import { isFirebaseConfigured } from '../config/integrations';

interface ProjectsPanelProps {
  projects: CloudProjectSummary[];
  isLoading: boolean;
  onLoad: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

/** Panel "Mis proyectos": proyectos guardados en Cloud Firestore. */
export const ProjectsPanel: React.FC<ProjectsPanelProps> = ({
  projects,
  isLoading,
  onLoad,
  onDelete,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F17]/85 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#1E293B] bg-[#131A26] shadow-2xl shadow-black/60 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1E293B] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-950/50 text-[#3B82F6]">
              <Cloud className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F8FAFC]">Mis proyectos</h2>
              <p className="text-[11px] text-[#94A3B8]">
                Proyectos de fuente guardados en Cloud Firestore
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de proyectos"
            className="rounded-lg border border-[#1E293B] p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {!isFirebaseConfigured() && (
            <p className="mb-4 rounded-lg border border-amber-500/40 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-200">
              Firebase no está configurado (valores placeholder en
              <span className="font-mono"> src/config/integrations.ts</span>). Los proyectos en la
              nube estarán disponibles cuando añadas tus credenciales.
            </p>
          )}

          {isLoading ? (
            <p className="py-8 text-center text-xs text-[#94A3B8]">Cargando proyectos...</p>
          ) : projects.length === 0 ? (
            <div className="py-8 text-center">
              <FolderOpen className="mx-auto h-8 w-8 text-slate-600" />
              <p className="mt-3 text-xs text-[#94A3B8]">
                Aún no tienes proyectos guardados en la nube.
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Usa el botón «Guardar en la nube» de la barra superior para guardar la fuente actual.
              </p>
            </div>
          ) : (
            <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {projects.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                      {p.nombreFuente}
                      <span className="ml-2 font-mono text-[11px] font-normal text-[#94A3B8]">
                        {p.glyphCount} glifos · {p.modifiedCount} editados
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {p.fecha ? new Date(p.fecha).toLocaleString('es-ES') : 'Sin fecha'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLoad(p.id)}
                      className="rounded-lg border border-[#1E293B] bg-[#131A26] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-[#3B82F6]/60 hover:text-white transition-colors"
                    >
                      Cargar
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(p.id)}
                      aria-label={`Eliminar proyecto ${p.nombreFuente}`}
                      className="rounded-lg border border-[#1E293B] bg-[#131A26] p-1.5 text-[#94A3B8] hover:border-red-500/50 hover:text-red-300 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
