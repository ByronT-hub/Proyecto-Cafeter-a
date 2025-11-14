// src/context/QuioscoProvider.jsx
import { createContext, useState, useEffect } from 'react'
import { toast } from 'react-toastify'
import clienteAxios from '../config/axios'

const QuioscoContext = createContext()

const QuioscoProvider = ({ children }) => {
  // Estado principal
  const [categorias, setCategorias] = useState([])
  const [categoriaActual, setCategoriaActual] = useState({})
  const [productos, setProductos] = useState([])
  const [modal, setModal] = useState(false)
  const [producto, setProducto] = useState({})
  const [pedido, setPedido] = useState([])
  const [total, setTotal] = useState(0)

  // === CATEGORÍAS (con token) ===
  const obtenerCategorias = async () => {
    const token = localStorage.getItem('AUTH_TOKEN')
    try {
      const { data } = await clienteAxios('/api/categorias', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      setCategorias(data.data)
      if (data.data?.length) setCategoriaActual(data.data[0])
    } catch (error) {
      console.log(error)
      toast.error('No se pudieron cargar las categorías')
    }
  }

  // === PRODUCTOS (con token) ===
  const obtenerProductos = async () => {
    const token = localStorage.getItem('AUTH_TOKEN')
    try {
      const { data } = await clienteAxios('/api/productos', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      setProductos(data.data || [])
    } catch (e) {
      console.log(e)
      toast.error('No se pudieron cargar los productos')
    }
  }

  // Carga inicial
  useEffect(() => {
    obtenerCategorias()
    obtenerProductos()
  }, [])

  // Cargar carrito guardado al iniciar la app
  useEffect(() => {
    const guardado = localStorage.getItem('CARRITO_COFFESAM')
    if (guardado) {
      try {
        setPedido(JSON.parse(guardado))
      } catch (e) {
        console.warn('Carrito corrupto, limpiando…')
        localStorage.removeItem('CARRITO_COFFESAM')
      }
    }
  }, [])

  // Guardar cada vez que cambie el carrito
  useEffect(() => {
    localStorage.setItem('CARRITO_COFFESAM', JSON.stringify(pedido))
  }, [pedido])

  // Recalcular total cuando cambia el pedido
  useEffect(() => {
    const nuevoTotal = pedido.reduce((acc, p) => acc + (p.precio * p.cantidad), 0)
    setTotal(nuevoTotal)
  }, [pedido])

  // Cambiar de categoría
  const handleClickCategoria = id => {
    const categoria = categorias.find(cat => cat.id === id)
    if (categoria) setCategoriaActual(categoria)
  }

  // Modal y selección de producto
  const handleClickModal = () => setModal(!modal)
  const handleSetProducto = (prod) => setProducto(prod)

  // Agregar/editar producto en pedido
  const handleAgregarPedido = ({ categoria_id, imagen, ...prod }) => {
    const existe = pedido.some(p => p.id === prod.id)
    if (existe) {
      const pedidoActualizado = pedido.map(p => p.id === prod.id ? prod : p)
      setPedido(pedidoActualizado)
      toast.success('Cambios guardados correctamente')
    } else {
      setPedido([...pedido, prod])
      toast.success('Producto agregado al pedido')
    }
  }

  const handleEditarCantidad = id => {
    const prod = pedido.find(p => p.id === id)
    if (prod) {
      setProducto(prod)
      setModal(true)
    }
  }

  const handleEliminarProducto = id => {
    const pedidoActualizado = pedido.filter(p => p.id !== id)
    setPedido(pedidoActualizado)
    toast.success('Producto eliminado del pedido')
  }

  const handleCancelarPedido = () => setPedido([])

  // === CREAR NUEVO PEDIDO ===
  const handleSubmitNuevaOrden = async (logout) => {
    const token = localStorage.getItem('AUTH_TOKEN')
    try {
      const { data } = await clienteAxios.post(
        '/api/pedidos',
        {
          total,
          productos: pedido.map(producto => ({
            id: producto.id,
            cantidad: producto.cantidad
          }))
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )
      toast.success(data.message || 'Pedido realizado correctamente')

      // 👇 YA NO VACIAMOS EL PEDIDO AQUÍ
      // setTimeout(() => setPedido([]), 1000)

      // 👇 Tampoco cerramos sesión (esto ya lo habías quitado):
      // setTimeout(() => {
      //   localStorage.removeItem('AUTH_TOKEN')
      //   if (typeof logout === 'function') logout()
      // }, 3000)
    } catch (error) {
      console.log(error)
      const msg = error?.response?.data?.message || 'No se pudo crear el pedido'
      toast.error(msg)
    }
  }

  // === COMPLETAR PEDIDO (después de handleSubmitNuevaOrden) ===
  const handleClickCompletarPedido = async id => {
    const token = localStorage.getItem('AUTH_TOKEN')
    try {
      await clienteAxios.put(`/api/pedidos/${id}`, null, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      toast.success('Pedido completado')
      // Aquí podrías recargar listados si es necesario
    } catch (error) {
      console.log(error)
      toast.error('No se pudo completar el pedido')
    }
  }

  // === MARCAR PRODUCTO AGOTADO ===
  const handleClickProductoAgotado = async id => {
    const token = localStorage.getItem('AUTH_TOKEN')
    try {
      await clienteAxios.put(`/api/productos/${id}`, null, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      toast.success('Producto marcado como agotado')
      // Refrescar productos para reflejar el cambio
      obtenerProductos()
    } catch (error) {
      console.log(error)
      toast.error('No se pudo marcar como agotado')
    }
  }

  // === NUEVO: limpiar carrito al aprobar el pago ===
  const vaciarCarrito = () => {
    try {
      setPedido([])
      setProductos([])
      setTotal(0)
      localStorage.removeItem('COFFESAM_CART')
      localStorage.removeItem('carrito')
      sessionStorage.removeItem('COFFESAM_CART')
      localStorage.removeItem('CARRITO_COFFESAM') // tu clave actual
    } catch (e) {
      console.warn('No se pudo limpiar el carrito:', e)
    }
  }

  // === FILTRADO POR CATEGORÍA ===
  const productosFiltrados = productos.filter(
    p => (categoriaActual?.id ? p.categoria_id === categoriaActual.id : false)
  )

  return (
    <QuioscoContext.Provider
      value={{
        // categorías
        categorias,
        categoriaActual,
        handleClickCategoria,
        // productos
        productos,
        productosFiltrados,
        // modal/producto
        modal,
        handleClickModal,
        producto,
        handleSetProducto,
        // carrito
        pedido,
        handleAgregarPedido,
        handleEditarCantidad,
        handleEliminarProducto,
        // alias para cumplir la guía:
        handleEliminarProductoPedido: handleEliminarProducto,
        handleCancelarPedido,
        // total y pedido en backend
        total,
        handleSubmitNuevaOrden,
        handleClickCompletarPedido,
        handleClickProductoAgotado,
        // limpiar carrito al aprobar pago
        vaciarCarrito
      }}
    >
      {children}
    </QuioscoContext.Provider>
  )
}

export { QuioscoProvider }
export default QuioscoContext
