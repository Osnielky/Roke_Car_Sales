/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GCS_PROJECT_ID: string
  readonly VITE_GCS_BUCKET_NAME: string
  readonly VITE_GCS_ACCESS_TOKEN: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}