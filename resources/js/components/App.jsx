import { useEffect, useState } from 'react';

function money(value) {
    return `$${Number(value).toFixed(2)}`;
}

export default function App() {
    const [products, setProducts] = useState([]);
    const [productsError, setProductsError] = useState(null);
    const [userId, setUserId] = useState('1');
    const [quantities, setQuantities] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [fieldErrors, setFieldErrors] = useState({});

    const loadProducts = () => {
        fetch('/api/products', { headers: { Accept: 'application/json' } })
            .then((res) => res.json())
            .then((body) => setProducts(body.data))
            .catch(() => setProductsError('Could not load products.'));
    };

    useEffect(loadProducts, []);

    const setQuantity = (productId, quantity) => {
        setQuantities((prev) => ({ ...prev, [productId]: quantity }));
    };

    const items = Object.entries(quantities)
        .map(([productId, quantity]) => ({ product_id: Number(productId), quantity: Number(quantity) }))
        .filter((item) => item.quantity > 0);

    const total = items.reduce((sum, item) => {
        const product = products.find((p) => p.id === item.product_id);
        return product ? sum + product.price * item.quantity : sum;
    }, 0);

    const submitOrder = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError(null);
        setFieldErrors({});
        setResult(null);

        try {
            const response = await fetch('/api/orders', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({ user_id: Number(userId), items }),
            });

            const body = await response.json();

            if (!response.ok) {
                setError(body.message ?? 'Something went wrong.');
                setFieldErrors(body.errors ?? {});
                return;
            }

            setResult(body);
            setQuantities({});
            loadProducts();
        } catch {
            setError('Could not reach the server.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="mx-auto max-w-2xl px-4 py-10">
            <h1 className="text-2xl font-semibold mb-1">Create an Order</h1>
            <p className="text-sm text-gray-500 mb-6">
                Demo UI for <code className="text-xs bg-gray-100 px-1 py-0.5 rounded">POST /api/orders</code>
            </p>

            <form onSubmit={submitOrder} className="space-y-6">
                <div>
                    <label className="block text-sm font-medium mb-1" htmlFor="user_id">
                        User ID
                    </label>
                    <input
                        id="user_id"
                        type="number"
                        min="1"
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                        className="w-32 rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring focus:border-blue-300"
                    />
                    {fieldErrors.user_id && (
                        <p className="mt-1 text-sm text-red-600">{fieldErrors.user_id[0]}</p>
                    )}
                </div>

                <div>
                    <h2 className="text-sm font-medium mb-2">Products</h2>

                    {productsError && <p className="text-sm text-red-600">{productsError}</p>}

                    <div className="overflow-hidden rounded-md border border-gray-200">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-100 text-left text-gray-600">
                                <tr>
                                    <th className="px-4 py-2">Product</th>
                                    <th className="px-4 py-2">Price</th>
                                    <th className="px-4 py-2">Stock</th>
                                    <th className="px-4 py-2">Quantity</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((product) => (
                                    <tr key={product.id} className="border-t border-gray-200">
                                        <td className="px-4 py-2">{product.name}</td>
                                        <td className="px-4 py-2">{money(product.price)}</td>
                                        <td className="px-4 py-2">
                                            {product.stock === 0 ? (
                                                <span className="text-red-600">Out of stock</span>
                                            ) : (
                                                product.stock
                                            )}
                                        </td>
                                        <td className="px-4 py-2">
                                            <input
                                                type="number"
                                                min="0"
                                                disabled={product.stock === 0}
                                                value={quantities[product.id] ?? ''}
                                                onChange={(e) => setQuantity(product.id, e.target.value)}
                                                className="w-20 rounded-md border border-gray-300 px-2 py-1 text-sm disabled:bg-gray-100 disabled:cursor-not-allowed focus:outline-none focus:ring focus:border-blue-300"
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">
                        Estimated total: <span className="font-medium text-gray-900">{money(total)}</span>
                    </span>
                    <button
                        type="submit"
                        disabled={submitting || items.length === 0}
                        className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {submitting ? 'Placing order…' : 'Place order'}
                    </button>
                </div>
            </form>

            {error && (
                <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}

            {result && (
                <div className="mt-6 rounded-md border border-green-200 bg-green-50 px-4 py-4 text-sm text-green-800">
                    <p className="font-medium">{result.message}</p>
                    <p>Order #{result.order_id} — Total: {money(result.total_amount)}</p>
                    <ul className="mt-2 list-disc pl-5">
                        {result.order.items.map((item) => (
                            <li key={item.id}>
                                Product #{item.product_id} × {item.quantity} @ {money(item.price)}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
