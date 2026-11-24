<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->unique()->nullable();
            $table->string('title')->unique();
            $table->enum('media_type', ['video', 'reading']);
            $table->string('category', 100);
            $table->string('genre', 100);
            $table->unsignedSmallInteger('release_year');
            $table->decimal('rating', 3, 1)->default(0.0);
            $table->boolean('available')->default(true);

            // Atribut khusus VideoMedia
            $table->string('studio', 150)->nullable();
            $table->unsignedInteger('total_episodes')->nullable();
            $table->unsignedInteger('duration_per_episode')->nullable();

            // Atribut khusus ReadingMedia
            $table->string('author', 150)->nullable();
            $table->unsignedInteger('total_chapters')->nullable();
            $table->unsignedInteger('total_volumes')->nullable();

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('media');
    }
};
