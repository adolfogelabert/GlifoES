/**
 * Configuración centralizada de servicios externos (Firebase y EmailJS).
 *
 * Sustituye los valores placeholder ("TU_...") por tus credenciales reales.
 * Mientras sigan con valores placeholder, la aplicación NO llama a los
 * servicios externos y muestra avisos claros en lugar de fallar.
 */

export const firebaseConfig = {
  apiKey: 'TU_API_KEY',
  authDomain: 'TU_AUTH_DOMAIN',
  projectId: 'TU_PROJECT_ID',
  storageBucket: 'TU_STORAGE_BUCKET',
  messagingSenderId: 'TU_SENDER_ID',
  appId: 'TU_APP_ID',
};

export const EMAILJS_CONFIG = {
  PUBLIC_KEY: 'TU_EMAILJS_PUBLIC_KEY',
  SERVICE_ID: 'TU_EMAILJS_SERVICE_ID',
  TEMPLATE_ID: 'TU_EMAILJS_TEMPLATE_ID',
};

const isPlaceholder = (value: string): boolean =>
  !value || value.trim() === '' || value.trim().startsWith('TU_');

export function isFirebaseConfigured(): boolean {
  return !Object.values(firebaseConfig).some(isPlaceholder);
}

export function isEmailJSConfigured(): boolean {
  return !Object.values(EMAILJS_CONFIG).some(isPlaceholder);
}
