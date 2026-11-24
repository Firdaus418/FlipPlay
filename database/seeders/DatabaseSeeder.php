<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $shofwan = User::firstOrCreate(
            ['email' => 'shofwan@flipplay.test'],
            [
                'name' => 'Shofwan Alif',
                'username' => 'shofwan_alif',
                'subscription_plan' => 'FlipPlay! All-In-One Pass',
                'password' => 'password',
            ]
        );

        User::firstOrCreate(
            ['email' => 'budi@flipplay.test'],
            [
                'name' => 'Budi Santoso',
                'username' => 'budi_santoso',
                'subscription_plan' => 'Premium Vibe',
                'password' => 'password',
            ]
        );

        $anime1 = Media::firstOrCreate(
            ['code' => 'VID-001'],
            [
                'title' => 'Attack on Titan: Final Season',
                'media_type' => 'video',
                'category' => 'Streaming Anime',
                'genre' => 'Action Fantasy',
                'release_year' => 2023,
                'rating' => 9.1,
                'available' => true,
                'studio' => 'MAPPA Studio',
                'total_episodes' => 28,
                'duration_per_episode' => 24,
            ]
        );

        Media::firstOrCreate(
            ['code' => 'VID-002'],
            [
                'title' => 'Cowboy Bebop',
                'media_type' => 'video',
                'category' => 'Streaming Anime',
                'genre' => 'Sci-Fi Space',
                'release_year' => 1998,
                'rating' => 8.9,
                'available' => true,
                'studio' => 'Sunrise',
                'total_episodes' => 26,
                'duration_per_episode' => 24,
            ]
        );

        $drama1 = Media::firstOrCreate(
            ['code' => 'VID-003'],
            [
                'title' => 'Alice in Borderland',
                'media_type' => 'video',
                'category' => 'Serial Drama',
                'genre' => 'Sci-Fi Thriller',
                'release_year' => 2020,
                'rating' => 8.4,
                'available' => true,
                'studio' => 'Robot Communications',
                'total_episodes' => 16,
                'duration_per_episode' => 50,
            ]
        );

        $manga1 = Media::firstOrCreate(
            ['code' => 'RDG-001'],
            [
                'title' => 'One Piece Digital Colored',
                'media_type' => 'reading',
                'category' => 'Digital Manga',
                'genre' => 'Adventure',
                'release_year' => 1997,
                'rating' => 9.3,
                'available' => true,
                'author' => 'Eiichiro Oda',
                'total_chapters' => 1110,
                'total_volumes' => 108,
            ]
        );

        $novel1 = Media::firstOrCreate(
            ['code' => 'RDG-002'],
            [
                'title' => 'Solo Leveling: Ragnarok',
                'media_type' => 'reading',
                'category' => 'Light Novel',
                'genre' => 'Dark Fantasy',
                'release_year' => 2023,
                'rating' => 8.8,
                'available' => true,
                'author' => 'Daul / Chugong',
                'total_chapters' => 250,
                'total_volumes' => 14,
            ]
        );

        $shofwan->media()->syncWithoutDetaching([
            $anime1->id,
            $drama1->id,
            $manga1->id,
            $novel1->id,
        ]);
    }
}
