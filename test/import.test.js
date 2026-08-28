import test from "node:test";
import assert from "node:assert/strict";

import NetsiTable, { NetsiTable as NamedNetsiTable, defineNetsiTable } from "../src/netsi-table.js";

test("module can be imported outside a browser", () => {
  assert.equal(NetsiTable, NamedNetsiTable);
  assert.equal(typeof NetsiTable, "function");
});

test("defineNetsiTable is safe when Custom Elements are unavailable", () => {
  if (globalThis.customElements) return;
  assert.equal(defineNetsiTable(), false);
});

test("component exposes the expected public methods", () => {
  const methods = [
    "configure",
    "refresh",
    "setFilter",
    "clearFilter",
    "sortBy",
    "resetSort",
    "setPage",
    "copyCSV",
    "copyMarkdown"
  ];

  for (const method of methods) {
    assert.equal(typeof NetsiTable.prototype[method], "function", method);
  }
});
