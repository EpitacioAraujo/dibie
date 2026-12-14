<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Client\Response;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;

/**
 * Login pelo Auth0 com as telas no próprio site: e-mail/senha, cadastro e senha
 * esquecida vão do backend para a API do Auth0 (grant password-realm e
 * /dbconnections). Só o Google sai do site, direto para o Google (connection=google-oauth2).
 * O Auth0 só identifica a pessoa; a sessão da API continua sendo token Sanctum
 * e as permissões continuam no Spatie.
 *
 * State próprio em cache: sem ele alguém poderia mandar um link de callback que
 * loga a vítima na conta do atacante. Pelo mesmo motivo o token não volta na URL:
 * o callback devolve um código de uso único (#code=…) amarrado ao nonce que o
 * navegador gerou antes de sair. Um #code de outra pessoa não troca sem o nonce
 * dela, que só existe no sessionStorage de quem começou o login.
 */
class Auth0Controller extends Controller
{
    private const DB = 'Username-Password-Authentication';

    public function login(Request $request)
    {
        $data = $request->validate(['email' => 'required|email', 'password' => 'required|string']);
        $cfg = $this->cfgOrFail();

        $token = Http::asForm()
            // brute-force do Auth0 conta por IP do cliente, não do servidor
            // (precisa de "Trust Token Endpoint IP Header" ligado no app)
            ->withHeaders(['auth0-forwarded-for' => $request->ip()])
            ->post("https://{$cfg['domain']}/oauth/token", [
                'grant_type' => 'http://auth0.com/oauth/grant-type/password-realm',
                'realm' => self::DB,
                'username' => $data['email'],
                'password' => $data['password'],
                'client_id' => $cfg['client_id'],
                'client_secret' => $cfg['client_secret'],
                'scope' => 'openid profile email',
            ]);

        if (! $token->successful()) {
            if (! in_array($token->json('error'), ['invalid_grant', 'too_many_attempts'])) {
                Log::warning('auth0 login', $token->json() ?? ['body' => $token->body()]);
            }

            return match ($token->json('error')) {
                'invalid_grant' => response()->json(['message' => 'E-mail ou senha incorretos.'], 422),
                'too_many_attempts' => response()->json(['message' => 'Muitas tentativas. Verifique seu e-mail ou tente mais tarde.'], 429),
                default => response()->json(['message' => 'Não foi possível entrar. Tente de novo.'], 502),
            };
        }

        $user = $this->userFrom($this->userinfo($cfg, $token));

        return match ($user) {
            'verificar' => response()->json(['message' => 'Confirme seu e-mail pelo link que enviamos e entre de novo.'], 403),
            null => response()->json(['message' => 'Não foi possível entrar. Tente de novo.'], 502),
            default => response()->json(AuthController::session($user)),
        };
    }

    /** Cria no Auth0, que manda o e-mail de confirmação; só entra depois de confirmar. */
    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:120',
            'email' => 'required|email|max:255',
            'password' => 'required|string|min:8',
        ]);
        $cfg = $this->cfgOrFail();

        $res = Http::post("https://{$cfg['domain']}/dbconnections/signup", [
            'client_id' => $cfg['client_id'],
            'connection' => self::DB,
            'email' => $data['email'],
            'password' => $data['password'],
            'name' => $data['name'],
        ]);

        if ($res->successful()) {
            return response()->json(['message' => 'Enviamos um link de confirmação para o seu e-mail. Confirme e depois entre.'], 201);
        }

        // e-mail já cadastrado também cai aqui (invalid_signup): o Auth0 não diz qual foi
        return response()->json(['message' => match ($res->json('code') ?? $res->json('name')) {
            'invalid_password', 'PasswordStrengthError' => 'Senha fraca: use pelo menos 8 caracteres, com letras maiúsculas, minúsculas e números.',
            'password_dictionary_error', 'PasswordDictionaryError' => 'Essa senha é muito comum. Escolha outra.',
            'invalid_signup', 'user_exists' => 'Não foi possível criar a conta. Se você já tem conta, entre ou use "Esqueci minha senha".',
            default => 'Não foi possível criar a conta. Tente de novo.',
        }], 422);
    }

    /** Resposta igual exista ou não a conta, para não revelar quem é cliente. */
    public function forgot(Request $request)
    {
        $data = $request->validate(['email' => 'required|email']);
        $cfg = $this->cfgOrFail();

        Http::post("https://{$cfg['domain']}/dbconnections/change_password", [
            'client_id' => $cfg['client_id'],
            'connection' => self::DB,
            'email' => $data['email'],
        ]);

        return response()->json(['message' => 'Se houver uma conta com esse e-mail, enviamos um link para criar uma senha nova.']);
    }

    public function redirect(Request $request)
    {
        $cfg = config('services.auth0');
        $nonce = $request->query('nonce');
        if (! self::configured($cfg) || ! is_string($nonce) || ! preg_match('/^[A-Za-z0-9-]{16,64}$/', $nonce)) {
            return redirect(self::back('auth'));
        }

        $state = Str::random(40);
        Cache::put("auth0-state:{$state}", $nonce, now()->addMinutes(10));

        return redirect("https://{$cfg['domain']}/authorize?".http_build_query([
            'response_type' => 'code',
            'client_id' => $cfg['client_id'],
            'redirect_uri' => $cfg['redirect'],
            'scope' => 'openid profile email',
            'state' => $state,
            // vai direto para o Google, sem a tela do Auth0
            'connection' => 'google-oauth2',
            // o logout só apaga o token Sanctum; sem isto o Auth0 entraria de novo sozinho
            'prompt' => 'login',
            'ui_locales' => 'pt-BR',
        ]));
    }

    public function callback()
    {
        $nonce = Cache::pull('auth0-state:'.request('state'));
        if (! is_string($nonce) || ! request('code')) {
            return redirect(self::back('auth'));
        }

        $cfg = config('services.auth0');
        $token = Http::asForm()->post("https://{$cfg['domain']}/oauth/token", [
            'grant_type' => 'authorization_code',
            'client_id' => $cfg['client_id'],
            'client_secret' => $cfg['client_secret'],
            'code' => request('code'),
            'redirect_uri' => $cfg['redirect'],
        ]);
        $user = $this->userFrom($this->userinfo($cfg, $token));

        return match ($user) {
            'verificar' => redirect(self::back('verificar')),
            null => redirect(self::back('auth')),
            default => redirect(self::back().'#code='.$this->issueCode($user, $nonce)),
        };
    }

    /** Troca o código do callback pela sessão. Só vale uma vez, por 2 minutos, com o nonce certo. */
    public function exchange(Request $request)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:128'],
            'nonce' => ['required', 'string', 'max:64'],
        ]);

        $entry = Cache::pull("auth0-code:{$data['code']}");
        $user = is_array($entry) && hash_equals($entry['nonce'], $data['nonce'])
            ? User::find($entry['user'])
            : null;

        return $user
            ? response()->json(AuthController::session($user))
            : response()->json(['message' => 'Não foi possível entrar. Tente de novo.'], 422);
    }

    private function issueCode(User $user, string $nonce): string
    {
        $code = Str::random(64);
        Cache::put("auth0-code:{$code}", ['user' => $user->id, 'nonce' => $nonce], now()->addMinutes(2));

        return $code;
    }

    private function userinfo(array $cfg, Response $token): ?Response
    {
        return $token->successful()
            ? Http::withToken($token['access_token'])->get("https://{$cfg['domain']}/userinfo")
            : null;
    }

    /** Acha ou cria o usuário pelo perfil do Auth0. 'verificar' = e-mail não confirmado. */
    private function userFrom(?Response $info): User|string|null
    {
        if (! $info?->successful() || ! $info['sub'] || ! $info['email']) {
            return null;
        }

        // Sem e-mail confirmado qualquer um se cadastraria no Auth0 com o e-mail
        // de outra pessoa e entraria na conta dela aqui. Google já vem confirmado.
        if (! $info['email_verified']) {
            return 'verificar';
        }

        $user = User::where('auth0_id', $info['sub'])->first()
            ?? User::where('email', $info['email'])->first();

        if ($user) {
            // conta antiga, criada pelo admin ou outra forma de entrar com o mesmo e-mail
            // confirmado (senha x Google): guarda o sub da última
            $user->update(['auth0_id' => $info['sub']]);
        } else {
            $user = User::create([
                'name' => $info['name'] && $info['name'] !== $info['email'] ? $info['name'] : Str::before($info['email'], '@'),
                'email' => $info['email'],
                'auth0_id' => $info['sub'],
                // senha fica no Auth0; esta não é usada
                'password' => Str::random(40),
            ]);
        }

        // e-mail do Auth0 (confirmado acima), não o local: o local pode ser trocado no admin
        $admin = config('app.admin_email');
        if ($admin && strcasecmp($admin, $info['email']) === 0 && ! $user->hasRole('Super Admin')) {
            // findOrCreate: banco sem seed não pode derrubar o login; o Gate::before
            // (AppServiceProvider) já libera tudo para o papel, não precisa de permissões
            $user->assignRole(Role::findOrCreate('Super Admin', 'web'));
        }

        return $user;
    }

    private static function configured(array $cfg): bool
    {
        return $cfg['domain'] && $cfg['client_id'] && $cfg['client_secret'];
    }

    private function cfgOrFail(): array
    {
        $cfg = config('services.auth0');
        abort_unless(self::configured($cfg), 503, 'Login indisponível no momento.');

        return $cfg;
    }

    private static function back(?string $erro = null): string
    {
        return rtrim(config('app.front_url'), '/').'/entrar'.($erro ? "#erro={$erro}" : '');
    }
}
