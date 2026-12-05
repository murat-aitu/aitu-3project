/** Режим реального API включается адресом бэкенда в `VITE_API_URL` (например, в `web/.env.local`). */
export const USE_REAL_API = Boolean(import.meta.env.VITE_API_URL)
