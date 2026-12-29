<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuizQuestion extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'media_id',
        'synopsis',
        'options',
        'selected_media_id',
        'is_correct',
        'answered_at',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'options' => 'array',
            'is_correct' => 'boolean',
            'answered_at' => 'datetime',
        ];
    }

    /**
     * Pengguna pemilik soal quiz ini.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Media yang menjadi jawaban benar untuk soal ini.
     */
    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'media_id');
    }

    /**
     * Media yang dipilih oleh pengguna saat menjawab soal.
     */
    public function selectedMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'selected_media_id');
    }
}
