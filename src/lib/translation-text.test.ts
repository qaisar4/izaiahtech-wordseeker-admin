import assert from "node:assert/strict";
import test from "node:test";

import { unwrapLabeledTranslation, usableTranslation } from "./translation-text.ts";

test("a string of equals signs is not a translation", () => {
  assert.equal(usableTranslation("=".repeat(40)), false);
});

test("Urdu text is a translation", () => {
  assert.equal(usableTranslation("معنی"), true);
});

test("the word label is removed from a retry", () => {
  assert.equal(unwrapLabeledTranslation("لفظ: معنی"), "معنی");
});
