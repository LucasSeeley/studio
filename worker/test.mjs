import assert from "node:assert";
import { parseRange } from "./range.js";

assert.deepEqual(parseRange("bytes=0-1", 10), { start: 0, end: 1 });
assert.deepEqual(parseRange("bytes=5-", 10), { start: 5, end: 9 });
assert.deepEqual(parseRange("bytes=-3", 10), { start: 7, end: 9 });
assert.deepEqual(parseRange("bytes=8-99", 10), { start: 8, end: 9 });
assert.equal(parseRange("bytes=10-", 10), null);
assert.equal(parseRange("bytes=-", 10), null);
assert.equal(parseRange("items=0-1", 10), null);
console.log("ok");
