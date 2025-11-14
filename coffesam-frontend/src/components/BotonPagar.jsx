import { useNavigate } from "react-router-dom";
// Si tu hook ya maneja el carrito, lo usamos para deshabilitar el botón cuando esté vacío
import useQuiosco from "../hooks/useQuiosco";

export default function BotonPagar() {
  const navigate = useNavigate();
  const { carrito } = useQuiosco?.() || { carrito: [] }; // fallback por si no existe

  const disabled = !carrito || carrito.length === 0;

  return (
    <button
      onClick={() => navigate("/checkout")}
      disabled={disabled}
      className={`w-full mt-3 rounded px-4 py-2 font-bold text-white
        ${disabled ? "bg-slate-500 cursor-not-allowed" : "bg-emerald-600 hover:bg-emerald-700"}`}
      title={disabled ? "Agrega productos antes de pagar" : "Ir a pagar"}
    >
      Ir a pagar
    </button>
  );
}
