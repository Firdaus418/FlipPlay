<?php
declare(strict_types=1);

namespace FlipPlay\Services;

use FlipPlay\Models\Media;

/**
 * Class MediaLibrary sebagai service utama pengelola katalog media di FlipPlay.
 */
class MediaLibrary
{
    private string $libraryName;
    /** @var Media[] */
    private array $mediaList = [];

    public function __construct(string $libraryName = "FlipPlay Master Library")
    {
        $this->libraryName = $libraryName;
    }

    public function getLibraryName(): string
    {
        return $this->libraryName;
    }

    // 1. Menambahkan media ke dalam library
    public function addMedia(Media $media): void
    {
        $this->mediaList[$media->getId()] = $media;
        echo sprintf(
            "[+] Berhasil menambahkan [%-15s] : \"%s\" (ID: %s)%s",
            $media->getMediaType(),
            $media->getTitle(),
            $media->getId(),
            PHP_EOL
        );
    }

    // 2. Menampilkan daftar media yang tersedia
    public function listAvailableMedia(): void
    {
        echo "Katalog      : {$this->libraryName}" . PHP_EOL;
        echo "Total Media  : " . count($this->mediaList) . " judul terdaftar" . PHP_EOL;
        echo str_repeat("-", 92) . PHP_EOL;
        echo sprintf(
            "%-9s %-15s | %-30s | %-16s | %-6s | %s",
            "ID",
            "KATEGORI",
            "JUDUL MEDIA",
            "GENRE",
            "RATING",
            "STATUS"
        ) . PHP_EOL;
        echo str_repeat("-", 92) . PHP_EOL;

        if (empty($this->mediaList)) {
            echo "Library masih kosong." . PHP_EOL;
            return;
        }

        foreach ($this->mediaList as $media) {
            if ($media->isAvailable()) {
                echo $media->getSummary() . PHP_EOL;
            }
        }
    }

    // 3. Mencari media berdasarkan judul
    /**
     * @return Media[]
     */
    public function searchMediaByTitle(string $keyword): array
    {
        $results = [];
        foreach ($this->mediaList as $media) {
            if (stripos($media->getTitle(), $keyword) !== false) {
                $results[] = $media;
            }
        }
        return $results;
    }

    public function displaySearchResults(string $keyword): void
    {
        echo "Kata Kunci Pencarian : \"{$keyword}\"" . PHP_EOL;
        echo str_repeat("-", 92) . PHP_EOL;

        $results = $this->searchMediaByTitle($keyword);

        if (empty($results)) {
            echo "Tidak ditemukan media dengan judul yang mengandung \"{$keyword}\"." . PHP_EOL;
            return;
        }

        echo "Ditemukan " . count($results) . " media yang cocok:" . PHP_EOL;
        foreach ($results as $index => $media) {
            $no = $index + 1;
            echo "{$no}. " . $media->getSummary() . PHP_EOL;
        }
    }

    // 4. Menampilkan informasi detail suatu media
    public function findMediaById(string $id): ?Media
    {
        return $this->mediaList[$id] ?? null;
    }

    public function displayMediaDetail(string $id): void
    {
        $media = $this->findMediaById($id);

        if ($media === null) {
            echo "[!] Media dengan ID \"{$id}\" tidak ditemukan di dalam library." . PHP_EOL;
            return;
        }

        echo $media->getDetailInfo() . PHP_EOL;
    }
}
