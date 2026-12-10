/**
 * @module
 * netsi-table — a dependency-free progressive enhancement for semantic HTML tables.
 *
 * Importing this module registers `<netsi-table>` automatically in browsers.
 * The exported class and `defineNetsiTable()` function are also available for
 * applications that prefer explicit control.
 */

export class NetsiTable extends (globalThis.HTMLElement ?? class {}) {
  static observedAttributes = [
    "sortable",
    "filter",
    "sticky-header",
    "sticky-footer",
    "sum",
    "sum-scope",
    "hover-row",
    "hover-col",
    "filter-placeholder",
    "copy-csv",
    "copy-md",
    "lang",
    "pagination",
    "page-size",
    "page-size-options",
    "pagination-position",
    "pagination-info",
    "pagination-first-last",
    "pagination-page-size-select",
    "pagination-window"
  ];

  static messages = {
    en: {
      filter: "Filter…",
      copyCsv: "Copy CSV",
      copyMd: "Copy MD",
      copiedCsv: "CSV copied",
      copiedMd: "Markdown copied",
      copyFailed: "Copy failed",
      first: "First",
      previous: "Previous",
      next: "Next",
      last: "Last",
      rowsPerPage: "Rows",
      range: (a, b, total) => `${a}–${b} of ${total}`,
      page: (page, total) => `Page ${page} of ${total}`,
      unsorted: "Not sorted",
      ascending: "Sorted ascending",
      descending: "Sorted descending"
    },
    da: {
      filter: "Filtrér…",
      copyCsv: "Kopiér CSV",
      copyMd: "Kopiér MD",
      copiedCsv: "CSV kopieret",
      copiedMd: "Markdown kopieret",
      copyFailed: "Kopiering fejlede",
      first: "Første",
      previous: "Forrige",
      next: "Næste",
      last: "Sidste",
      rowsPerPage: "Rækker",
      range: (a, b, total) => `${a}–${b} af ${total}`,
      page: (page, total) => `Side ${page} af ${total}`,
      unsorted: "Ikke sorteret",
      ascending: "Sorteret stigende",
      descending: "Sorteret faldende"
    },
    es: {
      filter: "Filtrar…",
      copyCsv: "Copiar CSV",
      copyMd: "Copiar MD",
      copiedCsv: "CSV copiado",
      copiedMd: "Markdown copiado",
      copyFailed: "Error al copiar",
      first: "Primera",
      previous: "Anterior",
      next: "Siguiente",
      last: "Última",
      rowsPerPage: "Filas",
      range: (a, b, total) => `${a}–${b} de ${total}`,
      page: (page, total) => `Página ${page} de ${total}`,
      unsorted: "Sin ordenar",
      ascending: "Orden ascendente",
      descending: "Orden descendente"
    },
    ch: {
      filter: "筛选…",
      copyCsv: "复制 CSV",
      copyMd: "复制 MD",
      copiedCsv: "CSV 已复制",
      copiedMd: "Markdown 已复制",
      copyFailed: "复制失败",
      first: "第一页",
      previous: "上一页",
      next: "下一页",
      last: "最后一页",
      rowsPerPage: "每页行数",
      range: (a, b, total) => `${a}–${b} / ${total}`,
      page: (page, total) => `第 ${page} 页，共 ${total} 页`,
      unsorted: "未排序",
      ascending: "升序",
      descending: "降序"
    }
  };

  constructor() {
    super();

    this._table = null;
    this._toolbar = null;
    this._filterInput = null;
    this._status = null;
    this._pagers = [];

    this._sort = { column: null, direction: null };
    this._page = 1;

    this._originalOrder = new WeakMap();
    this._originalHidden = new WeakMap();
    this._filterMatch = new WeakMap();
    this._orderCounter = 0;

    this._observer = null;
    this._observerActive = false;
    this._configuring = false;

    this._onHeaderClick = this._onHeaderClick.bind(this);
    this._onHeaderKeydown = this._onHeaderKeydown.bind(this);
    this._onFilterInput = this._onFilterInput.bind(this);
    this._onPointerOver = this._onPointerOver.bind(this);
    this._onPointerLeave = this._onPointerLeave.bind(this);
  }

  connectedCallback() {
    this._table = this.querySelector(":scope > table");

    if (!this._table) {
      console.warn("<netsi-table> requires a direct child <table>.");
      return;
    }

    this._installStyles();
    this._rememberOriginalRows();
    this._setupUI();
    this._setupEvents();
    this.refresh();
    this._setupObserver();
  }

  disconnectedCallback() {
    this._removeEvents();
    this._observer?.disconnect();
    this._observerActive = false;
  }

  attributeChangedCallback() {
    if (this._configuring || !this.isConnected || !this._table) return;

    this._withObserverPaused(() => {
      this._setupUI();
      this.refresh();
    });
  }

  get language() {
    const value = (this.getAttribute("lang") || "en").toLowerCase();
    return NetsiTable.messages[value] ? value : "en";
  }

  get t() {
    return NetsiTable.messages[this.language];
  }

  get page() {
    return this._page;
  }

  get pageSize() {
    return this._positiveInt(this.getAttribute("page-size"), 10, 1, 500);
  }

  get filteredRows() {
    return this._allBodyRows().filter(row =>
      !(this._originalHidden.get(row) || false) &&
      this._filterMatch.get(row) !== false
    );
  }

  get visibleRows() {
    return this._allBodyRows().filter(row => !row.hidden);
  }

  get visibleData() {
    return {
      headers: this._getHeaders().map(header => this._headerText(header)),
      rows: this.visibleRows.map(row =>
        [...row.cells].map(cell => cell.textContent.trim())
      )
    };
  }

  configure(options = {}) {
    const booleanOptions = {
      sortable: "sortable",
      filter: "filter",
      stickyHeader: "sticky-header",
      stickyFooter: "sticky-footer",
      hoverRow: "hover-row",
      hoverCol: "hover-col",
      copyCsv: "copy-csv",
      copyMd: "copy-md",
      pagination: "pagination"
    };

    const valueOptions = {
      sum: "sum",
      sumScope: "sum-scope",
      filterPlaceholder: "filter-placeholder",
      lang: "lang",
      pageSize: "page-size",
      pageSizeOptions: "page-size-options",
      paginationPosition: "pagination-position",
      paginationInfo: "pagination-info",
      paginationFirstLast: "pagination-first-last",
      paginationPageSizeSelect: "pagination-page-size-select",
      paginationWindow: "pagination-window"
    };

    this._configuring = true;

    try {
      for (const [property, attribute] of Object.entries(booleanOptions)) {
        if (property in options) {
          this.toggleAttribute(attribute, !!options[property]);
        }
      }

      for (const [property, attribute] of Object.entries(valueOptions)) {
        if (!(property in options)) continue;

        const value = options[property];

        if (value === null || value === undefined || value === false && property === "sum") {
          this.removeAttribute(attribute);
        } else {
          this.setAttribute(attribute, String(value));
        }
      }
    } finally {
      this._configuring = false;
    }

    this._page = 1;

    this._withObserverPaused(() => {
      this._setupUI();
      this.refresh();
    });

    return this;
  }

  refresh() {
    if (!this._table) return;

    this._pauseObserver();

    try {
      this._rememberOriginalRows();
      this._setupHeaders();
      this._calculateFilterMatches();

      if (this._sort.direction) {
        this._applySort();
      }

      this._applyVisibility();
      this._updateFooter();
      this._renderPagers();
    } finally {
      this._resumeObserver();
    }
  }

  setFilter(value = "") {
    if (!this._filterInput) return;

    this._filterInput.value = value;
    this._page = 1;

    this._withObserverPaused(() => {
      this._calculateFilterMatches();
      this._applyVisibility();
      this._updateFooter();
      this._renderPagers();
    });

    this._emitChange("filter", { query: value });
  }

  clearFilter() {
    this.setFilter("");
  }

  setPage(page) {
    const totalPages = this._totalPages();
    this._page = Math.max(1, Math.min(Number(page) || 1, totalPages));

    this._withObserverPaused(() => {
      this._applyVisibility();
      this._updateFooter();
      this._renderPagers();
    });

    this._emitChange("page", { page: this._page, totalPages });
  }

  nextPage() {
    this.setPage(this._page + 1);
  }

  previousPage() {
    this.setPage(this._page - 1);
  }

  firstPage() {
    this.setPage(1);
  }

  lastPage() {
    this.setPage(this._totalPages());
  }

  sortBy(column, direction = "asc") {
    const header = this._getHeaders()[column];

    if (!header) throw new Error(`Column ${column} does not exist.`);
    if (!["asc", "desc", null, "none"].includes(direction)) {
      throw new Error("Direction must be asc, desc or none.");
    }

    this._sort.column = column;
    this._sort.direction = direction === "none" ? null : direction;
    this._page = 1;

    this._withObserverPaused(() => {
      if (this._sort.direction) this._applySort();
      else this._restoreOriginalOrder();

      this._updateSortIndicators();
      this._applyVisibility();
      this._updateFooter();
      this._renderPagers();
    });

    this._emitChange("sort");
  }

  resetSort() {
    this._sort = { column: null, direction: null };
    this._page = 1;

    this._withObserverPaused(() => {
      this._restoreOriginalOrder();
      this._updateSortIndicators();
      this._applyVisibility();
      this._updateFooter();
      this._renderPagers();
    });
  }

  async copyCSV() {
    const { headers, rows } = this.visibleData;
    const data = [headers, ...rows]
      .map(row => row.map(value => this._csvEscape(value)).join(","))
      .join("\n");

    await this._copyText(data, this.t.copiedCsv);
    return data;
  }

  async copyMarkdown() {
    const { headers, rows } = this.visibleData;
    const escape = value => String(value ?? "")
      .replace(/\|/g, "\\|")
      .replace(/\r?\n/g, "<br>");

    const data = [
      `| ${headers.map(escape).join(" | ")} |`,
      `| ${headers.map(() => "---").join(" | ")} |`,
      ...rows.map(row => `| ${row.map(escape).join(" | ")} |`)
    ].join("\n");

    await this._copyText(data, this.t.copiedMd);
    return data;
  }

  _installStyles() {
    if (this.querySelector(":scope > style[data-netsi-table]")) return;

    const style = document.createElement("style");
    style.dataset.netsiTable = "";

    style.textContent = `
      netsi-table {
        display: block;
        max-width: 100%;
        /* System colours follow the page's color-scheme: white in light mode,
           dark when the page declares \`color-scheme: dark\` (or light dark). */
        --netsi-table-bg: Canvas;
        --netsi-table-control-bg: Field;
        --netsi-table-control-color: FieldText;
        --netsi-table-muted: color-mix(in srgb, currentColor 68%, transparent);
        --netsi-table-border: color-mix(in srgb, currentColor 18%, transparent);
        --netsi-table-hover: color-mix(in srgb, currentColor 6%, transparent);
        --netsi-table-col-hover: rgba(38,99,235,.09);
        --netsi-table-header-bg: var(--netsi-table-bg);
        --netsi-table-footer-bg: var(--netsi-table-bg);
        --netsi-table-white-space: nowrap;
      }

      netsi-table table {
        width: 100%;
        border-collapse: collapse;
        background: var(--netsi-table-bg);
      }

      netsi-table th,
      netsi-table td {
        padding: 10px 12px;
        border-bottom: 1px solid var(--netsi-table-border);
        text-align: left;
        white-space: var(--netsi-table-white-space);
      }

      netsi-table th[data-wrap="true"],
      netsi-table [data-netsi-wrap] {
        white-space: normal;
      }

      netsi-table .netsi-table-toolbar,
      netsi-table .netsi-pagination {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: .5rem;
      }

      netsi-table .netsi-table-toolbar {
        margin-bottom: .7rem;
      }

      netsi-table .netsi-table-filter {
        width: min(100%, 330px);
        padding: .55rem .75rem;
        border: 1px solid var(--netsi-table-border);
        border-radius: .45rem;
        background: var(--netsi-table-control-bg);
        color: var(--netsi-table-control-color);
      }

      netsi-table .netsi-table-action,
      netsi-table .netsi-page-button,
      netsi-table .netsi-page-size {
        min-height: 34px;
        border: 1px solid var(--netsi-table-border);
        background: var(--netsi-table-control-bg);
        border-radius: .45rem;
        padding: .42rem .66rem;
        color: var(--netsi-table-control-color);
      }

      netsi-table .netsi-table-action,
      netsi-table .netsi-page-button {
        cursor: pointer;
      }

      netsi-table .netsi-page-button[aria-current="page"] {
        font-weight: 700;
        outline: 2px solid currentColor;
        outline-offset: -2px;
      }

      netsi-table .netsi-page-button:disabled {
        opacity: .38;
        cursor: default;
      }

      netsi-table .netsi-table-status {
        min-width: 7rem;
        font-size: .85rem;
        opacity: .7;
      }

      netsi-table .netsi-pagination {
        justify-content: space-between;
        margin: .7rem 0;
      }

      netsi-table .netsi-pagination-pages,
      netsi-table .netsi-pagination-meta {
        display: flex;
        align-items: center;
        gap: .35rem;
        flex-wrap: wrap;
      }

      netsi-table .netsi-pagination-info,
      netsi-table .netsi-page-label,
      netsi-table .netsi-page-size-label {
        font-size: .86rem;
        color: var(--netsi-table-muted);
      }

      netsi-table[sortable] thead th:not([data-sortable="false"]) {
        cursor: pointer;
        user-select: none;
      }

      netsi-table .netsi-sort-icon {
        display: inline-flex;
        width: 1.1em;
        justify-content: center;
        margin-left: .4em;
        font-weight: 800;
        opacity: .35;
      }

      netsi-table th[data-netsi-sort="asc"] .netsi-sort-icon,
      netsi-table th[data-netsi-sort="desc"] .netsi-sort-icon {
        opacity: 1;
      }

      netsi-table[sticky-header] thead th {
        position: sticky;
        top: 0;
        z-index: 3;
        background: var(--netsi-table-header-bg);
      }

      netsi-table[sticky-footer] tfoot td,
      netsi-table[sticky-footer] tfoot th {
        position: sticky;
        bottom: 0;
        z-index: 3;
        background: var(--netsi-table-footer-bg);
      }

      netsi-table[hover-row] tbody tr:hover > * {
        background: var(--netsi-table-hover);
      }

      netsi-table[hover-col] .netsi-col-hover {
        background: var(--netsi-table-col-hover);
      }

      netsi-table .netsi-table-sum-row > * {
        font-weight: 650;
        border-top: 2px solid var(--netsi-table-border);
      }

      @media (max-width: 560px) {
        netsi-table .netsi-pagination {
          align-items: flex-start;
          flex-direction: column;
        }
      }
    `;

    this.prepend(style);
  }

  _setupUI() {
    this._setupToolbar();
    this._setupPaginationContainers();
    this._setupHeaders();
  }

  _setupToolbar() {
    const oldValue = this._filterInput?.value || "";
    let toolbar = this.querySelector(":scope > .netsi-table-toolbar");

    const needsToolbar =
      this.hasAttribute("filter") ||
      this.hasAttribute("copy-csv") ||
      this.hasAttribute("copy-md");

    if (!needsToolbar) {
      toolbar?.remove();
      this._toolbar = null;
      this._filterInput = null;
      this._status = null;
      return;
    }

    if (!toolbar) {
      toolbar = document.createElement("div");
      toolbar.className = "netsi-table-toolbar";
      this._table.before(toolbar);
    }

    toolbar.replaceChildren();

    if (this.hasAttribute("filter")) {
      const input = document.createElement("input");
      input.type = "search";
      input.className = "netsi-table-filter";
      input.autocomplete = "off";
      input.placeholder = this.getAttribute("filter-placeholder") || this.t.filter;
      input.value = oldValue;
      input.addEventListener("input", this._onFilterInput);
      toolbar.append(input);
      this._filterInput = input;
    } else {
      this._filterInput = null;
    }

    if (this.hasAttribute("copy-csv")) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "netsi-table-action";
      button.textContent = this.t.copyCsv;
      button.addEventListener("click", () => this.copyCSV());
      toolbar.append(button);
    }

    if (this.hasAttribute("copy-md")) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "netsi-table-action";
      button.textContent = this.t.copyMd;
      button.addEventListener("click", () => this.copyMarkdown());
      toolbar.append(button);
    }

    const status = document.createElement("span");
    status.className = "netsi-table-status";
    status.setAttribute("aria-live", "polite");
    toolbar.append(status);

    this._toolbar = toolbar;
    this._status = status;
  }

  _setupPaginationContainers() {
    this.querySelectorAll(":scope > .netsi-pagination").forEach(el => el.remove());
    this._pagers = [];

    if (!this.hasAttribute("pagination")) return;

    const position = this._paginationPosition();

    if (position === "top" || position === "both") {
      const top = document.createElement("div");
      top.className = "netsi-pagination";
      top.dataset.position = "top";
      this._table.before(top);
      this._pagers.push(top);
    }

    if (position === "bottom" || position === "both") {
      const bottom = document.createElement("div");
      bottom.className = "netsi-pagination";
      bottom.dataset.position = "bottom";
      this._table.after(bottom);
      this._pagers.push(bottom);
    }
  }

  _setupHeaders() {
    this._getHeaders().forEach((header, index) => {
      header.dataset.netsiColumn = index;

      if (this.hasAttribute("sortable") && header.dataset.sortable !== "false") {
        header.tabIndex = 0;
        header.setAttribute("role", "button");
        this._ensureSortIcon(header);
      } else {
        header.removeAttribute("tabindex");
        if (header.getAttribute("role") === "button") header.removeAttribute("role");
        header.querySelector(":scope > .netsi-sort-icon")?.remove();
        header.removeAttribute("data-netsi-sort");
        header.removeAttribute("aria-sort");
      }
    });

    this._applyColumnWrap();
    this._updateSortIndicators();
  }

  /**
   * Marks body cells in columns whose header has `data-wrap="true"`, so long
   * text wraps there while other columns keep the default `nowrap`.
   */
  _applyColumnWrap() {
    const wrap = this._getHeaders().map(header => header.dataset.wrap === "true");
    const rows = [...(this._table.tBodies || [])].flatMap(tbody => [...tbody.rows]);
    if (this._table.tFoot) rows.push(...this._table.tFoot.rows);

    rows.forEach(row => {
      [...row.cells].forEach((cell, column) => {
        cell.toggleAttribute("data-netsi-wrap", !!wrap[column]);
      });
    });
  }

  _ensureSortIcon(header) {
    let icon = header.querySelector(":scope > .netsi-sort-icon");

    if (!icon) {
      icon = document.createElement("span");
      icon.className = "netsi-sort-icon";
      icon.setAttribute("aria-hidden", "true");
      header.append(icon);
    }

    return icon;
  }

  _setupEvents() {
    this._removeEvents();
    this._table.addEventListener("click", this._onHeaderClick);
    this._table.addEventListener("keydown", this._onHeaderKeydown);
    this._table.addEventListener("pointerover", this._onPointerOver);
    this._table.addEventListener("pointerleave", this._onPointerLeave);
  }

  _removeEvents() {
    if (!this._table) return;
    this._table.removeEventListener("click", this._onHeaderClick);
    this._table.removeEventListener("keydown", this._onHeaderKeydown);
    this._table.removeEventListener("pointerover", this._onPointerOver);
    this._table.removeEventListener("pointerleave", this._onPointerLeave);
  }

  _setupObserver() {
    this._observer?.disconnect();

    this._observer = new MutationObserver(() => {
      this.refresh();
    });

    this._resumeObserver();
  }

  _pauseObserver() {
    if (!this._observer || !this._observerActive) return;
    this._observer.disconnect();
    this._observerActive = false;
  }

  _resumeObserver() {
    if (!this._observer || this._observerActive || !this._table) return;

    this._observer.observe(this._table, {
      childList: true,
      subtree: true,
      characterData: true
    });

    this._observerActive = true;
  }

  _withObserverPaused(callback) {
    const wasActive = this._observerActive;
    if (wasActive) this._pauseObserver();

    try {
      return callback();
    } finally {
      if (wasActive) this._resumeObserver();
    }
  }

  _onHeaderClick(event) {
    if (!this.hasAttribute("sortable")) return;
    if (event.target.closest("button, input, select, textarea, a")) return;

    const th = event.target.closest("thead th");
    if (!th || th.dataset.sortable === "false") return;

    this._toggleSort(th.cellIndex);
  }

  _onHeaderKeydown(event) {
    if (event.key !== "Enter" && event.key !== " ") return;

    const th = event.target.closest("thead th");
    if (!th || th.dataset.sortable === "false") return;

    event.preventDefault();
    this._toggleSort(th.cellIndex);
  }

  _toggleSort(column) {
    if (this._sort.column !== column) {
      this._sort = { column, direction: "asc" };
    } else if (this._sort.direction === "asc") {
      this._sort.direction = "desc";
    } else if (this._sort.direction === "desc") {
      this._sort.direction = null;
    } else {
      this._sort.direction = "asc";
    }

    this._page = 1;

    this._withObserverPaused(() => {
      if (this._sort.direction) this._applySort();
      else this._restoreOriginalOrder();

      this._updateSortIndicators();
      this._applyVisibility();
      this._updateFooter();
      this._renderPagers();
    });

    this._emitChange("sort");
  }

  _applySort() {
    if (this._sort.column === null || !this._sort.direction) return;

    const column = this._sort.column;
    const direction = this._sort.direction;
    const header = this._getHeaders()[column];
    const type = header?.dataset.type || this._detectColumnType(column);

    const collator = new Intl.Collator(
      this.language === "ch" ? "zh" : this.language,
      { numeric: true, sensitivity: "base" }
    );

    [...this._table.tBodies].forEach(tbody => {
      const rows = [...tbody.rows];

      rows.sort((a, b) => {
        const aText = a.cells[column]?.textContent.trim() ?? "";
        const bText = b.cells[column]?.textContent.trim() ?? "";
        let result;

        if (type === "number") {
          const aNumber = this._parseNumber(aText);
          const bNumber = this._parseNumber(bText);

          if (aNumber === null && bNumber === null) result = 0;
          else if (aNumber === null) result = 1;
          else if (bNumber === null) result = -1;
          else result = aNumber - bNumber;
        } else {
          result = collator.compare(aText, bText);
        }

        if (result === 0) {
          result = (this._originalOrder.get(a) ?? 0) - (this._originalOrder.get(b) ?? 0);
        }

        return direction === "asc" ? result : -result;
      });

      tbody.append(...rows);
    });
  }

  _restoreOriginalOrder() {
    [...this._table.tBodies].forEach(tbody => {
      const rows = [...tbody.rows];

      rows.sort((a, b) =>
        (this._originalOrder.get(a) ?? 0) - (this._originalOrder.get(b) ?? 0)
      );

      tbody.append(...rows);
    });
  }

  _updateSortIndicators() {
    this._getHeaders().forEach((header, index) => {
      const sortable =
        this.hasAttribute("sortable") &&
        header.dataset.sortable !== "false";

      if (!sortable) return;

      const icon = this._ensureSortIcon(header);
      const active = index === this._sort.column ? this._sort.direction : null;

      header.removeAttribute("data-netsi-sort");
      header.setAttribute("aria-sort", "none");

      if (active === "asc") {
        header.dataset.netsiSort = "asc";
        header.setAttribute("aria-sort", "ascending");
        icon.textContent = "↑";
        icon.title = this.t.ascending;
      } else if (active === "desc") {
        header.dataset.netsiSort = "desc";
        header.setAttribute("aria-sort", "descending");
        icon.textContent = "↓";
        icon.title = this.t.descending;
      } else {
        icon.textContent = "↕";
        icon.title = this.t.unsorted;
      }
    });
  }

  _onFilterInput() {
    this._page = 1;

    this._withObserverPaused(() => {
      this._calculateFilterMatches();
      this._applyVisibility();
      this._updateFooter();
      this._renderPagers();
    });

    this._emitChange("filter", { query: this._filterInput?.value || "" });
  }

  _calculateFilterMatches() {
    const query = this.hasAttribute("filter")
      ? this._normalize(this._filterInput?.value || "")
      : "";

    const tokens = query.split(/\s+/).filter(Boolean);

    this._allBodyRows().forEach(row => {
      if (!tokens.length) {
        this._filterMatch.set(row, true);
        return;
      }

      const searchableCells = [...row.cells].filter((cell, index) => {
        const header = this._getHeaders()[index];

        return header?.dataset.filterable !== "false" &&
          cell.dataset.filterable !== "false";
      });

      const haystack = this._normalize(
        searchableCells.map(cell => cell.textContent).join(" ")
      );

      this._filterMatch.set(
        row,
        tokens.every(token => this._fuzzyMatch(token, haystack))
      );
    });
  }

  _applyVisibility() {
    const eligible = this.filteredRows;

    if (!this.hasAttribute("pagination")) {
      const visible = new Set(eligible);

      this._allBodyRows().forEach(row => {
        row.hidden = !visible.has(row);
      });

      this._page = 1;
      return;
    }

    const totalPages = this._totalPages(eligible.length);
    this._page = Math.max(1, Math.min(this._page, totalPages));

    const start = (this._page - 1) * this.pageSize;
    const pageRows = new Set(eligible.slice(start, start + this.pageSize));

    this._allBodyRows().forEach(row => {
      row.hidden = !pageRows.has(row);
    });
  }

  _renderPagers() {
    if (!this.hasAttribute("pagination")) {
      this._pagers.forEach(pager => pager.replaceChildren());
      return;
    }

    const total = this.filteredRows.length;
    const totalPages = this._totalPages(total);
    this._page = Math.max(1, Math.min(this._page, totalPages));

    this._pagers.forEach(pager => {
      pager.replaceChildren();

      const pages = document.createElement("div");
      pages.className = "netsi-pagination-pages";

      const meta = document.createElement("div");
      meta.className = "netsi-pagination-meta";

      const firstLast = this._boolValue("pagination-first-last", true);

      if (firstLast) {
        pages.append(this._pagerButton("«", this.t.first, () => this.firstPage(), this._page === 1));
      }

      pages.append(this._pagerButton("‹", this.t.previous, () => this.previousPage(), this._page === 1));

      this._pageWindow(totalPages).forEach(page => {
        const button = this._pagerButton(String(page), this.t.page(page, totalPages), () => this.setPage(page), false);

        if (page === this._page) {
          button.setAttribute("aria-current", "page");
        }

        pages.append(button);
      });

      pages.append(this._pagerButton("›", this.t.next, () => this.nextPage(), this._page === totalPages));

      if (firstLast) {
        pages.append(this._pagerButton("»", this.t.last, () => this.lastPage(), this._page === totalPages));
      }

      if (this._boolValue("pagination-info", true)) {
        const info = document.createElement("span");
        info.className = "netsi-pagination-info";

        const start = total === 0 ? 0 : (this._page - 1) * this.pageSize + 1;
        const end = Math.min(total, this._page * this.pageSize);

        info.textContent = this.t.range(start, end, total);
        meta.append(info);
      }

      if (this._boolValue("pagination-page-size-select", true)) {
        const label = document.createElement("label");
        label.className = "netsi-page-size-label";
        label.textContent = `${this.t.rowsPerPage} `;

        const select = document.createElement("select");
        select.className = "netsi-page-size";

        const options = this._pageSizeOptions();

        if (!options.includes(this.pageSize)) {
          options.push(this.pageSize);
          options.sort((a, b) => a - b);
        }

        options.forEach(size => {
          const option = document.createElement("option");
          option.value = String(size);
          option.textContent = String(size);
          option.selected = size === this.pageSize;
          select.append(option);
        });

        select.addEventListener("change", () => {
          this.setAttribute("page-size", select.value);
          this._page = 1;
        });

        label.append(select);
        meta.append(label);
      }

      pager.append(pages, meta);
    });
  }

  _pagerButton(text, label, action, disabled) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "netsi-page-button";
    button.textContent = text;
    button.title = label;
    button.setAttribute("aria-label", label);
    button.disabled = disabled;
    button.addEventListener("click", action);
    return button;
  }

  _pageWindow(totalPages) {
    const windowSize = this._positiveInt(
      this.getAttribute("pagination-window"),
      5,
      1,
      15
    );

    if (totalPages <= windowSize) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const half = Math.floor(windowSize / 2);
    let start = Math.max(1, this._page - half);
    let end = start + windowSize - 1;

    if (end > totalPages) {
      end = totalPages;
      start = Math.max(1, end - windowSize + 1);
    }

    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  }

  _totalPages(total = this.filteredRows.length) {
    if (!this.hasAttribute("pagination")) return 1;
    return Math.max(1, Math.ceil(total / this.pageSize));
  }

  _paginationPosition() {
    const value = (this.getAttribute("pagination-position") || "bottom").toLowerCase();
    return ["top", "bottom", "both"].includes(value) ? value : "bottom";
  }

  _pageSizeOptions() {
    const raw = this.getAttribute("page-size-options") || "5,10,25,50";

    const values = raw
      .split(",")
      .map(value => Number.parseInt(value.trim(), 10))
      .filter(value => Number.isFinite(value) && value > 0 && value <= 500);

    return [...new Set(values)].sort((a, b) => a - b);
  }

  _updateFooter() {
    const mode = (this.getAttribute("sum") || "none").toLowerCase();
    let footer = this._table.tFoot;

    footer?.querySelector(".netsi-table-sum-row")?.remove();

    if (mode === "none") return;

    const headers = this._getHeaders();
    if (!headers.length) return;

    if (!footer) footer = this._table.createTFoot();

    const sumScope = (this.getAttribute("sum-scope") || "page").toLowerCase();
    const sumRows = sumScope === "filtered" ? this.filteredRows : this.visibleRows;

    const row = document.createElement("tr");
    row.className = "netsi-table-sum-row";

    headers.forEach((header, column) => {
      const cell = document.createElement("td");
      const explicit = header.dataset.sum;

      const shouldSum =
        explicit === "true" ||
        (
          explicit !== "false" &&
          mode === "auto" &&
          this._detectColumnType(column) === "number"
        ) ||
        (
          explicit !== "false" &&
          mode === "all"
        );

      if (shouldSum) {
        const numbers = sumRows
          .map(item => this._parseNumber(item.cells[column]?.textContent))
          .filter(value => value !== null);

        if (numbers.length) {
          cell.textContent = this._formatNumber(
            numbers.reduce((total, value) => total + value, 0)
          );
        }
      }

      if (column === 0 && !cell.textContent) {
        cell.textContent = "Σ";
      }

      row.append(cell);
    });

    footer.append(row);
  }

  _onPointerOver(event) {
    if (!this.hasAttribute("hover-col")) return;

    const cell = event.target.closest("th, td");
    if (!cell || !this._table.contains(cell)) return;

    this._highlightColumn(cell.cellIndex);
  }

  _onPointerLeave() {
    this._clearColumnHighlight();
  }

  _highlightColumn(column) {
    this._clearColumnHighlight();

    this._table.querySelectorAll("tr").forEach(row => {
      row.cells[column]?.classList.add("netsi-col-hover");
    });
  }

  _clearColumnHighlight() {
    this._table.querySelectorAll(".netsi-col-hover").forEach(cell => {
      cell.classList.remove("netsi-col-hover");
    });
  }

  _rememberOriginalRows() {
    this._allBodyRows().forEach(row => {
      if (!this._originalOrder.has(row)) {
        this._originalOrder.set(row, this._orderCounter++);
      }

      if (!this._originalHidden.has(row)) {
        this._originalHidden.set(row, row.hidden);
      }

      if (!this._filterMatch.has(row)) {
        this._filterMatch.set(row, true);
      }
    });
  }

  _allBodyRows() {
    return [...this._table.tBodies].flatMap(tbody => [...tbody.rows]);
  }

  _getHeaders() {
    const row = this._table.tHead?.rows?.[0];
    return row ? [...row.cells] : [];
  }

  _headerText(header) {
    const clone = header.cloneNode(true);
    clone.querySelectorAll(".netsi-sort-icon").forEach(el => el.remove());
    return clone.textContent.trim();
  }

  _detectColumnType(column) {
    const header = this._getHeaders()[column];

    if (header?.dataset.type) {
      return header.dataset.type;
    }

    const values = this._allBodyRows()
      .map(row => row.cells[column]?.textContent.trim())
      .filter(Boolean);

    if (!values.length) return "string";

    return values.every(value => this._parseNumber(value) !== null)
      ? "number"
      : "string";
  }

  _fuzzyMatch(needle, haystack) {
    if (!needle) return true;
    if (haystack.includes(needle)) return true;

    let index = 0;

    for (let i = 0; i < haystack.length && index < needle.length; i++) {
      if (haystack[i] === needle[index]) index++;
    }

    return index === needle.length;
  }

  _normalize(value) {
    return String(value ?? "")
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLocaleLowerCase()
      .trim();
  }

  _parseNumber(value) {
    if (value === null || value === undefined) return null;

    let text = String(value).trim().replace(/\s/g, "");
    if (!text) return null;

    text = text.replace(/[^\d,.\-+]/g, "");
    if (!text) return null;

    const comma = text.lastIndexOf(",");
    const dot = text.lastIndexOf(".");

    if (comma > -1 && dot > -1) {
      if (comma > dot) {
        text = text.replace(/\./g, "").replace(",", ".");
      } else {
        text = text.replace(/,/g, "");
      }
    } else if (comma > -1) {
      const parts = text.split(",");

      if (parts.length === 2 && parts[1].length <= 2) {
        text = text.replace(",", ".");
      } else {
        text = text.replace(/,/g, "");
      }
    } else if (dot > -1) {
      const parts = text.split(".");

      if (
        parts.length > 2 ||
        (parts.length === 2 && parts[1].length === 3)
      ) {
        text = text.replace(/\./g, "");
      }
    }

    const number = Number(text);
    return Number.isFinite(number) ? number : null;
  }

  _formatNumber(value) {
    return new Intl.NumberFormat(
      this.language === "ch" ? "zh" : this.language,
      { maximumFractionDigits: 2 }
    ).format(value);
  }

  _csvEscape(value) {
    const text = String(value ?? "");

    if (/[",\r\n]/.test(text)) {
      return `"${text.replace(/"/g, '""')}"`;
    }

    return text;
  }

  _boolValue(name, defaultValue) {
    if (!this.hasAttribute(name)) return defaultValue;

    const value = this.getAttribute(name);

    if (value === "" || value === null) return true;

    return !["false", "0", "no", "off"].includes(value.toLowerCase());
  }

  _positiveInt(value, fallback, min, max) {
    const parsed = Number.parseInt(value, 10);

    if (!Number.isFinite(parsed)) return fallback;

    return Math.max(min, Math.min(max, parsed));
  }

  async _copyText(text, successMessage) {
    try {
      await navigator.clipboard.writeText(text);
      this._showStatus(successMessage);
      return;
    } catch {}

    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();

    try {
      document.execCommand("copy");
      this._showStatus(successMessage);
    } catch {
      this._showStatus(this.t.copyFailed);
    } finally {
      textarea.remove();
    }
  }

  _showStatus(message) {
    if (!this._status) return;

    this._status.textContent = message;
    clearTimeout(this._statusTimer);

    this._statusTimer = setTimeout(() => {
      if (this._status) this._status.textContent = "";
    }, 1800);
  }

  _emitChange(type, detail = {}) {
    this.dispatchEvent(
      new CustomEvent("netsi-table-change", {
        bubbles: true,
        detail: {
          type,
          sort: { ...this._sort },
          filter: this._filterInput?.value || "",
          page: this._page,
          pageSize: this.pageSize,
          filteredRows: this.filteredRows.length,
          visibleRows: this.visibleRows.length,
          ...detail
        }
      })
    );
  }
}

/**
 * Register the custom element if the current runtime provides Custom Elements.
 * Calling this more than once is safe.
 *
 * @param {string} [tagName="netsi-table"]
 * @returns {boolean} true when the element is available in the registry.
 */
export function defineNetsiTable(tagName = "netsi-table") {
  const registry = globalThis.customElements;

  if (!registry) return false;

  if (!registry.get(tagName)) {
    registry.define(tagName, NetsiTable);
  }

  return true;
}

defineNetsiTable();

export default NetsiTable;
