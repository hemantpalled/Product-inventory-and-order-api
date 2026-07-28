<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        Product::factory()->createMany([
            ['name' => 'Wireless Mouse', 'price' => 25.00, 'stock' => 50],
            ['name' => 'Mechanical Keyboard', 'price' => 75.00, 'stock' => 30],
            ['name' => '27" Monitor', 'price' => 300.00, 'stock' => 10],
            ['name' => 'USB-C Hub', 'price' => 40.00, 'stock' => 0],
        ]);
    }
}
