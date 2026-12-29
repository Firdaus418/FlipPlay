<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMediaRequest extends FormRequest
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
        $media = $this->route('media');

        return [
            'code' => ['sometimes', 'nullable', 'string', 'max:20', Rule::unique('media', 'code')->ignore($media)],
            'title' => ['sometimes', 'required', 'string', 'max:255', Rule::unique('media', 'title')->ignore($media)],
            'media_type' => ['sometimes', 'required', 'string', 'in:video,reading'],
            'category' => ['sometimes', 'required', 'string', 'max:100'],
            'genre' => ['sometimes', 'required', 'string', 'max:100'],
            'synopsis' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'release_year' => ['sometimes', 'required', 'integer', 'min:1900', 'max:2100'],
            'rating' => ['sometimes', 'required', 'numeric', 'min:0', 'max:10'],
            'available' => ['sometimes', 'boolean'],
            'cover' => ['sometimes', 'nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'studio' => ['sometimes', 'nullable', 'string', 'max:150'],
            'total_episodes' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'duration_per_episode' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'author' => ['sometimes', 'nullable', 'string', 'max:150'],
            'total_chapters' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'total_volumes' => ['sometimes', 'nullable', 'integer', 'min:1'],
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
            'title.required' => 'Judul media tidak boleh kosong.',
            'title.unique' => 'Judul media sudah terdaftar di sistem.',
            'synopsis.string' => 'Sinopsis harus berupa teks.',
            'synopsis.max' => 'Sinopsis maksimal 2000 karakter.',
            'media_type.in' => 'Tipe media harus bernilai video atau reading.',
            'rating.min' => 'Rating minimal bernilai 0.',
            'rating.max' => 'Rating maksimal bernilai 10.',
            'cover.file' => 'Cover harus berupa file yang valid.',
            'cover.image' => 'Cover harus berupa file gambar.',
            'cover.mimes' => 'Format cover harus berupa jpg, jpeg, png, atau webp.',
            'cover.max' => 'Ukuran cover maksimal adalah 2048 KB (2 MB).',
        ];
    }
}
