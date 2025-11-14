// src/layouts/AuthLayout.jsx
import { Outlet } from 'react-router-dom'

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 px-4">
      {/* Aquí solo se renderiza la página hija (Login, Registro, etc.)
          sin logo ni columna extra */}
      <Outlet />
    </div>
  )
}
