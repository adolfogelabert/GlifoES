/**
 * Configuración centralizada de servicios externos (Firebase y EmailJS).
 *
 * Sustituye los valores placeholder ("TU_...") por tus credenciales reales.
 * Mientras sigan con valores placeholder, la aplicación NO llama a los
 * servicios externos y muestra avisos claros en lugar de fallar.
 */

export const firebaseConfig = {
  apiKey: 'AIzaSyAlRFJhx1tgtobCKnjlXmGSYZHgls_HQHY',
  authDomain: 'glifoes.firebaseapp.com',
  projectId: 'glifoes',
  storageBucket: 'glifoes.firebasestorage.app',
  messagingSenderId: '682692373151',
  appId: '1:682692373151:web:452ef506030fb98683d0aa',
};

export const EMAILJS_CONFIG = {
  PUBLIC_KEY: 'N45YrIfKASGWRDuIN',
  SERVICE_ID: 'service_6btju5l',
  TEMPLATE_ID: 'template_m7tvt8e',
};

const isPlaceholder = (value: string): boolean =>
  !value || value.trim() === '' || value.trim().startsWith('TU_');

export function isFirebaseConfigured(): boolean {
  return !Object.values(firebaseConfig).some(isPlaceholder);
}

export function isEmailJSConfigured(): boolean {
  return !Object.values(EMAILJS_CONFIG).some(isPlaceholder);
}
