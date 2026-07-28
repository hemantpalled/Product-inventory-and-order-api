#!/bin/sh
set -e

cd /var/www/html

if [ ! -f .env ]; then
    cp .env.example .env
fi

if ! grep -q '^APP_KEY=base64:' .env; then
    php artisan key:generate --ansi --force
fi

echo "Waiting for the database..."
until php artisan migrate --force; do
    echo "Database not ready yet, retrying in 2s..."
    sleep 2
done

# The MySQL data volume outlives the app container, so guard seeding by
# actual table state rather than a flag file on the container's own
# (ephemeral) filesystem — otherwise a recreated app container reseeds
# an already-seeded database and hits duplicate-key errors.
PRODUCT_COUNT=$(php artisan tinker --execute="echo \App\Models\Product::count();" 2>/dev/null | tail -n1)
if [ "$PRODUCT_COUNT" = "0" ]; then
    php artisan db:seed --force
fi


# `php artisan serve` only forwards a small allowlist of environment
# variables to the PHP dev-server process it spawns (not DB_*), so it
# would ignore the container's real DB env vars and fall back to
# whatever is in .env. Run the same built-in server + router directly
# instead, so the one process that boots Laravel is the one that
# already has the container's environment. The router script resolves
# `public/index.php` via getcwd(), so (like artisan serve does) run it
# with public/ as the working directory rather than via `-t public`.
cd public
exec php -S 0.0.0.0:8000 ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php
