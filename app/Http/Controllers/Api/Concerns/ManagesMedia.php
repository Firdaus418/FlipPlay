<?php

namespace App\Http\Controllers\Api\Concerns;

use App\Models\Media;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;

trait ManagesMedia
{
    /**
     * Apply catalog search and attribute filters to a Media query.
     */
    protected function applyMediaFilters(Builder $query, Request $request): Builder
    {
        if ($request->filled('search') || $request->filled('title')) {
            $keyword = $request->input('search', $request->input('title'));
            $query->where('title', 'like', '%' . $keyword . '%');
        }

        if ($request->filled('media_type')) {
            $query->where('media_type', $request->input('media_type'));
        }

        if ($request->filled('genre')) {
            $query->where('genre', 'like', '%' . $request->input('genre') . '%');
        }

        if ($request->has('available')) {
            $available = filter_var($request->input('available'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($available !== null) {
                $query->where('available', $available);
            }
        }

        return $query;
    }

    /**
     * Extract validated attributes without the raw uploaded file and handle cover storage.
     *
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    protected function prepareMediaPayload(Request $request, array $validated, ?Media $existingMedia = null): array
    {
        $payload = Arr::except($validated, ['cover']);

        if ($request->hasFile('cover')) {
            if ($existingMedia?->cover_path) {
                Storage::disk('public')->delete($existingMedia->cover_path);
            }

            $payload['cover_path'] = $request->file('cover')->store('covers', 'public');
        }

        return $payload;
    }

    /**
     * Delete an existing cover file from the public disk if present.
     */
    protected function deleteCoverFile(?string $coverPath): void
    {
        if ($coverPath) {
            Storage::disk('public')->delete($coverPath);
        }
    }
}
