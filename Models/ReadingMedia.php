<?php
declare(strict_types=1);

namespace FlipPlay\Models;

/**
 * Child class ReadingMedia (mewarisi class Media).
 * Merepresentasikan konten Reading di FlipPlay (seperti Digital Manga & Light Novel).
 */
class ReadingMedia extends Media
{
    private string $author;
    private int $totalChapters;
    private int $totalVolumes;

    public function __construct(
        string $id,
        string $title,
        string $category,
        string $genre,
        int $releaseYear,
        float $rating,
        string $author,
        int $totalChapters,
        int $totalVolumes,
        bool $available = true
    ) {
        parent::__construct($id, $title, $category, $genre, $releaseYear, $rating, $available);
        $this->author = $author;
        $this->totalChapters = $totalChapters;
        $this->totalVolumes = $totalVolumes;
    }

    public function getAuthor(): string
    {
        return $this->author;
    }

    public function getTotalChapters(): int
    {
        return $this->totalChapters;
    }

    public function getTotalVolumes(): int
    {
        return $this->totalVolumes;
    }

    // Override method parent (Polymorphism)
    public function getMediaType(): string
    {
        return "Digital Reading";
    }

    // Override method parent untuk menampilkan detail khusus Reading Media
    public function getDetailInfo(): string
    {
        return parent::getDetailInfo() . "\n"
             . "Penulis      : {$this->author}\n"
             . "Total Chapter: {$this->totalChapters} Chapter\n"
             . "Total Volume : {$this->totalVolumes} Volume";
    }
}

