<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\QuizQuestion;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Tymon\JWTAuth\Facades\JWTAuth;

class QuizApiTest extends TestCase
{
    use RefreshDatabase;

    private function authHeadersFor(User $user): array
    {
        $token = JWTAuth::fromUser($user);
        auth('api')->unsetToken();
        auth('api')->forgetUser();

        return ['Authorization' => 'Bearer ' . $token];
    }

    /**
     * @return array<int, Media>
     */
    private function seedAvailableCatalog(int $count = 5): array
    {
        $creator = User::factory()->creator()->create();
        $items = [];

        for ($i = 1; $i <= $count; $i++) {
            $items[] = Media::create([
                'creator_id' => $creator->id,
                'code' => sprintf('QZ-%03d', $i),
                'title' => "Judul Media Quiz {$i}",
                'media_type' => $i % 2 === 0 ? 'reading' : 'video',
                'category' => $i % 2 === 0 ? 'Digital Manga' : 'Streaming Anime',
                'genre' => 'Fantasy',
                'synopsis' => "Sinopsis unik untuk media nomor {$i}.",
                'release_year' => 2020 + $i,
                'rating' => 8.0 + ($i * 0.1),
                'available' => true,
            ]);
        }

        return $items;
    }

    public function test_quiz_routes_require_jwt_authentication(): void
    {
        $this->getJson('/api/quiz/score')->assertStatus(401);
        $this->postJson('/api/quiz/questions')->assertStatus(401);
        $this->postJson('/api/quiz/questions/1/answer', ['media_id' => 1])->assertStatus(401);
    }

    public function test_create_question_fails_when_catalog_is_insufficient_or_has_no_synopsis(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $headers = $this->authHeadersFor($user);

        // Fewer than 4 available media
        $this->seedAvailableCatalog(3);
        $this->withHeaders($headers)->postJson('/api/quiz/questions')->assertStatus(422);

        // 4 available media, but none have synopsis
        Media::query()->update(['synopsis' => null]);
        $creator = User::where('role', 'creator')->firstOrFail();
        Media::create([
            'creator_id' => $creator->id,
            'code' => 'QZ-004',
            'title' => 'Judul Tanpa Sinopsis',
            'media_type' => 'video',
            'category' => 'Streaming Anime',
            'genre' => 'Action',
            'synopsis' => null,
            'release_year' => 2024,
            'rating' => 8.5,
            'available' => true,
        ]);

        $this->withHeaders($headers)->postJson('/api/quiz/questions')->assertStatus(422);
    }

    public function test_create_question_hides_correct_answer_and_allows_new_question_before_answering(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $headers = $this->authHeadersFor($user);
        $this->seedAvailableCatalog(5);

        $firstResponse = $this->withHeaders($headers)->postJson('/api/quiz/questions');
        $firstResponse->assertCreated()
            ->assertJsonStructure([
                'message',
                'data' => ['id', 'synopsis', 'options', 'answered'],
            ])
            ->assertJsonMissingPath('data.media_id')
            ->assertJsonMissingPath('data.is_correct')
            ->assertJsonPath('data.answered', false)
            ->assertJsonCount(4, 'data.options');

        $options = $firstResponse->json('data.options');
        $optionIds = array_column($options, 'id');
        $this->assertCount(4, array_unique($optionIds));

        foreach ($options as $option) {
            $this->assertSame(['id', 'title'], array_keys($option));
        }

        // Allowed to fetch a second question even when the first is still unanswered
        $secondResponse = $this->withHeaders($headers)->postJson('/api/quiz/questions');
        $secondResponse->assertCreated();
        $this->assertNotSame(
            $firstResponse->json('data.id'),
            $secondResponse->json('data.id')
        );
        $this->assertDatabaseCount('quiz_questions', 2);
    }

    public function test_user_can_answer_question_once_and_invalid_or_outside_media_id_rules_apply(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $headers = $this->authHeadersFor($user);
        $items = $this->seedAvailableCatalog(5);

        // 1) Correct answer increases score
        $q1Res = $this->withHeaders($headers)->postJson('/api/quiz/questions')->assertCreated();
        $q1 = QuizQuestion::findOrFail($q1Res->json('data.id'));

        $this->withHeaders($headers)
            ->postJson("/api/quiz/questions/{$q1->id}/answer", ['media_id' => $q1->media_id])
            ->assertOk()
            ->assertJsonPath('data.is_correct', true)
            ->assertJsonPath('data.is_in_options', true)
            ->assertJsonPath('score.score', 1)
            ->assertJsonPath('score.correct_count', 1)
            ->assertJsonPath('score.wrong_count', 0)
            ->assertJsonPath('score.answered_count', 1);

        // Cannot answer the same question twice
        $this->withHeaders($headers)
            ->postJson("/api/quiz/questions/{$q1->id}/answer", ['media_id' => $q1->media_id])
            ->assertStatus(409);

        // 2) Non-existent media_id is rejected (422)
        $q2Res = $this->withHeaders($headers)->postJson('/api/quiz/questions')->assertCreated();
        $q2 = QuizQuestion::findOrFail($q2Res->json('data.id'));

        $this->withHeaders($headers)
            ->postJson("/api/quiz/questions/{$q2->id}/answer", ['media_id' => 999999])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['media_id']);

        $this->assertNull($q2->fresh()->answered_at);

        // 3) Existing media_id outside the 4 options is accepted and marked WRONG
        $optionIds = collect($q2->options)->pluck('id')->all();
        $outsideMedia = collect($items)->first(fn (Media $m) => !in_array($m->id, $optionIds, true));
        $this->assertNotNull($outsideMedia);

        $this->withHeaders($headers)
            ->postJson("/api/quiz/questions/{$q2->id}/answer", ['media_id' => $outsideMedia->id])
            ->assertOk()
            ->assertJsonPath('data.is_in_options', false)
            ->assertJsonPath('data.is_correct', false)
            ->assertJsonPath('score.score', 1)
            ->assertJsonPath('score.wrong_count', 1)
            ->assertJsonPath('score.answered_count', 2);

        // 4) Eloquent relationships work
        $q2->refresh();
        $this->assertSame($user->id, $q2->user->id);
        $this->assertSame($q2->media_id, $q2->media->id);
        $this->assertSame($outsideMedia->id, $q2->selectedMedia->id);
        $this->assertCount(2, $user->quizQuestions);
        $this->assertTrue($q2->media->quizQuestions()->whereKey($q2->id)->exists());
    }

    public function test_user_cannot_answer_other_users_question_and_scores_are_isolated(): void
    {
        $userA = User::factory()->create(['role' => 'user']);
        $userB = User::factory()->create(['role' => 'user']);
        $this->seedAvailableCatalog(5);

        $qARes = $this->withHeaders($this->authHeadersFor($userA))
            ->postJson('/api/quiz/questions')
            ->assertCreated();
        $qA = QuizQuestion::findOrFail($qARes->json('data.id'));

        // User B cannot answer User A's question
        $this->withHeaders($this->authHeadersFor($userB))
            ->postJson("/api/quiz/questions/{$qA->id}/answer", ['media_id' => $qA->media_id])
            ->assertStatus(403);

        // User A answers correctly
        $this->withHeaders($this->authHeadersFor($userA))
            ->postJson("/api/quiz/questions/{$qA->id}/answer", ['media_id' => $qA->media_id])
            ->assertOk();

        // Scores are strictly isolated
        $this->withHeaders($this->authHeadersFor($userA))
            ->getJson('/api/quiz/score')
            ->assertOk()
            ->assertJsonPath('data.score', 1)
            ->assertJsonPath('data.answered_count', 1);

        $this->withHeaders($this->authHeadersFor($userB))
            ->getJson('/api/quiz/score')
            ->assertOk()
            ->assertJsonPath('data.score', 0)
            ->assertJsonPath('data.answered_count', 0);
    }
}
