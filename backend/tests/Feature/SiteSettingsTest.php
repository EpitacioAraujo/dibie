<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Permission;
use Tests\TestCase;

class SiteSettingsTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsEditor(): void
    {
        $user = User::factory()->create();
        $user->givePermissionTo(Permission::findOrCreate('site.manage', 'web'));
        $this->actingAs($user, 'sanctum');
    }

    public function test_sem_nada_salvo_devolve_objeto_vazio(): void
    {
        $this->assertSame('{}', $this->get('/api/settings')->assertOk()->getContent());
    }

    public function test_salvar_exige_permissao(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum');

        $this->putJson('/api/admin/settings', ['seo' => ['title' => 'x', 'description' => 'y']])
            ->assertForbidden();
    }

    public function test_grava_bloco_a_bloco_e_publica(): void
    {
        $this->actingAsEditor();

        $contact = ['whatsapp' => '5585999998888', 'instagram' => 'https://www.instagram.com/outra/'];
        $this->putJson('/api/admin/settings', ['contact' => $contact])->assertOk();
        $this->putJson('/api/admin/settings', ['seo' => ['title' => 'Título', 'description' => 'Desc']])->assertOk();

        // o segundo PUT não apaga o primeiro bloco
        $this->getJson('/api/settings')
            ->assertJsonPath('contact', $contact)
            ->assertJsonPath('seo.title', 'Título');
    }

    public function test_valida_formato(): void
    {
        $this->actingAsEditor();

        $this->putJson('/api/admin/settings', ['contact' => ['whatsapp' => '(85) 9999-8888', 'instagram' => 'http://x.com']])
            ->assertJsonValidationErrors(['contact.whatsapp', 'contact.instagram']);

        $this->putJson('/api/admin/settings', ['benefits' => [['title' => 'a', 'short' => 'b', 'desc' => 'c']]])
            ->assertJsonValidationErrors(['benefits']);

        // chave desconhecida dentro do bloco não entra no banco
        $this->putJson('/api/admin/settings', ['seo' => ['title' => 't', 'description' => 'd', 'extra' => 1]])
            ->assertJsonValidationErrors(['seo']);
    }

    public function test_barra_de_promocao(): void
    {
        $this->actingAsEditor();

        $promo = ['enabled' => false, 'messages' => ['Natal com 10% off']];
        $this->putJson('/api/admin/settings', ['promo' => $promo])->assertOk()->assertJsonPath('promo', $promo);

        $this->putJson('/api/admin/settings', ['promo' => ['enabled' => true, 'messages' => []]])
            ->assertJsonValidationErrors(['promo.messages']);
    }
}
