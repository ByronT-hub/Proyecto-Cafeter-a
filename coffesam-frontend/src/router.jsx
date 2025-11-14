// src/router.jsx
import { createBrowserRouter } from 'react-router-dom'
import Layout from './layouts/Layout'
import AuthLayout from './layouts/AuthLayout'
import AdminLayout from './layouts/AdminLayout'
import Inicio from './views/Inicio'
import Login from './views/Login'
import Registro from './views/Registro'
import Ordenes from './views/Ordenes'
import Productos from './views/Productos'
import Checkout from './views/Checkout'
import MisPedidos from "./views/MisPedidos";
import ComprobantePago from "./views/ComprobantePago";

const router = createBrowserRouter([

  {
  path: "/comprobante",
  element: <ComprobantePago />
},
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        index: true,
        element: <Inicio />
      },
      {
        path: 'checkout',          // <-- nueva ruta dentro del layout público
        element: <Checkout />
      }
    ]
  },

  {
  path: '/auth',
  element: <AuthLayout />,
  children: [
    { path: '/auth/login', element: <Login /> },
    { path: '/auth/registro', element: <Registro /> },
    { path: '/auth/mis-pedidos', element: <MisPedidos /> }, // ← nueva
  ]
},
  {
    path: '/auth',
    element: <AuthLayout />,
    children: [
      {
        path: '/auth/login',
        element: <Login />
      },
      {
        path: '/auth/registro',
        element: <Registro />
      }
    ]
  },
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [
      {
        index: true,
        element: <Ordenes />
      },
      {
        path: '/admin/productos',
        element: <Productos />
      }
    ]
  }

  
])



export default router
