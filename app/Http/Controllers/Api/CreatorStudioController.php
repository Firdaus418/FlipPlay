<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\ManagesMedia;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use App\Http\Requests\UploadMediaCoverRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CreatorStudioController extends Controller
{
    use ManagesMedia;

    /**
     * Memastikan media dimiliki oleh creator yang sedang login.
     */
    private function ensureOwner(Media $media): ?JsonResponse
    {
        if ($media->creator_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Anda tidak memiliki izin untuk mengelola konten milik creator lain.',
            ], 403);
        }

        return null;
    }

    /**
     * Menampilkan daftar media milik creator yang sedang login.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Media::with('creator')->where('creator_id', auth('api')->id());
        $this->applyMediaFilters($query, $request);

        return MediaResource::collection($query->latest('id')->get());
    }

    /**
     * Membuat konten media baru melalui Creator Studio (mendukung upload cover).
     */
    public function store(StoreMediaRequest $request): JsonResponse
    {
        $payload = $this->prepareMediaPayload($request, $request->validated());
        $payload['creator_id'] = auth('api')->id();

        $media = Media::create($payload);
        $media->load('creator');

        return (new MediaResource($media))
            ->additional(['message' => 'Konten berhasil dibuat di Creator Studio.'])
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Menampilkan detail satu konten milik creator.
     */
    public function show(Media $media): MediaResource|JsonResponse
    {
        if ($denied = $this->ensureOwner($media)) {
            return $denied;
        }

        $media->load(['creator', 'users']);

        return new MediaResource($media);
    }

    /**
     * Memperbarui konten milik creator (mendukung penggantian cover).
     */
    public function update(UpdateMediaRequest $request, Media $media): MediaResource|JsonResponse
    {
        if ($denied = $this->ensureOwner($media)) {
            return $denied;
        }

        $payload = $this->prepareMediaPayload($request, $request->validated(), $media);
        $media->update($payload);

        return (new MediaResource($media->fresh('creator')))
            ->additional(['message' => 'Konten Creator Studio berhasil diperbarui.']);
    }

    /**
     * Mengunggah atau mengganti gambar cover untuk konten Creator Studio.
     */
    public function uploadCover(UploadMediaCoverRequest $request, Media $media): MediaResource|JsonResponse
    {
        if ($denied = $this->ensureOwner($media)) {
            return $denied;
        }

        $this->deleteCoverFile($media->cover_path);
        $coverPath = $request->file('cover')->store('covers', 'public');
        $media->update(['cover_path' => $coverPath]);

        return (new MediaResource($media->fresh('creator')))
            ->additional(['message' => 'Cover media berhasil diunggah.']);
    }

    /**
     * Menghapus konten milik creator beserta file cover-nya jika ada.
     */
    public function destroy(Media $media): JsonResponse
    {
        if ($denied = $this->ensureOwner($media)) {
            return $denied;
        }

        $this->deleteCoverFile($media->cover_path);
        $media->delete();

        return response()->json([
            'message' => 'Konten Creator Studio berhasil dihapus.',
        ], 200);
    }
}
