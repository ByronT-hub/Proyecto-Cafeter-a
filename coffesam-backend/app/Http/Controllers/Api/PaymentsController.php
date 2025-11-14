<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Services\PaymentGateway;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Throwable;

class PaymentsController extends Controller
{
    /**
     * Autoriza un pago contra el microservicio y guarda el resultado.
     * POST /api/payments/authorize
     */
    public function authorize(Request $request, PaymentGateway $gateway)
    {
        // 1) Validar payload de entrada
        try {
            $data = $request->validate([
                'order_id'                 => ['required', 'integer'],
                'amount_cents'             => ['required', 'integer', 'min:1'],
                'currency'                 => ['required', 'string', 'size:3'],
                'card.holder_name'         => ['required', 'string', 'min:2'],
                'card.pan'                 => ['required', 'string', 'min:12', 'max:19'],
                'card.exp_mm'              => ['required', 'string', 'size:2'],
                'card.exp_yy'              => ['required', 'string', 'size:2'],
                'card.ccv'                 => ['nullable', 'string', 'min:3', 'max:4'],
            ]);
        } catch (ValidationException $ve) {
            return response()->json([
                'ok'      => false,
                'message' => 'validation_error',
                'errors'  => $ve->errors(),
            ], 422);
        }

        // 2) Llamar al gateway (microservicio)
        try {
            $resp = $gateway->authorize($data);

            // Estructura esperada desde el gateway:
            // approved: bool, auth_code?: string, last4?: string, brand?: string, reason?: string
            if (!($resp['approved'] ?? false)) {
                // Rechazado por el gateway (fondos insuficientes, tarjeta bloqueada, etc.)
                $payment = Payment::create([
                    'order_id'     => $data['order_id'],
                    'amount_cents' => $data['amount_cents'],
                    'currency'     => $data['currency'],
                    'auth_code'    => $resp['auth_code'] ?? null,
                    'last4'        => $resp['last4'] ?? null,
                    'brand'        => $resp['brand'] ?? null,
                    'status'       => 'declined',
                    'raw'          => $resp,
                ]);

                return response()->json([
                    'ok'        => true,
                    'approved'  => false,
                    'reason'    => $resp['reason'] ?? 'declined',
                    'payment_id'=> $payment->id,
                    'raw'       => $resp,
                ], 200);
            }

            // 3) Aprobado: guardar como approved
            $payment = Payment::create([
                'order_id'     => $data['order_id'],
                'amount_cents' => $data['amount_cents'],
                'currency'     => $data['currency'],
                'auth_code'    => $resp['auth_code'] ?? null,
                'last4'        => $resp['last4'] ?? null,
                'brand'        => $resp['brand'] ?? null,
                'status'       => 'approved',
                'raw'          => $resp,
            ]);

            return response()->json([
                'ok'         => true,
                'approved'   => true,
                'auth_code'  => $payment->auth_code,
                'last4'      => $payment->last4,
                'brand'      => $payment->brand,
                'payment_id' => $payment->id,
                'raw'        => $resp,
            ], 200);

        } catch (Throwable $e) {
            // Error técnico (gateway caído, timeout, etc.)
            Log::error('Payment authorization failed', [
                'msg'  => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);

            return response()->json([
                'ok'      => false,
                'message' => 'internal_error',
                   'error'   => $e->getMessage(),   // <--- solo temporal
            ], 500);
        }
    }
}
