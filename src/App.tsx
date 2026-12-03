import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Headphones, Upload } from 'lucide-react';
import type {
  DiacriticKind,
  EditableFont,
  EditableGlyph,
  PathCommand,
  TransformParams,
  TransformScope,
  UnicodeFormat,
} from './types/font';
import { createDemoFont } from './utils/demoFont';
import {
  buildFontArrayBuffer,
  downloadTtfFile,
  parseFontArrayBuffer,
} from './utils/fontEngine';
import {
  applyScopedTransform,
  cloneCommands,
  DEFAULT_TRANSFORM,
  getPathBounds,
  isIdentityTransform,
  sanitizeCommandsForFont,
  transformCommands,
} from './utils/pathMath';
import {
  buildVectorDiacritic,
  DEFAULT_PREVIEW_TEXT,
  SPANISH_CHAR_BY_UNICODE,
  SPANISH_ESSENTIAL_CHARS,
} from './utils/spanishChars';
import { parseSvgToFontCommands } from './utils/svgToPath';
import {
  deleteFontProject,
  getCurrentUser,
  getFontProject,
  listFontProjects,
  saveFontProject,
  saveSupportTicket,
  signOutUser,
  subscribeAuth,
  type CloudProjectSummary,
} from './lib/firebase';
import { IntegrationNotConfiguredError } from './lib/firebase';
import { sendSupportTicketEmail } from './lib/emailjs';
import { LandingPage } from './components/LandingPage';
import { LoginModal } from './components/LoginModal';
import { TopBar, StudioTab } from './components/TopBar';
import { GlyphFilterMode, GlyphMap } from './components/GlyphMap';
import { GlyphCanvas } from './components/GlyphCanvas';
import { GlyphInspector } from './components/GlyphInspector';
import { SvgTraceTab } from './components/SvgTraceTab';
import { FontSettingsModal } from './components/FontSettingsModal';
import { ProjectsPanel } from './components/ProjectsPanel';
import { SupportTicketItem, SupportTicketModal } from './components/SupportTicketModal';

interface ToastState {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

const MAX_HISTORY = 40;

/** Aviso obligatorio cuando se intenta acceder al editor sin sesión. */
const ACCESS_NOTICE = 'Debes iniciar sesión o registrarte para acceder al panel de GlifoES';

export default function App() {
  // Multi-view SPA navigation state
  const [activeView, setActiveView] = useState<'landing' | 'studio'>('landing');
  const [activeTab, setActiveTab] = useState<StudioTab>('editor');
  const [isLoginOpen, setIsLoginOpen] = useState<boolean>(false);
  const [isSupportOpen, setIsSupportOpen] = useState<boolean>(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  /** true tras el primer callback de onAuthStateChanged (estado de sesión resuelto). */
  const [authChecked, setAuthChecked] = useState<boolean>(false);
  /** Aviso a mostrar en el modal de acceso (ej. intento de acceso sin sesión). */
  const [loginNotice, setLoginNotice] = useState<string | null>(null);

  // Cloud projects (Firebase Firestore) state
  const [isProjectsOpen, setIsProjectsOpen] = useState<boolean>(false);
  const [cloudProjects, setCloudProjects] = useState<CloudProjectSummary[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState<boolean>(false);
  const [isSavingProject, setIsSavingProject] = useState<boolean>(false);

  // Support tickets state
  const [tickets, setTickets] = useState<SupportTicketItem[]>([
    {
      code: 'ÑS-4821',
      subject: 'Ajuste de ancho de avance en "ñ"',
      category: 'Métricas y ancho de avance',
      status: 'Resuelto',
    },
  ]);

  // Font & glyph editor state (preloaded with DemoSans ready immediately)
  const [font, setFont] = useState<EditableFont>(() => createDemoFont());
  const [selectedGlyphId, setSelectedGlyphId] = useState<string>(() => {
    const initial = createDemoFont();
    const ntilde = initial.glyphs.find((g) => g.unicode === 0x00f1);
    return ntilde?.id ?? initial.glyphs[1]?.id ?? initial.glyphs[0].id;
  });

  const [filterMode, setFilterMode] = useState<GlyphFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [previewText, setPreviewText] = useState<string>(DEFAULT_PREVIEW_TEXT);
  const [unicodeFormat, setUnicodeFormat] = useState<UnicodeFormat>('hex');
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isDraggingFont, setIsDraggingFont] = useState<boolean>(false);

  // Active non-destructive transform session
  const [transform, setTransform] = useState<TransformParams>(DEFAULT_TRANSFORM);
  const [transformScope, setTransformScope] = useState<TransformScope>('all');

  // Undo/Redo snapshots
  const [undoStack, setUndoStack] = useState<EditableGlyph[][]>([]);
  const [redoStack, setRedoStack] = useState<EditableGlyph[][]>([]);

  // Live FontFace preview state
  const [liveFontFamily, setLiveFontFamily] = useState<string | null>(null);
  const activeFontFaceRef = useRef<FontFace | null>(null);
  const previewCounterRef = useRef<number>(0);

  // Toast feedback
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (message: string, tone: 'info' | 'success' | 'error' = 'info') => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({ id: Date.now(), message, tone });
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
    },
    []
  );

  const selectedGlyph = useMemo(() => {
    return font.glyphs.find((g) => g.id === selectedGlyphId) ?? font.glyphs[0];
  }, [font.glyphs, selectedGlyphId]);

  const getEffectiveFont = useCallback(
    (baseFont: EditableFont, activeTransform: TransformParams, scope: TransformScope): EditableFont => {
      if (isIdentityTransform(activeTransform)) return baseFont;
      return {
        ...baseFont,
        glyphs: baseFont.glyphs.map((g) => {
          if (g.id !== selectedGlyphId) return g;
          return {
            ...g,
            commands: sanitizeCommandsForFont(
              applyScopedTransform(g.commands, activeTransform, scope, g.lastLayerStart)
            ),
            isModified: true,
          };
        }),
      };
    },
    [selectedGlyphId]
  );

  const missingSpanishCount = useMemo(() => {
    let missing = 0;
    for (const spec of SPANISH_ESSENTIAL_CHARS) {
      const g = font.glyphs.find((item) => item.unicode === spec.unicode);
      if (!g || g.commands.length === 0) missing++;
    }
    return missing;
  }, [font.glyphs]);

  // Compile dynamic @font-face in memory for live preview
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const effective = getEffectiveFont(font, transform, transformScope);
        const fam = `GlifoESPreview_${++previewCounterRef.current}`;
        const buffer = buildFontArrayBuffer(effective, fam);
        const face = new FontFace(fam, buffer);
        await face.load();

        if (cancelled) return;
        document.fonts.add(face);
        const prev = activeFontFaceRef.current;
        activeFontFaceRef.current = face;
        setLiveFontFamily(fam);

        if (prev) {
          requestAnimationFrame(() => {
            try {
              document.fonts.delete(prev);
            } catch {
              // ignore cleanup errors
            }
          });
        }
      } catch (err) {
        console.error('Error updating live FontFace preview:', err);
      }
    }, 110);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [font, transform, transformScope, getEffectiveFont]);

  const pushUndoSnapshot = useCallback((glyphsSnapshot: EditableGlyph[]) => {
    const deepCopy = glyphsSnapshot.map((g) => ({
      ...g,
      commands: cloneCommands(g.commands),
    }));
    setUndoStack((prev) => [...prev.slice(-(MAX_HISTORY - 1)), deepCopy]);
    setRedoStack([]);
  }, []);

  const commitPendingTransform = useCallback((): EditableFont => {
    if (isIdentityTransform(transform)) return font;
    const baked = getEffectiveFont(font, transform, transformScope);
    pushUndoSnapshot(font.glyphs);
    setFont(baked);
    setTransform(DEFAULT_TRANSFORM);
    return baked;
  }, [font, transform, transformScope, getEffectiveFont, pushUndoSnapshot]);

  const handleSelectGlyph = useCallback(
    (nextId: string) => {
      if (nextId === selectedGlyphId) return;
      commitPendingTransform();
      setSelectedGlyphId(nextId);
      setTransform(DEFAULT_TRANSFORM);
      setTransformScope('all');
    },
    [selectedGlyphId, commitPendingTransform]
  );

  const handleTabChange = useCallback(
    (nextTab: StudioTab) => {
      if (nextTab === activeTab) return;
      commitPendingTransform();
      setActiveTab(nextTab);
    },
    [activeTab, commitPendingTransform]
  );

  const handleTransformScopeChange = useCallback(
    (nextScope: TransformScope) => {
      if (nextScope === transformScope) return;
      commitPendingTransform();
      setTransformScope(nextScope);
    },
    [transformScope, commitPendingTransform]
  );

  const handleUploadFontFile = useCallback(
    async (file: File) => {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (!ext || !['ttf', 'otf', 'woff'].includes(ext)) {
        showToast('Formato no soportado. Usa archivos .ttf, .otf o .woff.', 'error');
        return;
      }

      try {
        const buffer = await file.arrayBuffer();
        const parsed = parseFontArrayBuffer(buffer, file.name);
        setFont(parsed);
        setUndoStack([]);
        setRedoStack([]);
        setTransform(DEFAULT_TRANSFORM);
        setTransformScope('all');
        setSearchQuery('');

        const firstMissing = SPANISH_ESSENTIAL_CHARS.map((s) =>
          parsed.glyphs.find((g) => g.unicode === s.unicode)
        ).find((g) => g && g.commands.length === 0);

        const nextSelected = firstMissing ?? parsed.glyphs[1] ?? parsed.glyphs[0];
        if (nextSelected) setSelectedGlyphId(nextSelected.id);

        const missingCount = SPANISH_ESSENTIAL_CHARS.filter((s) => {
          const g = parsed.glyphs.find((item) => item.unicode === s.unicode);
          return !g || g.commands.length === 0;
        }).length;

        showToast(
          `Fuente "${parsed.familyName}" cargada (${missingCount} faltantes en español).`,
          'success'
        );
      } catch (err) {
        console.error(err);
        showToast(
          'No se pudo leer la fuente. Verifica que sea un archivo .ttf, .otf o .woff válido.',
          'error'
        );
      }
    },
    [showToast]
  );

  // Firebase Auth session listener — ÚNICA llave de acceso al Estudio
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;

    subscribeAuth((user) => {
      if (!active) return;
      setUserEmail(user ? user.email : null);
      setUserId(user ? user.uid : null);
      setAuthChecked(true);
    }).then((unsub) => {
      if (active) {
        unsubscribe = unsub;
      } else {
        unsub();
      }
    });

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Guardia de sesión: el Estudio NUNCA se renderiza sin sesión activa.
  // Si se pierde la sesión (logout, token caducado), se fuerza el retorno a la
  // Landing y se abre el modal de acceso con el aviso obligatorio.
  useEffect(() => {
    if (activeView === 'studio' && authChecked && !userId) {
      setActiveView('landing');
      setLoginNotice(ACCESS_NOTICE);
      setIsLoginOpen(true);
    }
  }, [activeView, authChecked, userId]);

  // Portero de acceso: los botones de edición de la Landing solo abren el
  // Estudio con sesión válida; en caso contrario abren el modal de acceso.
  const handleOpenEditor = useCallback(async () => {
    const user = userId ? { uid: userId, email: userEmail } : await getCurrentUser();
    if (!user) {
      setLoginNotice(ACCESS_NOTICE);
      setIsLoginOpen(true);
      return;
    }
    setLoginNotice(null);
    setActiveView('studio');
    setActiveTab('editor');
  }, [userId, userEmail]);

  // Personalización del nombre de la fuente (tabla `name` en la exportación)
  const handleRenameFont = useCallback(
    (nextName: string) => {
      setFont((prev) => ({ ...prev, familyName: nextName }));
      showToast(
        `Nombre de la fuente actualizado a "${nextName}". Se aplicará a la tabla name y al archivo .ttf.`,
        'success'
      );
    },
    [showToast]
  );

  const handleDownloadTtf = useCallback(() => {
    setIsExporting(true);
    try {
      const effective = commitPendingTransform();
      const fileName = downloadTtfFile(effective);
      showToast(`Fuente compilada y descargada como ${fileName}`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Error al compilar el archivo .ttf. Revisa los trazados.', 'error');
    } finally {
      setIsExporting(false);
    }
  }, [commitPendingTransform, showToast]);

  const handleCloneFromGlyph = useCallback(
    (sourceGlyphId: string, mode: 'replace' | 'append', rotate180 = false) => {
      const currentFont = commitPendingTransform();
      const source = currentFont.glyphs.find((g) => g.id === sourceGlyphId);
      const target = currentFont.glyphs.find((g) => g.id === selectedGlyphId);
      if (!source || !target) return;

      pushUndoSnapshot(currentFont.glyphs);

      let clonedCmds = cloneCommands(source.commands);
      if (rotate180 && clonedCmds.length > 0) {
        clonedCmds = sanitizeCommandsForFont(
          transformCommands(clonedCmds, {
            ...DEFAULT_TRANSFORM,
            rotation: 180,
          })
        );
      }

      const nextGlyphs = currentFont.glyphs.map((g) => {
        if (g.id !== selectedGlyphId) return g;
        if (mode === 'append' && g.commands.length > 0) {
          const layerStart = g.commands.length;
          return {
            ...g,
            commands: [...cloneCommands(g.commands), ...clonedCmds],
            lastLayerStart: layerStart,
            isModified: true,
          };
        }
        return {
          ...g,
          commands: clonedCmds,
          advanceWidth: source.advanceWidth || g.advanceWidth,
          lastLayerStart: null,
          isModified: true,
        };
      });

      setFont({ ...currentFont, glyphs: nextGlyphs });
      setTransform(DEFAULT_TRANSFORM);
      setTransformScope(mode === 'append' && target.commands.length > 0 ? 'layer' : 'all');

      showToast(
        rotate180
          ? `Glifo "${source.char || source.name}" clonado y rotado 180°.`
          : mode === 'append'
            ? `"${source.char || source.name}" combinado como nueva capa.`
            : `Forma clonada desde "${source.char || source.name}".`,
        'success'
      );
    },
    [commitPendingTransform, selectedGlyphId, pushUndoSnapshot, showToast]
  );

  const handleSmartSpanishRepair = useCallback(() => {
    const currentFont = commitPendingTransform();
    const target = currentFont.glyphs.find((g) => g.id === selectedGlyphId);
    if (!target || target.unicode === null) return;
    const spec = SPANISH_CHAR_BY_UNICODE.get(target.unicode);
    if (!spec) return;

    let baseGlyph =
      spec.char === 'í'
        ? currentFont.glyphs.find((g) => g.unicode === 0x0131 && g.commands.length > 0)
        : undefined;
    if (!baseGlyph) {
      baseGlyph = currentFont.glyphs.find(
        (g) => g.char === spec.baseChar && g.commands.length > 0
      );
    }

    if (!baseGlyph) {
      showToast(
        `No se encontró el glifo base "${spec.baseChar}" en esta fuente. Importa un SVG o elige otro glifo.`,
        'error'
      );
      return;
    }

    pushUndoSnapshot(currentFont.glyphs);

    if (spec.actionType === 'invert') {
      const rotated = transformCommands(baseGlyph.commands, {
        ...DEFAULT_TRANSFORM,
        rotation: 180,
      });
      const bounds = getPathBounds(rotated);
      const targetTop =
        currentFont.metrics.xHeight || Math.round(currentFont.metrics.ascender * 0.65);
      const dyShift = bounds ? Math.round(targetTop - bounds.y2) : 0;
      const positioned = sanitizeCommandsForFont(
        transformCommands(rotated, { ...DEFAULT_TRANSFORM, dy: dyShift })
      );

      setFont({
        ...currentFont,
        glyphs: currentFont.glyphs.map((g) =>
          g.id === selectedGlyphId
            ? {
                ...g,
                commands: positioned,
                advanceWidth: baseGlyph!.advanceWidth,
                lastLayerStart: null,
                isModified: true,
              }
            : g
        ),
      });
      setTransform(DEFAULT_TRANSFORM);
      setTransformScope('all');
      showToast(`«${spec.char}» generado a partir de «${spec.baseChar}» rotado 180°.`, 'success');
      return;
    }

    const baseCmds = cloneCommands(baseGlyph.commands);
    const baseBounds = getPathBounds(baseCmds);
    const diacriticCmds = sanitizeCommandsForFont(
      buildVectorDiacritic(
        spec.diacritic ?? 'acute',
        currentFont.metrics,
        baseBounds,
        spec.isUppercase
      )
    );

    const layerStart = baseCmds.length;
    setFont({
      ...currentFont,
      glyphs: currentFont.glyphs.map((g) =>
        g.id === selectedGlyphId
          ? {
              ...g,
              commands: [...baseCmds, ...diacriticCmds],
              advanceWidth: baseGlyph!.advanceWidth,
              lastLayerStart: layerStart,
              isModified: true,
            }
          : g
      ),
    });
    setTransform(DEFAULT_TRANSFORM);
    setTransformScope('layer');
    showToast(
      `«${spec.char}» creado con «${baseGlyph.char}» + diacrítico listo para ajustar.`,
      'success'
    );
  }, [commitPendingTransform, selectedGlyphId, pushUndoSnapshot, showToast]);

  const handleAddDiacritic = useCallback(
    (kind: DiacriticKind) => {
      const currentFont = commitPendingTransform();
      const target = currentFont.glyphs.find((g) => g.id === selectedGlyphId);
      if (!target) return;

      pushUndoSnapshot(currentFont.glyphs);
      const spec = target.unicode !== null ? SPANISH_CHAR_BY_UNICODE.get(target.unicode) : null;
      const baseBounds = getPathBounds(target.commands);
      const diacriticCmds = sanitizeCommandsForFont(
        buildVectorDiacritic(kind, currentFont.metrics, baseBounds, spec?.isUppercase ?? false)
      );

      const layerStart = target.commands.length > 0 ? target.commands.length : null;
      setFont({
        ...currentFont,
        glyphs: currentFont.glyphs.map((g) =>
          g.id === selectedGlyphId
            ? {
                ...g,
                commands: [...cloneCommands(g.commands), ...diacriticCmds],
                lastLayerStart: layerStart,
                isModified: true,
              }
            : g
        ),
      });
      setTransform(DEFAULT_TRANSFORM);
      setTransformScope(layerStart !== null ? 'layer' : 'all');
    },
    [commitPendingTransform, selectedGlyphId, pushUndoSnapshot]
  );

  const handleImportSvg = useCallback(
    async (file: File, mode: 'replace' | 'append') => {
      try {
        const svgText = await file.text();
        const currentFont = commitPendingTransform();
        const { commands: svgCommands, suggestedAdvanceWidth } = parseSvgToFontCommands(
          svgText,
          currentFont.metrics
        );
        const cleanSvg = sanitizeCommandsForFont(svgCommands);

        const target = currentFont.glyphs.find((g) => g.id === selectedGlyphId);
        if (!target) return;

        pushUndoSnapshot(currentFont.glyphs);

        const isAppending = mode === 'append' && target.commands.length > 0;
        const layerStart = isAppending ? target.commands.length : null;

        setFont({
          ...currentFont,
          glyphs: currentFont.glyphs.map((g) => {
            if (g.id !== selectedGlyphId) return g;
            if (isAppending) {
              return {
                ...g,
                commands: [...cloneCommands(g.commands), ...cleanSvg],
                lastLayerStart: layerStart,
                isModified: true,
              };
            }
            return {
              ...g,
              commands: cleanSvg,
              advanceWidth: suggestedAdvanceWidth,
              lastLayerStart: null,
              isModified: true,
            };
          }),
        });

        setTransform(DEFAULT_TRANSFORM);
        setTransformScope(isAppending ? 'layer' : 'all');
        showToast(`SVG "${file.name}" importado correctamente.`, 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'No se pudo importar el archivo SVG.';
        showToast(msg, 'error');
      }
    },
    [commitPendingTransform, selectedGlyphId, pushUndoSnapshot, showToast]
  );

  // Apply traced SVG / vectorized bitmap path from Tab 2 to chosen destination glyph
  const handleApplyTracedPath = useCallback(
    (
      targetGlyphId: string,
      tracedCmds: PathCommand[],
      mode: 'combine' | 'replace',
      advanceWidth: number
    ) => {
      const currentFont = commitPendingTransform();
      const target = currentFont.glyphs.find((g) => g.id === targetGlyphId);
      if (!target) return;

      pushUndoSnapshot(currentFont.glyphs);

      let baseCmds: PathCommand[] = [];
      let usedBaseAdvance = advanceWidth;

      if (mode === 'combine') {
        if (target.commands.length > 0) {
          baseCmds = cloneCommands(target.commands);
        } else {
          // If target Spanish glyph is empty (e.g. ñ), automatically bring its logical base glyph ('n')
          const spec =
            target.unicode !== null ? SPANISH_CHAR_BY_UNICODE.get(target.unicode) : null;
          if (spec) {
            const baseGlyph =
              (spec.char === 'í'
                ? currentFont.glyphs.find((g) => g.unicode === 0x0131 && g.commands.length > 0)
                : undefined) ??
              currentFont.glyphs.find(
                (g) => g.char === spec.baseChar && g.commands.length > 0
              );
            if (baseGlyph) {
              baseCmds = cloneCommands(baseGlyph.commands);
              usedBaseAdvance = advanceWidth || baseGlyph.advanceWidth;
            }
          }
        }
      }

      const layerStart = baseCmds.length > 0 ? baseCmds.length : null;
      const combined = [...baseCmds, ...cloneCommands(tracedCmds)];

      setFont({
        ...currentFont,
        glyphs: currentFont.glyphs.map((g) =>
          g.id === targetGlyphId
            ? {
                ...g,
                commands: combined,
                advanceWidth: Math.max(0, Math.round(usedBaseAdvance)),
                lastLayerStart: layerStart,
                isModified: true,
              }
            : g
        ),
      });

      setSelectedGlyphId(targetGlyphId);
      setTransform(DEFAULT_TRANSFORM);
      setTransformScope(layerStart !== null ? 'layer' : 'all');

      showToast(
        mode === 'combine'
          ? `Trazado combinado en el glifo «${target.char || target.name}». Vista previa actualizada.`
          : `Glifo «${target.char || target.name}» reemplazado con el nuevo trazado SVG.`,
        'success'
      );
    },
    [commitPendingTransform, pushUndoSnapshot, showToast]
  );

  const advanceUndoCapturedRef = useRef<boolean>(false);

  const handleAdvanceWidthChange = useCallback(
    (nextWidth: number) => {
      if (!advanceUndoCapturedRef.current) {
        pushUndoSnapshot(font.glyphs);
        advanceUndoCapturedRef.current = true;
      }
      setFont((prev) => ({
        ...prev,
        glyphs: prev.glyphs.map((g) =>
          g.id === selectedGlyphId
            ? { ...g, advanceWidth: Math.max(0, Math.round(nextWidth)), isModified: true }
            : g
        ),
      }));
    },
    [font.glyphs, selectedGlyphId, pushUndoSnapshot]
  );

  const handleAdvanceWidthCommit = useCallback(() => {
    advanceUndoCapturedRef.current = false;
  }, []);

  const handleCenterGlyph = useCallback(() => {
    const currentFont = commitPendingTransform();
    const target = currentFont.glyphs.find((g) => g.id === selectedGlyphId);
    if (!target || target.commands.length === 0) return;

    const b = getPathBounds(target.commands);
    if (!b) return;
    const dx = Math.round(target.advanceWidth / 2 - b.cx);
    if (dx === 0) return;

    pushUndoSnapshot(currentFont.glyphs);
    setFont({
      ...currentFont,
      glyphs: currentFont.glyphs.map((g) =>
        g.id === selectedGlyphId
          ? {
              ...g,
              commands: sanitizeCommandsForFont(
                transformCommands(g.commands, { ...DEFAULT_TRANSFORM, dx })
              ),
              isModified: true,
            }
          : g
      ),
    });
  }, [commitPendingTransform, selectedGlyphId, pushUndoSnapshot]);

  const handleAutoFitAdvance = useCallback(() => {
    const currentFont = commitPendingTransform();
    const target = currentFont.glyphs.find((g) => g.id === selectedGlyphId);
    if (!target || target.commands.length === 0) return;

    const b = getPathBounds(target.commands);
    if (!b) return;
    const sideBearing = Math.round(currentFont.metrics.unitsPerEm * 0.075);
    const dx = Math.round(sideBearing - b.x1);
    const nextAdvance = Math.max(
      Math.round(currentFont.metrics.unitsPerEm * 0.2),
      Math.round(b.width + sideBearing * 2)
    );

    pushUndoSnapshot(currentFont.glyphs);
    setFont({
      ...currentFont,
      glyphs: currentFont.glyphs.map((g) =>
        g.id === selectedGlyphId
          ? {
              ...g,
              commands: sanitizeCommandsForFont(
                transformCommands(g.commands, { ...DEFAULT_TRANSFORM, dx })
              ),
              advanceWidth: nextAdvance,
              isModified: true,
            }
          : g
      ),
    });
  }, [commitPendingTransform, selectedGlyphId, pushUndoSnapshot]);

  const handleRestoreOriginal = useCallback(() => {
    pushUndoSnapshot(font.glyphs);
    setTransform(DEFAULT_TRANSFORM);
    setTransformScope('all');
    setFont((prev) => ({
      ...prev,
      glyphs: prev.glyphs.map((g) =>
        g.id === selectedGlyphId
          ? {
              ...g,
              commands: cloneCommands(g.originalCommands),
              advanceWidth: g.originalAdvanceWidth,
              lastLayerStart: null,
              isModified: false,
            }
          : g
      ),
    }));
  }, [font.glyphs, selectedGlyphId, pushUndoSnapshot]);

  const handleClearGlyph = useCallback(() => {
    pushUndoSnapshot(font.glyphs);
    setTransform(DEFAULT_TRANSFORM);
    setTransformScope('all');
    setFont((prev) => ({
      ...prev,
      glyphs: prev.glyphs.map((g) =>
        g.id === selectedGlyphId
          ? {
              ...g,
              commands: [],
              lastLayerStart: null,
              isModified: true,
            }
          : g
      ),
    }));
  }, [font.glyphs, selectedGlyphId, pushUndoSnapshot]);

  const handleUndo = useCallback(() => {
    if (!isIdentityTransform(transform)) {
      setTransform(DEFAULT_TRANSFORM);
      return;
    }
    if (undoStack.length === 0) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    const currentSnapshot = font.glyphs.map((g) => ({
      ...g,
      commands: cloneCommands(g.commands),
    }));
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s.slice(-(MAX_HISTORY - 1)), currentSnapshot]);
    setFont((f) => ({ ...f, glyphs: prevSnapshot }));
    setTransform(DEFAULT_TRANSFORM);
  }, [transform, undoStack, font.glyphs]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    const currentSnapshot = font.glyphs.map((g) => ({
      ...g,
      commands: cloneCommands(g.commands),
    }));
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s.slice(-(MAX_HISTORY - 1)), currentSnapshot]);
    setFont((f) => ({ ...f, glyphs: nextSnapshot }));
    setTransform(DEFAULT_TRANSFORM);
  }, [redoStack, font.glyphs]);

  const handleJumpNextMissing = useCallback(() => {
    commitPendingTransform();
    const missingList = SPANISH_ESSENTIAL_CHARS.map((s) =>
      font.glyphs.find((g) => g.unicode === s.unicode)
    ).filter((g): g is EditableGlyph => Boolean(g && g.commands.length === 0));

    if (missingList.length === 0) return;
    const currentIdx = missingList.findIndex((g) => g.id === selectedGlyphId);
    const nextTarget = missingList[(currentIdx + 1) % missingList.length];
    setFilterMode('spanish_missing');
    setSearchQuery('');
    setSelectedGlyphId(nextTarget.id);
    setTransform(DEFAULT_TRANSFORM);
    setTransformScope('all');
  }, [commitPendingTransform, font.glyphs, selectedGlyphId]);

  const handleUpdateFontMeta = useCallback(
    (updates: {
      familyName: string;
      styleName: string;
      ascender: number;
      descender: number;
      xHeight: number;
    }) => {
      setFont((prev) => ({
        ...prev,
        familyName: updates.familyName,
        styleName: updates.styleName,
        metrics: {
          ...prev.metrics,
          ascender: updates.ascender,
          descender: updates.descender,
          xHeight: updates.xHeight,
        },
      }));
      showToast('Propiedades de la fuente actualizadas.', 'success');
    },
    [showToast]
  );

  // Support ticket submission (local list + EmailJS email + Firestore record)
  const handleSubmitTicket = useCallback(
    (payload: {
      category: string;
      priority: string;
      email: string;
      subject: string;
      description: string;
      attachmentName: string | null;
    }) => {
      const code = `ÑS-${Math.floor(4900 + Math.random() * 4900)}`;
      setTickets((prev) => [
        {
          code,
          subject: payload.subject,
          category: payload.category,
          status: 'Enviado',
        },
        ...prev,
      ]);
      showToast(`Ticket ${code} enviado al soporte de GlifoES.`, 'success');

      // EmailJS (correo al equipo de soporte) — no bloquea la interfaz
      sendSupportTicketEmail({
        ticketCode: code,
        email: payload.email,
        category: payload.category,
        priority: payload.priority,
        subject: payload.subject,
        description: payload.description,
        attachmentName: payload.attachmentName,
      })
        .then(() => {
          showToast(`Correo de soporte enviado para el ticket ${code}.`, 'info');
        })
        .catch((err) => {
          if (err instanceof IntegrationNotConfiguredError) {
            showToast(
              'Ticket registrado. EmailJS no está configurado: el correo no se ha enviado.',
              'info'
            );
          } else {
            console.error(err);
            showToast(
              'Ticket registrado, pero no se pudo enviar el correo de soporte.',
              'error'
            );
          }
        });

      // Firestore (registro del ticket) — no bloquea la interfaz
      saveSupportTicket({
        code,
        category: payload.category,
        priority: payload.priority,
        email: payload.email,
        subject: payload.subject,
        description: payload.description,
        attachmentName: payload.attachmentName,
        uid: userId,
      })
        .then(() => {
          showToast(`Ticket ${code} registrado en Firestore.`, 'info');
        })
        .catch((err) => {
          if (err instanceof IntegrationNotConfiguredError) {
            showToast(
              'Firebase no está configurado: el ticket no se ha registrado en la nube.',
              'info'
            );
          } else {
            console.error(err);
            showToast('No se pudo registrar el ticket en Firestore.', 'error');
          }
        });

      return code;
    },
    [showToast, userId]
  );

  // ---------------------------------------------------------------------------
  // Cloud projects (Firebase Firestore: colección "proyectos_fuentes")
  // ---------------------------------------------------------------------------

  const refreshCloudProjects = useCallback(async () => {
    if (!userId) return;
    setIsLoadingProjects(true);
    try {
      const list = await listFontProjects(userId);
      setCloudProjects(list);
    } catch (err) {
      if (err instanceof IntegrationNotConfiguredError) {
        setCloudProjects([]);
      } else {
        console.error(err);
        showToast('No se pudieron cargar los proyectos de la nube.', 'error');
      }
    } finally {
      setIsLoadingProjects(false);
    }
  }, [userId, showToast]);

  const handleOpenProjects = useCallback(() => {
    setIsProjectsOpen(true);
    refreshCloudProjects();
  }, [refreshCloudProjects]);

  const handleSaveProject = useCallback(async () => {
    if (!userId) {
      showToast('Inicia sesión para guardar proyectos en la nube.', 'error');
      setIsLoginOpen(true);
      return;
    }
    setIsSavingProject(true);
    try {
      const effective = commitPendingTransform();
      await saveFontProject(userId, effective);
      showToast(`Proyecto "${effective.familyName}" guardado en la nube.`, 'success');
      refreshCloudProjects();
    } catch (err) {
      if (err instanceof IntegrationNotConfiguredError) {
        showToast(
          'Firebase no está configurado (src/config/integrations.ts): no se pudo guardar en la nube.',
          'error'
        );
      } else {
        console.error(err);
        showToast('No se pudo guardar el proyecto en la nube.', 'error');
      }
    } finally {
      setIsSavingProject(false);
    }
  }, [userId, commitPendingTransform, showToast, refreshCloudProjects]);

  const handleLoadProject = useCallback(
    async (projectId: string) => {
      try {
        const loaded = await getFontProject(projectId);
        if (!loaded || !Array.isArray(loaded.glyphs) || loaded.glyphs.length === 0) {
          showToast('No se pudo recuperar el proyecto guardado.', 'error');
          return;
        }
        setFont(loaded);
        setUndoStack([]);
        setRedoStack([]);
        setTransform(DEFAULT_TRANSFORM);
        setTransformScope('all');
        const firstMissing = SPANISH_ESSENTIAL_CHARS.map((s) =>
          loaded.glyphs.find((g) => g.unicode === s.unicode)
        ).find((g) => g && g.commands.length === 0);
        const nextSelected = firstMissing ?? loaded.glyphs[1] ?? loaded.glyphs[0];
        if (nextSelected) setSelectedGlyphId(nextSelected.id);
        setIsProjectsOpen(false);
        showToast(`Proyecto "${loaded.familyName}" cargado desde la nube.`, 'success');
      } catch (err) {
        if (err instanceof IntegrationNotConfiguredError) {
          showToast(
            'Firebase no está configurado (src/config/integrations.ts): no se pudo cargar.',
            'error'
          );
        } else {
          console.error(err);
          showToast('No se pudo cargar el proyecto desde la nube.', 'error');
        }
      }
    },
    [showToast]
  );

  const handleDeleteProject = useCallback(
    async (projectId: string) => {
      try {
        await deleteFontProject(projectId);
        setCloudProjects((prev) => prev.filter((p) => p.id !== projectId));
        showToast('Proyecto eliminado de la nube.', 'success');
      } catch (err) {
        if (err instanceof IntegrationNotConfiguredError) {
          showToast('Firebase no está configurado: no se pudo eliminar.', 'error');
        } else {
          console.error(err);
          showToast('No se pudo eliminar el proyecto.', 'error');
        }
      }
    },
    [showToast]
  );

  const handleLogout = useCallback(async () => {
    await signOutUser();
    setUserEmail(null);
    setUserId(null);
    setCloudProjects([]);
    showToast('Sesión cerrada.', 'info');
  }, [showToast]);

  // Keyboard shortcuts in Studio Editor tab
  useEffect(() => {
    if (activeView !== 'studio' || activeTab !== 'editor') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isEditingInput) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        if (isEditingInput) return;
        e.preventDefault();
        handleRedo();
        return;
      }

      if (isEditingInput || selectedGlyph.commands.length === 0) return;

      const step = e.shiftKey ? 25 : e.altKey ? 1 : 5;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setTransform((t) => ({ ...t, dx: t.dx - step }));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setTransform((t) => ({ ...t, dx: t.dx + step }));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setTransform((t) => ({ ...t, dy: t.dy + step }));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setTransform((t) => ({ ...t, dy: t.dy - step }));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, activeTab, handleUndo, handleRedo, selectedGlyph.commands.length]);

  // Global drag & drop when inside Studio
  const dragDepthRef = useRef<number>(0);

  const handleWindowDragEnter = (e: React.DragEvent) => {
    if (activeView !== 'studio') return;
    e.preventDefault();
    dragDepthRef.current++;
    if (e.dataTransfer.types.includes('Files')) {
      setIsDraggingFont(true);
    }
  };

  const handleWindowDragLeave = (e: React.DragEvent) => {
    if (activeView !== 'studio') return;
    e.preventDefault();
    dragDepthRef.current--;
    if (dragDepthRef.current <= 0) {
      dragDepthRef.current = 0;
      setIsDraggingFont(false);
    }
  };

  const handleWindowDragOver = (e: React.DragEvent) => {
    if (activeView !== 'studio') return;
    e.preventDefault();
  };

  const handleWindowDrop = (e: React.DragEvent) => {
    if (activeView !== 'studio') return;
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDraggingFont(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'svg') {
      handleImportSvg(file, 'replace');
    } else if (ext && ['ttf', 'otf', 'woff'].includes(ext)) {
      handleUploadFontFile(file);
    }
  };

  return (
    <>
      {activeView === 'landing' ? (
        <LandingPage
          onOpenEditor={handleOpenEditor}
          onOpenLoginModal={() => {
            setLoginNotice(null);
            setIsLoginOpen(true);
          }}
          onDirectLogin={(email) => {
            setUserEmail(email);
            setLoginNotice(null);
            setActiveView('studio');
            setActiveTab('editor');
            showToast(`Sesión iniciada como ${email}.`, 'success');
          }}
        />
      ) : (
        <div
          onDragEnter={handleWindowDragEnter}
          onDragLeave={handleWindowDragLeave}
          onDragOver={handleWindowDragOver}
          onDrop={handleWindowDrop}
          className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#0B0F17] text-[#F8FAFC]"
        >
          {/* Global Top Bar + Sub-bar Tabs */}
          <TopBar
            font={font}
            liveFontFamily={liveFontFamily}
            previewText={previewText}
            onPreviewTextChange={setPreviewText}
            activeTab={activeTab}
            onActiveTabChange={handleTabChange}
            userEmail={userEmail}
            onBackToLanding={() => {
              commitPendingTransform();
              setActiveView('landing');
            }}
            onOpenLogin={() => setIsLoginOpen(true)}
            onLogout={handleLogout}
            onRenameFont={handleRenameFont}
            onSaveProject={handleSaveProject}
            onOpenProjects={handleOpenProjects}
            isSavingProject={isSavingProject}
            onUploadFile={handleUploadFontFile}
            onDownloadTtf={handleDownloadTtf}
            isExporting={isExporting}
          />

          {/* Main Studio Body (Tab 1: Editor de Glifos | Tab 2: Importación SVG y Trazado) */}
          <main className="flex flex-1 min-h-0 overflow-hidden">
            {activeTab === 'editor' ? (
              <>
                <GlyphMap
                  glyphs={font.glyphs}
                  metrics={font.metrics}
                  selectedGlyphId={selectedGlyph.id}
                  onSelectGlyph={handleSelectGlyph}
                  filterMode={filterMode}
                  onFilterModeChange={setFilterMode}
                  searchQuery={searchQuery}
                  onSearchQueryChange={setSearchQuery}
                  unicodeFormat={unicodeFormat}
                  onJumpNextMissing={handleJumpNextMissing}
                  missingSpanishCount={missingSpanishCount}
                />

                <GlyphCanvas
                  glyph={selectedGlyph}
                  metrics={font.metrics}
                  transform={transform}
                  transformScope={transformScope}
                  onTransformChange={setTransform}
                  onAdvanceWidthChange={handleAdvanceWidthChange}
                  onAdvanceWidthCommit={handleAdvanceWidthCommit}
                  onOpenSettings={() => setIsSettingsOpen(true)}
                  unicodeFormat={unicodeFormat}
                  canUndo={undoStack.length > 0 || !isIdentityTransform(transform)}
                  canRedo={redoStack.length > 0}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                />

                <GlyphInspector
                  glyph={selectedGlyph}
                  allGlyphs={font.glyphs}
                  transform={transform}
                  transformScope={transformScope}
                  onTransformChange={setTransform}
                  onTransformScopeChange={handleTransformScopeChange}
                  onCommitTransform={() => {
                    commitPendingTransform();
                    showToast('Transformación fijada en el glifo.', 'info');
                  }}
                  onResetTransform={() => setTransform(DEFAULT_TRANSFORM)}
                  onAdvanceWidthChange={handleAdvanceWidthChange}
                  onAdvanceWidthCommit={handleAdvanceWidthCommit}
                  onCloneFromGlyph={handleCloneFromGlyph}
                  onSmartSpanishRepair={handleSmartSpanishRepair}
                  onAddDiacritic={handleAddDiacritic}
                  onImportSvg={handleImportSvg}
                  onCenterGlyph={handleCenterGlyph}
                  onAutoFitAdvance={handleAutoFitAdvance}
                  onRestoreOriginal={handleRestoreOriginal}
                  onClearGlyph={handleClearGlyph}
                />
              </>
            ) : (
              <SvgTraceTab
                glyphs={font.glyphs}
                metrics={font.metrics}
                selectedGlyphId={selectedGlyph.id}
                onSelectGlyph={handleSelectGlyph}
                onApplyTracedPath={handleApplyTracedPath}
                onNotify={showToast}
              />
            )}
          </main>

          {/* Fixed Studio Bottom Footer */}
          <footer className="flex h-9 shrink-0 items-center justify-between gap-4 border-t border-[#1E293B] bg-[#0F1522] px-4 text-[11px] text-[#94A3B8]">
            <div className="flex items-center gap-2 min-w-0 truncate">
              <span className="font-semibold text-[#F8FAFC] shrink-0">GlifoES</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">
                Versión 1.4.0 · Edición Español · Desarrollado por Adolfo Gelabert · Active Creative Studios
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsSupportOpen(true)}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300 hover:text-[#3B82F6] transition-colors whitespace-nowrap shrink-0"
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>Generar ticket de soporte</span>
            </button>
          </footer>

          {/* Full-Window Drag & Drop Overlay */}
          {isDraggingFont && (
            <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F17]/85 backdrop-blur-xs">
              <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-[#3B82F6] bg-[#131A26] px-12 py-10 text-center">
                <Upload className="h-9 w-9 text-[#3B82F6] mb-3" />
                <p className="text-base font-semibold text-white">
                  Suelta aquí tu archivo de fuente o SVG
                </p>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  Formatos compatibles: .ttf, .otf, .woff (fuente completa) o .svg (glifo actual)
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Vista 2: Modal de Acceso ("Acceder a GlifoES") — obligatorio para el editor */}
      {isLoginOpen && (
        <LoginModal
          notice={loginNotice}
          onLoginSuccess={(email) => {
            setUserEmail(email);
            setLoginNotice(null);
            setIsLoginOpen(false);
            setActiveView('studio');
            setActiveTab('editor');
            showToast(`Bienvenido a GlifoES, ${email}`, 'success');
          }}
          onClose={() => {
            setIsLoginOpen(false);
            setLoginNotice(null);
          }}
        />
      )}

      {/* Font Properties Modal */}
      {isSettingsOpen && (
        <FontSettingsModal
          font={font}
          unicodeFormat={unicodeFormat}
          onUnicodeFormatChange={setUnicodeFormat}
          onUpdateFontMeta={handleUpdateFontMeta}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      {/* Cloud Projects Panel ("Mis proyectos") */}
      {isProjectsOpen && (
        <ProjectsPanel
          projects={cloudProjects}
          isLoading={isLoadingProjects}
          onLoad={handleLoadProject}
          onDelete={handleDeleteProject}
          onClose={() => setIsProjectsOpen(false)}
        />
      )}

      {/* Support Ticket Modal */}
      {isSupportOpen && (
        <SupportTicketModal
          defaultEmail={userEmail ?? undefined}
          tickets={tickets}
          onSubmitTicket={handleSubmitTicket}
          onClose={() => setIsSupportOpen(false)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          className={`fixed bottom-12 right-4 z-50 max-w-sm rounded-lg border px-4 py-2.5 text-xs font-medium shadow-xl ${
            toast.tone === 'error'
              ? 'border-[#991B1B] bg-[#2A0E12] text-red-200'
              : toast.tone === 'success'
                ? 'border-emerald-500/40 bg-[#0E201A] text-emerald-200'
                : 'border-[#1E293B] bg-[#131A26] text-slate-200'
          }`}
        >
          {toast.message}
        </div>
      )}
    </>
  );
}
