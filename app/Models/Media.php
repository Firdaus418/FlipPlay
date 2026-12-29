<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Media extends Model
{
    use HasFactory;

    protected $table = 'media';

    protected $fillable = [
        'creator_id',
        'code',
        'title',
        'media_type',
        'category',
        'genre',
        'synopsis',
        'release_year',
        'rating',
        'available',
        'cover_path',
        'studio',
        'total_episodes',
        'duration_per_episode',
        'author',
        'total_chapters',
        'total_volumes',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'release_year' => 'integer',
            'rating' => 'float',
            'available' => 'boolean',
            'total_episodes' => 'integer',
            'duration_per_episode' => 'integer',
            'total_chapters' => 'integer',
            'total_volumes' => 'integer',
        ];
    }

    /**
     * Creator yang mengelola media ini.
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creator_id');
    }

    /**
     * Daftar pengguna yang menyimpan media ini ke dalam koleksi mereka.
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'media_user')->withTimestamps();
    }

    /**
     * Daftar soal quiz yang menggunakan media ini sebagai jawaban benar.
     */
    public function quizQuestions(): HasMany
    {
        return $this->hasMany(QuizQuestion::class, 'media_id');
    }

    /**
     * Label tipe layanan sesuai representasi Modul 3.
     */
    public function getMediaTypeLabel(): string
    {
        return $this->media_type === 'video' ? 'Streaming Video' : 'Digital Reading';
    }
}
