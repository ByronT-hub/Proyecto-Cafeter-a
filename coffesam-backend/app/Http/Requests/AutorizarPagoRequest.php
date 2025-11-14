<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AutorizarPagoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'pedido_id'              => ['required','integer','min:1'],
            'monto_centavos'         => ['required','integer','min:1'],
            'moneda'                 => ['required','string','max:10'],

            'tarjeta.nombre_titular' => ['required','string','max:150'],
            'tarjeta.pan'            => ['required','string','min:12','max:19'],
            'tarjeta.exp_mm'         => ['required','string','size:2'],
            'tarjeta.exp_yy'         => ['required','string','size:2'],
            'tarjeta.ccv'            => ['required','string','min:3','max:4'],
        ];
    }
}
