// src/layouts/Layout.jsx
import { Outlet, Link } from 'react-router-dom'
import Modal from 'react-modal'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

import Sidebar from '../components/Sidebar'
import Resumen from '../components/Resumen'
import ModalProducto from '../components/ModalProducto'

import useQuiosco from '../hooks/useQuiosco'   // <- ojo: con "i"
import { useAuth } from '../hooks/useAuth'

const customStyles = {
  content: {
    top: '50%',
    left: '50%',
    right: 'auto',
    bottom: 'auto',
    marginRight: '-50%',
    transform: 'translate(-50%, -50%)',
  },
}

Modal.setAppElement('#root')

export default function Layout() {
  useAuth({ middleware: 'auth' })   // protege todo lo que cuelga de este layout
  const { modal } = useQuiosco()

  return (
    <>
      {/* Header superior (nuevo) */}
      <header className="bg-indigo-600 text-white px-4 py-2 flex items-center justify-between">
        <h1 className="font-bold text-lg tracking-wide">Coffesam</h1>
        <nav className="flex gap-4 text-sm">
          <Link to="/" className="hover:underline">Inicio</Link>
          <Link to="/checkout" className="hover:underline">Checkout</Link>
          {/* 🔗 Link rápido a Mis pedidos */}
          <Link to="/auth/mis-pedidos" className="hover:underline">Mis pedidos</Link>
        </nav>
      </header>

      <div className='md:flex'>
        <Sidebar />

        <main className='flex-1 h-screen overflow-y-scroll bg-gray-100 p-3'>
          <Outlet />
        </main>

        <Resumen />
      </div>

      <Modal isOpen={modal} style={customStyles}>
        <ModalProducto />
      </Modal>

      <ToastContainer />
    </>
  )
}
