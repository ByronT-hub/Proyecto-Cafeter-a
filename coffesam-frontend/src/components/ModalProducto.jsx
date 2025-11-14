import { useState, useEffect } from "react"
import useQuiosco from "../hooks/useQuiosco"
import { formatearDinero } from "../helpers"

export default function ModalProducto() {
  const { producto, handleClickModal, handleAgregarPedido, pedido } = useQuiosco()
  const [cantidad, setCantidad] = useState(1)
  const [edicion, setEdicion] = useState(false)

  useEffect(() => {
    const existe = pedido.some(p => p.id === producto.id)
    if (existe) {
      const prod = pedido.find(p => p.id === producto.id)
      setCantidad(prod.cantidad)
      setEdicion(true)
    } else {
      setCantidad(1)
      setEdicion(false)
    }
  }, [producto, pedido])

  if (!producto || !producto.id) return null

  return (
    <div className="md:flex items-center gap-10">
      <div className="md:w-1/3">
        <img
          src={`/img/${producto.imagen}.jpg`}
          alt={`Imagen de ${producto.nombre}`}
          className="w-full h-auto rounded"
        />
      </div>

      <div className="md:w-2/3">
        <div className="flex justify-end">
          <button onClick={handleClickModal} className="text-gray-500 hover:text-gray-700" aria-label="Cerrar">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
              <path fillRule="evenodd" d="M5.47 5.47a.75.75 0 0 1 1.06 0L12 10.94l5.47-5.47a.75.75 0 1 1 1.06 1.06L13.06 12l5.47 5.47a.75.75 0 1 1-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 0 1-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        <h1 className="text-3xl font-bold mt-2">{producto.nombre}</h1>
        <p className="mt-3 font-black text-4xl text-amber-500">
          {formatearDinero(producto.precio)}
        </p>

        <div className="flex items-center gap-4 mt-6">
          <button
            type="button"
            onClick={() => setCantidad(c => (c > 1 ? c - 1 : c))}
            className="p-2 border rounded hover:bg-gray-50"
            aria-label="Disminuir"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
              <path fillRule="evenodd" d="M4.5 12a.75.75 0 0 1 .75-.75h13.5a.75.75 0 0 1 0 1.5H5.25A.75.75 0 0 1 4.5 12Z" clipRule="evenodd" />
            </svg>
          </button>

          <p className="text-2xl w-10 text-center">{cantidad}</p>

          <button
            type="button"
            onClick={() => setCantidad(c => (c < 5 ? c + 1 : c))}
            className="p-2 border rounded hover:bg-gray-50"
            aria-label="Aumentar"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
              <path fillRule="evenodd" d="M12 4.5a.75.75 0 0 1 .75.75V11h5.75a.75.75 0 0 1 0 1.5H12.75v5.75a.75.75 0 0 1-1.5 0V12.5H5.5a.75.75 0 0 1 0-1.5h5.75V5.25A.75.75 0 0 1 12 4.5Z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            handleAgregarPedido({ ...producto, cantidad })
            handleClickModal()
          }}
          className="bg-indigo-600 hover:bg-indigo-800 text-white w-full mt-6 p-3 uppercase font-bold rounded"
        >
          {edicion ? "Guardar Cambios" : "Agregar al Pedido"}
        </button>
      </div>
    </div>
  )
}
