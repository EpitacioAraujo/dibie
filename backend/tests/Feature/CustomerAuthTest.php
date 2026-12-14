<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class CustomerAuthTest extends TestCase
{
    use RefreshDatabase;

    private const NONCE = 'nonce-do-navegador-123';

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'services.auth0' => ['domain' => 'dibie.auth0.test', 'client_id' => 'cid', 'client_secret' => 'sec', 'redirect' => 'http://api.test/cb'],
            'app.front_url' => 'http://front.test',
        ]);
    }

    private function fakeAuth0(string $sub, string $email, bool $verified = true): void
    {
        Http::fake([
            'dibie.auth0.test/oauth/token' => Http::response(['access_token' => 'at']),
            'dibie.auth0.test/userinfo' => Http::response(['sub' => $sub, 'email' => $email, 'email_verified' => $verified, 'name' => 'Ana']),
        ]);
        Cache::put('auth0-state:abc', self::NONCE);
    }

    private function voltaDoAuth0(): string
    {
        return $this->get('/api/auth/auth0/callback?state=abc&code=x')->assertRedirect()->headers->get('Location');
    }

    public function test_redirect_manda_para_o_auth0_com_state(): void
    {
        $location = $this->get('/api/auth/auth0/redirect?nonce='.self::NONCE)->assertRedirect()->headers->get('Location');

        $this->assertStringStartsWith('https://dibie.auth0.test/authorize?', $location);
        parse_str(parse_url($location, PHP_URL_QUERY), $q);
        $this->assertSame('google-oauth2', $q['connection']);
        $this->assertSame(self::NONCE, Cache::get("auth0-state:{$q['state']}"));
    }

    public function test_redirect_sem_nonce_volta_com_erro(): void
    {
        $this->get('/api/auth/auth0/redirect')->assertRedirect('http://front.test/entrar#erro=auth');
    }

    public function test_sem_credenciais_volta_ao_site_com_erro(): void
    {
        config(['services.auth0.client_id' => null]);

        $this->get('/api/auth/auth0/redirect?nonce='.self::NONCE)->assertRedirect('http://front.test/entrar#erro=auth');
    }

    private function codigoDaVolta(string $location): string
    {
        $this->assertStringStartsWith('http://front.test/entrar#code=', $location);

        return substr($location, strpos($location, '=') + 1);
    }

    public function test_cria_cliente_sem_permissoes_e_devolve_codigo_no_fragmento(): void
    {
        $this->fakeAuth0('auth0|1', 'nova@x.com');

        $code = $this->codigoDaVolta($this->voltaDoAuth0());
        $user = User::firstWhere('email', 'nova@x.com');
        $this->assertSame('auth0|1', $user->auth0_id);

        $token = $this->postJson('/api/auth/exchange', ['code' => $code, 'nonce' => self::NONCE])
            ->assertOk()->json('token');
        $this->withToken($token)->getJson('/api/auth/me')->assertJsonPath('permissions', []);
        $this->withToken($token)->getJson('/api/admin/orders')->assertForbidden();
    }

    public function test_liga_conta_existente_pelo_email_confirmado(): void
    {
        $user = User::factory()->create(['email' => 'ana@x.com']);
        $this->fakeAuth0('google-oauth2|2', 'ana@x.com');

        $this->voltaDoAuth0();

        $this->assertSame('google-oauth2|2', $user->fresh()->auth0_id);
        $this->assertSame(1, User::count());
    }

    public function test_email_nao_confirmado_nao_entra(): void
    {
        User::factory()->create(['email' => 'ana@x.com']);
        $this->fakeAuth0('auth0|intruso', 'ana@x.com', verified: false);

        $this->assertSame('http://front.test/entrar#erro=verificar', $this->voltaDoAuth0());
        $this->assertNull(User::first()->auth0_id);
    }

    public function test_state_forjado_recusa(): void
    {
        $this->fakeAuth0('auth0|3', 'x@x.com');

        $location = $this->get('/api/auth/auth0/callback?state=forjado&code=x')->headers->get('Location');

        $this->assertSame('http://front.test/entrar#erro=auth', $location);
        $this->assertSame(0, User::count());
    }

    public function test_codigo_recusado_pelo_auth0_volta_com_erro(): void
    {
        Http::fake(['dibie.auth0.test/oauth/token' => Http::response(['error' => 'invalid_grant'], 403)]);
        Cache::put('auth0-state:abc', self::NONCE);

        $this->assertSame('http://front.test/entrar#erro=auth', $this->voltaDoAuth0());
    }

    public function test_login_por_formulario_devolve_sessao(): void
    {
        $this->fakeAuth0('auth0|5', 'ana@x.com');

        $this->postJson('/api/auth/login', ['email' => 'ana@x.com', 'password' => 'Senha123'])
            ->assertOk()
            ->assertJsonStructure(['token', 'user' => ['email'], 'permissions']);

        Http::assertSent(fn ($r) => str_ends_with($r->url(), '/oauth/token')
            && $r['grant_type'] === 'http://auth0.com/oauth/grant-type/password-realm'
            && $r['realm'] === 'Username-Password-Authentication');
        $this->assertSame('auth0|5', User::firstWhere('email', 'ana@x.com')->auth0_id);
    }

    public function test_login_com_senha_errada_e_422(): void
    {
        Http::fake(['dibie.auth0.test/oauth/token' => Http::response(['error' => 'invalid_grant'], 403)]);

        $this->postJson('/api/auth/login', ['email' => 'ana@x.com', 'password' => 'x'])
            ->assertStatus(422)
            ->assertJsonPath('message', 'E-mail ou senha incorretos.');
    }

    public function test_login_por_formulario_sem_email_confirmado_e_403(): void
    {
        $this->fakeAuth0('auth0|6', 'ana@x.com', verified: false);

        $this->postJson('/api/auth/login', ['email' => 'ana@x.com', 'password' => 'Senha123'])->assertForbidden();
        $this->assertSame(0, User::count());
    }

    public function test_cadastro_cria_no_auth0_sem_criar_aqui(): void
    {
        Http::fake(['dibie.auth0.test/dbconnections/signup' => Http::response(['_id' => '1', 'email' => 'nova@x.com'])]);

        $this->postJson('/api/auth/register', ['name' => 'Nova', 'email' => 'nova@x.com', 'password' => 'Senha123'])
            ->assertCreated();

        Http::assertSent(fn ($r) => $r['connection'] === 'Username-Password-Authentication' && $r['name'] === 'Nova');
        $this->assertSame(0, User::count());
    }

    public function test_cadastro_com_senha_fraca_explica(): void
    {
        Http::fake(['dibie.auth0.test/dbconnections/signup' => Http::response(['code' => 'invalid_password'], 400)]);

        $this->postJson('/api/auth/register', ['name' => 'Nova', 'email' => 'nova@x.com', 'password' => 'abcdefgh'])
            ->assertStatus(422)
            ->assertJsonPath('message', fn ($m) => str_starts_with($m, 'Senha fraca'));
    }

    public function test_esqueci_senha_responde_igual_com_ou_sem_conta(): void
    {
        Http::fake(['dibie.auth0.test/dbconnections/change_password' => Http::response('ok')]);

        $this->postJson('/api/auth/forgot', ['email' => 'ninguem@x.com'])->assertOk();
        Http::assertSent(fn ($r) => str_ends_with($r->url(), '/dbconnections/change_password'));
    }

    public function test_email_do_admin_vira_super_admin_no_primeiro_login(): void
    {
        // sem seed de papéis de propósito: o login cria o Super Admin se faltar
        config(['app.admin_email' => 'Dono@x.com']);
        $this->fakeAuth0('auth0|7', 'dono@x.com');

        $this->postJson('/api/auth/login', ['email' => 'dono@x.com', 'password' => 'Senha123'])->assertOk();

        $this->assertTrue(User::firstWhere('email', 'dono@x.com')->hasRole('Super Admin'));
    }

    public function test_super_admin_sem_permissoes_no_papel_recebe_o_catalogo_no_me(): void
    {
        $this->seed(\Database\Seeders\PermissionCatalogSeeder::class);
        $user = User::factory()->create();
        $user->assignRole(\Spatie\Permission\Models\Role::findOrCreate('Super Admin', 'web'));

        $perms = $this->actingAs($user, 'sanctum')->getJson('/api/auth/me')->json('permissions');

        $this->assertContains('orders.update', $perms);
    }

    public function test_email_do_admin_sem_confirmar_nao_vira_admin(): void
    {
        $this->seed([\Database\Seeders\PermissionCatalogSeeder::class, \Database\Seeders\RoleSeeder::class]);
        config(['app.admin_email' => 'dono@x.com']);
        $this->fakeAuth0('auth0|8', 'dono@x.com', verified: false);

        $this->postJson('/api/auth/login', ['email' => 'dono@x.com', 'password' => 'Senha123'])->assertForbidden();
        $this->assertSame(0, User::count());
    }

    /** Login CSRF: o atacante manda o próprio #code; sem o nonce dele, não troca. */
    public function test_codigo_nao_troca_com_nonce_de_outro_navegador(): void
    {
        $this->fakeAuth0('auth0|9', 'atacante@x.com');
        $code = $this->codigoDaVolta($this->voltaDoAuth0());

        $this->postJson('/api/auth/exchange', ['code' => $code, 'nonce' => 'nonce-da-vitima-0000'])->assertStatus(422);
        // e o código morreu na tentativa
        $this->postJson('/api/auth/exchange', ['code' => $code, 'nonce' => self::NONCE])->assertStatus(422);
    }

    public function test_codigo_so_vale_uma_vez(): void
    {
        $this->fakeAuth0('auth0|10', 'ana@x.com');
        $code = $this->codigoDaVolta($this->voltaDoAuth0());

        $this->postJson('/api/auth/exchange', ['code' => $code, 'nonce' => self::NONCE])->assertOk();
        $this->postJson('/api/auth/exchange', ['code' => $code, 'nonce' => self::NONCE])->assertStatus(422);
    }

    /** O e-mail local pode ser trocado no admin: o Super Admin sai do e-mail confirmado no Auth0. */
    public function test_email_local_trocado_para_o_do_admin_nao_vira_super_admin(): void
    {
        config(['app.admin_email' => 'dono@x.com']);
        // e-mail local já trocado para o do dono (ex.: por quem tem users.update)
        User::factory()->create(['email' => 'dono@x.com', 'auth0_id' => 'auth0|11']);
        $this->fakeAuth0('auth0|11', 'esperto@x.com');

        $this->postJson('/api/auth/login', ['email' => 'esperto@x.com', 'password' => 'Senha123'])->assertOk();

        $this->assertFalse(User::firstWhere('auth0_id', 'auth0|11')->hasRole('Super Admin'));
    }
}
