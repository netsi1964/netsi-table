# `@netsi/table`

A dependency-free Web Component that progressively enhances a normal semantic HTML `<table>`.

It adds:

1. Three-state sorting: `ASC → DESC → NONE`, with live `↕ / ↑ / ↓` indicators.
2. Instant fuzzy filtering.
3. Configurable client-side pagination.
4. Sticky `thead` and generated sticky sum footer.
5. Numeric column sums for either the current page or all filtered rows.
6. Row and column hover.
7. Copy currently displayed rows as CSV or Markdown.
8. UI translations for English, Danish, Spanish and Chinese.

The original table stays in light DOM and remains ordinary semantic HTML.

## Demo / playground

- **Live demo:** <https://netsi1964.github.io/netsi-table/demo/>
- **CodePen:** <https://codepen.io/netsi1964/pen/01a0430c-adb0-751c-aa01-26fd9bc7cfef>

To run the demo locally, serve the repository root over HTTP and open `/demo/`:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/demo/`.

The Config tab is a live playground for all major options, including pagination.

## Install

### npm

```bash
npm install @netsi/table
```

Then import it once:

```js
import "@netsi/table";
```

### JSR

Deno:

```bash
deno add jsr:@netsi/table
```

Node/npm project using JSR:

```bash
npx jsr add @netsi/table
```

Then:

```js
import "@netsi/table";
```

## Basic usage

```html
<netsi-table sortable filter pagination page-size="10" sum="auto">
  <table>
    <thead>
      <tr>
        <th>Name</th>
        <th>City</th>
        <th data-type="number">Age</th>
        <th data-type="number">Amount</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>Alice</td><td>Viborg</td><td>42</td><td>1250</td></tr>
      <tr><td>Bob</td><td>Aarhus</td><td>35</td><td>900</td></tr>
    </tbody>
  </table>
</netsi-table>
```

## Full example

```html
<netsi-table
  sortable
  filter
  sticky-header
  sticky-footer
  sum="auto"
  sum-scope="page"
  hover-row
  hover-col
  copy-csv
  copy-md
  pagination
  page-size="10"
  page-size-options="5,10,25,50"
  pagination-position="bottom"
  pagination-info="true"
  pagination-first-last="true"
  pagination-page-size-select="true"
  pagination-window="5"
  lang="en"
>
  <table>...</table>
</netsi-table>
```

## Column configuration

```html
<th data-sortable="false">Actions</th>
<th data-filterable="false">Internal ID</th>
<th data-type="number">Price</th>
<th data-sum="false">Postal code</th>
<th data-sum="true">Total</th>
<th data-wrap="true">Description</th>
```

Cells do not wrap by default (`white-space: nowrap`). `data-wrap="true"` lets
long text wrap in that column only; set `--netsi-table-white-space: normal` to
let every column wrap.

## Theming and dark mode

The built-in styles use system colours, so the table follows the page's
`color-scheme`: white on a light page, dark when the page declares
`color-scheme: dark` (or `light dark` and the visitor uses dark mode). Override
any of these custom properties on `netsi-table` to match your own palette:

```css
netsi-table {
  --netsi-table-bg: Canvas;               /* table, sticky header and footer */
  --netsi-table-control-bg: Field;        /* filter field and buttons */
  --netsi-table-control-color: FieldText;
  --netsi-table-muted: color-mix(in srgb, currentColor 68%, transparent);
  --netsi-table-border: color-mix(in srgb, currentColor 18%, transparent);
  --netsi-table-hover: color-mix(in srgb, currentColor 6%, transparent);
  --netsi-table-col-hover: rgba(38,99,235,.09);
  --netsi-table-header-bg: var(--netsi-table-bg);
  --netsi-table-footer-bg: var(--netsi-table-bg);
  --netsi-table-white-space: nowrap;
}
```

## JavaScript API

```js
import { NetsiTable } from "@netsi/table";

const table = document.querySelector("netsi-table");

table.configure({
  sortable: true,
  filter: true,
  stickyHeader: true,
  stickyFooter: true,
  sum: "auto",
  sumScope: "page",
  hoverRow: true,
  hoverCol: true,
  copyCsv: true,
  copyMd: true,
  pagination: true,
  pageSize: 25,
  pageSizeOptions: "10,25,50,100",
  paginationPosition: "bottom",
  paginationInfo: true,
  paginationFirstLast: true,
  paginationPageSizeSelect: true,
  paginationWindow: 5,
  lang: "da"
});

table.setFilter("vbrg");
table.sortBy(3, "desc");
table.setPage(2);
await table.copyCSV();
```

Useful methods:

```js
table.refresh();
table.clearFilter();
table.resetSort();
table.firstPage();
table.previousPage();
table.nextPage();
table.lastPage();
await table.copyMarkdown();
```

## Event

```js
document.addEventListener("netsi-table-change", event => {
  console.log(event.detail);
});
```

Example detail:

```js
{
  type: "sort",
  sort: { column: 3, direction: "desc" },
  filter: "vib",
  page: 1,
  pageSize: 10,
  filteredRows: 17,
  visibleRows: 10
}
```

## Copy semantics

CSV and Markdown copy deliberately use **only rows currently displayed**.

That means:

1. Filtered-out rows are excluded.
2. With pagination enabled, rows on other pages are excluded.
3. The copied order matches the current sort order.

## Sums and pagination

Use:

```html
<netsi-table sum="auto" sum-scope="page">
```

for sums from the current visible page, or:

```html
<netsi-table sum="auto" sum-scope="filtered">
```

for sums across all rows matching the current filter, including rows on other pages.

## i18n

```html
<netsi-table lang="en">...</netsi-table>
<netsi-table lang="da">...</netsi-table>
<netsi-table lang="es">...</netsi-table>
<netsi-table lang="ch">...</netsi-table>
```

English is the default.

## Development

```bash
npm test
npm run check
npm run pack:dry
npm run jsr:dry
```

There are no runtime dependencies.

## Publishing

Releases are automated by `.github/workflows/publish.yml`. It runs on version tags such as
`v0.1.0` and can also be started manually from the Actions tab.

Each registry job first checks whether the current version already exists and skips publishing
if it does, so re-running a tag is safe.

To cut a release:

1. Bump the version with `npm version <x.y.z> --no-git-tag-version` (this keeps `package-lock.json` in step; CI fails on a stale lockfile) and set the same version in `jsr.json`. The workflow fails if they disagree.
2. Commit, then tag and push:

```bash
git tag v0.2.0
git push origin main --tags
```

### One-time registry setup

- **npm** — configure Trusted Publishing on the package Access settings for repository
  `netsi1964/netsi-table` and workflow `publish.yml`.
- **JSR** — create the package in the `@netsi` scope and link it to the GitHub repository.
  That enables OIDC publishing from Actions without any secret.

Manual publishing still works if you need it: `npm publish --access public` and `npx jsr publish`.

## Package metadata

The package ships both TypeScript declarations and a Custom Elements Manifest (`custom-elements.json`) so editors and Web Component tooling can understand `<netsi-table>`.

## License

MIT
