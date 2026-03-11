import assert from "node:assert/strict";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

const request = async (path, options = {}) => {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  return { ok: response.ok, status: response.status, data };
};

const run = async () => {
  const health = await request("/api/health");
  assert.equal(health.ok, true, "Health endpoint should return ok");

  const products = await request("/api/products");
  assert.equal(products.ok, true, "Products endpoint should return ok");
  assert.ok(Array.isArray(products.data), "Products should be an array");
  assert.ok(products.data.length > 0, "Products should have seed data");

  const order = await request("/api/orders", {
    method: "POST",
    body: JSON.stringify({
      customer: {
        name: "Test Customer",
        email: "test@example.com",
        phone: "0123456789",
        address: "Dhaka",
      },
      paymentMethod: "cod",
      items: [{ id: products.data[0].id, quantity: 1 }],
    }),
  });

  assert.equal(order.ok, true, "Order creation should succeed");
  assert.ok(order.data.orderId, "Order should return orderId");

  console.log("All tests passed.");
};

run().catch((error) => {
  console.error("Test failed:", error.message);
  process.exit(1);
});
