<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Login passou para o Auth0: o id externo é o `sub` dele (ex.: auth0|…, google-oauth2|…). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['google_id']);
            $table->renameColumn('google_id', 'auth0_id');
            $table->unique('auth0_id');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['auth0_id']);
            $table->renameColumn('auth0_id', 'google_id');
            $table->unique('google_id');
        });
    }
};
