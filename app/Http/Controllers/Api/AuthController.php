<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /**
     * Mendaftarkan pengguna baru FlipPlay (default role: user).
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = User::create([
            'name' => $validated['name'],
            'username' => $validated['username'] ?? null,
            'email' => $validated['email'],
            'subscription_plan' => $validated['subscription_plan'] ?? 'Premium Vibe',
            'role' => $validated['role'] ?? 'user',
            'password' => Hash::make($validated['password']),
        ]);

        return response()->json([
            'message' => 'User registered successfully.',
            'user' => new UserResource($user),
        ], 201);
    }

    /**
     * Memverifikasi kredensial dan mengembalikan token JWT.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->only('email', 'password');
        $token = auth('api')->attempt($credentials);

        if (!$token) {
            return response()->json([
                'message' => 'Email atau password tidak valid.',
            ], 401);
        }

        return response()->json([
            'message' => 'Login berhasil.',
            'token_type' => 'bearer',
            'expires_in' => auth('api')->factory()->getTTL() * 60,
            'token' => $token,
            'user' => new UserResource(auth('api')->user()),
        ], 200);
    }

    /**
     * Menampilkan profil pengguna yang sedang terautentikasi.
     */
    public function me(): JsonResponse
    {
        return response()->json([
            'user' => new UserResource(auth('api')->user()),
        ], 200);
    }

    /**
     * Menonaktifkan token JWT pengguna yang sedang aktif.
     */
    public function logout(): JsonResponse
    {
        auth('api')->logout();

        return response()->json([
            'message' => 'Berhasil logout.',
        ], 200);
    }
}
