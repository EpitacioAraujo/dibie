# Imagem self-contained da API: FrankenPHP (Caddy + PHP 8.3) + extensões Laravel/Postgres + vendor embutido.
# Modo clássico (sem Octane): cada request num thread próprio, ao contrário do
# `artisan serve`, em que uma chamada lenta (Replicate, Auth0) travava a API toda.
FROM dunglas/frankenphp:1-php8.3

RUN install-php-extensions pdo_pgsql zip bcmath

# HTTP puro na 8000: o TLS fica no Cloudflare. Sem isto o Caddy tentaria emitir certificado.
ENV SERVER_NAME=:8000 \
    SERVER_ROOT=/var/www/public

# O default do PHP (2M) derruba upload de foto antes da validação do Laravel: o
# arquivo some e a request volta 422 "imagem obrigatória". post_max_size também
# segura o data URI do render de mockup (validado em 7M).
RUN printf 'upload_max_filesize=16M\npost_max_size=20M\n' > "$PHP_INI_DIR/conf.d/uploads.ini"

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www
COPY . .
# ponytail: COPY . . invalida cache a cada mudança de fonte; separar composer.json
#   e usar --no-scripts+dump-autoload otimiza o build se ele ficar lento.
RUN composer install --no-dev --optimize-autoloader --no-interaction --ignore-platform-reqs
RUN php artisan storage:link

# CMD vem da imagem base: `frankenphp run` com o Caddyfile padrão (lê SERVER_NAME/SERVER_ROOT)
