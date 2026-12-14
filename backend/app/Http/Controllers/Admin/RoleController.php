<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\Privileges;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Spatie\Permission\Models\Role;

class RoleController extends Controller
{
    public function index()
    {
        return Role::with('permissions:id,name')->orderBy('name')->get()
            ->map(fn (Role $r) => $this->format($r));
    }

    public function store(Request $request)
    {
        $data = $this->validateData($request, null);
        Privileges::assertCanGrant($request->user(), $data['permissions'] ?? []);
        $role = Role::create(['name' => $data['name'], 'guard_name' => 'web']);
        $role->syncPermissions($data['permissions'] ?? []);

        return response()->json($this->format($role), 201);
    }

    public function show(Role $role)
    {
        return $this->format($role);
    }

    public function update(Request $request, Role $role)
    {
        $this->assertEditable($request, $role);
        $data = $this->validateData($request, $role->id);
        Privileges::assertCanGrant($request->user(), $data['permissions'] ?? []);
        $role->update(['name' => $data['name']]);
        $role->syncPermissions($data['permissions'] ?? []);

        return $this->format($role);
    }

    public function destroy(Request $request, Role $role)
    {
        $this->assertEditable($request, $role);
        $role->delete();

        return response()->noContent();
    }

    /** Super Admin não é editável; perfis com permissões que o ator não tem também não. */
    private function assertEditable(Request $request, Role $role): void
    {
        abort_if($role->name === Privileges::SUPER, 403, 'O perfil Super Admin não pode ser alterado.');
        Privileges::assertCanGrant($request->user(), $role->permissions->pluck('name')->all());
    }

    private function validateData(Request $request, ?int $ignoreId): array
    {
        return $request->validate([
            // renomear um perfil para "Super Admin" liberaria tudo pelo Gate::before
            'name' => ['required', 'string', 'max:255', Rule::notIn([Privileges::SUPER]), Rule::unique('roles')->ignore($ignoreId)],
            'permissions' => ['array'],
            'permissions.*' => ['string', 'exists:permissions,name'],
        ]);
    }

    private function format(Role $role): array
    {
        return [
            'id' => $role->id,
            'name' => $role->name,
            'permissions' => $role->permissions->pluck('name'),
        ];
    }
}
