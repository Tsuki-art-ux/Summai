import React from 'react'
import { createRoot } from 'react-dom/client'
import Onboarding from './App'
import '@/style.css'

const root = document.getElementById('root')
if (root) {
  createRoot(root).render(
    <React.StrictMode>
      <Onboarding />
    </React.StrictMode>
  )
}
