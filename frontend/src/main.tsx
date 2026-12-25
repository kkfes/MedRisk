import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { createApi } from './api'
import { SessionStore } from './auth/sessionStore'
import { listenForInstallOffer } from './device/install'
import { registerWorker } from './device/push'

import '@fontsource-variable/onest/index.css'
import './styles/tokens.css'
import './styles/components.css'
import './styles/app.css'
import './styles/home.css'
import './styles/what-if.css'
import './styles/screenings.css'
import './styles/doctor-sheet.css'

const container = document.getElementById('root')
if (!container) {
  throw new Error('The element #root was not found in index.html.')
}

listenForInstallOffer()
void registerWorker()

const session = new SessionStore(window.sessionStorage)

createRoot(container).render(
  <StrictMode>
    <App api={createApi(session)} session={session} />
  </StrictMode>,
)
