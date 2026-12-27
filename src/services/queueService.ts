// TEMPORARY MOCK — Member 1's Supabase files are not yet present in this repo.
// Replace this module (and src/hooks/useClinicQueue.ts) cleanly when feat/backend-sync merges.
// Supports localStorage persistence + BroadcastChannel cross-tab real-time sync for live demos.

import type {
  Clinic,
  ConnectionState,
  DoctorStatus,
  QueueSnapshot,
  QueueToken,
  TokenPriority,
  TokenStatus,
} from '../types/queue';
import { calculateRollingAvgMins, DEFAULT_AVG_MINS, sortWaitingQueue } from '../lib/waitTime';

const CLINIC_ID = import.meta.env.VITE_CLINIC_ID || 'bihta-phc';

const STORAGE_PREFIX = 'waitless_rural_queue_v1:';
const CHANNEL_NAME = 'waitless_rural_queue_sync_v1';

export interface IssueTokenInput {
  clinicId: string;
  patientLabel?: string;
  phone?: string;
  priority?: TokenPriority;
}

interface StoredQueueRecord {
  clinic: Clinic;
  tokens: QueueToken[];
  savedAt: string;
}

type QueueListener = (snapshot: QueueSnapshot) => void;

const memoryStore = new Map<string, StoredQueueRecord>();
const listenersByClinic = new Map<string, Set<QueueListener>>();

let broadcastChannel: BroadcastChannel | null = null;
let storageListenerAttached = false;

function getStorageKey(clinicId: string): string {
  return `${STORAGE_PREFIX}${clinicId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isDoctorStatus(value: unknown): value is DoctorStatus {
  return value === 'OPEN' || value === 'BREAK' || value === 'CLOSED';
}

function isTokenPriority(value: unknown): value is TokenPriority {
  return value === 'NORMAL' || value === 'URGENT';
}

function isTokenStatus(value: unknown): value is TokenStatus {
  return value === 'WAITING' || value === 'SERVING' || value === 'DONE' || value === 'SKIPPED';
}

function isValidClinic(value: unknown): value is Clinic {
  if (!isRecord(value)) return false;
  return (
    typeof value['id'] === 'string' &&
    typeof value['name'] === 'string' &&
    typeof value['doctor_name'] === 'string' &&
    isDoctorStatus(value['status']) &&
    typeof value['status_note'] === 'string' &&
    typeof value['current_token'] === 'number' &&
    typeof value['last_issued_token'] === 'number' &&
    typeof value['avg_mins_per_patient'] === 'number' &&
    typeof value['updated_at'] === 'string'
  );
}

function isValidToken(value: unknown): value is QueueToken {
  if (!isRecord(value)) return false;
  return (
    typeof value['id'] === 'string' &&
    typeof value['clinic_id'] === 'string' &&
    typeof value['token_number'] === 'number' &&
    typeof value['patient_label'] === 'string' &&
    (value['phone'] === null || typeof value['phone'] === 'string') &&
    isTokenPriority(value['priority']) &&
    isTokenStatus(value['status']) &&
    typeof value['created_at'] === 'string' &&
    (value['served_at'] === null || typeof value['served_at'] === 'string') &&
    (value['completed_at'] === null || typeof value['completed_at'] === 'string')
  );
}

function parseStoredRecord(raw: string | null): StoredQueueRecord | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    if (!isValidClinic(parsed['clinic'])) return null;
    if (!Array.isArray(parsed['tokens'])) return null;
    if (!parsed['tokens'].every(isValidToken)) return null;
    if (typeof parsed['savedAt'] !== 'string') return null;
    return {
      clinic: parsed['clinic'],
      tokens: parsed['tokens'],
      savedAt: parsed['savedAt'],
    };
  } catch {
    return null;
  }
}

function createSeedRecord(clinicId: string): StoredQueueRecord {
  const nowMs = Date.now();
  const isoAt = (offsetMs: number) => new Date(nowMs + offsetMs).toISOString();
  const nowIso = isoAt(0);

  const clinic: Clinic = {
    id: clinicId,
    name: 'Primary Health Centre, Bihta',
    doctor_name: 'Dr. R.K. Verma (General OPD)',
    status: 'OPEN',
    status_note: '',
    current_token: 12,
    last_issued_token: 18,
    avg_mins_per_patient: DEFAULT_AVG_MINS,
    updated_at: nowIso,
  };

  const tokens: QueueToken[] = [
    {
      id: `${clinicId}-tok-12`,
      clinic_id: clinicId,
      token_number: 12,
      patient_label: 'Ramesh Kumar',
      phone: null,
      priority: 'NORMAL',
      status: 'SERVING',
      created_at: isoAt(-28 * 60_000),
      served_at: isoAt(-3 * 60_000),
      completed_at: null,
    },
    {
      id: `${clinicId}-tok-13`,
      clinic_id: clinicId,
      token_number: 13,
      patient_label: 'Sunita Devi',
      phone: null,
      priority: 'NORMAL',
      status: 'WAITING',
      created_at: isoAt(-25 * 60_000),
      served_at: null,
      completed_at: null,
    },
    {
      id: `${clinicId}-tok-14`,
      clinic_id: clinicId,
      token_number: 14,
      patient_label: 'Mohan Prasad',
      phone: null,
      priority: 'URGENT',
      status: 'WAITING',
      created_at: isoAt(-22 * 60_000),
      served_at: null,
      completed_at: null,
    },
    {
      id: `${clinicId}-tok-15`,
      clinic_id: clinicId,
      token_number: 15,
      patient_label: 'Walk-in #15',
      phone: null,
      priority: 'NORMAL',
      status: 'WAITING',
      created_at: isoAt(-18 * 60_000),
      served_at: null,
      completed_at: null,
    },
    {
      id: `${clinicId}-tok-16`,
      clinic_id: clinicId,
      token_number: 16,
      patient_label: 'Asha Kumari',
      phone: null,
      priority: 'NORMAL',
      status: 'WAITING',
      created_at: isoAt(-14 * 60_000),
      served_at: null,
      completed_at: null,
    },
    {
      id: `${clinicId}-tok-17`,
      clinic_id: clinicId,
      token_number: 17,
      patient_label: 'Walk-in #17',
      phone: null,
      priority: 'NORMAL',
      status: 'WAITING',
      created_at: isoAt(-9 * 60_000),
      served_at: null,
      completed_at: null,
    },
    {
      id: `${clinicId}-tok-18`,
      clinic_id: clinicId,
      token_number: 18,
      patient_label: 'Suresh Yadav',
      phone: null,
      priority: 'NORMAL',
      status: 'WAITING',
      created_at: isoAt(-5 * 60_000),
      served_at: null,
      completed_at: null,
    },
  ];

  return { clinic, tokens, savedAt: nowIso };
}

function buildConnectionState(savedAt: string): ConnectionState {
  const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
  if (!isOnline) {
    return {
      status: 'offline',
      lastSavedAt: savedAt,
      reason: 'No internet connection',
    };
  }
  return {
    status: 'live',
    lastUpdatedAt: savedAt,
  };
}

function buildSnapshot(record: StoredQueueRecord): QueueSnapshot {
  const waitingQueue = sortWaitingQueue(record.tokens);
  const servingToken = record.tokens.find((token) => token.status === 'SERVING') ?? null;
  return {
    clinic: { ...record.clinic },
    tokens: record.tokens.map((token) => ({ ...token })),
    servingToken: servingToken ? { ...servingToken } : null,
    waitingQueue: waitingQueue.map((token) => ({ ...token })),
    connection: buildConnectionState(record.savedAt),
  };
}

function readRecordFromStorage(clinicId: string): StoredQueueRecord | null {
  try {
    return parseStoredRecord(window.localStorage.getItem(getStorageKey(clinicId)));
  } catch {
    return null;
  }
}

function writeRecordToStorage(record: StoredQueueRecord): void {
  try {
    window.localStorage.setItem(getStorageKey(record.clinic.id), JSON.stringify(record));
  } catch {
    // Storage quota or privacy mode — keep in-memory state working smoothly.
  }
}

function ensureRecord(clinicId: string): StoredQueueRecord {
  const fromMemory = memoryStore.get(clinicId);
  if (fromMemory) {
    return fromMemory;
  }
  if (typeof window !== 'undefined') {
    const fromStorage = readRecordFromStorage(clinicId);
    if (fromStorage) {
      memoryStore.set(clinicId, fromStorage);
      return fromStorage;
    }
  }
  const seeded = createSeedRecord(clinicId);
  memoryStore.set(clinicId, seeded);
  if (typeof window !== 'undefined') {
    writeRecordToStorage(seeded);
  }
  return seeded;
}

function notifyClinicListeners(clinicId: string): void {
  const listeners = listenersByClinic.get(clinicId);
  if (!listeners || listeners.size === 0) return;
  const snapshot = buildSnapshot(ensureRecord(clinicId));
  listeners.forEach((listener) => {
    listener(snapshot);
  });
}

function getBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!broadcastChannel) {
    broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
    broadcastChannel.addEventListener('message', (event: MessageEvent<unknown>) => {
      if (!isRecord(event.data) || typeof event.data['clinicId'] !== 'string') return;
      const clinicId = event.data['clinicId'];
      const latest = readRecordFromStorage(clinicId);
      if (latest) {
        memoryStore.set(clinicId, latest);
      }
      notifyClinicListeners(clinicId);
    });
  }
  return broadcastChannel;
}

function attachStorageListener(): void {
  if (typeof window === 'undefined' || storageListenerAttached) return;
  storageListenerAttached = true;
  window.addEventListener('storage', (event: StorageEvent) => {
    if (!event.key || !event.key.startsWith(STORAGE_PREFIX)) return;
    const clinicId = event.key.slice(STORAGE_PREFIX.length);
    const parsed = parseStoredRecord(event.newValue);
    if (parsed) {
      memoryStore.set(clinicId, parsed);
      notifyClinicListeners(clinicId);
    }
  });
}

function commitRecord(record: StoredQueueRecord): QueueSnapshot {
  const nowIso = new Date().toISOString();
  const nextRecord: StoredQueueRecord = {
    clinic: { ...record.clinic, updated_at: nowIso },
    tokens: record.tokens,
    savedAt: nowIso,
  };
  memoryStore.set(nextRecord.clinic.id, nextRecord);
  if (typeof window !== 'undefined') {
    writeRecordToStorage(nextRecord);
    getBroadcastChannel()?.postMessage({ clinicId: nextRecord.clinic.id });
  }
  notifyClinicListeners(nextRecord.clinic.id);
  return buildSnapshot(nextRecord);
}

function findClinicIdForToken(tokenId: string): string {
  for (const [clinicId, record] of memoryStore.entries()) {
    if (record.tokens.some((token) => token.id === tokenId)) {
      return clinicId;
    }
  }
  const defaultRecord = ensureRecord(CLINIC_ID);
  if (defaultRecord.tokens.some((token) => token.id === tokenId)) {
    return CLINIC_ID;
  }
  throw new Error(`Token not found: ${tokenId}`);
}

function createUniqueId(clinicId: string, tokenNumber: number): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${clinicId}-tok-${tokenNumber}-${Date.now()}`;
}

export function loadCachedSnapshot(clinicId: string): QueueSnapshot {
  return buildSnapshot(ensureRecord(clinicId));
}

export function subscribeClinicMock(clinicId: string, listener: QueueListener): () => void {
  attachStorageListener();
  getBroadcastChannel();

  let set = listenersByClinic.get(clinicId);
  if (!set) {
    set = new Set<QueueListener>();
    listenersByClinic.set(clinicId, set);
  }
  set.add(listener);
  listener(buildSnapshot(ensureRecord(clinicId)));

  return () => {
    const current = listenersByClinic.get(clinicId);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      listenersByClinic.delete(clinicId);
    }
  };
}

export async function issueToken(params: IssueTokenInput): Promise<QueueToken> {
  const { clinicId, patientLabel = '', phone, priority = 'NORMAL' } = params;
  const record = ensureRecord(clinicId);
  const nextTokenNumber = record.clinic.last_issued_token + 1;
  const trimmedLabel = patientLabel.trim();
  const trimmedPhone = phone ? phone.trim() : '';

  const newToken: QueueToken = {
    id: createUniqueId(clinicId, nextTokenNumber),
    clinic_id: clinicId,
    token_number: nextTokenNumber,
    patient_label: trimmedLabel || `Walk-in #${nextTokenNumber}`,
    phone: trimmedPhone || null,
    priority,
    status: 'WAITING',
    created_at: new Date().toISOString(),
    served_at: null,
    completed_at: null,
  };

  commitRecord({
    clinic: {
      ...record.clinic,
      last_issued_token: nextTokenNumber,
    },
    tokens: [...record.tokens, newToken],
    savedAt: new Date().toISOString(),
  });

  return { ...newToken };
}

export async function callNextPatient(clinicId: string): Promise<QueueToken | null> {
  const record = ensureRecord(clinicId);
  const nowIso = new Date().toISOString();

  const updatedTokens = record.tokens.map((token) =>
    token.status === 'SERVING'
      ? { ...token, status: 'DONE' as const, completed_at: nowIso }
      : token,
  );

  const sortedWaiting = sortWaitingQueue(updatedTokens);
  const nextWaiting = sortedWaiting[0] ?? null;

  const avgMins = calculateRollingAvgMins(updatedTokens, record.clinic.avg_mins_per_patient);

  if (!nextWaiting) {
    commitRecord({
      clinic: {
        ...record.clinic,
        avg_mins_per_patient: avgMins,
      },
      tokens: updatedTokens,
      savedAt: nowIso,
    });
    return null;
  }

  const servedToken: QueueToken = {
    ...nextWaiting,
    status: 'SERVING',
    served_at: nowIso,
  };

  const finalTokens = updatedTokens.map((token) =>
    token.id === servedToken.id ? servedToken : token,
  );

  commitRecord({
    clinic: {
      ...record.clinic,
      current_token: servedToken.token_number,
      avg_mins_per_patient: avgMins,
    },
    tokens: finalTokens,
    savedAt: nowIso,
  });

  return { ...servedToken };
}

export async function toggleDoctorStatus(
  clinicId: string,
  status: DoctorStatus,
  note: string = '',
): Promise<void> {
  const record = ensureRecord(clinicId);
  commitRecord({
    clinic: {
      ...record.clinic,
      status,
      status_note: note.trim(),
    },
    tokens: record.tokens,
    savedAt: new Date().toISOString(),
  });
}

export async function markUrgent(tokenId: string, priority: TokenPriority): Promise<void> {
  const clinicId = findClinicIdForToken(tokenId);
  const record = ensureRecord(clinicId);
  const updatedTokens = record.tokens.map((token) =>
    token.id === tokenId ? { ...token, priority } : token,
  );
  commitRecord({
    clinic: record.clinic,
    tokens: updatedTokens,
    savedAt: new Date().toISOString(),
  });
}

export async function skipToken(tokenId: string): Promise<void> {
  const clinicId = findClinicIdForToken(tokenId);
  const record = ensureRecord(clinicId);
  const nowIso = new Date().toISOString();
  const updatedTokens = record.tokens.map((token) =>
    token.id === tokenId ? { ...token, status: 'SKIPPED' as const, completed_at: nowIso } : token,
  );
  commitRecord({
    clinic: record.clinic,
    tokens: updatedTokens,
    savedAt: nowIso,
  });
}

export async function resetDemo(clinicId: string): Promise<void> {
  const seeded = createSeedRecord(clinicId);
  commitRecord(seeded);
}
