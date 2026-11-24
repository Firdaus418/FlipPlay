<?php
declare(strict_types=1);

require_once __DIR__ . '/Models/Media.php';
require_once __DIR__ . '/Models/VideoMedia.php';
require_once __DIR__ . '/Models/ReadingMedia.php';
require_once __DIR__ . '/Models/User.php';
require_once __DIR__ . '/Services/MediaLibrary.php';

use FlipPlay\Models\VideoMedia;
use FlipPlay\Models\ReadingMedia;
use FlipPlay\Models\User;
use FlipPlay\Services\MediaLibrary;

function printBanner(string $title): void
{
    echo PHP_EOL . str_repeat("=", 92) . PHP_EOL;
    echo "  " . $title . PHP_EOL;
    echo str_repeat("=", 92) . PHP_EOL;
}

echo str_repeat("=", 92) . PHP_EOL;
echo "       FLIPPLAY! BACKEND ENGINE PROTOTYPE - STREAMING VIDEO & READING (PHP OOP)       " . PHP_EOL;
echo str_repeat("=", 92) . PHP_EOL;

// Inisialisasi Service MediaLibrary
$flipPlayLibrary = new MediaLibrary("FlipPlay! Official Entertainment Catalog");

// =========================================================================================
// SIMULASI 1: MENAMBAHKAN MEDIA KE DALAM LIBRARY
// =========================================================================================
printBanner("1. MENAMBAHKAN MEDIA KE DALAM LIBRARY");

$anime1 = new VideoMedia(
    "VID-001",
    "Attack on Titan: Final Season",
    "Streaming Anime",
    "Action Fantasy",
    2023,
    9.1,
    "MAPPA Studio",
    28,
    24
);

$anime2 = new VideoMedia(
    "VID-002",
    "Cowboy Bebop",
    "Streaming Anime",
    "Sci-Fi Space",
    1998,
    8.9,
    "Sunrise",
    26,
    24
);

$drama1 = new VideoMedia(
    "VID-003",
    "Alice in Borderland",
    "Serial Drama",
    "Sci-Fi Thriller",
    2020,
    8.4,
    "Robot Communications",
    16,
    50
);

$manga1 = new ReadingMedia(
    "RDG-001",
    "One Piece Digital Colored",
    "Digital Manga",
    "Adventure",
    1997,
    9.3,
    "Eiichiro Oda",
    1110,
    108
);

$novel1 = new ReadingMedia(
    "RDG-002",
    "Solo Leveling: Ragnarok",
    "Light Novel",
    "Dark Fantasy",
    2023,
    8.8,
    "Daul / Chugong",
    250,
    14
);

$flipPlayLibrary->addMedia($anime1);
$flipPlayLibrary->addMedia($anime2);
$flipPlayLibrary->addMedia($drama1);
$flipPlayLibrary->addMedia($manga1);
$flipPlayLibrary->addMedia($novel1);

// =========================================================================================
// SIMULASI 2: MENAMPILKAN DAFTAR MEDIA YANG TERSEDIA
// =========================================================================================
printBanner("2. MENAMPILKAN DAFTAR MEDIA YANG TERSEDIA");
$flipPlayLibrary->listAvailableMedia();

// =========================================================================================
// SIMULASI 3: MENCARI MEDIA BERDASARKAN JUDUL
// =========================================================================================
printBanner("3. MENCARI MEDIA BERDASARKAN JUDUL");
$flipPlayLibrary->displaySearchResults("Alice");
echo PHP_EOL;
$flipPlayLibrary->displaySearchResults("Solo");

// =========================================================================================
// SIMULASI 4: MENAMPILKAN INFORMASI DETAIL SUATU MEDIA
// =========================================================================================
printBanner("4. MENAMPILKAN INFORMASI DETAIL SUATU MEDIA");
echo ">>> Detail Media Streaming Video (ID: VID-001) <<<" . PHP_EOL;
echo str_repeat("-", 50) . PHP_EOL;
$flipPlayLibrary->displayMediaDetail("VID-001");

echo PHP_EOL . ">>> Detail Media Digital Reading (ID: RDG-001) <<<" . PHP_EOL;
echo str_repeat("-", 50) . PHP_EOL;
$flipPlayLibrary->displayMediaDetail("RDG-001");

// =========================================================================================
// SIMULASI 5: MENAMPILKAN KOLEKSI MEDIA MILIK PENGGUNA
// =========================================================================================
printBanner("5. MENAMPILKAN KOLEKSI MEDIA MILIK PENGGUNA");

$user = new User("USR-101", "shofwan_alif", "FlipPlay! All-In-One Pass");

echo "Menambahkan media pilihan ke koleksi pengguna..." . PHP_EOL;
$user->addMediaToCollection($anime1);
$user->addMediaToCollection($drama1);
$user->addMediaToCollection($manga1);
$user->addMediaToCollection($novel1);

echo PHP_EOL;
$user->displayCollection();

echo PHP_EOL . str_repeat("=", 92) . PHP_EOL;
echo "  SIMULASI ENGINE BACKEND FLIPPLAY SELESAI DIJALANKAN" . PHP_EOL;
echo str_repeat("=", 92) . PHP_EOL;

