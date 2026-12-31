/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CLINIC_ID?: string;
  readonly VITE_RECEPTION_PIN?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
