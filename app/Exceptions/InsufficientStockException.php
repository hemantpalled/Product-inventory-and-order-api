<?php

namespace App\Exceptions;

use RuntimeException;

class InsufficientStockException extends RuntimeException
{
    public function __construct(public readonly int $productId, public readonly string $productName)
    {
        parent::__construct("Insufficient stock for product \"{$productName}\" (id: {$productId}).");
    }
}
