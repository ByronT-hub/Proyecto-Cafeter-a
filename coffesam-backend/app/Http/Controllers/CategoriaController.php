<?php

namespace App\Http\Controllers;

use App\Models\Categoria;
use App\Http\Resources\CategoriaResource;

class CategoriaController extends Controller
{
    public function index()
    {
        // Pública por ahora. Si querés, luego le metemos 'auth:sanctum'
        // Ordena por id para que el frontend siempre reciba el mismo orden.
        $cats = Categoria::orderBy('id')->get();

        return CategoriaResource::collection($cats);
    }
}
