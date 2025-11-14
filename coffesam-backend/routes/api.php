<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CategoriaController;
use App\Http\Controllers\ProductoController;
use App\Http\Controllers\PedidoController;
use App\Http\Controllers\Api\PaymentsController;
use App\Http\Controllers\ControladorPagos;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
| Prefijo base: /api
|--------------------------------------------------------------------------
*/

// ========================
// Rutas públicas (login/registro)
// ========================
Route::post('/registro', [AuthController::class, 'register']);
Route::post('/login',    [AuthController::class, 'login']);

// Pagos (puente hacia MS, si lo usas externamente)
Route::post('/payments/authorize', [PaymentsController::class, 'authorize']);

// Pedidos (modo prueba SIN token, útil para desarrollo local)
Route::post('/orders',                     [PedidoController::class, 'store']);   // crear pedido
Route::get('/orders/{pedido}',             [PedidoController::class, 'show']);    // ver pedido
Route::post('/orders/{pedido}/pay',        [PedidoController::class, 'pay']);     // pagar pedido

// Ping básico
Route::get('/', fn () => response()->json(['message' => 'API COFFESAM OK ✅']));

// Catálogo público (si lo deseas así)
Route::get('/categorias',        [CategoriaController::class, 'index']);
Route::get('/productos',         [ProductoController::class, 'index']);
Route::get('/productos/{producto}', [ProductoController::class, 'show']);

// ========================
// Rutas protegidas (Sanctum)
// ========================
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', fn (Request $request) => $request->user());
    Route::post('/logout', [AuthController::class, 'logout']);

    // Recursos
    Route::apiResource('/pedidos',    PedidoController::class)->only(['index', 'show', 'store', 'update', 'destroy']);
    Route::apiResource('/categorias', CategoriaController::class)->only(['index', 'show', 'store', 'update', 'destroy']);
    Route::apiResource('/productos',  ProductoController::class)->only(['index', 'show', 'store', 'update', 'destroy']);

    // Mis pedidos (con token)
    Route::get('/orders', [PedidoController::class, 'indexMine']);           // paginado
    Route::patch('/orders/{pedido}/complete', [PedidoController::class, 'complete']);  // marcar como completado
    Route::patch('/orders/{pedido}/estado',   [PedidoController::class, 'updateEstado']); // actualizar estado explícito

    // Alias que ya tenías
    Route::get('/mis-pedidos', [PedidoController::class, 'misPedidos']);

    // Pagos internos (si usas otro controlador)
    Route::post('/pagos/autorizar', [ControladorPagos::class, 'autorizar']);

    // Último pendiente (útil para reintentos)
    Route::get('/pedidos/pending/latest', [PedidoController::class, 'ultimoPendiente']);
});
