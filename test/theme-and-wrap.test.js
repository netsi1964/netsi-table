import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import NetsiTable from "../src/netsi-table.js";

const source = readFileSync(new URL("../src/netsi-table.js", import.meta.url), "utf8");
const styles = source.slice(source.indexOf("  _installStyles() {"), source.indexOf("  _setupUI() {"));

test("built-in styles use theme variables, not hard-coded light colours", () => {
  assert.doesNotMatch(styles, /background:\s*(white|#fff)\b/i);
  assert.doesNotMatch(styles, /color:\s*#56616d/i);
  for (const name of ["bg", "control-bg", "control-color", "muted", "white-space"]) {
    assert.match(styles, new RegExp(`--netsi-table-${name}:`), name);
  }
});

/** Minimal stand-ins for the DOM pieces _applyColumnWrap touches. */
function fakeCell() {
  const attrs = new Set();
  return {
    attrs,
    toggleAttribute(name, force) {
      if (force) attrs.add(name);
      else attrs.delete(name);
    }
  };
}

test('data-wrap="true" marks only the cells in that column', () => {
  const rows = [[fakeCell(), fakeCell(), fakeCell()], [fakeCell(), fakeCell(), fakeCell()]];
  const foot = [[fakeCell(), fakeCell(), fakeCell()]];
  const headers = [{ dataset: {} }, { dataset: { wrap: "true" } }, { dataset: { wrap: "false" } }];

  const fake = {
    _getHeaders: () => headers,
    _table: {
      tBodies: [{ rows: rows.map(cells => ({ cells })) }],
      tFoot: { rows: foot.map(cells => ({ cells })) }
    }
  };

  rows[0][0].attrs.add("data-netsi-wrap"); // stale mark from an earlier refresh
  NetsiTable.prototype._applyColumnWrap.call(fake);

  for (const cells of [...rows, ...foot]) {
    assert.deepEqual(cells.map(cell => cell.attrs.has("data-netsi-wrap")), [false, true, false]);
  }
});
