<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Tymon\JWTAuth\Facades\JWTAuth;

class FlipPlayApiTest extends TestCase
{
    use RefreshDatabase;

    private function createCreator(array $overrides = []): User
    {
        return User::factory()->creator()->create($overrides);
    }

    private function authHeadersFor(User $user): array
    {
        $token = JWTAuth::fromUser($user);
        auth('api')->unsetToken();
        auth('api')->forgetUser();

        return ['Authorization' => 'Bearer ' . $token];
    }

    private function createSampleVideoMedia(array $overrides = []): Media
    {
        return Media::create(array_merge([
            'code' => 'VID-100',
            'title' => 'Demon Slayer: Kimetsu no Yaiba',
            'media_type' => 'video',
            'category' => 'Streaming Anime',
            'genre' => 'Action Fantasy',
            'release_year' => 2019,
            'rating' => 8.9,
            'available' => true,
            'studio' => 'ufotable',
            'total_episodes' => 26,
            'duration_per_episode' => 24,
        ], $overrides));
    }

    public function test_can_create_media_happy_path(): void
    {
        $creator = $this->createCreator();

        $payload = [
            'code' => 'VID-999',
            'title' => 'Frieren: Beyond Journey\'s End',
            'media_type' => 'video',
            'category' => 'Streaming Anime',
            'genre' => 'Adventure Fantasy',
            'release_year' => 2023,
            'rating' => 9.4,
            'available' => true,
            'studio' => 'Madhouse',
            'total_episodes' => 28,
            'duration_per_episode' => 24,
        ];

        $response = $this->withHeaders($this->authHeadersFor($creator))
            ->postJson('/api/media', $payload);

        $response->assertCreated()
            ->assertJsonPath('message', 'Media berhasil ditambahkan.')
            ->assertJsonPath('data.creator_id', $creator->id)
            ->assertJsonPath('data.title', 'Frieren: Beyond Journey\'s End')
            ->assertJsonPath('data.media_type_label', 'Streaming Video')
            ->assertJsonPath('data.details.studio', 'Madhouse');

        $this->assertDatabaseHas('media', [
            'title' => 'Frieren: Beyond Journey\'s End',
            'creator_id' => $creator->id,
        ]);
    }

    public function test_cannot_create_media_with_empty_or_duplicate_title(): void
    {
        $creator = $this->createCreator();
        $headers = $this->authHeadersFor($creator);

        $this->createSampleVideoMedia(['title' => 'Naruto Shippuden', 'creator_id' => $creator->id]);

        $emptyTitleResponse = $this->withHeaders($headers)->postJson('/api/media', [
            'title' => '',
            'media_type' => 'video',
            'category' => 'Streaming Anime',
            'genre' => 'Action',
            'release_year' => 2007,
            'rating' => 8.7,
        ]);

        $emptyTitleResponse->assertStatus(422)
            ->assertJsonValidationErrors(['title']);

        $duplicateTitleResponse = $this->withHeaders($headers)->postJson('/api/media', [
            'title' => 'Naruto Shippuden',
            'media_type' => 'video',
            'category' => 'Streaming Anime',
            'genre' => 'Action',
            'release_year' => 2007,
            'rating' => 8.7,
        ]);

        $duplicateTitleResponse->assertStatus(422)
            ->assertJsonValidationErrors(['title']);
    }

    public function test_can_list_and_search_media_by_title_publicly(): void
    {
        $this->createSampleVideoMedia(['code' => 'VID-010', 'title' => 'Alice in Borderland']);
        $this->createSampleVideoMedia(['code' => 'VID-011', 'title' => 'Cowboy Bebop']);

        $allResponse = $this->getJson('/api/media');
        $allResponse->assertOk()
            ->assertJsonCount(2, 'data');

        $searchResponse = $this->getJson('/api/media?search=Alice');
        $searchResponse->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Alice in Borderland');
    }

    public function test_can_show_media_detail_with_loaded_users_publicly(): void
    {
        $user = User::factory()->create([
            'name' => 'Shofwan Alif',
            'username' => 'shofwan_alif',
            'subscription_plan' => 'FlipPlay! All-In-One Pass',
        ]);
        $media = $this->createSampleVideoMedia();
        $user->media()->attach($media->id);

        $response = $this->getJson("/api/media/{$media->id}");

        $response->assertOk()
            ->assertJsonPath('data.id', $media->id)
            ->assertJsonCount(1, 'data.users')
            ->assertJsonPath('data.users.0.username', 'shofwan_alif');
    }

    public function test_can_update_media_partially_and_reject_duplicate_title(): void
    {
        $creator = $this->createCreator();
        $headers = $this->authHeadersFor($creator);

        $first = $this->createSampleVideoMedia(['code' => 'VID-020', 'title' => 'First Title', 'creator_id' => $creator->id]);
        $second = $this->createSampleVideoMedia(['code' => 'VID-021', 'title' => 'Second Title', 'creator_id' => $creator->id]);

        $patchResponse = $this->withHeaders($headers)->patchJson("/api/media/{$first->id}", [
            'rating' => 9.8,
            'available' => false,
        ]);

        $patchResponse->assertOk()
            ->assertJsonPath('message', 'Media berhasil diperbarui.')
            ->assertJsonPath('data.rating', 9.8)
            ->assertJsonPath('data.available', false);

        $duplicateResponse = $this->withHeaders($headers)->patchJson("/api/media/{$first->id}", [
            'title' => $second->title,
        ]);

        $duplicateResponse->assertStatus(422)
            ->assertJsonValidationErrors(['title']);
    }

    public function test_can_manage_user_collection_happy_and_error_paths(): void
    {
        $user = User::factory()->create(['username' => 'kolektor_1']);
        $headers = $this->authHeadersFor($user);
        $availableMedia = $this->createSampleVideoMedia(['code' => 'VID-030', 'title' => 'Available Show', 'available' => true]);
        $unavailableMedia = $this->createSampleVideoMedia(['code' => 'VID-031', 'title' => 'Unavailable Show', 'available' => false]);

        // Tambah media tersedia ke koleksi (Happy path)
        $addResponse = $this->withHeaders($headers)->postJson("/api/users/{$user->id}/collection", [
            'media_id' => $availableMedia->id,
        ]);
        $addResponse->assertCreated()
            ->assertJsonPath('message', 'Media berhasil ditambahkan ke koleksi pengguna.')
            ->assertJsonPath('data.collection_count', 1)
            ->assertJsonPath('data.collection.0.id', $availableMedia->id);

        // Tambah media yang sama 2 kali (Error path: 409 Conflict)
        $duplicateAddResponse = $this->withHeaders($headers)->postJson("/api/users/{$user->id}/collection", [
            'media_id' => $availableMedia->id,
        ]);
        $duplicateAddResponse->assertStatus(409)
            ->assertJsonPath('message', 'Media sudah ada di dalam koleksi pengguna.');

        // Tambah media yang tidak tersedia (Error path: 422)
        $unavailableAddResponse = $this->withHeaders($headers)->postJson("/api/users/{$user->id}/collection", [
            'media_id' => $unavailableMedia->id,
        ]);
        $unavailableAddResponse->assertStatus(422);

        // Lihat koleksi pengguna
        $listCollectionResponse = $this->withHeaders($headers)->getJson("/api/users/{$user->id}/collection");
        $listCollectionResponse->assertOk()
            ->assertJsonPath('data.collection_count', 1);

        // Hapus media dari koleksi pengguna (Happy path)
        $removeResponse = $this->withHeaders($headers)->deleteJson("/api/users/{$user->id}/collection/{$availableMedia->id}");
        $removeResponse->assertOk()
            ->assertJsonPath('message', 'Media berhasil dihapus dari koleksi pengguna.');

        // Hapus media yang tidak ada di koleksi (Error path: 404)
        $missingRemoveResponse = $this->withHeaders($headers)->deleteJson("/api/users/{$user->id}/collection/{$availableMedia->id}");
        $missingRemoveResponse->assertStatus(404);
    }

    public function test_can_delete_media(): void
    {
        $creator = $this->createCreator();
        $media = $this->createSampleVideoMedia(['creator_id' => $creator->id]);

        $response = $this->withHeaders($this->authHeadersFor($creator))
            ->deleteJson("/api/media/{$media->id}");

        $response->assertOk()
            ->assertJsonPath('message', 'Media berhasil dihapus.');

        $this->assertDatabaseMissing('media', ['id' => $media->id]);
    }

    public function test_database_seeder_populates_users_and_roles_without_placeholder_media(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->assertDatabaseCount('users', 2);
        $this->assertDatabaseCount('media', 0);

        $shofwan = User::where('username', 'shofwan_alif')->firstOrFail();
        $budi = User::where('username', 'budi_santoso')->firstOrFail();

        $this->assertSame('creator', $shofwan->role);
        $this->assertSame('user', $budi->role);
        $this->assertCount(0, $shofwan->media);
        $this->assertCount(0, $shofwan->createdMedia);
    }
}
