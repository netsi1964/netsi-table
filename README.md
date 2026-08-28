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

## Demo / playground

Serve the repository root over HTTP and open `/demo/`:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/demo/`.

The Config tab is a live playground for all major options, including pagination.

## Development

```bash
npm test
npm run check
npm run pack:dry
npm run jsr:dry
```

There are no runtime dependencies.

## Publishing

This repository contains `.github/workflows/publish.yml`, which is triggered by version tags such as `v0.1.0`.

Before the first automated release:

1. Create/own the `@netsi` scope on npm and JSR, or change the package name in `package.json` and `jsr.json` to scopes you own.
2. Publish the first npm version manually if needed, then configure npm **Trusted Publishing** for the GitHub repository and `publish.yml` workflow.
3. Create the package on JSR and link it to the GitHub repository. JSR can then publish from GitHub Actions using OIDC without a secret.
4. Keep the version in `package.json` and `jsr.json` identical.
5. Commit the release, create a matching tag such as `v0.1.0`, and push the tag.

### First manual npm publish

```bash
npm login
npm publish --access public
```

### First manual JSR publish

```bash
npx jsr publish
```

### Later releases

Update both versions, for example to `0.1.1`, commit, then:

```bash
git tag v0.1.1
git push origin main --tags
```

The GitHub Actions publish workflow handles npm and JSR.

## Package metadata

The package ships both TypeScript declarations and a Custom Elements Manifest (`custom-elements.json`) so editors and Web Component tooling can understand `<netsi-table>`.

## License

MIT
