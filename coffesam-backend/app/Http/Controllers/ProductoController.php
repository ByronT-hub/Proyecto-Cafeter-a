<?php

namespace App\Http\Controllers;

use App\Models\Producto;
use App\Http\Resources\ProductoCollection;
use Illuminate\Http\Request;

class ProductoController extends Controller
{
    /**
     * Listar productos disponibles con filtros opcionales:
     *   - ?categoria_id=1
     *   - ?q=latte   (búsqueda por nombre)
     *   - ?limit=12  (límite de resultados, por defecto sin límite)
     *
     * Se mantiene el uso de ProductoCollection y ->get()
     * para NO cambiar el formato actual de la respuesta.
     */
    public function index(Request $request)
    {
        $q = Producto::where('disponible', 1);

        if ($request->filled('categoria_id')) {
            $q->where('categoria_id', (int) $request->query('categoria_id'));
        }

        if ($request->filled('q')) {
            $q->where('nombre', 'like', '%'.$request->query('q').'%');
        }

        // Orden consistente (como lo tenías)
        $q->orderBy('id', 'DESC');

        // Límite opcional sin paginación (no rompemos el frontend)
        if ($request->filled('limit')) {
            $q->limit((int) $request->query('limit', 12));
        }

        return new ProductoCollection($q->get());
    }

    /**
     * (Opcional) Mostrar un producto específico.
     * No uso Resource para no introducir cambios si tu frontend
     * ya espera el modelo directo.
     */
    public function show(Producto $producto)
    {
        return $producto;
    }

    /**
     * Actualizar producto (marcar como agotado)
     */
    public function update(Request $request, Producto $producto)
    {
        $producto->disponible = 0;
        $producto->save();

        return [
            'producto' => $producto
        ];
    }
}
