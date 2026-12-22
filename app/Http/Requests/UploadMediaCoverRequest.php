<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UploadMediaCoverRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'cover' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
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
            'cover.required' => 'File cover wajib diunggah.',
            'cover.file' => 'Cover harus berupa file yang valid.',
            'cover.image' => 'Cover harus berupa file gambar.',
            'cover.mimes' => 'Format cover harus berupa jpg, jpeg, png, atau webp.',
            'cover.max' => 'Ukuran cover maksimal adalah 2048 KB (2 MB).',
        ];
    }
}
