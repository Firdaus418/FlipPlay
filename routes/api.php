<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CreatorStudioController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\QuizController;
use App\Http\Controllers\Api\UserCollectionController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Routes (Tanpa Autentikasi)
|--------------------------------------------------------------------------
*/
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

Route::get('/media', [MediaController::class, 'index']);
Route::get('/media/{media}', [MediaController::class, 'show']);

/*
|--------------------------------------------------------------------------
| Protected Routes (Wajib JWT Bearer Token: auth:api)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:api')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::prefix('auth')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });

    Route::get('/users', [UserCollectionController::class, 'listUsers']);
    Route::get('/users/{user}/collection', [UserCollectionController::class, 'index']);
    Route::post('/users/{user}/collection', [UserCollectionController::class, 'store']);
    Route::delete('/users/{user}/collection/{media}', [UserCollectionController::class, 'destroy']);

    /*
    |--------------------------------------------------------------------------
    | Quiz Routes (Wajib JWT: auth:api)
    |--------------------------------------------------------------------------
    */
    Route::prefix('quiz')->group(function () {
        Route::get('/score', [QuizController::class, 'score']);
        Route::post('/questions', [QuizController::class, 'createQuestion']);
        Route::post('/questions/{quizQuestion}/answer', [QuizController::class, 'answer']);
    });

    /*
    |--------------------------------------------------------------------------
    | Creator Routes (Wajib JWT + Role: creator)
    |--------------------------------------------------------------------------
    */
    Route::middleware('role:creator')->group(function () {
        Route::prefix('creator')->group(function () {
            Route::get('/media', [CreatorStudioController::class, 'index']);
            Route::post('/media', [CreatorStudioController::class, 'store']);
            Route::get('/media/{media}', [CreatorStudioController::class, 'show']);
            Route::match(['put', 'patch'], '/media/{media}', [CreatorStudioController::class, 'update']);
            Route::post('/media/{media}/cover', [CreatorStudioController::class, 'uploadCover']);
            Route::delete('/media/{media}', [CreatorStudioController::class, 'destroy']);
        });

        Route::post('/media', [MediaController::class, 'store']);
        Route::match(['put', 'patch'], '/media/{media}', [MediaController::class, 'update']);
        Route::delete('/media/{media}', [MediaController::class, 'destroy']);
    });
});
