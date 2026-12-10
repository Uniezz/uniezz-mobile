import assert from "node:assert/strict";
import { test } from "node:test";
import type { TFunction } from "i18next";
import { dormPriceRange } from "../src/utils/housing";

// echoes the key and its values, so the test sees which form was picked
const t = ((key: string, values: Record<string, number>) =>
  `${key} ${JSON.stringify(values)}`) as unknown as TFunction;

test("a dorm shows no price, one price, or a range", () => {
  assert.equal(dormPriceRange({ priceMin: null, priceMax: null }, t), "");
  assert.equal(
    dormPriceRange({ priceMin: 700, priceMax: 700 }, t),
    'housing.price {"price":700}',
  );
  assert.equal(
    dormPriceRange({ priceMin: 650, priceMax: 900 }, t),
    'housing.priceRange {"min":650,"max":900}',
  );
});
