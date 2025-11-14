import useQuiosco from "../hooks/useQuiosco";

// Mapeo seguro: elegimos el nombre del archivo de icono según el NOMBRE de la categoría,
// ignorando lo que venga en BD. Ajusta aquí si tus archivos se llaman distinto.
const ICONO_POR_NOMBRE = {
  "Café": "cafe",
  "Donas": "dona",
  "Galletas": "galleta",       // ojo: singular si tu archivo es icono_galleta.svg
  "Hamburguesas": "hamburguesa",
  "Pasteles": "pastel",
  "Pizzas": "pizza",
};

export default function Categoria({ categoria }) {
  const { handleClickCategoria, categoriaActual } = useQuiosco();

  const { id, nombre } = categoria;
  const activa = categoriaActual?.id === id;

  // Elegimos icono por nombre; si no existe en el mapa, intenta usar el que venga en la BD
  const iconoSeguro =
    ICONO_POR_NOMBRE[nombre] ??
    categoria.icono ??                      // fallback al campo de BD si existe
    "cafe";                                 // último fallback para no romper la UI

  return (
    <div
      className={`${activa ? "bg-amber-400" : "bg-white"} flex items-center gap-4 border w-full p-3 hover:bg-amber-400 cursor-pointer`}
      onClick={() => handleClickCategoria(id)}
    >
      <img
        alt={`Imagen Icono ${nombre}`}
        src={`/img/icono_${iconoSeguro}.svg`}
        className="w-12"
      />
      <button
        className="text-lg font-bold cursor-pointer truncate"
        type="button"
      >
        {nombre}
      </button>
    </div>
  );
}
