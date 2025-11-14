<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Pedido extends Model
{
    use HasFactory;

    // (opcional pero útil) habilita asignación masiva
    protected $fillable = [
        'user_id',
        'status',        // pending | approved | declined | completed (según tu flujo)
        'total',
        'total_cents',
        'payment_id',
        'payment_status',
        'payment_auth_code',
        'payment_brand',
        'payment_last4',
         'payment_reason',
    ];

    // Relaciones
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function productos()
    {
        return $this->belongsToMany(Producto::class, 'pedido_productos')->withPivot('cantidad');
    }

    public function payment()
    {
        return $this->belongsTo(\App\Models\Payment::class, 'payment_id');
    }
}
