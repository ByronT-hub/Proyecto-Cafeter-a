import { formatearDinero } from "../helpers";
import useQuiosco from "../hooks/useQuiosco";
import ResumenProducto from "./ResumenProducto";
import { useAuth } from "../hooks/useAuth";
import { useNavigate } from "react-router-dom";

export default function Resumen() {
  // Extraer del contexto
  const {
    pedido,
    total,
    handleSubmitNuevaOrden,
    vaciarCarrito,       // 👈 usamos esto para limpiar el carrito siempre
  } = useQuiosco();

  const { logout } = useAuth({}); // 👈 lo dejamos para no romper nada, aunque ya no lo usamos
  const navigate = useNavigate();

  const comprobarPedido = () => pedido.length === 0;

  const handleSubmit = async (e) => {
    e.preventDefault();

    // 1) Crear el pedido en Laravel (ya no le pasamos logout)
    await handleSubmitNuevaOrden();

    // 2) Limpiar el carrito en el sidebar + localStorage
    vaciarCarrito();

    // 3) Mandar al usuario al checkout
    navigate("/checkout");
  };

  return (
    <aside className="w-72 h-screen overflow-y-scroll p-5 bg-white border-l">
      <h1 className="text-3xl font-bold">Mi Pedido</h1>
      <p className="text-lg my-4">
        Aquí podrás ver el resumen y totales de tu pedido
      </p>

      <div className="py-4 space-y-3">
        {pedido.length === 0 ? (
          <p className="text-center text-sm text-gray-600">
            No hay elementos en tu pedido aún
          </p>
        ) : (
          pedido.map((producto) => (
            <ResumenProducto key={producto.id} producto={producto} />
          ))
        )}
      </div>

      <p className="text-lg mt-6">
        <span className="font-bold">Total:</span> {formatearDinero(total)}
      </p>

      {/* ÚNICO botón: Confirmar pedido */}
      <form className="w-full" onSubmit={handleSubmit}>
        <div className="mt-4">
          <input
            type="submit"
            value="Confirmar Pedido"
            disabled={comprobarPedido()}
            className={`px-5 py-2 rounded uppercase font-bold text-white text-center w-full cursor-pointer
              ${
                comprobarPedido()
                  ? "bg-gray-300 cursor-not-allowed"
                  : "bg-indigo-600 hover:bg-indigo-800"
              }`}
          />
        </div>
      </form>
    </aside>
  );
}
