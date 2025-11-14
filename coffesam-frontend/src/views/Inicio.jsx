import useSWR from 'swr'
import Producto from '../components/Producto'
import clienteAxios from '../config/axios'
import useQuisco from '../hooks/useQuiosco'

export default function Inicio() {

  const { categoriaActual } = useQuisco()

  // Consulta SWR
  const token = localStorage.getItem('AUTH_TOKEN');
  const fetcher = () => clienteAxios('/api/productos', {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }).then(data => data.data)

  const { data, error, isLoading } = useSWR('/api/productos', fetcher, {
    refreshInterval: 1000
  })

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-slate-900/80 rounded-3xl border border-slate-800">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-200 text-sm">Cargando productos...</p>
        </div>
      </div>
    );
  }

  const productos = data.data.filter(producto => producto.categoria_id === categoriaActual.id)

  return (
    <div className="min-h-[60vh] bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 rounded-3xl border border-slate-800/70 shadow-2xl p-6 sm:p-8">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-white drop-shadow">
            {categoriaActual.nombre}
          </h1>
          <p className="text-slate-300 mt-2 text-sm sm:text-base max-w-xl">
            Elige y personaliza tu pedido a continuación. Todo lo que selecciones se añadirá a tu carrito en tiempo real.
          </p>
        </div>
        <div className="px-4 py-2 rounded-full bg-slate-900/70 border border-slate-700 text-[11px] text-slate-300 uppercase tracking-wide">
          Menú Coffesam
        </div>
      </header>

      <div className="grid gap-5 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
        {productos.map(producto => (
          <Producto
            key={producto.imagen}
            producto={producto}
            botonAgregar={true}
          />
        ))}
      </div>
    </div>
  )
}
