import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'

// Coming back to a page from the browser's back/forward cache (for example after signing out) reloads it,
// so personal details that were on screen are never shown again and nothing on it can be used.
window.addEventListener('pageshow', (e) => { if (e.persisted) window.location.reload(); });

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)