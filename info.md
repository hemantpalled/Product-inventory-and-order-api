# Laravel Coding Problem: Product Inventory & Order API

## Objective

Design and implement a REST API to create an order while ensuring inventory consistency and preventing overselling.

---

## Database Schema

### products

| Column | Type |
|--------|------|
| id | bigint |
| name | string |
| price | decimal |
| stock | integer |
| created_at | timestamp |
| updated_at | timestamp |

### orders

| Column | Type |
|--------|------|
| id | bigint |
| user_id | bigint |
| total_amount | decimal |
| status | string |
| created_at | timestamp |
| updated_at | timestamp |

### order_items

| Column | Type |
|--------|------|
| id | bigint |
| order_id | bigint |
| product_id | bigint |
| quantity | integer |
| price | decimal |
| created_at | timestamp |
| updated_at | timestamp |

---

## API

### Create Order

**Endpoint**

http
POST /api/orders

### Request Body

json
{
    "user_id": 1,
    "items": [
        {
            "product_id": 1,
            "quantity": 2
        },
        {
            "product_id": 3,
            "quantity": 1
        }
    ]
}

---

## Requirements

Implement the following validations:

user_id must be present.
Every product_id must exist.
quantity must be greater than zero.
Product should have sufficient stock.
The same product should not appear multiple times in the request.

---

## Expected Behaviour

When a valid request is received:

1. Validate the request.
2. Verify stock availability for all requested products.
3. Create a new order.
4. Create corresponding order items.
5. Deduct inventory from each product.
6. Calculate and store the total order amount.
7. Return the created order with its items.

All database operations must be executed within a **single database transaction**.

---

## Sample Success Response

json
{
    "message": "Order created successfully",
    "order_id": 101,
    "total_amount": 4500
}

---

## Failure Scenarios

Your API should handle the following gracefully:

Product does not exist.
Requested quantity exceeds available stock.
Invalid quantity (zero or negative).
Duplicate products in the request.
Any database failure during order creation.

---