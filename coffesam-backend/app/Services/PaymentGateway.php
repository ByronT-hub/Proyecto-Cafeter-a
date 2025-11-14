<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Http\Client\ConnectionException;

class PaymentGateway
{
    public function authorize(array $payload): array
    {
        $base = rtrim(config('services.pay_ms.base_url', env('PAY_MS_BASE_URL', 'http://127.0.0.1:5055')), '/');

        $body = [
            'merchant_ref' => $payload['merchant_ref'] ?? null,
            'amount_cents' => (int) ($payload['amount_cents'] ?? 0),
            'currency'     => $payload['currency'] ?? 'GTQ',
            'card'         => [
                'holder_name' => $payload['card']['holder_name'] ?? '',
                'pan'         => $payload['card']['pan'] ?? '',
                'exp_mm'      => $payload['card']['exp_mm'] ?? '',
                'exp_yy'      => $payload['card']['exp_yy'] ?? '',
                'ccv'         => $payload['card']['ccv'] ?? '',
            ],
        ];

        $timeoutMs = (int) env('PAY_MS_TIMEOUT_MS', 5000);
        $retries   = (int) env('PAY_MS_RETRY', 1);

        try {
            $resp = Http::timeout($timeoutMs / 1000)
                ->retry($retries, 200)
                ->acceptJson()
                ->post("{$base}/api/cards/authorize", $body);

            if (!$resp->ok()) {
                return [
                    'ok'     => false,
                    'status' => 'error',
                    'reason' => 'gateway_unavailable',
                    'detail' => $resp->json() ?? $resp->body(),
                ];
            }

            $data = $resp->json();

            if (($data['result'] ?? null) === 'approved') {
                return [
                    'ok'        => true,
                    'approved'  => true,
                    'auth_code' => $data['auth_code'] ?? null,
                    'last4'     => $data['last4'] ?? null,
                    'brand'     => $data['brand'] ?? null,
                ];
            }

            return [
                'ok'       => true,
                'approved' => false,
                'reason'   => $data['reason'] ?? 'declined',
            ];
        } catch (ConnectionException $e) {
            return [
                'ok'     => false,
                'reason' => 'gateway_unreachable',
                'detail' => $e->getMessage(),
            ];
        } catch (\Throwable $e) {
            return [
                'ok'     => false,
                'reason' => 'unexpected_error',
                'detail' => $e->getMessage(),
            ];
        }
    }
}
