<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\InsufficientStockException;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrderRequest;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class OrderController extends Controller
{
    public function store(StoreOrderRequest $request): JsonResponse
    {
        $validated = $request->validated();

        try {
            $order = DB::transaction(function () use ($validated) {
                $productIds = collect($validated['items'])->pluck('product_id');

                // Lock the rows for the duration of the transaction, in a
                // stable order, so concurrent orders can't oversell the
                // same product.
                $products = Product::whereIn('id', $productIds)
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->get()
                    ->keyBy('id');

                $totalAmount = 0;

                foreach ($validated['items'] as $item) {
                    $product = $products[$item['product_id']];

                    if ($product->stock < $item['quantity']) {
                        throw new InsufficientStockException($product->id, $product->name);
                    }

                    $totalAmount += $product->price * $item['quantity'];
                }

                $order = Order::create([
                    'user_id' => $validated['user_id'],
                    'total_amount' => $totalAmount,
                ]);

                foreach ($validated['items'] as $item) {
                    $product = $products[$item['product_id']];

                    $order->items()->create([
                        'product_id' => $product->id,
                        'quantity' => $item['quantity'],
                        'price' => $product->price,
                    ]);

                    $product->decrement('stock', $item['quantity']);
                }

                return $order->load('items');
            });
        } catch (InsufficientStockException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        } catch (Throwable $e) {
            Log::error('Order creation failed', ['exception' => $e]);

            return response()->json([
                'message' => 'Order could not be created due to a server error. Please try again.',
            ], 500);
        }

        return response()->json([
            'message' => 'Order created successfully',
            'order_id' => $order->id,
            'total_amount' => $order->total_amount,
            'order' => $order,
        ], 201);
    }
}
