import useSWR from 'swr'
import clienteAxios from '../config/axios'
import Producto from '../components/Producto'

export default function Productos() {

  const token = localStorage.getItem('AUTH_TOKEN')
  const fetcher = () => clienteAxios('/api/productos', {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }).then(datos => datos.data)

  const { data, error, isLoading } = useSWR('/api/productos', fetcher, {refreshInterval: 10000})
  

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-slate-900/80 rounded-3xl border border-slate-800">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-200 text-sm">Cargando listado de productos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[60vh] bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 rounded-3xl border border-slate-800/70 shadow-2xl p-6 sm:p-8">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className='text-3xl sm:text-4xl font-black text-white'>Productos</h1>
          <p className='text-slate-300 mt-2 text-sm sm:text-base max-w-xl'>
            Maneja la disponibilidad desde aquí: activa o desactiva productos del menú
            sin afectar el historial de órdenes.
          </p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-slate-900/80 border border-slate-700 text-[11px] text-slate-300 uppercase tracking-wide">
          Panel de administración
        </div>
      </header>

      <div className='grid gap-5 grid-cols-1 md:grid-cols-2 xl:grid-cols-3'>
        {data.data.map(producto => (
          <Producto
            key={producto.imagen}
            producto={producto}
            botonDisponible={true}
          />
        ))}
      </div>
    </div>
  )
}
