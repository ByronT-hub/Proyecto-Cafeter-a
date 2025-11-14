<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            // En MariaDB 10.x JSON es LONGTEXT con validación,
            // así que usamos longText para máxima compatibilidad.
            if (!Schema::hasColumn('payments', 'raw')) {
                $table->longText('raw')->nullable()->after('status');
            }
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            if (Schema::hasColumn('payments', 'raw')) {
                $table->dropColumn('raw');
            }
        });
    }
};
