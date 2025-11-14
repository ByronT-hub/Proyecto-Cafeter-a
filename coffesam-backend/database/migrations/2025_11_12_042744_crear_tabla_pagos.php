<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('pagos', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('pedido_id')->index();
            $table->string('estado', 20); // autorizado | rechazado
            $table->bigInteger('monto_centavos'); // siempre en centavos
            $table->string('moneda', 10)->default('GTQ');
            $table->string('codigo_autorizacion', 20)->nullable();
            $table->string('ultimos4', 4)->nullable();
            $table->string('proveedor', 50)->default('servicio_tarjetas');
            $table->json('respuesta_original')->nullable(); // no guarda PAN ni CCV
            $table->timestamps();
        });
    }

    public function down(): void {
        Schema::dropIfExists('pagos');
    }
};
