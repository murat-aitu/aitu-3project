import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Шрифты лежат в проекте (пакеты @fontsource, лицензия OFL-1.1), с чужих серверов не грузятся.
import '@fontsource-variable/onest'
import '@fontsource-variable/inter'
import './styles/tokens.css'
import './styles/base.css'
import { I18nProvider } from './i18n'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
)
