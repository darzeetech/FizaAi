import { shopListedPrice, shopPriceInRange } from './shopPriceFilter';

test('filters listed starting prices while retaining unknown prices without bounds', () => {
  expect(shopListedPrice({ price: 1500 })).toBe(1500);
  expect(shopListedPrice({ min_value: 700 })).toBe(700);
  expect(shopListedPrice({})).toBeNull();
  expect(shopPriceInRange({ price: 1500 }, '1000', '2000')).toBe(true);
  expect(shopPriceInRange({ price: 2500 }, '1000', '2000')).toBe(false);
  expect(shopPriceInRange({}, '1000', '')).toBe(false);
  expect(shopPriceInRange({}, '', '')).toBe(true);
});
