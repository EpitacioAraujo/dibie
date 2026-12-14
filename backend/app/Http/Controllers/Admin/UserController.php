<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Privileges;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index()
    {
        return User::with('roles:id,name')->orderBy('id')->get()
            ->map(fn (User $u) => $this->format($u));
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'roles' => ['array'],
            'roles.*' => ['string', 'exists:roles,name'],
            'permissions' => ['array'],
            'permissions.*' => ['string', 'exists:permissions,name'],
        ]);

        Privileges::assertCanGrant($request->user(), $data['permissions'] ?? [], $data['roles'] ?? []);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
        ]);
        $user->syncRoles($data['roles'] ?? []);
        $user->syncPermissions($data['permissions'] ?? []); // permissões diretas

        return response()->json($this->format($user), 201);
    }

    public function show(User $user)
    {
        return $this->format($user);
    }

    public function update(Request $request, User $user)
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'email', Rule::unique('users')->ignore($user->id)],
            'password' => ['nullable', 'string', 'min:8'],
            'roles' => ['array'],
            'roles.*' => ['string', 'exists:roles,name'],
            'permissions' => ['array'],
            'permissions.*' => ['string', 'exists:permissions,name'],
        ]);

        $actor = $request->user();
        Privileges::assertCanManage($actor, $user);
        Privileges::assertCanGrant($actor, $data['permissions'] ?? [], $data['roles'] ?? []);

        // O front sempre reenvia papéis e permissões: barra só se mudarem.
        if ($actor->is($user)) {
            $same = fn (array $a, $b) => collect($a)->sort()->values()->all() === collect($b)->sort()->values()->all();
            abort_if(
                (array_key_exists('roles', $data) && ! $same($data['roles'], $user->getRoleNames()))
                || (array_key_exists('permissions', $data) && ! $same($data['permissions'], $user->getDirectPermissions()->pluck('name'))),
                403,
                'Você não pode alterar os próprios papéis ou permissões.',
            );
        }

        $user->fill([
            'name' => $data['name'] ?? $user->name,
            'email' => $data['email'] ?? $user->email,
        ]);
        if (! empty($data['password'])) {
            $user->password = Hash::make($data['password']);
        }
        $user->save();

        if (array_key_exists('roles', $data)) {
            $user->syncRoles($data['roles']);
        }
        if (array_key_exists('permissions', $data)) {
            $user->syncPermissions($data['permissions']); // permissões pontuais
        }

        return $this->format($user);
    }

    public function destroy(Request $request, User $user)
    {
        abort_if($request->user()->is($user), 403, 'Você não pode excluir a própria conta.');
        Privileges::assertCanManage($request->user(), $user);

        $user->delete();

        return response()->noContent();
    }

    /** default-deny é o padrão do spatie: sem role/permissão o usuário não faz nada. */
    private function format(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'roles' => $user->getRoleNames(),
            'direct_permissions' => $user->getDirectPermissions()->pluck('name'),
            'permissions' => $user->getAllPermissions()->pluck('name'), // efetivas
        ];
    }
}
