<?php
declare(strict_types=1);

namespace FlipPlay\Models;

/**
 * Child class VideoMedia (mewarisi class Media).
 * Merepresentasikan konten Streaming Video di FlipPlay (seperti Streaming Anime & Serial Drama).
 */
class VideoMedia extends Media
{
    private string $studio;
    private int $totalEpisodes;
    private int $durationPerEpisode;

    public function __construct(
        string $id,
        string $title,
        string $category,
        string $genre,
        int $releaseYear,
        float $rating,
        string $studio,
        int $totalEpisodes,
        int $durationPerEpisode,
        bool $available = true
    ) {
        parent::__construct($id, $title, $category, $genre, $releaseYear, $rating, $available);
        $this->studio = $studio;
        $this->totalEpisodes = $totalEpisodes;
        $this->durationPerEpisode = $durationPerEpisode;
    }

    public function getStudio(): string
    {
        return $this->studio;
    }

    public function getTotalEpisodes(): int
    {
        return $this->totalEpisodes;
    }

    public function getDurationPerEpisode(): int
    {
        return $this->durationPerEpisode;
    }

    // Override method parent (Polymorphism)
    public function getMediaType(): string
    {
        return "Streaming Video";
    }

    // Override method parent untuk menampilkan detail khusus Video
    public function getDetailInfo(): string
    {
        return parent::getDetailInfo() . "\n"
             . "Studio/Prod. : {$this->studio}\n"
             . "Jumlah Eps   : {$this->totalEpisodes} Episode\n"
             . "Durasi/Eps   : {$this->durationPerEpisode} Menit";
    }
}

