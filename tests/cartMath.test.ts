import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addCartLine, cartCount, cartSubtotal, clampCartLines, lineTotal, removeCartLine, setCartQuantity, unavailableLineKeys, variantCartKey } from '../lib/cartMath';
import { MAX_CART_LINES } from '../lib/config';

const line = (key: string, price: number, quantity: number) => ({ key, price, quantity });

test('variant keys prefer the shopify id and fall back to options', () => {
  assert.equal(variantCartKey('p', { id: 'v1', selectedOptions: [] }), 'v1');
  assert.equal(
    variantCartKey('p', { id: '', selectedOptions: [{ name: 'Size', value: 'M' }, { name: 'Color', value: 'Black' }] }),
    'p-Size:M|Color:Black',
  );
});

test('adding the same key increases quantity and a new key appends', () => {
  const first = addCartLine([], line('a', 19.99, 1));
  const second = addCartLine(first, line('a', 19.99, 2));
  const third = addCartLine(second, line('b', 10, 1));
  assert.equal(second[0].quantity, 3);
  assert.equal(third.length, 2);
  assert.equal(cartCount(third), 4);
});

test('subtotal is summed in cents', () => {
  assert.equal(lineTotal(19.99, 2), 39.98);
  assert.equal(cartSubtotal([line('a', 19.99, 2), line('b', 0.1, 3)]), 40.28);
});

test('a bad quantity, a full cart, and a missing live product stay out of checkout', () => {
  assert.equal(addCartLine([line('a', 1, 1)], line('b', 1, 0)).length, 1);
  assert.equal(addCartLine([line('a', 1, 1)], line('b', 1, Number.NaN)).length, 1);
  const full = Array.from({ length: MAX_CART_LINES }, (_, index) => line(String(index), 1, 1));
  assert.equal(addCartLine(full, line('extra', 1, 1)).length, MAX_CART_LINES);
  assert.equal(setCartQuantity([line('a', 1, 2)], 'a', Number.POSITIVE_INFINITY).length, 0);
  const clamped = clampCartLines([line('a', 1, 0), line('b', 1, 4), ...full]);
  assert.equal(clamped[0].key, 'b');
  assert.equal(clamped.some((item) => item.key === 'a'), false);
  assert.equal(clamped.length < [line('a', 1, 0), line('b', 1, 4), ...full].length, true);
  assert.deepEqual(unavailableLineKeys([{ key: 'gone', productId: 'missing', variantId: 'v' }], [], false), []);
  assert.deepEqual(unavailableLineKeys([{ key: 'gone', productId: 'missing', variantId: 'v' }], [], true), ['gone']);
  assert.deepEqual(
    unavailableLineKeys(
      [{ key: 'sold', productId: 'p', variantId: 'v' }],
      [{ id: 'p', variants: [{ id: 'v', available: false }] }],
      true,
    ),
    ['sold'],
  );
});

test('quantity at zero removes the line', () => {
  const lines = [line('a', 10, 1), line('b', 5, 2)];
  assert.deepEqual(setCartQuantity(lines, 'b', 0).map((item) => item.key), ['a']);
  assert.deepEqual(removeCartLine(lines, 'a').map((item) => item.key), ['b']);
});
