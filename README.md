# AltInvest — Product Inventory & Order API

A Laravel REST API for creating orders while keeping product inventory
consistent and preventing overselling. Order creation validates the request,
checks stock, creates the order and its line items, deducts inventory, and
computes the total — all inside a single database transaction.

A small React frontend (Vite + Tailwind) is included as a demo client for
the API — see [Frontend](#frontend) below.

**Fastest way to run this: Docker.** `docker compose up --build` starts
the API, frontend, and a MySQL database with no local PHP/Composer/Node
install needed — see [DOCKER.md](DOCKER.md) for details. The rest of this
section covers running it directly on your machine instead.

## Requirements

- PHP 8.3+
- Composer
- MySQL 8+ (or any Laravel-supported database)
- Node.js + npm (needed to build/run the React frontend)

## Installation

1. Clone the repo and install PHP dependencies:

   ```bash
   composer install
   ```

2. Copy the environment file and generate an app key:

   ```bash
   cp .env.example .env
   php artisan key:generate
   ```

3. Configure your database in `.env`. Example for MySQL:

   ```
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=altinvest
   DB_USERNAME=altinvest
   DB_PASSWORD=altinvest
   ```

   Create the database/user first if they don't exist, e.g.:

   ```bash
   mysql -u root -p -e "CREATE DATABASE altinvest; CREATE USER 'altinvest'@'localhost' IDENTIFIED BY 'altinvest'; GRANT ALL ON altinvest.* TO 'altinvest'@'localhost';"
   ```

4. Run migrations and seed sample data (one test user, four sample products):

   ```bash
   php artisan migrate --seed
   ```

5. Install frontend dependencies and build assets:

   ```bash
   npm install
   npm run build
   ```

6. Start the dev server:

   ```bash
   php artisan serve --port=8123
   ```

   The API — and the React demo UI at `/` — is now available at `http://127.0.0.1:8123`.

### Resetting the database

```bash
php artisan migrate:fresh --seed
```

### Running tests

```bash
composer test
```

## Docker

Prefer not to install PHP/Composer/Node/MySQL locally? The whole app runs
with one command:

```bash
docker compose up --build
```

Then visit `http://localhost:8123`. See [DOCKER.md](DOCKER.md) for the
full walkthrough, ports, and troubleshooting.

## Frontend

A minimal React app (mounted at `/`, built with Vite + Tailwind) is included
as a demo client for the API. It lets you:

- See all products with their price and current stock (`GET /api/products`)
- Pick a user ID and set quantities per product
- See a live estimated total as you type
- Submit the order (`POST /api/orders`) and see the success summary (order
  id, total, line items) or the validation error, right in the page

Source:

- [resources/js/app.jsx](resources/js/app.jsx) — entry point, mounts into `#app`
- [resources/js/components/App.jsx](resources/js/components/App.jsx) — the order form
- [resources/views/welcome.blade.php](resources/views/welcome.blade.php) — the page shell

During development, run Vite in watch mode alongside `php artisan serve` for hot reload:

```bash
npm run dev
```

Or just rebuild static assets after a change:

```bash
npm run build
```

## Database Schema

**products** — `id`, `name`, `price`, `stock`, timestamps

**orders** — `id`, `user_id`, `total_amount`, `status`, timestamps

**order_items** — `id`, `order_id`, `product_id`, `quantity`, `price`, timestamps

## API Documentation

### List Products

```
GET /api/products
Accept: application/json
```

Returns all products (used by the frontend to populate the order form).

**Response** — `200 OK`

```json
{
    "data": [
        {"id": 1, "name": "Wireless Mouse", "price": "25.00", "stock": 50},
        {"id": 2, "name": "Mechanical Keyboard", "price": "75.00", "stock": 30},
        {"id": 3, "name": "27\" Monitor", "price": "300.00", "stock": 10},
        {"id": 4, "name": "USB-C Hub", "price": "40.00", "stock": 0}
    ]
}
```

### Create Order

```
POST /api/orders
Content-Type: application/json
Accept: application/json
```

**Request body**

```json
{
    "user_id": 1,
    "items": [
        {"product_id": 1, "quantity": 2},
        {"product_id": 3, "quantity": 1}
    ]
}
```

| Field | Type | Rules |
|---|---|---|
| `user_id` | integer | required, must exist in `users` |
| `items` | array | required, at least one item |
| `items[].product_id` | integer | required, must exist in `products`, no duplicates within the request |
| `items[].quantity` | integer | required, must be greater than 0, must not exceed available stock |

**What happens on success**

1. The request is validated.
2. Stock is verified for every requested product (rows are locked for the duration of the transaction to prevent overselling under concurrent requests).
3. An order is created.
4. An order item is created per line, using the product's current price.
5. Stock is deducted from each product.
6. The order's `total_amount` is computed and stored.
7. The created order, with its items, is returned.

All of the above runs inside a single database transaction — if anything fails, nothing is persisted.

**Success response** — `201 Created`

```json
{
    "message": "Order created successfully",
    "order_id": 1,
    "total_amount": "350.00",
    "order": {
        "id": 1,
        "user_id": 1,
        "total_amount": "350.00",
        "status": "pending",
        "created_at": "2026-07-28T10:18:41.000000Z",
        "updated_at": "2026-07-28T10:18:41.000000Z",
        "items": [
            {
                "id": 1,
                "order_id": 1,
                "product_id": 1,
                "quantity": 2,
                "price": "25.00"
            },
            {
                "id": 2,
                "order_id": 1,
                "product_id": 3,
                "quantity": 1,
                "price": "300.00"
            }
        ]
    }
}
```

**Failure responses**

| Scenario | Status | Example response |
|---|---|---|
| `user_id` missing/invalid | 422 | `{"message":"The user id field is required.","errors":{"user_id":[...]}}` |
| Product does not exist | 422 | `{"message":"The selected items.0.product_id is invalid.","errors":{...}}` |
| Quantity zero or negative | 422 | `{"message":"The items.0.quantity field must be at least 1.","errors":{...}}` |
| Duplicate product in request | 422 | `{"message":"The same product should not appear multiple times in the request.","errors":{...}}` |
| Requested quantity exceeds stock | 422 | `{"message":"The requested quantity exceeds available stock.","errors":{...}}` |
| Unexpected/database failure during order creation | 500 | `{"message":"Order could not be created due to a server error. Please try again."}` |

### Example requests

```bash
# List products
curl -s http://127.0.0.1:8123/api/products

# Success
curl -s -X POST http://127.0.0.1:8123/api/orders \
  -H "Content-Type: application/json" -H "Accept: application/json" \
  -d '{"user_id":1,"items":[{"product_id":1,"quantity":2},{"product_id":3,"quantity":1}]}'

# Missing user_id
curl -s -X POST http://127.0.0.1:8123/api/orders \
  -H "Content-Type: application/json" \
  -d '{"items":[{"product_id":1,"quantity":1}]}'

# Nonexistent product
curl -s -X POST http://127.0.0.1:8123/api/orders \
  -H "Content-Type: application/json" \
  -d '{"user_id":1,"items":[{"product_id":999,"quantity":1}]}'

# Invalid quantity
curl -s -X POST http://127.0.0.1:8123/api/orders \
  -H "Content-Type: application/json" \
  -d '{"user_id":1,"items":[{"product_id":1,"quantity":0}]}'

# Duplicate product
curl -s -X POST http://127.0.0.1:8123/api/orders \
  -H "Content-Type: application/json" \
  -d '{"user_id":1,"items":[{"product_id":1,"quantity":1},{"product_id":1,"quantity":2}]}'

# Insufficient stock
curl -s -X POST http://127.0.0.1:8123/api/orders \
  -H "Content-Type: application/json" \
  -d '{"user_id":1,"items":[{"product_id":4,"quantity":1}]}'
```
