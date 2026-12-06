import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Шрифты лежат в проекте (пакеты @fontsource, лицензия OFL-1.1), с чужих серверов не грузятся.
import '@fontsource-variable/geologica'
import '@fontsource-variable/golos-text'
// Рукописный шрифт только для приветствия на «Моих проектах»
import '@fontsource/bad-script/400.css'
import './styles/tokens.css'
import './styles/base.css'
import { AuthProvider } from './auth'
import { I18nProvider } from './i18n'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <AuthProvider><App /></AuthProvider>
    </I18nProvider>
  </StrictMode>,
)
