import assert from "node:assert/strict";
import test from "node:test";

import { preferYasu } from "./yasu.ts";

test("Christians is Masihi, not Esai", () => {
  assert.equal(preferYasu("عیسائی تہوار۔"), "مسیحی تہوار۔");
  assert.equal(preferYasu("عیسائیوں"), "مسیحیوں");
  assert.equal(preferYasu("عیسائیت"), "مسیحیت");
});

test("Jesus stays Yasu", () => {
  assert.equal(preferYasu("عیسیٰ مسیح"), "یسوع مسیح");
  assert.equal(preferYasu("حضرت عیسیٰ علیہ السلام"), "یسوع");
});
