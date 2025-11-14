import useQuiosco from "../hooks/useQuiosco" // Importamos el custom hook
import Categoria from "./Categoria"
import { useAuth } from "../hooks/useAuth"

export default function Sidebar() {

  const { categorias } = useQuiosco()
  const { logout, user } = useAuth({ middleware: 'auth' })

  return (
    <aside className="md:w-72">
      <div className="p-4">
        <img 
          className="w-80"
          src="/img/logo.JPG"
          alt="Imagen Logo"
        />
        {/* ✅ usa la extensión y mayúsculas correctas */}
      </div>

      <p className="my-10 text-xl text-center font-semibold text-gray-700">
              Hola: <span className="text-indigo-600">{user?.name}</span>
            </p>
      
            <div className="mt-10">
              {categorias.map(categoria => (
                <Categoria 
                  key={categoria.id}
                  categoria={categoria}
                />
              ))}
            </div>
      
            <div className="my-5 px-5">
              <button
                type="button"
                className="text-center bg-red-600 hover:bg-red-700 w-full p-3 font-bold text-white rounded transition-colors"
                onClick={logout}
              >
                Cerrar Sesión
              </button>
            </div>
          </aside>
        )
      }