<?php

return [

    /*
    | Só o site chama a API pelo navegador. Login é por token Bearer (sem cookie),
    | então '*' não vazava sessão, mas não há motivo para aceitar outra origem.
    | Mais de uma (ex.: www): CORS_ALLOWED_ORIGINS separado por vírgula.
    */

    'paths' => ['api/*'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_map(
        fn ($o) => rtrim(trim($o), '/'),
        explode(',', env('CORS_ALLOWED_ORIGINS', env('FRONT_URL', 'http://localhost:3000'))),
    ),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,

];
