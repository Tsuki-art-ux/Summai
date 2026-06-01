import React from 'react'
import { createRoot } from 'react-dom/client'
import SidePanel from './App'
import '@/style.css'

const root = document.getElementById('root')
if (root) {
  createRoot(root).render(
    <React.StrictMode>
      <SidePanel />
    </React.StrictMode>
  )
}
