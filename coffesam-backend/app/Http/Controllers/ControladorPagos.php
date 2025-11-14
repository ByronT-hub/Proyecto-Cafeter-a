<?php

namespace App\Http\Controllers;

use App\Http\Requests\AutorizarPagoRequest;
use App\Models\Pago;      // Historial en tabla "pagos" (español)
use App\Models\Pedido;    // Tu modelo de pedidos
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ControladorPagos extends Controller
{
    public function autorizar(AutorizarPagoRequest $request)
    {
        $pedidoId      = (int) $request->integer('pedido_id');
        $montoCentavos = (int) $request->integer('monto_centavos');
        $moneda        = (string) $request->string('moneda');

        // 1) Verificar pedido y coherencia del monto contra "total_cents"
        $pedido = Pedido::query()->findOrFail($pedidoId);

        if ((int) $pedido->total_cents !== $montoCentavos) {
            return response()->json([
                'ok'      => false,
                'estado'  => 'rechazado',
                'motivo'  => 'monto_incoherente',
                'mensaje' => 'El monto no coincide con el total del pedido.',
            ], 422);
        }

        // 2) Preparar payload para TU microservicio (usa card:{...} y merchant_ref)
        $payload = [
            'card' => [
                'pan'    => (string) $request->input('tarjeta.pan'),
                'exp_mm' => (string) $request->input('tarjeta.exp_mm'),
                'exp_yy' => (string) $request->input('tarjeta.exp_yy'),
            ],
            'amount_cents' => $montoCentavos,
            'currency'     => $moneda,
            'merchant_ref' => 'order-' . $pedidoId, // referencia legible en tu MS
        ];

        // 3) Config (.env) — apunta a 5055 según tu microservicio
        $baseUrl    = config('services.servicio_tarjetas.base', env('SERVICIO_TARJETAS_URL', 'http://127.0.0.1:5055'));
        $timeoutMs  = (int) env('SERVICIO_TARJETAS_TIEMPO_ESPERA', 5000);
        $reintentos = (int) env('SERVICIO_TARJETAS_REINTENTOS', 1);
        $url        = rtrim($baseUrl, '/') . '/api/cards/authorize';

        $t0 = microtime(true);
        try {
            $resp = Http::timeout($timeoutMs / 1000)
                ->retry($reintentos, 250, throw: false)
                ->post($url, $payload);

            $latMs = (int) round((microtime(true) - $t0) * 1000);

            if (!$resp->ok()) {
                Log::warning('servicio_tarjetas.no_200', [
                    'pedido_id'   => $pedidoId,
                    'status_http' => $resp->status(),
                    'latencia_ms' => $latMs,
                ]);
                return response()->json([
                    'ok'      => false,
                    'estado'  => 'error',
                    'mensaje' => 'No se pudo autorizar el pago (servicio no disponible).',
                ], 502);
            }

            $data   = $resp->json();
            // Tu servicio devuelve "result": approved|declined
            $result = $data['result'] ?? 'declined';
            $last4  = $data['last4']  ?? null;
            $auth   = $data['auth_code'] ?? null;
            $brand  = $data['brand'] ?? $this->inferirMarcaTarjeta((string) $request->input('tarjeta.pan'));

            if ($result === 'approved') {
                // 4) Guardar historial en "pagos"
                Pago::create([
                    'pedido_id'           => $pedidoId,
                    'estado'              => 'autorizado',
                    'monto_centavos'      => $montoCentavos,
                    'moneda'              => $moneda,
                    'codigo_autorizacion' => $auth,
                    'ultimos4'            => $last4,
                    'proveedor'           => 'servicio_tarjetas',
                    'respuesta_original'  => $data,
                ]);

                // 5) Actualizar campos EN INGLÉS en "pedidos"
                $pedido->payment_status    = 'approved';
                $pedido->payment_auth_code = $auth;
                $pedido->payment_last4     = $last4;
                $pedido->payment_brand     = $brand;
                $pedido->save();

                Log::info('pago.autorizado', [
                    'pedido_id' => $pedidoId,
                    'monto'     => $montoCentavos,
                    'moneda'    => $moneda,
                    'auth_code' => $auth,
                    'lat_ms'    => $latMs,
                ]);

                return response()->json([
                    'ok'             => true,
                    'estado'         => 'autorizado',
                    'pedido_id'      => $pedidoId,
                    'codigo'         => $auth,
                    'ultimos4'       => $last4,
                    'brand'          => $brand,
                    'monto_centavos' => $montoCentavos,
                ]);
            }

            // === Rechazo: guardar intento y NO cambiar a aprobado ===
            $motivo = $data['reason'] ?? 'unknown';

            Pago::create([
                'pedido_id'          => $pedidoId,
                'estado'             => 'rechazado',
                'monto_centavos'     => $montoCentavos,
                'moneda'             => $moneda,
                'ultimos4'           => $last4,
                'proveedor'          => 'servicio_tarjetas',
                'respuesta_original' => $data,
            ]);

            $pedido->payment_status    = 'declined';
            $pedido->payment_auth_code = null;
            $pedido->payment_last4     = $last4;
            $pedido->payment_brand     = $brand;
            $pedido->save();

            Log::info('pago.rechazado', [
                'pedido_id' => $pedidoId,
                'motivo'    => $motivo,
                'lat_ms'    => $latMs,
            ]);

            // 🔴 AQUÍ ESTÁ EL CAMBIO IMPORTANTE: mensaje según motivo
            $mensaje = match ($motivo) {
                'insufficient_funds' => 'Pago rechazado: fondos insuficientes.',
                'card_expired'       => 'Tarjeta expirada.',
                'invalid_expiry'     => 'Fecha de expiración no coincide con la registrada.',
                'card_not_found'     => 'Tarjeta no registrada.',
                'card_blocked'       => 'Tarjeta bloqueada. Comunícate con tu banco.',
                'invalid_format'     => 'Número de tarjeta inválido.',
                default              => 'Pago rechazado. Intenta con otra tarjeta.',
            };

            return response()->json([
                'ok'      => false,
                'estado'  => 'rechazado',
                'motivo'  => $motivo,
                'mensaje' => $mensaje,
            ], 402);

        } catch (ConnectionException $e) {
            return response()->json([
                'ok'      => false,
                'estado'  => 'error',
                'mensaje' => 'No se pudo contactar el servicio de tarjetas.',
            ], 502);
        }
    }

    private function inferirMarcaTarjeta(string $pan): ?string
    {
        // Sanitizamos el número quitando caracteres que no sean dígitos
        $numero = preg_replace('/\D/', '', $pan);

        // Validaciones de formato y longitud
        if ($numero === '') return null;

        // VISA: inicia con 4, entre 13 y 19 dígitos
        if (preg_match('/^4\d{12,18}$/', $numero)) return 'VISA';

        // MASTERCARD: inicia con 51-55 o 2221-2720
        if (preg_match('/^(5[1-5]\d{14}|2(2[2-9]\d{12}|[3-6]\d{13}|7[01]\d{12}|720\d{12}))$/', $numero))
            return 'MASTERCARD';

        // AMEX: inicia con 34 o 37 y tiene 15 dígitos
        if (preg_match('/^3[47]\d{13}$/', $numero)) return 'AMEX';

        // Si no coincide con ninguna marca conocida
        return null;
    }

}
