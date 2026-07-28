<?php

namespace App\Http\Requests;

use App\Models\Product;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreOrderRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id', 'distinct'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
        ];
    }

    public function messages(): array
    {
        return [
            'items.*.product_id.distinct' => 'The same product should not appear multiple times in the request.',
        ];
    }

    /**
     * Perform a first-pass stock availability check for a friendly error message.
     *
     * The authoritative check happens inside the order transaction with row
     * locking, since stock can still change between this validation and the
     * transaction actually running.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $items = $this->input('items', []);

            if (! is_array($items)) {
                return;
            }

            $productIds = collect($items)->pluck('product_id')->filter()->all();

            if (empty($productIds)) {
                return;
            }

            $stockByProductId = Product::whereIn('id', $productIds)->pluck('stock', 'id');

            foreach ($items as $index => $item) {
                $productId = $item['product_id'] ?? null;
                $quantity = $item['quantity'] ?? null;

                if (! $productId || ! $quantity || ! $stockByProductId->has($productId)) {
                    continue;
                }

                if ($stockByProductId->get($productId) < $quantity) {
                    $validator->errors()->add(
                        "items.{$index}.quantity",
                        'The requested quantity exceeds available stock.'
                    );
                }
            }
        });
    }
}
