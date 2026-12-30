# Testing Rules

## Good vs Bad Tests

Test behavior through public interfaces, not implementation details:

```ts
// GOOD - through the public interface
it("checks user can checkout with valid cart", async () => {
  cart.add(product);
  expect((await checkout(cart, paymentMethod)).status).toBe("confirmed");
});

// BAD - coupled to internals
test("checkout calls paymentService.process", async () => {
  expect(mockPayment.process).toHaveBeenCalledWith(cart.total);
});
```

Red flags: mocking internal collaborators, testing private methods, verifying via DB queries instead of the interface.

## Writing Tests

- The public interface is the test surface. Replace old tests that cover the same behavior; do not layer new ones on top.
- A test name says WHAT the behavior is, not how the code works.
- One logical assertion per test.
- Do not assert call counts.

## Anti-Pattern: Tautological Tests

A test whose expected value is recomputed the same way the code computes it passes by construction and gives zero confidence. Expected values must come from an independent source of truth, not the implementation's own logic.

```ts
// BAD - tautological: recomputes the same formula the code uses
it("calculates total", () => {
  const items = [
    { price: 10, qty: 2 },
    { price: 5, qty: 3 },
  ];
  const expected = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  expect(calculateTotal(items)).toBe(expected);
});

// GOOD - expected value is an independently known constant
it("calculates total", () => {
  const items = [
    { price: 10, qty: 2 },
    { price: 5, qty: 3 },
  ];
  expect(calculateTotal(items)).toBe(35);
});
```

Distinct from implementation-coupling (testing internals) — this is about the _assertion_, not the _access path_.

## Anti-Pattern: Horizontal Slices

**Never write all tests first, then all implementation.**

```
WRONG (horizontal):
  RED:   test1, test2, test3, test4, test5
  GREEN: impl1, impl2, impl3, impl4, impl5

RIGHT (vertical):
  RED→GREEN: test1→impl1
  RED→GREEN: test2→impl2
  RED→GREEN: test3→impl3
  ...
```

Bulk tests guess at behavior before you understand the implementation — they test _shape_, not behavior.
