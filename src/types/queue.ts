// LOCKED shared contract — single source of truth across Patient, Reception, and TV views.
export type DoctorStatus = 'OPEN' | 'BREAK' | 'CLOSED';
export type TokenPriority = 'NORMAL' | 'URGENT';
export type TokenStatus = 'WAITING' | 'SERVING' | 'DONE' | 'SKIPPED';
export type Language = 'en' | 'hi';

export interface Clinic {
  id: string;
  name: string;
  doctor_name: string;
  status: DoctorStatus;
  status_note: string;
  current_token: number;
  last_issued_token: number;
  avg_mins_per_patient: number;
  updated_at: string;
}

export interface QueueToken {
  id: string;
  clinic_id: string;
  token_number: number;
  patient_label: string;
  phone: string | null;
  priority: TokenPriority;
  status: TokenStatus;
  created_at: string;
  served_at: string | null;
  completed_at: string | null;
}

export type ConnectionState =
  | { status: 'connecting' }
  | { status: 'live'; lastUpdatedAt: string }
  | { status: 'offline'; lastSavedAt: string | null; reason: string };

export interface QueueSnapshot {
  clinic: Clinic;
  tokens: QueueToken[];
  servingToken: QueueToken | null;
  waitingQueue: QueueToken[]; // ALWAYS sorted: URGENT first, then token_number ASC
  connection: ConnectionState;
}
