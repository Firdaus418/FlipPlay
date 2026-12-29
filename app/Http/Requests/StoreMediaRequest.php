<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreMediaRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Normalize string booleans sent via multipart/form-data.
     */
    protected function prepareForValidation(): void
    {
        if ($this->has('available') && is_string($this->input('available'))) {
            $parsed = filter_var($this->input('available'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($parsed !== null) {
                $this->merge(['available' => $parsed]);
            }
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'code' => ['nullable', 'string', 'max:20', 'unique:media,code'],
            'title' => ['required', 'string', 'max:255', 'unique:media,title'],
            'media_type' => ['required', 'string', 'in:video,reading'],
            'category' => ['required', 'string', 'max:100'],
            'genre' => ['required', 'string', 'max:100'],
            'synopsis' => ['nullable', 'string', 'max:2000'],
            'release_year' => ['required', 'integer', 'min:1900', 'max:2100'],
            'rating' => ['required', 'numeric', 'min:0', 'max:10'],
            'available' => ['sometimes', 'boolean'],
            'cover' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'studio' => ['nullable', 'string', 'max:150'],
            'total_episodes' => ['nullable', 'integer', 'min:1'],
            'duration_per_episode' => ['nullable', 'integer', 'min:1'],
            'author' => ['nullable', 'string', 'max:150'],
            'total_chapters' => ['nullable', 'integer', 'min:1'],
            'total_volumes' => ['nullable', 'integer', 'min:1'],
        ];
    }

    /**
     * Get custom validation error messages.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'code.unique' => 'Kode media sudah digunakan.',
            'title.required' => 'Judul media wajib diisi.',
            'title.unique' => 'Judul media sudah terdaftar di sistem.',
            'media_type.required' => 'Tipe media wajib diisi.',
            'media_type.in' => 'Tipe media harus bernilai video atau reading.',
            'category.required' => 'Kategori media wajib diisi.',
            'genre.required' => 'Genre media wajib diisi.',
            'synopsis.string' => 'Sinopsis harus berupa teks.',
            'synopsis.max' => 'Sinopsis maksimal 2000 karakter.',
            'release_year.required' => 'Tahun rilis wajib diisi.',
            'release_year.integer' => 'Tahun rilis harus berupa angka bulat.',
            'rating.required' => 'Rating media wajib diisi.',
            'rating.numeric' => 'Rating media harus berupa angka.',
            'rating.min' => 'Rating minimal bernilai 0.',
            'rating.max' => 'Rating maksimal bernilai 10.',
            'cover.file' => 'Cover harus berupa file yang valid.',
            'cover.image' => 'Cover harus berupa file gambar.',
            'cover.mimes' => 'Format cover harus berupa jpg, jpeg, png, atau webp.',
            'cover.max' => 'Ukuran cover maksimal adalah 2048 KB (2 MB).',
        ];
    }
}
