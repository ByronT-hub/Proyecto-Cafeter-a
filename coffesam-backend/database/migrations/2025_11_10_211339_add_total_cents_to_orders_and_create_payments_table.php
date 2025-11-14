<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // 1) Normalizar PEDIDOS a centavos
        if (Schema::hasTable('pedidos')) {
            Schema::table('pedidos', function (Blueprint $table) {
                $table->engine = 'InnoDB';

                if (!Schema::hasColumn('pedidos', 'total_cents')) {
                    $table->unsignedBigInteger('total_cents')->default(0)->after('id');
                }
                if (!Schema::hasColumn('pedidos', 'currency')) {
                    $table->char('currency', 3)
                        ->default(config('app.currency', env('APP_CURRENCY', 'GTQ')))
                        ->after('total_cents');
                }
                if (!Schema::hasColumn('pedidos', 'status')) {
                    $table->string('status', 20)->default('pending')->after('currency');
                }
            });

            // Backfill desde columna 'total' (si existiera)
            try {
                $columns = DB::select("SHOW COLUMNS FROM `pedidos` LIKE 'total'");
                if (!empty($columns)) {
                    DB::statement("UPDATE `pedidos` SET `total_cents` = ROUND(`total` * 100)");
                }
            } catch (\Throwable $e) {
                // ignorar si no existe 'total'
            }
        }

        // 2) Crear tabla PAYMENTS con FK a PEDIDOS
        if (!Schema::hasTable('payments')) {
            Schema::create('payments', function (Blueprint $table) {
                $table->engine = 'InnoDB';

                $table->bigIncrements('id');

                // Importante: 'pedidos.id' normalmente es BIGINT UNSIGNED
                $table->unsignedBigInteger('order_id');

                $table->unsignedBigInteger('amount_cents');
                $table->char('currency', 3)->default(config('app.currency', env('APP_CURRENCY', 'GTQ')));
                $table->string('status', 20)->index(); // authorized | rejected
                $table->string('auth_code', 20)->nullable();
                $table->char('last4', 4)->nullable();
                $table->string('brand', 20)->nullable();
                $table->string('reason')->nullable();
                $table->json('meta')->nullable();
                $table->timestamps();

                // FK hacia PEDIDOS
                if (Schema::hasTable('pedidos')) {
                    $table->foreign('order_id')
                        ->references('id')->on('pedidos')
                        ->onDelete('cascade');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('payments')) {
            Schema::dropIfExists('payments');
        }

        if (Schema::hasTable('pedidos')) {
            Schema::table('pedidos', function (Blueprint $table) {
                if (Schema::hasColumn('pedidos', 'total_cents')) {
                    $table->dropColumn('total_cents');
                }
                if (Schema::hasColumn('pedidos', 'currency')) {
                    $table->dropColumn('currency');
                }
                // dejamos 'status' por compatibilidad
            });
        }
    }
};
