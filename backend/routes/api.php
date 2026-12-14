<?php

use App\Http\Controllers\Admin\HeroController as AdminHeroController;
use App\Http\Controllers\Admin\MockupController;
use App\Http\Controllers\Admin\OrderController as AdminOrderController;
use App\Http\Controllers\Admin\PermissionController;
use App\Http\Controllers\Admin\ProductController as AdminProductController;
use App\Http\Controllers\Admin\RoleController;
use App\Http\Controllers\Admin\SettingController as AdminSettingController;
use App\Http\Controllers\Admin\StatsController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\CartController as AdminCartController;
use App\Http\Controllers\Auth0Controller;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\HeroController;
use App\Http\Controllers\MyOrderController;
use App\Http\Controllers\PaymentWebhookController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\SettingController;
use Illuminate\Support\Facades\Route;

// ---- Público (site) ----
// Login pelo Auth0: formulários do site (JSON) e Google por redirect (volta com #code=…, trocado em auth/exchange)
Route::post('auth/login', [Auth0Controller::class, 'login'])->middleware('throttle:10,1');
Route::post('auth/register', [Auth0Controller::class, 'register'])->middleware('throttle:5,1');
Route::post('auth/forgot', [Auth0Controller::class, 'forgot'])->middleware('throttle:5,1');
Route::get('auth/auth0/redirect', [Auth0Controller::class, 'redirect'])->middleware('throttle:20,1');
Route::get('auth/auth0/callback', [Auth0Controller::class, 'callback'])->middleware('throttle:20,1');
Route::post('auth/exchange', [Auth0Controller::class, 'exchange'])->middleware('throttle:20,1');
Route::get('products', [ProductController::class, 'index']);
Route::get('categories', [ProductController::class, 'categories']);
Route::get('products/{slug}', [ProductController::class, 'show']);
// A arte da caneca 3D vem por aqui para herdar o CORS do /api/* (ver o método art).
Route::get('products/{slug}/art', [ProductController::class, 'art']);
Route::get('hero', [HeroController::class, 'index']);
Route::get('settings', [SettingController::class, 'index']);
// InfinitePay avisa pagamento aqui (sem assinatura: ver PaymentWebhookController)
Route::post('webhooks/infinitepay', PaymentWebhookController::class)->middleware('throttle:120,1');
// público e sem login: limite por IP para ninguém encher a tabela
Route::put('carts/{token}', [CartController::class, 'sync'])->whereUuid('token')->middleware('throttle:60,1');

// ---- Autenticado ----
Route::middleware('auth:sanctum')->group(function () {
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::get('auth/me', [AuthController::class, 'me']);

    // ---- Cliente ----
    Route::post('orders', [OrderController::class, 'store'])->middleware('throttle:20,1');
    Route::get('me/orders', [MyOrderController::class, 'index']);
    Route::get('me/orders/{code}', [MyOrderController::class, 'show']);
    Route::post('me/orders/{code}/confirm', [MyOrderController::class, 'confirm'])->middleware('throttle:20,1');

    Route::prefix('admin')->group(function () {
        // Produtos
        Route::get('products', [AdminProductController::class, 'index'])->middleware('permission:products.view');
        Route::get('products-cats', [AdminProductController::class, 'cats'])->middleware('permission:products.view');
        Route::post('products', [AdminProductController::class, 'store'])->middleware('permission:products.create');
        Route::get('products/{product}', [AdminProductController::class, 'show'])->middleware('permission:products.view');
        Route::match(['put', 'patch'], 'products/{product}', [AdminProductController::class, 'update'])->middleware('permission:products.update');
        Route::delete('products/{product}', [AdminProductController::class, 'destroy'])->middleware('permission:products.delete');
        Route::delete('products/{product}/images/{image}', [AdminProductController::class, 'destroyImage'])->middleware('permission:products.update');
        Route::patch('products-featured', [AdminProductController::class, 'featured'])->middleware('permission:products.update');

        // Home (hero do site) — reusa a permissão de produtos, como o endpoint de mockups
        Route::get('hero', [AdminHeroController::class, 'index'])->middleware('permission:products.update');
        Route::post('hero', [AdminHeroController::class, 'store'])->middleware('permission:products.update');
        Route::put('hero', [AdminHeroController::class, 'update'])->middleware('permission:products.update');
        Route::delete('hero/{hero}', [AdminHeroController::class, 'destroy'])->middleware('permission:products.update');

        // Mockups (gerador 3D + IA)
        Route::post('mockups/render', [MockupController::class, 'render'])->middleware('permission:products.update');

        // Site (contatos, SEO, textos da home)
        Route::put('settings', [AdminSettingController::class, 'update'])->middleware('permission:site.manage');

        // Painel
        Route::get('stats', StatsController::class)->middleware('permission:orders.view');

        // Carrinhos (espelho anônimo do carrinho do site)
        Route::get('carts', [AdminCartController::class, 'index'])->middleware('permission:orders.view');

        // Pedidos
        Route::get('orders', [AdminOrderController::class, 'index'])->middleware('permission:orders.view');
        Route::get('orders/{order}', [AdminOrderController::class, 'show'])->middleware('permission:orders.view');
        Route::match(['put', 'patch'], 'orders/{order}', [AdminOrderController::class, 'update'])->middleware('permission:orders.update');
        Route::post('orders/{order}/shipping', [AdminOrderController::class, 'shipping'])->middleware('permission:orders.update');

        // Usuários
        Route::get('users', [UserController::class, 'index'])->middleware('permission:users.view');
        Route::post('users', [UserController::class, 'store'])->middleware('permission:users.create');
        Route::get('users/{user}', [UserController::class, 'show'])->middleware('permission:users.view');
        Route::match(['put', 'patch'], 'users/{user}', [UserController::class, 'update'])->middleware('permission:users.update');
        Route::delete('users/{user}', [UserController::class, 'destroy'])->middleware('permission:users.delete');

        // Perfis (roles)
        Route::get('roles', [RoleController::class, 'index'])->middleware('permission:roles.view');
        Route::post('roles', [RoleController::class, 'store'])->middleware('permission:roles.manage');
        Route::get('roles/{role}', [RoleController::class, 'show'])->middleware('permission:roles.view');
        Route::match(['put', 'patch'], 'roles/{role}', [RoleController::class, 'update'])->middleware('permission:roles.manage');
        Route::delete('roles/{role}', [RoleController::class, 'destroy'])->middleware('permission:roles.manage');

        // Catálogo de permissões
        Route::get('permissions', [PermissionController::class, 'index'])->middleware('permission:permissions.view');
    });
});
