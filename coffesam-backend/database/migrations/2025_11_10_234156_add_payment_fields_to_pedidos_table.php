<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  public function up(): void {
        Schema::table('pedidos', function (Blueprint $table) {
            $table->string('payment_status')->nullable()->after('total_cents');
            $table->string('payment_brand')->nullable()->after('payment_status');
            $table->string('payment_last4')->nullable()->after('payment_brand');
            $table->string('payment_auth_code')->nullable()->after('payment_last4');
            $table->string('payment_reason')->nullable()->after('payment_auth_code'); // 👈 nuevo
        });
    }

    public function down(): void {
        Schema::table('pedidos', function (Blueprint $table) {
            $table->dropForeign(['payment_id']);
            $table->dropColumn([
                'total_cents', 'payment_id', 'payment_status',
                'payment_auth_code', 'payment_brand', 'payment_last4'
            ]);
        });
    }
};
