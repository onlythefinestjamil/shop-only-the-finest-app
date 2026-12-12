import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addCartLine, cartCount, cartSubtotal, lineTotal, removeCartLine, setCartQuantity, variantCartKey } from '../lib/cartMath';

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

test('quantity at zero removes the line', () => {
  const lines = [line('a', 10, 1), line('b', 5, 2)];
  assert.deepEqual(setCartQuantity(lines, 'b', 0).map((item) => item.key), ['a']);
  assert.deepEqual(removeCartLine(lines, 'a').map((item) => item.key), ['b']);
});
