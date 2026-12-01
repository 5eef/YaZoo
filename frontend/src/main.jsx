import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'

import './index.css'
import App from './App.jsx'
import { AuthProvider } from './contexts/AuthContext.jsx'
import { DemoBackendProvider } from './contexts/DemoBackendContext.jsx'
import { I18nProvider } from './contexts/I18nContext.jsx'
import { NotificationProvider } from './contexts/NotificationContext.jsx'
import { ThemeProvider } from './contexts/ThemeContext.jsx'
import { ToastProvider } from './contexts/ToastContext.jsx'
import { startFrontendMonitoring } from './lib/monitoring.js'

startFrontendMonitoring()

function trackPointer(event) {
  const root = document.documentElement
  if ((event.pointerType === 'mouse' || event.pointerType === 'touch')
    && root.dataset.pointer !== event.pointerType) {
    root.dataset.pointer = event.pointerType
  }
}

function positionSpotlight(event) {
  trackPointer(event)
  if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return
  const card = event.target.closest('[data-spotlight]')
  if (!card) return
  const bounds = card.getBoundingClientRect()
  card.style.setProperty('--spotlight-x', `${event.clientX - bounds.left}px`)
  card.style.setProperty('--spotlight-y', `${event.clientY - bounds.top}px`)
}

if (window.matchMedia('(hover: hover)').matches) {
  document.documentElement.dataset.pointer = 'mouse'
}

window.addEventListener('pointerover', positionSpotlight, { passive: true, capture: true })
window.addEventListener('pointermove', positionSpotlight, { passive: true, capture: true })
window.addEventListener('pointerdown', trackPointer, { passive: true, capture: true })

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <I18nProvider>
        <ThemeProvider>
          <DemoBackendProvider>
            <AuthProvider>
              <ToastProvider>
                <NotificationProvider>
                  <App />
                </NotificationProvider>
              </ToastProvider>
            </AuthProvider>
          </DemoBackendProvider>
        </ThemeProvider>
      </I18nProvider>
    </BrowserRouter>
  </StrictMode>,
)
