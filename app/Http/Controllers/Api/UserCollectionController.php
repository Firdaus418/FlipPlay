<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AddToCollectionRequest;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class UserCollectionController extends Controller
{
    /**
     * Menampilkan daftar pengguna terdaftar di FlipPlay.
     */
    public function listUsers(): AnonymousResourceCollection
    {
        return UserResource::collection(User::all());
    }

    /**
     * Menampilkan koleksi media pribadi milik seorang pengguna.
     */
    public function index(User $user): UserResource
    {
        $user->load('media');

        return new UserResource($user);
    }

    /**
     * Menambahkan media ke dalam koleksi pribadi pengguna.
     */
    public function store(AddToCollectionRequest $request, User $user): JsonResponse
    {
        $media = Media::findOrFail($request->validated('media_id'));

        if (!$media->available) {
            return response()->json([
                'message' => 'Gagal menambahkan media: media sedang tidak tersedia.',
            ], 422);
        }

        if ($user->media()->where('media_id', $media->id)->exists()) {
            return response()->json([
                'message' => 'Media sudah ada di dalam koleksi pengguna.',
            ], 409);
        }

        $user->media()->attach($media->id);
        $user->load('media');

        return (new UserResource($user))
            ->additional(['message' => 'Media berhasil ditambahkan ke koleksi pengguna.'])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Menghapus media dari koleksi pribadi pengguna.
     */
    public function destroy(User $user, Media $media): JsonResponse
    {
        if (!$user->media()->where('media_id', $media->id)->exists()) {
            return response()->json([
                'message' => 'Media tidak ditemukan di dalam koleksi pengguna.',
            ], 404);
        }

        $user->media()->detach($media->id);

        return response()->json([
            'message' => 'Media berhasil dihapus dari koleksi pengguna.',
        ], 200);
    }
}
