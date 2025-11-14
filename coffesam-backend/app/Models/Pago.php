<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pago extends Model
{
    protected $table = 'pagos'; // nombre de la tabla en español

    protected $fillable = [
        'pedido_id','estado','monto_centavos','moneda',
        'codigo_autorizacion','ultimos4','proveedor','respuesta_original'
    ];

    protected $casts = [
        'respuesta_original' => 'array',
    ];

    // Relación: cada pago pertenece a un pedido
    public function pedido()
    {
        return $this->belongsTo(\App\Models\Pedido::class);
    }
}
