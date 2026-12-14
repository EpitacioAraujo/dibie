<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\PermissionCatalogSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

/** Quem gerencia usuários e perfis não pode se dar (nem dar) mais do que tem. */
class AdminPrivilegeTest extends TestCase
{
    use RefreshDatabase;

    private User $gerente;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([PermissionCatalogSeeder::class, RoleSeeder::class]);

        $this->gerente = User::factory()->create();
        $this->gerente->givePermissionTo(['users.view', 'users.update', 'users.delete', 'roles.view', 'roles.manage', 'products.view']);
        $this->actingAs($this->gerente, 'sanctum');
    }

    private function superAdmin(): User
    {
        return tap(User::factory()->create())->assignRole('Super Admin');
    }

    public function test_nao_se_promove_a_super_admin(): void
    {
        $this->patchJson("/api/admin/users/{$this->gerente->id}", ['roles' => ['Super Admin']])->assertForbidden();
        $this->assertFalse($this->gerente->fresh()->hasRole('Super Admin'));
    }

    public function test_nao_concede_permissao_que_nao_tem(): void
    {
        $outro = User::factory()->create();

        $this->patchJson("/api/admin/users/{$outro->id}", ['permissions' => ['orders.update']])->assertForbidden();
        // papel com permissões que o gerente não tem
        $this->patchJson("/api/admin/users/{$outro->id}", ['roles' => ['Editor de produtos']])->assertForbidden();
        $this->patchJson("/api/admin/users/{$outro->id}", ['permissions' => ['products.view']])->assertOk();
    }

    public function test_nao_altera_os_proprios_papeis_mas_salva_o_resto(): void
    {
        $this->patchJson("/api/admin/users/{$this->gerente->id}", ['permissions' => ['users.view']])->assertForbidden();

        // o front reenvia papéis e permissões iguais ao editar o nome
        $this->patchJson("/api/admin/users/{$this->gerente->id}", [
            'name' => 'Novo nome',
            'roles' => [],
            'permissions' => $this->gerente->getDirectPermissions()->pluck('name')->reverse()->values()->all(),
        ])->assertOk();
        $this->assertSame('Novo nome', $this->gerente->fresh()->name);
    }

    public function test_nao_mexe_no_super_admin(): void
    {
        $dono = $this->superAdmin();

        $this->patchJson("/api/admin/users/{$dono->id}", ['email' => 'meu@x.com'])->assertForbidden();
        $this->deleteJson("/api/admin/users/{$dono->id}")->assertForbidden();
        $this->assertSame(2, User::count());
    }

    public function test_nao_se_exclui(): void
    {
        $this->deleteJson("/api/admin/users/{$this->gerente->id}")->assertForbidden();
    }

    public function test_perfil_super_admin_e_intocavel(): void
    {
        $role = Role::findByName('Super Admin', 'web');

        $this->patchJson("/api/admin/roles/{$role->id}", ['name' => 'Outro', 'permissions' => []])->assertForbidden();
        $this->deleteJson("/api/admin/roles/{$role->id}")->assertForbidden();
        $this->postJson('/api/admin/roles', ['name' => 'Super Admin'])->assertUnprocessable();
    }

    public function test_perfil_nao_recebe_permissao_que_o_gerente_nao_tem(): void
    {
        $this->postJson('/api/admin/roles', ['name' => 'Caixa', 'permissions' => ['orders.update']])->assertForbidden();
        $this->postJson('/api/admin/roles', ['name' => 'Leitor', 'permissions' => ['products.view']])->assertCreated();
    }

    public function test_super_admin_concede_qualquer_coisa(): void
    {
        $this->actingAs($this->superAdmin(), 'sanctum');
        $outro = User::factory()->create();

        $this->patchJson("/api/admin/users/{$outro->id}", ['roles' => ['Super Admin']])->assertOk();
        $this->assertTrue($outro->fresh()->hasRole('Super Admin'));
    }
}
