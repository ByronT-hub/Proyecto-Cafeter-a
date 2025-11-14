<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    protected $table = 'payments';

    // Permitir asignación masiva de estos campos
    protected $fillable = [
        'order_id',
        'amount_cents',
        'currency',
        'auth_code',
        'last4',
        'brand',
        'status',
        'raw',
    ];

    // Guardar/leer 'raw' como JSON automáticamente
    protected $casts = [
        'raw' => 'array',
    ];


        public function pedido()
{
    return $this->hasOne(\App\Models\Pedido::class);
}


}
