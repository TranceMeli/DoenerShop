FROM php:8.4-cli
RUN apt-get update && apt-get install -y --no-install-recommends git unzip libsqlite3-dev libicu-dev libzip-dev \
    && docker-php-ext-install pdo_sqlite intl zip \
    && rm -rf /var/lib/apt/lists/*
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /app
COPY composer.json composer.lock symfony.lock ./
RUN composer install --no-interaction --no-scripts --prefer-dist
COPY . .
EXPOSE 8100
CMD ["php", "-S", "0.0.0.0:8100", "-t", "public"]
