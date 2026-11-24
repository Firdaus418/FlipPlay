<?php
declare(strict_types=1);

namespace FlipPlay\Models;

/**
 * Class User yang merepresentasikan pengguna aplikasi FlipPlay
 * beserta koleksi media favorit/pribadi miliknya.
 */
class User
{
    private string $userId;
    private string $username;
    private string $subscriptionPlan;
    /** @var Media[] */
    private array $collection = [];

    public function __construct(string $userId, string $username, string $subscriptionPlan = "Premium Vibe")
    {
        $this->userId = $userId;
        $this->username = $username;
        $this->subscriptionPlan = $subscriptionPlan;
    }

    public function getUserId(): string
    {
        return $this->userId;
    }

    public function getUsername(): string
    {
        return $this->username;
    }

    public function getSubscriptionPlan(): string
    {
        return $this->subscriptionPlan;
    }

    public function addMediaToCollection(Media $media): bool
    {
        if (!$media->isAvailable()) {
            echo "[!] Gagal menambahkan \"{$media->getTitle()}\": Media sedang tidak tersedia." . PHP_EOL;
            return false;
        }

        foreach ($this->collection as $existingMedia) {
            if ($existingMedia->getId() === $media->getId()) {
                echo "[!] Media \"{$media->getTitle()}\" sudah ada di koleksi {$this->username}." . PHP_EOL;
                return false;
            }
        }

        $this->collection[] = $media;
        echo "[+] \"{$media->getTitle()}\" berhasil ditambahkan ke koleksi {$this->username}." . PHP_EOL;
        return true;
    }

    /**
     * @return Media[]
     */
    public function getCollection(): array
    {
        return $this->collection;
    }

    public function displayCollection(): void
    {
        echo "ID Pengguna  : {$this->userId}" . PHP_EOL;
        echo "Username     : {$this->username}" . PHP_EOL;
        echo "Paket Aktif  : {$this->subscriptionPlan}" . PHP_EOL;
        echo "Total Koleksi: " . count($this->collection) . " Media" . PHP_EOL;
        echo str_repeat("-", 92) . PHP_EOL;

        if (empty($this->collection)) {
            echo "Belum ada media di dalam koleksi pengguna." . PHP_EOL;
            return;
        }

        foreach ($this->collection as $index => $media) {
            $no = $index + 1;
            echo "{$no}. " . $media->getSummary() . PHP_EOL;
        }
    }
}

