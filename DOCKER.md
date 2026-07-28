# Running with Docker

This gets the whole app — API, React frontend, and MySQL database —
running with one command. No local PHP, Composer, Node, or MySQL install
required.

## Prerequisites

- Docker
- Docker Compose (bundled with modern Docker Desktop / Docker Engine as
  `docker compose`)

## 1. Start everything

From the project root:

```bash
docker compose up --build
```

(Add `-d` to run in the background: `docker compose up --build -d`.)

That single command will:

1. Build the frontend assets (Node/Vite stage).
2. Build the PHP application image and install Composer dependencies.
3. Start a MySQL container and wait for it to be healthy.
4. Start the app container, which automatically:
   - copies `.env.example` to `.env` if `.env` doesn't exist yet
   - generates an `APP_KEY` if one isn't set
   - waits for the database, then runs migrations
   - seeds sample data (one user, four products) the first time only
   - starts serving the app

## 2. Use it

- App / API: **http://localhost:8123**
- Frontend (order demo UI): **http://localhost:8123/**
- MySQL (if you want to connect a GUI client): **localhost:3307**,
  database `altinvest`, user `altinvest`, password `altinvest`

  (Port 3307 is used on the host, not 3306, so this doesn't clash with a
  MySQL server you might already have running locally.)

Try it:

```bash
curl -s http://localhost:8123/api/products

curl -s -X POST http://localhost:8123/api/orders \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{"user_id":1,"items":[{"product_id":1,"quantity":2},{"product_id":3,"quantity":1}]}'
```

## 3. Stop it

```bash
docker compose down
```

Add `-v` to also delete the database volume (next `up` starts from a
completely clean database):

```bash
docker compose down -v
```

## Rebuilding after code changes

The image bakes in the PHP dependencies and built frontend assets, so
rebuild after changing PHP code, `composer.json`, frontend source, or
`package.json`:

```bash
docker compose up --build
```

## How it fits together

| File | Purpose |
|---|---|
| [Dockerfile](Dockerfile) | Multi-stage build: builds frontend assets with Node/Vite, then installs Composer dependencies in a PHP 8.3 image |
| [docker-compose.yml](docker-compose.yml) | Defines the `app` and `mysql` services, ports, and the persistent database volume |
| [docker/entrypoint.sh](docker/entrypoint.sh) | Runs on container start: env setup, key generation, migrations, one-time seeding, then starts the server |
| [.dockerignore](.dockerignore) | Keeps `vendor/`, `node_modules/`, `.env`, and lock files out of the build context so the image always builds fresh dependencies |

## Troubleshooting

- **Port already in use:** something else on your machine is using 8123
  or 3307. Either stop that process, or change the left-hand side of the
  `ports:` mapping in `docker-compose.yml` (e.g. `"8200:8000"`) and use
  that port instead.
- **Changes not showing up:** you likely need `docker compose up --build`
  instead of plain `up` — see [Rebuilding after code changes](#rebuilding-after-code-changes).
- **Want a fully clean slate:** `docker compose down -v` removes the
  database volume too, so the next `up` reseeds from scratch.
