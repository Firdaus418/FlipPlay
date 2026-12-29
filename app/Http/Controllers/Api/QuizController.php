<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AnswerQuizRequest;
use App\Http\Resources\QuizQuestionResource;
use App\Models\Media;
use App\Models\QuizQuestion;
use Illuminate\Http\JsonResponse;

class QuizController extends Controller
{
    /**
     * Memastikan soal hanya dapat dijawab oleh pengguna pemilik soal.
     */
    private function ensureOwner(QuizQuestion $quizQuestion): ?JsonResponse
    {
        if ($quizQuestion->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Anda tidak memiliki izin untuk mengakses atau menjawab soal milik pengguna lain.',
            ], 403);
        }

        return null;
    }

    /**
     * Menghitung ringkasan skor quiz milik pengguna yang sedang login.
     *
     * @return array<string, int>
     */
    private function computeScoreForUser(int $userId): array
    {
        $baseQuery = QuizQuestion::where('user_id', $userId)->whereNotNull('answered_at');

        $answeredCount = (clone $baseQuery)->count();
        $correctCount = (clone $baseQuery)->where('is_correct', true)->count();
        $wrongCount = max(0, $answeredCount - $correctCount);

        return [
            'score' => $correctCount,
            'correct_count' => $correctCount,
            'wrong_count' => $wrongCount,
            'answered_count' => $answeredCount,
        ];
    }

    /**
     * Menampilkan skor quiz milik pengguna yang sedang login.
     */
    public function score(): JsonResponse
    {
        return response()->json([
            'data' => $this->computeScoreForUser((int) auth('api')->id()),
        ], 200);
    }

    /**
     * Membuat 1 soal quiz baru (sinopsis + 4 pilihan judul acak tanpa penanda jawaban benar).
     */
    public function createQuestion(): JsonResponse
    {
        $availableMedia = Media::where('available', true)->get(['id', 'title', 'synopsis']);

        if ($availableMedia->count() < 4) {
            return response()->json([
                'message' => 'Minimal harus ada 4 media tersedia di katalog untuk membuat soal quiz.',
            ], 422);
        }

        $targetCandidates = $availableMedia->filter(
            fn (Media $media) => $media->synopsis !== null && trim($media->synopsis) !== ''
        )->values();

        if ($targetCandidates->isEmpty()) {
            return response()->json([
                'message' => 'Belum ada media tersedia yang memiliki sinopsis untuk dijadikan soal quiz.',
            ], 422);
        }

        $target = $targetCandidates->random();
        $distractors = $availableMedia
            ->where('id', '!=', $target->id)
            ->shuffle()
            ->take(3);

        $options = $distractors
            ->push($target)
            ->map(fn (Media $media) => [
                'id' => (int) $media->id,
                'title' => (string) $media->title,
            ])
            ->shuffle()
            ->values()
            ->all();

        $question = QuizQuestion::create([
            'user_id' => auth('api')->id(),
            'media_id' => $target->id,
            'synopsis' => trim($target->synopsis),
            'options' => $options,
        ]);

        return (new QuizQuestionResource($question))
            ->additional(['message' => 'Soal quiz berhasil dibuat.'])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Menjawab 1 soal quiz (hanya pemilik, hanya 1 kali, validasi benar/salah di backend).
     */
    public function answer(AnswerQuizRequest $request, QuizQuestion $quizQuestion): JsonResponse
    {
        if ($denied = $this->ensureOwner($quizQuestion)) {
            return $denied;
        }

        if ($quizQuestion->answered_at !== null) {
            return response()->json([
                'message' => 'Soal ini sudah pernah dijawab dan hanya dapat dijawab 1 kali.',
            ], 409);
        }

        $selectedMediaId = (int) $request->validated('media_id');
        $optionIds = collect($quizQuestion->options ?? [])
            ->map(fn ($option) => (int) ($option['id'] ?? 0))
            ->all();

        $isInOptions = in_array($selectedMediaId, $optionIds, true);
        // ID media valid di tabel media namun di luar 4 pilihan soal dianggap SALAH.
        $isCorrect = $isInOptions && ($selectedMediaId === (int) $quizQuestion->media_id);

        $quizQuestion->update([
            'selected_media_id' => $selectedMediaId,
            'is_correct' => $isCorrect,
            'answered_at' => now(),
        ]);

        $quizQuestion->load('media');

        return response()->json([
            'message' => $isCorrect
                ? 'Jawaban benar!'
                : ($isInOptions
                    ? 'Jawaban salah.'
                    : 'Jawaban salah (ID media berada di luar pilihan soal).'),
            'data' => [
                'id' => $quizQuestion->id,
                'answered' => true,
                'selected_media_id' => $selectedMediaId,
                'is_in_options' => $isInOptions,
                'is_correct' => $isCorrect,
                'correct_media_id' => (int) $quizQuestion->media_id,
                'correct_title' => $quizQuestion->media?->title,
                'answered_at' => $quizQuestion->answered_at?->toISOString(),
            ],
            'score' => $this->computeScoreForUser((int) auth('api')->id()),
        ], 200);
    }
}
