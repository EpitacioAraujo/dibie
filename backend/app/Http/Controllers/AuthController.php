<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Spatie\Permission\Models\Permission;

/** Um login só (Auth0) para equipe e clientes: quem não tem permissão é cliente. */
class AuthController extends Controller
{
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    public function me(Request $request)
    {
        return response()->json(self::profile($request->user()));
    }

    /** Token novo + perfil. Mesmo formato do /auth/me. */
    public static function session(User $user): array
    {
        return ['token' => $user->createToken('web')->plainTextToken] + self::profile($user);
    }

    private static function profile(User $user): array
    {
        return [
            'user' => $user->only('id', 'name', 'email', 'phone'),
            // Super Admin libera tudo pelo Gate::before, sem permissões ligadas ao papel:
            // o front decide menus e acesso pela lista, então manda o catálogo inteiro
            'permissions' => $user->hasRole('Super Admin')
                ? Permission::pluck('name')
                : $user->getAllPermissions()->pluck('name'),
        ];
    }
}
