<?php

namespace Database\Seeders;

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
                'role' => 'creator',
                'password' => 'password',
            ]
        );
        if ($shofwan->role !== 'creator') {
            $shofwan->update(['role' => 'creator']);
        }

        $budi = User::firstOrCreate(
            ['email' => 'budi@flipplay.test'],
            [
                'name' => 'Budi Santoso',
                'username' => 'budi_santoso',
                'subscription_plan' => 'Premium Vibe',
                'role' => 'user',
                'password' => 'password',
            ]
        );
        if ($budi->role !== 'user') {
            $budi->update(['role' => 'user']);
        }
    }
}
