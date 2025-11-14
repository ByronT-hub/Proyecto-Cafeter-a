<?php

namespace App\Http\Controllers;

use App\Models\Pedido;
use App\Models\PedidoProducto;
use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use App\Http\Resources\PedidoCollection;
use App\Services\PaymentGateway;

class PedidoController extends Controller
{
    /**
     * Listar pedidos pendientes (ejemplo de dashboard/admin)
     */
    public function index()
    {
        return new PedidoCollection(
            Pedido::with(['user', 'productos'])
                ->where('status', 'pending')
                ->orderByDesc('id')
                ->get()
        );
    }

    /**
     * Mis pedidos (paginados) - versión para /api/orders (con token)
     */
    public function indexMine(Request $request)
    {
        $userId = $request->user()->id;

        $pedidos = Pedido::with(['productos', 'user'])
            ->where('user_id', $userId)
            ->orderByDesc('id')
            ->paginate(10);

        return response()->json($pedidos);
    }

    /**
     * (Alias) Mis pedidos (si quieres mantener compatibilidad con tu frontend actual)
     */
    public function mine()
    {
        $userId = Auth::id();

        $query = Pedido::with(['productos', 'user'])
            ->where('user_id', $userId)
            ->orderByDesc('id');

        $pedidos = $query->paginate(10);
        return response()->json($pedidos);
    }

    /**
     * Crear pedido
     */
    public function store(Request $request)
    {
        $request->validate([
            'total' => ['required', 'numeric', 'min:0'],
            'productos' => ['required', 'array', 'min:1'],
            'productos.*.id' => ['required', 'integer'],
            'productos.*.cantidad' => ['required', 'integer', 'min:1'],
        ]);

        return DB::transaction(function () use ($request) {
            $userId = optional($request->user())->id ?? 1;

            $pedido = new Pedido();
            $pedido->user_id     = $userId;
            $pedido->total       = $request->total;
            $pedido->total_cents = (int) round($request->total * 100);
            $pedido->status      = 'pending';          // estado general del pedido
            $pedido->payment_status = 'pending';       // estado del pago
            $pedido->save();

            $rows = [];
            $now  = now();
            foreach ($request->productos as $p) {
                $rows[] = [
                    'pedido_id'   => $pedido->id,
                    'producto_id' => $p['id'],
                    'cantidad'    => $p['cantidad'],
                    'created_at'  => $now,
                    'updated_at'  => $now,
                ];
            }
            PedidoProducto::insert($rows);

            return response()->json([
                'ok'     => true,
                'id'     => $pedido->id,
                'status' => $pedido->status,
            ], 201);
        });
    }

    /**
     * Mostrar un pedido
     */
    public function show(Pedido $pedido)
    {
        return response()->json([
            'id'          => $pedido->id,
            'user_id'     => $pedido->user_id,
            'status'      => $pedido->status,        // pending | approved | declined | completed
            'total'       => $pedido->total,
            'total_cents' => $pedido->total_cents,
            'payment'     => [
                'id'     => $pedido->payment_id,
                'brand'  => $pedido->payment_brand,
                'last4'  => $pedido->payment_last4,
                'auth'   => $pedido->payment_auth_code,
                'status' => $pedido->payment_status,
            ],
            'created_at'  => $pedido->created_at,
        ]);
    }

    /**
     * Marcar como COMPLETADO (cuando ya se entregó, por ejemplo)
     */
    public function complete(Pedido $pedido)
    {
        $pedido->status = 'completed';
        $pedido->save();

        return response()->json(['pedido' => $pedido]);
    }

    /**
     * Actualizar estado explícitamente (opcional: PATCH /orders/{pedido}/estado)
     */
    public function updateEstado(Request $request, Pedido $pedido)
    {
        $request->validate([
            'status' => ['required', 'in:pending,approved,declined,completed,paid'],
        ]);

        $pedido->status = $request->status;
        $pedido->save();

        return response()->json([
            'ok' => true,
            'pedido' => $pedido
        ]);
    }

    /**
     * Pagar un pedido contra el microservicio Flask
     */
    public function pay(Request $request, Pedido $pedido, PaymentGateway $gateway)
    {
        // 1) Validación
        $data = $request->validate([
            'amount_cents'      => ['required','integer','min:1'],
            'currency'          => ['required','string','size:3'],
            'card.holder_name'  => ['required','string','max:255'],
            'card.pan'          => ['required','string','min:12','max:19'],
            'card.exp_mm'       => ['required','string','size:2'],
            'card.exp_yy'       => ['required','string','size:2'],
            'card.ccv'          => ['required','string','min:3','max:4'],
        ]);

        // (Opcional) sincronizar totales con lo que viene a pagar
        $pedido->total_cents = (int) $data['amount_cents'];
        $pedido->total = $pedido->total_cents / 100;
        $pedido->save();

        // 2) Llamada al microservicio
        $payload = [
            'merchant_ref' => 'order-'.$pedido->id,
            'amount_cents' => (int) $data['amount_cents'],
            'currency'     => $data['currency'],
            'card'         => $data['card'],
        ];
        $resp = $gateway->authorize($payload);
        // El micro retorna: { result: "approved"|"declined", auth_code, last4, brand }
        $result = $resp['result'] ?? 'error';
        $isApproved = ($result === 'approved');

        // 3) Registrar Payment
        $payment = Payment::create([
            'order_id'     => $pedido->id,
            'amount_cents' => (int) $data['amount_cents'],
            'currency'     => $data['currency'],
            'auth_code'    => $resp['auth_code'] ?? null,
            'last4'        => $resp['last4'] ?? null,
            'brand'        => $resp['brand'] ?? null,
            'status'       => $isApproved ? 'approved' : 'declined',
            'raw'          => $resp,
        ]);

        // 4) Actualizar Pedido con resultado del pago
        $pedido->payment_id        = $payment->id;
        $pedido->payment_status    = $payment->status;                 // approved | declined
        $pedido->payment_auth_code = $payment->auth_code;
        $pedido->payment_brand     = $payment->brand;
        $pedido->payment_last4     = $payment->last4;

        // Reflejar también en el estado general del pedido
        $pedido->status            = $payment->status;                 // approved | declined
        $pedido->save();

        // 5) Respuesta
        return response()->json([
            'ok'         => true,
            'approved'   => $isApproved,
            'payment_id' => $payment->id,
            'auth_code'  => $payment->auth_code,
            'last4'      => $payment->last4,
            'brand'      => $payment->brand,
            'order_id'   => $pedido->id,
        ], 200);
    }

    /**
     * Mis pedidos (paginado) – otro alias usado por tu frontend
     */
    public function misPedidos(Request $request)
    {
        $userId = $request->user()->id;

        $pedidos = Pedido::with(['productos'])
            ->where('user_id', $userId)
            ->orderByDesc('id')
            ->paginate(10);

        return new PedidoCollection($pedidos);
    }

    /**
     * Último pedido con payment_status = pending (para flujos de reintento)
     */
    public function ultimoPendiente(Request $request)
    {
        $user = $request->user();
        $query = Pedido::query()
            ->when($user, fn($q) => $q->where('user_id', $user->id))
            ->where('payment_status', 'pending')
            ->orderByDesc('id');

        $pedido = $query->first();

        if (!$pedido) {
            return response()->json(['ok' => true, 'pedido' => null]);
        }

        return response()->json([
            'ok' => true,
            'pedido' => [
                'id' => $pedido->id,
                'total_cents' => (int) $pedido->total_cents,
                'status' => $pedido->payment_status,
            ],
        ]);
    }
}
