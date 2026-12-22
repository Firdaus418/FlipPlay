<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
use Tymon\JWTAuth\Facades\JWTAuth;

class AuthAndCreatorStudioTest extends TestCase
{
    use RefreshDatabase;

    private function requestAs(User $user): self
    {
        return $this->withHeaders($this->authHeadersFor($user));
    }

    private function authHeadersFor(User $user): array
    {
        $token = JWTAuth::fromUser($user);
        auth('api')->unsetToken();
        auth('api')->forgetUser();

        return ['Authorization' => 'Bearer ' . $token];
    }

    private function makeMediaPayload(array $overrides = []): array
    {
        return array_merge([
            'code' => 'VID-701',
            'title' => 'Cyberpunk: Edgerunners',
            'media_type' => 'video',
            'category' => 'Streaming Anime',
            'genre' => 'Sci-Fi Action',
            'release_year' => 2022,
            'rating' => 8.9,
            'available' => 'true',
            'studio' => 'Trigger',
            'total_episodes' => 10,
            'duration_per_episode' => 25,
        ], $overrides);
    }

    public function test_user_can_register_login_access_me_and_logout_with_jwt(): void
    {
        $registerUserResponse = $this->postJson('/api/register', [
            'name' => 'Test User',
            'username' => 'test_user_1',
            'email' => 'user1@flipplay.test',
            'password' => 'secret123',
        ]);

        $registerUserResponse->assertCreated()
            ->assertJsonPath('message', 'User registered successfully.')
            ->assertJsonPath('user.role', 'user')
            ->assertJsonPath('user.email', 'user1@flipplay.test');

        $registerCreatorResponse = $this->postJson('/api/auth/register', [
            'name' => 'Test Creator',
            'username' => 'test_creator_1',
            'email' => 'creator1@flipplay.test',
            'password' => 'secret123',
            'role' => 'creator',
        ]);

        $registerCreatorResponse->assertCreated()
            ->assertJsonPath('user.role', 'creator');

        $invalidLogin = $this->postJson('/api/login', [
            'email' => 'user1@flipplay.test',
            'password' => 'wrong-password',
        ]);
        $invalidLogin->assertStatus(401);

        $loginResponse = $this->postJson('/api/auth/login', [
            'email' => 'user1@flipplay.test',
            'password' => 'secret123',
        ]);

        $loginResponse->assertOk()
            ->assertJsonPath('message', 'Login berhasil.')
            ->assertJsonPath('token_type', 'bearer')
            ->assertJsonPath('user.role', 'user')
            ->assertJsonStructure(['token', 'expires_in', 'user']);

        $token = $loginResponse->json('token');

        $meResponse = $this->withHeaders(['Authorization' => 'Bearer ' . $token])
            ->getJson('/api/me');
        $meResponse->assertOk()
            ->assertJsonPath('user.email', 'user1@flipplay.test');

        $authMeResponse = $this->withHeaders(['Authorization' => 'Bearer ' . $token])
            ->getJson('/api/auth/me');
        $authMeResponse->assertOk()
            ->assertJsonPath('user.email', 'user1@flipplay.test');

        $logoutResponse = $this->withHeaders(['Authorization' => 'Bearer ' . $token])
            ->postJson('/api/logout');
        $logoutResponse->assertOk()
            ->assertJsonPath('message', 'Berhasil logout.');

        auth('api')->forgetUser();

        $afterLogoutResponse = $this->withHeaders(['Authorization' => 'Bearer ' . $token])
            ->getJson('/api/me');
        $afterLogoutResponse->assertStatus(401);
    }

    public function test_protected_routes_require_jwt_authentication(): void
    {
        $user = User::factory()->create();
        $media = Media::create($this->makeMediaPayload(['available' => true]));

        $this->getJson('/api/me')->assertStatus(401);
        $this->getJson('/api/auth/me')->assertStatus(401);
        $this->postJson('/api/logout')->assertStatus(401);
        $this->getJson('/api/users')->assertStatus(401);
        $this->getJson("/api/users/{$user->id}/collection")->assertStatus(401);
        $this->postJson("/api/users/{$user->id}/collection", ['media_id' => $media->id])->assertStatus(401);
        $this->postJson('/api/media', $this->makeMediaPayload(['code' => 'VID-702', 'title' => 'Another']))->assertStatus(401);
        $this->getJson('/api/creator/media')->assertStatus(401);
        $this->postJson('/api/creator/media', $this->makeMediaPayload(['code' => 'VID-703', 'title' => 'Another 2']))->assertStatus(401);
    }

    public function test_role_middleware_blocks_regular_user_from_creator_studio_and_cross_user_collection(): void
    {
        $regularUser = User::factory()->create(['role' => 'user']);
        $otherUser = User::factory()->create(['role' => 'user']);
        $headers = $this->authHeadersFor($regularUser);

        $this->withHeaders($headers)->getJson('/api/creator/media')->assertStatus(403);
        $this->withHeaders($headers)->postJson('/api/creator/media', $this->makeMediaPayload())->assertStatus(403);
        $this->withHeaders($headers)->postJson('/api/media', $this->makeMediaPayload())->assertStatus(403);

        $this->withHeaders($headers)->getJson("/api/users/{$otherUser->id}/collection")->assertStatus(403);
    }


    public function test_creator_can_perform_crud_and_cannot_modify_other_creator_media(): void
    {
        $creatorA = User::factory()->creator()->create();
        $creatorB = User::factory()->creator()->create();

        $createResponse = $this->requestAs($creatorA)
            ->postJson('/api/creator/media', $this->makeMediaPayload());

        $createResponse->assertCreated()
            ->assertJsonPath('message', 'Konten berhasil dibuat di Creator Studio.')
            ->assertJsonPath('data.creator_id', $creatorA->id);

        $mediaId = $createResponse->json('data.id');

        $listResponse = $this->requestAs($creatorA)->getJson('/api/creator/media');
        $listResponse->assertOk()->assertJsonCount(1, 'data');

        $this->requestAs($creatorB)->getJson("/api/creator/media/{$mediaId}")->assertStatus(403);
        $this->requestAs($creatorB)->patchJson("/api/creator/media/{$mediaId}", ['rating' => 5.0])->assertStatus(403);
        $this->requestAs($creatorB)->deleteJson("/api/creator/media/{$mediaId}")->assertStatus(403);

        $updateResponse = $this->requestAs($creatorA)
            ->patchJson("/api/creator/media/{$mediaId}", ['rating' => 9.6, 'available' => false]);
        $updateResponse->assertOk()
            ->assertJsonPath('data.rating', 9.6)
            ->assertJsonPath('data.available', false);

        $deleteResponse = $this->requestAs($creatorA)
            ->deleteJson("/api/creator/media/{$mediaId}");
        $deleteResponse->assertOk()
            ->assertJsonPath('message', 'Konten Creator Studio berhasil dihapus.');

        $this->assertDatabaseMissing('media', ['id' => $mediaId]);
    }

    public function test_creator_can_upload_replace_and_delete_cover_with_validation(): void
    {
        Storage::fake('public');

        $creator = User::factory()->creator()->create();
        $headers = $this->authHeadersFor($creator);

        // Reject invalid file type (non-image)
        $pdfUpload = $this->withHeaders($headers)->post('/api/creator/media', array_merge(
            $this->makeMediaPayload(['code' => 'VID-801', 'title' => 'Invalid File Type']),
            ['cover' => UploadedFile::fake()->create('document.pdf', 100, 'application/pdf')]
        ), ['Accept' => 'application/json']);

        $pdfUpload->assertStatus(422)->assertJsonValidationErrors(['cover']);

        // Reject oversized image (> 2048 KB)
        $oversizedUpload = $this->withHeaders($headers)->post('/api/creator/media', array_merge(
            $this->makeMediaPayload(['code' => 'VID-802', 'title' => 'Oversized Cover']),
            ['cover' => UploadedFile::fake()->image('huge.png')->size(3000)]
        ), ['Accept' => 'application/json']);

        $oversizedUpload->assertStatus(422)->assertJsonValidationErrors(['cover']);

        // Valid cover upload on create
        $validCover = UploadedFile::fake()->image('cover1.png', 400, 600);
        $createResponse = $this->withHeaders($headers)->post('/api/creator/media', array_merge(
            $this->makeMediaPayload(['code' => 'VID-803', 'title' => 'Media With Cover']),
            ['cover' => $validCover]
        ), ['Accept' => 'application/json']);

        $createResponse->assertCreated();
        $mediaId = $createResponse->json('data.id');
        $firstCoverPath = $createResponse->json('data.cover_path');
        $firstCoverUrl = $createResponse->json('data.cover_url');

        $this->assertNotNull($firstCoverPath);
        $this->assertStringContainsString('/storage/' . $firstCoverPath, $firstCoverUrl);
        Storage::disk('public')->assertExists($firstCoverPath);

        // Replace cover via dedicated uploadCover endpoint
        $secondCover = UploadedFile::fake()->image('cover2.jpg', 400, 600);
        $replaceResponse = $this->withHeaders($headers)->post("/api/creator/media/{$mediaId}/cover", [
            'cover' => $secondCover,
        ], ['Accept' => 'application/json']);

        $replaceResponse->assertOk()
            ->assertJsonPath('message', 'Cover media berhasil diunggah.');
        $secondCoverPath = $replaceResponse->json('data.cover_path');

        $this->assertNotSame($firstCoverPath, $secondCoverPath);
        Storage::disk('public')->assertMissing($firstCoverPath);
        Storage::disk('public')->assertExists($secondCoverPath);

        // Replace cover via Laravel method spoofing (POST + _method=PATCH)
        $thirdCover = UploadedFile::fake()->image('cover3.webp', 400, 600);
        $spoofPatchResponse = $this->withHeaders($headers)->post("/api/creator/media/{$mediaId}", [
            '_method' => 'PATCH',
            'rating' => 9.7,
            'cover' => $thirdCover,
        ], ['Accept' => 'application/json']);

        $spoofPatchResponse->assertOk()
            ->assertJsonPath('data.rating', 9.7);
        $thirdCoverPath = $spoofPatchResponse->json('data.cover_path');

        Storage::disk('public')->assertMissing($secondCoverPath);
        Storage::disk('public')->assertExists($thirdCoverPath);

        // Delete media removes stored cover
        $this->withHeaders($headers)->deleteJson("/api/creator/media/{$mediaId}")->assertOk();
        Storage::disk('public')->assertMissing($thirdCoverPath);
    }

    public function test_cors_preflight_allows_frontend_origin(): void
    {
        $response = $this->options('/api/media', [], [
            'Origin' => 'http://localhost:5173',
            'Access-Control-Request-Method' => 'GET',
        ]);

        $response->assertStatus(204)
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
            ->assertHeader('Access-Control-Allow-Credentials', 'true');
    }
}
