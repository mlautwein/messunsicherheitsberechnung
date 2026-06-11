/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ENGINE_BASE_URL?: string;
  readonly VITE_ENGINE_SCHEMA_VERSION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
