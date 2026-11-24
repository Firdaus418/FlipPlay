<?php
declare(strict_types=1);

namespace FlipPlay\Models;

/**
 * Parent class Media yang merepresentasikan entitas dasar hiburan di FlipPlay.
 * Menerapkan konsep Encapsulation (protected property) untuk diwariskan ke child class.
 */
class Media
{
    protected string $id;
    protected string $title;
    protected string $category;
    protected string $genre;
    protected int $releaseYear;
    protected float $rating;
    protected bool $available;

    public function __construct(
        string $id,
        string $title,
        string $category,
        string $genre,
        int $releaseYear,
        float $rating,
        bool $available = true
    ) {
        $this->id = $id;
        $this->title = $title;
        $this->category = $category;
        $this->genre = $genre;
        $this->releaseYear = $releaseYear;
        $this->rating = $rating;
        $this->available = $available;
    }

    public function getId(): string
    {
        return $this->id;
    }

    public function getTitle(): string
    {
        return $this->title;
    }

    public function getCategory(): string
    {
        return $this->category;
    }

    public function getGenre(): string
    {
        return $this->genre;
    }

    public function getReleaseYear(): int
    {
        return $this->releaseYear;
    }

    public function getRating(): float
    {
        return $this->rating;
    }

    public function isAvailable(): bool
    {
        return $this->available;
    }

    public function setAvailable(bool $status): void
    {
        $this->available = $status;
    }

    public function getMediaType(): string
    {
        return "General Media";
    }

    public function getSummary(): string
    {
        $status = $this->available ? "Available" : "Unavailable";
        return sprintf(
            "[%s] %-15s | %-30s | %-16s | ⭐ %.1f | %s",
            $this->id,
            $this->category,
            $this->title,
            $this->genre,
            $this->rating,
            $status
        );
    }

    public function getDetailInfo(): string
    {
        $status = $this->available ? "Tersedia" : "Tidak Tersedia";
        return "ID Media     : {$this->id}\n"
             . "Judul        : {$this->title}\n"
             . "Tipe Layanan : {$this->getMediaType()}\n"
             . "Kategori     : {$this->category}\n"
             . "Genre        : {$this->genre}\n"
             . "Tahun Rilis  : {$this->releaseYear}\n"
             . "Rating       : ⭐ {$this->rating} / 10\n"
             . "Status       : {$status}";
    }
}
