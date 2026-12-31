import type { Language } from '../types/queue';

export function normalizeIndianPhone(rawPhone: string | null | undefined): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits;
  }
  return digits.length >= 11 && digits.length <= 15 && !digits.startsWith('0') ? digits : null;
}

export function buildWhatsAppUrl(message: string, rawPhone?: string | null): string {
  const encoded = encodeURIComponent(message);
  const normalized = normalizeIndianPhone(rawPhone);
  if (normalized) {
    return `https://wa.me/${normalized}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export interface WhatsAppAlertUrlParams {
  phone?: string;
  clinicName: string;
  tokenNumber: number;
  currentToken: number | null;
  positionsAhead: number;
  etaMins: number;
  lang: Language;
  appUrl?: string;
}

export function buildWhatsAppAlertUrl(params: WhatsAppAlertUrlParams): string {
  const { phone, clinicName, tokenNumber, currentToken, positionsAhead, etaMins, lang, appUrl } =
    params;

  const resolvedUrl =
    appUrl ?? (typeof window !== 'undefined' ? window.location.origin : '');

  let message: string;
  if (lang === 'hi') {
    const servingPart = currentToken !== null ? `अभी टोकन #${currentToken} चल रहा है। ` : '';
    const aheadPart =
      positionsAhead === 0
        ? 'अभी आपका नंबर है।'
        : positionsAhead === 1
          ? '1 व्यक्ति आगे है'
          : `${positionsAhead} लोग आगे हैं`;
    const etaPart = positionsAhead > 0 ? ` (~${etaMins} मिनट)` : '';
    const linkPart = resolvedUrl ? ` लाइव देखें: ${resolvedUrl}` : '';
    message = `${clinicName}: आपका टोकन #${tokenNumber} है। ${servingPart}${aheadPart}${etaPart}।${linkPart}`;
  } else {
    const servingPart = currentToken !== null ? `Now serving #${currentToken}. ` : '';
    const aheadPart =
      positionsAhead === 0
        ? 'It is your turn now!'
        : positionsAhead === 1
          ? '1 person ahead'
          : `${positionsAhead} people ahead`;
    const etaPart = positionsAhead > 0 ? ` (~${etaMins} mins)` : '';
    const linkPart = resolvedUrl ? ` Track live: ${resolvedUrl}` : '';
    message = `${clinicName}: Your token is #${tokenNumber}. ${servingPart}${aheadPart}${etaPart}.${linkPart}`;
  }

  return buildWhatsAppUrl(message, phone);
}

export function buildWalkInSlipMessage(params: {
  lang: Language;
  clinicName: string;
  tokenNumber: number;
  patientLabel: string;
  isUrgent: boolean;
  appUrl: string;
}): string {
  const { lang, clinicName, tokenNumber, patientLabel, isUrgent, appUrl } = params;
  if (lang === 'hi') {
    const priorityTag = isUrgent ? ' (इमरजेंसी)' : '';
    return `${clinicName} — टोकन #${tokenNumber}${priorityTag} (${patientLabel}) जारी हुआ है। बिना ऐप लाइव नंबर देखें: ${appUrl}`;
  }
  const priorityTag = isUrgent ? ' (URGENT)' : '';
  return `${clinicName} — Token #${tokenNumber}${priorityTag} (${patientLabel}) issued. Track live without any app: ${appUrl}`;
}
