import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { TestLabPage } from './TestLabPage'

import '@fontsource-variable/onest/index.css'
import '../styles/tokens.css'
import '../styles/components.css'
import '../styles/app.css'
import './test-lab.css'

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <TestLabPage />
  </StrictMode>,
)
