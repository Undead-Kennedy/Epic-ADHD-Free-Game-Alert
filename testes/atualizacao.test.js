"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { id, update_url } = require("../manifest.json").browser_specific_settings.gecko;
const { addons } = require("../updates.json");
const REPO = "Undead-Kennedy/Epic-ADHD-Free-Game-Alert";

test("o manifesto aponta para o updates.json do repositório", () => {
  assert.equal(update_url, `https://raw.githubusercontent.com/${REPO}/main/updates.json`);
});
test("cada versão tem o arquivo e o hash corretos", () => {
  assert.deepEqual(Object.keys(addons), [id]);
  for (const u of addons[id].updates) {
    assert.equal(u.update_link, `https://github.com/${REPO}/releases/download/v${u.version}/epic-adhd-free-game-alert-${u.version}.xpi`);
    assert.match(u.update_hash, /^sha256:[0-9a-f]{64}$/);
  }
});
