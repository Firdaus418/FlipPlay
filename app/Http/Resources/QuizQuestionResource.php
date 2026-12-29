<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class QuizQuestionResource extends JsonResource
{
    /**
     * Format soal quiz TANPA menyertakan atau menandai jawaban yang benar.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $options = collect($this->options ?? [])
            ->map(fn ($option) => [
                'id' => (int) ($option['id'] ?? 0),
                'title' => (string) ($option['title'] ?? ''),
            ])
            ->values()
            ->all();

        return [
            'id' => $this->id,
            'synopsis' => $this->synopsis,
            'options' => $options,
            'answered' => $this->answered_at !== null,
        ];
    }
}
