/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the hosted scoring service (spec section 3). */
  readonly VITE_SCORING_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
