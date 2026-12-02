/**
 * Reto de verificación anti-bots (captcha) ligero y sin dependencias:
 * suma aleatoria tipo "7 + 5 = ?" que se regenera tras cada intento.
 */

export interface CaptchaChallenge {
  question: string;
  answer: number;
}

export function generateCaptcha(): CaptchaChallenge {
  const a = 1 + Math.floor(Math.random() * 9);
  const b = 1 + Math.floor(Math.random() * 9);
  return { question: `${a} + ${b} = ?`, answer: a + b };
}

export function isCaptchaCorrect(challenge: CaptchaChallenge, value: string): boolean {
  const normalized = value.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return false;
  return Math.round(Number(normalized)) === challenge.answer;
}
