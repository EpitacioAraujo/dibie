<?php

namespace App\Support;

use App\Models\User;
use Spatie\Permission\Models\Role;

/**
 * Trava de escalada no admin: quem gerencia usuários e perfis só repassa o que
 * já tem. Sem isto, `users.update` bastava para virar Super Admin.
 */
class Privileges
{
    public const SUPER = 'Super Admin';

    public static function isSuper(User $user): bool
    {
        return $user->hasRole(self::SUPER);
    }

    /** Papéis e permissões diretas só podem somar o que o próprio ator já tem. */
    public static function assertCanGrant(User $actor, array $permissions, array $roles = []): void
    {
        if (self::isSuper($actor)) {
            return;
        }

        abort_if(in_array(self::SUPER, $roles, true), 403, 'Só um Super Admin concede o papel Super Admin.');

        $granted = Role::whereIn('name', $roles)->with('permissions:id,name')->get()
            ->flatMap(fn (Role $r) => $r->permissions->pluck('name'))
            ->merge($permissions)
            ->unique();

        abort_unless(
            $granted->diff(self::names($actor))->isEmpty(),
            403,
            'Você não pode conceder permissões que não tem.',
        );
    }

    /** Ninguém mexe em quem pode mais do que ele (inclui trocar e-mail ou senha). */
    public static function assertCanManage(User $actor, User $target): void
    {
        if (self::isSuper($actor)) {
            return;
        }

        abort_if(self::isSuper($target), 403, 'Só um Super Admin altera outro Super Admin.');
        abort_unless(
            self::names($target)->diff(self::names($actor))->isEmpty(),
            403,
            'Este usuário tem permissões que você não tem.',
        );
    }

    private static function names(User $user)
    {
        return $user->getAllPermissions()->pluck('name');
    }
}
