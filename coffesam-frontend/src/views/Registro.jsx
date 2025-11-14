import { createRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Alerta from '../components/Alerta'
import { useAuth } from '../hooks/useAuth'

export default function Registro() {

  const nameRef = createRef()
  const emailRef = createRef()
  const passwordRef = createRef()
  const passwordConfirmationRef = createRef()

  const [errores, setErrores] = useState([])
  const { registro } = useAuth({ middleware: 'guest', url: '/' })

  const handleSubmit = async e => {
    e.preventDefault()

    const datos = {
      name: nameRef.current.value,
      email: emailRef.current.value,
      password: passwordRef.current.value,
      password_confirmation: passwordConfirmationRef.current.value
    }

    registro(datos, setErrores)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 px-4">
      <div className="w-full max-w-2xl bg-slate-900/90 shadow-2xl rounded-2xl px-6 py-8 border border-slate-800/80 backdrop-blur">
        
        {/* Títulos */}
        <h1 className="text-3xl md:text-4xl font-black text-center text-white mb-1">
          Crea tu cuenta
        </h1>
        <p className="text-center text-slate-400 text-sm mb-6">
          y empieza a ordenar en Coffesam
        </p>

        {/* Texto informativo */}
        <div className="mb-6 text-slate-100">
          <p className="text-slate-300 text-sm text-center">
            Regístrate para guardar tus pedidos, ver tu historial de compras y
            pagar más rápido en tus próximas visitas.
          </p>
          <ul className="mt-3 text-sm space-y-1 text-slate-400">
            <li>• Guarda tus métodos de pago de forma segura.</li>
            <li>• Revisa tus pedidos anteriores en cualquier momento.</li>
            <li>• Accede a promociones exclusivas para clientes registrados.</li>
          </ul>
        </div>

        {/* Formulario */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4"
        >
          {errores && errores.map((error, i) => <Alerta key={i}>{error}</Alerta>)}

          <div className="mb-2">
            <label className="text-slate-100 text-sm" htmlFor="name">Nombre</label>
            <input
              type="text"
              id="name"
              className="mt-2 w-full p-3 bg-slate-950/70 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
              placeholder="Tu Nombre"
              ref={nameRef}
            />
          </div>

          <div className="mb-2">
            <label className="text-slate-100 text-sm" htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              className="mt-2 w-full p-3 bg-slate-950/70 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
              placeholder="Tu Email"
              ref={emailRef}
            />
          </div>

          <div className="mb-2">
            <label className="text-slate-100 text-sm" htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              className="mt-2 w-full p-3 bg-slate-950/70 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
              placeholder="Tu Password"
              ref={passwordRef}
            />
          </div>

          <div className="mb-4">
            <label className="text-slate-100 text-sm" htmlFor="password_confirmation">Repetir Password</label>
            <input
              type="password"
              id="password_confirmation"
              className="mt-2 w-full p-3 bg-slate-950/70 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
              placeholder="Repetir Password"
              ref={passwordConfirmationRef}
            />
          </div>

          <input
            type="submit"
            value="Crear Cuenta"
            className="bg-indigo-600 hover:bg-indigo-700 text-white w-full mt-2 p-3 uppercase font-bold cursor-pointer rounded-lg shadow-lg shadow-indigo-500/30 text-sm tracking-wide"
          />
        </form>

        <nav className="mt-6 text-center">
          <Link
            to="/auth/login"
            className="text-indigo-400 hover:text-indigo-300 hover:underline text-sm"
          >
            ¿Ya tienes cuenta? Inicia sesión
          </Link>
        </nav>
      </div>
    </div>
  )
}
