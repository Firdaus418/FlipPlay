<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\ManagesMedia;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class MediaController extends Controller
{
    use ManagesMedia;

    /**
     * Memastikan pembuat media sesuai jika media sudah memiliki creator_id.
     */
    private function ensureCanModify(Media $media): ?JsonResponse
    {
        if ($media->creator_id !== null && $media->creator_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Anda tidak memiliki izin untuk mengubah atau menghapus media milik creator lain.',
            ], 403);
        }

        return null;
    }

    /**
     * Menampilkan daftar seluruh media beserta filter pencarian judul (public).
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Media::with('creator');
        $this->applyMediaFilters($query, $request);

        return MediaResource::collection($query->latest('id')->get());
    }

    /**
     * Menambahkan media baru ke dalam sistem.
     */
    public function store(StoreMediaRequest $request): JsonResponse
    {
        $payload = $this->prepareMediaPayload($request, $request->validated());
        $payload['creator_id'] = auth('api')->id();

        $media = Media::create($payload);
        $media->load('creator');

        return (new MediaResource($media))
            ->additional(['message' => 'Media berhasil ditambahkan.'])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Menampilkan detail satu media beserta creator dan pengguna yang mengoleksinya (public).
     */
    public function show(Media $media): MediaResource
    {
        $media->load(['creator', 'users']);

        return new MediaResource($media);
    }

    /**
     * Memperbarui data media yang sudah ada.
     */
    public function update(UpdateMediaRequest $request, Media $media): MediaResource|JsonResponse
    {
        if ($denied = $this->ensureCanModify($media)) {
            return $denied;
        }

        $payload = $this->prepareMediaPayload($request, $request->validated(), $media);
        $media->update($payload);

        return (new MediaResource($media->fresh('creator')))
            ->additional(['message' => 'Media berhasil diperbarui.']);
    }

    /**
     * Menghapus media dari sistem beserta file cover jika ada.
     */
    public function destroy(Media $media): JsonResponse
    {
        if ($denied = $this->ensureCanModify($media)) {
            return $denied;
        }

        $this->deleteCoverFile($media->cover_path);
        $media->delete();

        return response()->json([
            'message' => 'Media berhasil dihapus.',
        ], 200);
    }
}
