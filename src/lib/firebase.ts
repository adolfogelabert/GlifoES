/**
 * Integración con Firebase (Authentication + Cloud Firestore).
 *
 * El SDK modular de Firebase v10+ se carga desde el CDN oficial de Google
 * (gstatic) mediante importación dinámica: firebase-app.js, firebase-auth.js
 * y firebase-firestore.js. No añade peso al bundle de producción.
 *
 * Si `firebaseConfig` aún contiene valores placeholder, ninguna función
 * contacta con Firebase: se lanza un error claro y controlado.
 */
import type { EditableFont } from '../types/font';
import { firebaseConfig, isFirebaseConfigured } from '../config/integrations';

const SDK_BASE = 'https://www.gstatic.com/firebasejs/10.12.2';

type AnyModule = Record<string, any>;

export class IntegrationNotConfiguredError extends Error {}

interface FirebaseRuntime {
  auth: any;
  db: any;
  authApi: AnyModule;
  fsApi: AnyModule;
}

let runtimePromise: Promise<FirebaseRuntime> | null = null;

function loadSdkModule(file: string): Promise<AnyModule> {
  // URL completa al CDN: se resuelve en tiempo de ejecución en el navegador.
  return import(/* @vite-ignore */ `${SDK_BASE}/${file}`) as Promise<AnyModule>;
}

async function getRuntime(): Promise<FirebaseRuntime> {
  if (!isFirebaseConfigured()) {
    throw new IntegrationNotConfiguredError(
      'Firebase no está configurado. Edita src/config/integrations.ts con tus credenciales reales.'
    );
  }
  if (!runtimePromise) {
    runtimePromise = (async () => {
      const [appMod, authMod, firestoreMod] = await Promise.all([
        loadSdkModule('firebase-app.js'),
        loadSdkModule('firebase-auth.js'),
        loadSdkModule('firebase-firestore.js'),
      ]);
      const app = appMod.initializeApp(firebaseConfig);
      return {
        auth: authMod.getAuth(app),
        db: firestoreMod.getFirestore(app),
        authApi: authMod,
        fsApi: firestoreMod,
      };
    })();
  }
  return runtimePromise;
}

/** Traduce los códigos de error de Firebase Auth a mensajes claros en español. */
export function mapAuthError(err: unknown): string {
  const code = String((err as any)?.code ?? '');
  switch (code) {
    case 'auth/invalid-email':
      return 'El correo electrónico no es válido.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos.';
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta registrada con ese correo electrónico.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos fallidos. Espera unos minutos y vuelve a intentarlo.';
    case 'auth/network-request-failed':
      return 'Error de red al conectar con Firebase. Comprueba tu conexión.';
    case 'auth/operation-not-allowed':
      return 'El acceso con correo y contraseña no está habilitado en tu proyecto Firebase.';
    case 'auth/user-disabled':
      return 'Esta cuenta ha sido deshabilitada.';
    default:
      return (err as any)?.message || 'Error de autenticación. Inténtalo de nuevo.';
  }
}

function rethrowFriendly(err: unknown): never {
  if (err instanceof IntegrationNotConfiguredError) throw err;
  const mapped = mapAuthError(err);
  throw new Error(mapped);
}

// ---------------------------------------------------------------------------
// Autenticación (Firebase Auth)
// ---------------------------------------------------------------------------

export interface AuthUser {
  uid: string;
  email: string | null;
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  try {
    const { auth, authApi } = await getRuntime();
    const cred = await authApi.signInWithEmailAndPassword(auth, email, password);
    return { uid: cred.user.uid, email: cred.user.email };
  } catch (err) {
    rethrowFriendly(err);
  }
}

export async function signUp(email: string, password: string): Promise<AuthUser> {
  try {
    const { auth, authApi } = await getRuntime();
    const cred = await authApi.createUserWithEmailAndPassword(auth, email, password);
    return { uid: cred.user.uid, email: cred.user.email };
  } catch (err) {
    rethrowFriendly(err);
  }
}

export async function sendPasswordReset(email: string): Promise<void> {
  try {
    const { auth, authApi } = await getRuntime();
    await authApi.sendPasswordResetEmail(auth, email);
  } catch (err) {
    rethrowFriendly(err);
  }
}

export async function signOutUser(): Promise<void> {
  try {
    const { auth, authApi } = await getRuntime();
    await authApi.signOut(auth);
  } catch (err) {
    if (err instanceof IntegrationNotConfiguredError) return;
    console.error('Error al cerrar sesión:', err);
  }
}

/**
 * Usuario autenticado actual (`auth.currentUser`) de forma síncrona tras
 * cargar el SDK. Devuelve `null` si no hay sesión activa.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const { auth } = await getRuntime();
    const u = auth.currentUser;
    return u ? { uid: u.uid, email: u.email } : null;
  } catch {
    return null;
  }
}

/**
 * Observa el estado de sesión. Devuelve una función de cancelación.
 * Si Firebase no está configurado, informa de "sin sesión" y no observa nada.
 */
export async function subscribeAuth(
  onChange: (user: AuthUser | null) => void
): Promise<() => void> {
  try {
    const { auth, authApi } = await getRuntime();
    return authApi.onAuthStateChanged(auth, (u: any) => {
      onChange(u ? { uid: u.uid, email: u.email } : null);
    });
  } catch (err) {
    if (!(err instanceof IntegrationNotConfiguredError)) {
      console.error('Error al observar la sesión de Firebase:', err);
    }
    onChange(null);
    return () => {};
  }
}

// ---------------------------------------------------------------------------
// Base de datos (Cloud Firestore)
// ---------------------------------------------------------------------------

const PROJECTS_COLLECTION = 'proyectos_fuentes';
const TICKETS_COLLECTION = 'tickets_soporte';

export interface CloudProjectSummary {
  id: string;
  nombreFuente: string;
  styleName: string;
  glyphCount: number;
  modifiedCount: number;
  fecha: string;
}

/**
 * Guarda (o actualiza) el proyecto de fuente del usuario en la colección
 * `proyectos_fuentes`: nombre de la fuente, glifos serializados en JSON
 * (comandos de trazado) y fecha de actualización.
 */
export async function saveFontProject(uid: string, font: EditableFont): Promise<CloudProjectSummary> {
  const { db, fsApi } = await getRuntime();
  const payload = {
    uid,
    nombreFuente: font.familyName,
    styleName: font.styleName,
    glyphCount: font.glyphs.length,
    modifiedCount: font.glyphs.filter((g) => g.isModified).length,
    // Glifos editados serializados en JSON (trazados tipo SVG) + métricas
    proyectoJson: JSON.stringify(font),
    fechaActualizacion: new Date().toISOString(),
  };

  // Upsert por (uid + nombre de fuente): no requiere índices compuestos.
  const snap = await fsApi.getDocs(
    fsApi.query(fsApi.collection(db, PROJECTS_COLLECTION), fsApi.where('uid', '==', uid))
  );
  const existing = snap.docs.find((d: any) => d.data().nombreFuente === font.familyName);

  if (existing) {
    await fsApi.setDoc(existing.ref, payload, { merge: true });
    return {
      id: existing.id,
      nombreFuente: payload.nombreFuente,
      styleName: payload.styleName,
      glyphCount: payload.glyphCount,
      modifiedCount: payload.modifiedCount,
      fecha: payload.fechaActualizacion,
    };
  }

  const docRef = await fsApi.addDoc(fsApi.collection(db, PROJECTS_COLLECTION), payload);
  return {
    id: docRef.id,
    nombreFuente: payload.nombreFuente,
    styleName: payload.styleName,
    glyphCount: payload.glyphCount,
    modifiedCount: payload.modifiedCount,
    fecha: payload.fechaActualizacion,
  };
}

export async function listFontProjects(uid: string): Promise<CloudProjectSummary[]> {
  const { db, fsApi } = await getRuntime();
  const snap = await fsApi.getDocs(
    fsApi.query(fsApi.collection(db, PROJECTS_COLLECTION), fsApi.where('uid', '==', uid))
  );
  const projects: CloudProjectSummary[] = snap.docs.map((d: any) => {
    const data = d.data();
    return {
      id: d.id,
      nombreFuente: data.nombreFuente || 'Sin nombre',
      styleName: data.styleName || 'Regular',
      glyphCount: data.glyphCount ?? 0,
      modifiedCount: data.modifiedCount ?? 0,
      fecha: data.fechaActualizacion || '',
    };
  });
  return projects.sort((a, b) => (b.fecha > a.fecha ? 1 : -1));
}

/** Recarga un proyecto guardado y lo devuelve como EditableFont. */
export async function getFontProject(id: string): Promise<EditableFont | null> {
  const { db, fsApi } = await getRuntime();
  const ref = fsApi.doc(db, PROJECTS_COLLECTION, id);
  const snap = await fsApi.getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data();
  try {
    return JSON.parse(data.proyectoJson) as EditableFont;
  } catch {
    return null;
  }
}

export async function deleteFontProject(id: string): Promise<void> {
  const { db, fsApi } = await getRuntime();
  await fsApi.deleteDoc(fsApi.doc(db, PROJECTS_COLLECTION, id));
}

export interface SupportTicketRecord {
  code: string;
  category: string;
  priority: string;
  email: string;
  subject: string;
  description: string;
  attachmentName: string | null;
  uid: string | null;
}

/** Registra el ticket de soporte en la colección `tickets_soporte`. */
export async function saveSupportTicket(record: SupportTicketRecord): Promise<void> {
  const { db, fsApi } = await getRuntime();
  await fsApi.addDoc(fsApi.collection(db, TICKETS_COLLECTION), {
    ...record,
    fecha: new Date().toISOString(),
  });
}
