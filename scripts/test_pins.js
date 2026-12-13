const assert = require("assert");
const { pinNumber, pinAt, pinFile } = require("../pins.js");

assert.strictEqual(pinNumber("2020-01-01", 100), 1);
assert.strictEqual(pinNumber("2020-01-02", 100), 2);
assert.strictEqual(pinNumber("2020-04-09", 100), 100);
assert.strictEqual(pinNumber("2020-04-10", 100), 1);
assert.strictEqual(pinNumber("nope", 100), 1);
assert.strictEqual(pinNumber("2026-12-14", 100), pinNumber("2026-12-14", 100));

assert.strictEqual(pinAt("2020-01-01", 0, 100), 1);
assert.strictEqual(pinAt("2020-01-01", 1, 100), 2);
assert.strictEqual(pinAt("2020-01-01", -1, 100), 100);
assert.strictEqual(pinAt("2020-04-09", 1, 100), 1);
assert.strictEqual(pinFile(1), "/little-fortune/pins/pin001.png");
assert.strictEqual(pinFile(100), "/little-fortune/pins/pin100.png");

console.log("pin 2026-12-14", pinNumber("2026-12-14", 100));
console.log("ok");
