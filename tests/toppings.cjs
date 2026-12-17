const test = require("node:test");
const assert = require("node:assert/strict");
const layout = require("../web/toppings.js");

test("Las 44 combinaciones conservan la distribución al cambiar la crema", () => {
  for (let base = 0; base < 4; base++)
    for (let kind = 0; kind < 11; kind++) {
      const bits = layout(base, kind);
      assert.deepEqual(bits, layout(base, kind));
      assert.ok(bits.length >= 10);
      for (const { x, y, scale, delay } of bits) {
        assert.ok(x > 0 && x < 1 && y > 0 && y < 1 && scale > 0 && delay >= 0);
        if (base === 1)
          assert.ok(
            Math.hypot((x - 0.505) / 0.398, (y - 0.433) / 0.325) > 0.33,
          );
        if (base === 2) assert.ok(y < 0.42);
      }
      if (base === 0)
        for (let k = 0; k < 4; k++)
          assert.ok(bits.some((p) => Math.floor(p.x * 4) === k));
    }
});
