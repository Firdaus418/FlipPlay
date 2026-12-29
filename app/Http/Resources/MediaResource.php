<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MediaResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $details = $this->media_type === 'video'
            ? [
                'studio' => $this->studio,
                'total_episodes' => $this->total_episodes,
                'duration_per_episode' => $this->duration_per_episode,
            ]
            : [
                'author' => $this->author,
                'total_chapters' => $this->total_chapters,
                'total_volumes' => $this->total_volumes,
            ];

        return [
            'id' => $this->id,
            'creator_id' => $this->creator_id,
            'creator' => $this->whenLoaded('creator', fn () => [
                'id' => $this->creator->id,
                'name' => $this->creator->name,
                'username' => $this->creator->username,
                'role' => $this->creator->role,
            ]),
            'code' => $this->code,
            'title' => $this->title,
            'media_type' => $this->media_type,
            'media_type_label' => $this->getMediaTypeLabel(),
            'category' => $this->category,
            'genre' => $this->genre,
            'synopsis' => $this->synopsis,
            'release_year' => $this->release_year,
            'rating' => $this->rating,
            'available' => $this->available,
            'cover_path' => $this->cover_path,
            'cover_url' => $this->cover_path ? asset('storage/' . $this->cover_path) : null,
            'details' => $details,
            'added_at' => $this->whenPivotLoaded('media_user', fn () => $this->pivot->created_at?->toISOString()),
            'users' => UserResource::collection($this->whenLoaded('users')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
