/**
 * Integración con EmailJS (@emailjs/browser) cargado vía CDN.
 * El SDK se incluye con un <script> en index.html y expone `window.emailjs`.
 * Si EMAILJS_CONFIG aún contiene placeholders, no se envía nada.
 */
import { EMAILJS_CONFIG, isEmailJSConfigured } from '../config/integrations';
import { IntegrationNotConfiguredError } from './firebase';

declare global {
  interface Window {
    emailjs?: {
      init: (options: { publicKey: string }) => void;
      send: (
        serviceId: string,
        templateId: string,
        params: Record<string, unknown>
      ) => Promise<unknown>;
    };
  }
}

let initialized = false;

export interface SupportEmailParams {
  ticketCode: string;
  email: string;
  category: string;
  priority: string;
  subject: string;
  description: string;
  attachmentName: string | null;
}

/** Envía el ticket de soporte por correo mediante EmailJS. */
export async function sendSupportTicketEmail(params: SupportEmailParams): Promise<void> {
  if (!isEmailJSConfigured()) {
    throw new IntegrationNotConfiguredError(
      'EmailJS no está configurado. Edita src/config/integrations.ts con tus credenciales reales.'
    );
  }

  const sdk = window.emailjs;
  if (!sdk) {
    throw new Error('El SDK de EmailJS no se ha cargado. Comprueba la conexión o el <script> del CDN.');
  }

  if (!initialized) {
    sdk.init({ publicKey: EMAILJS_CONFIG.PUBLIC_KEY });
    initialized = true;
  }

  await sdk.send(EMAILJS_CONFIG.SERVICE_ID, EMAILJS_CONFIG.TEMPLATE_ID, {
    ticket_code: params.ticketCode,
    user_email: params.email,
    category: params.category,
    priority: params.priority,
    subject: params.subject,
    message: params.description,
    attachment_name: params.attachmentName || 'Ninguno',
    fecha: new Date().toLocaleString('es-ES'),
  });
}
