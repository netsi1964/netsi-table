export type NetsiTableLanguage = "en" | "da" | "es" | "ch";
export type SortDirection = "asc" | "desc" | "none" | null;
export type SumMode = "none" | "auto" | "all";
export type SumScope = "page" | "filtered";
export type PaginationPosition = "top" | "bottom" | "both";

export interface NetsiTableOptions {
  sortable?: boolean;
  filter?: boolean;
  stickyHeader?: boolean;
  stickyFooter?: boolean;
  sum?: SumMode | false;
  sumScope?: SumScope;
  hoverRow?: boolean;
  hoverCol?: boolean;
  copyCsv?: boolean;
  copyMd?: boolean;
  filterPlaceholder?: string;
  lang?: NetsiTableLanguage;
  pagination?: boolean;
  pageSize?: number;
  pageSizeOptions?: string;
  paginationPosition?: PaginationPosition;
  paginationInfo?: boolean;
  paginationFirstLast?: boolean;
  paginationPageSizeSelect?: boolean;
  paginationWindow?: number;
}

export interface NetsiTableChangeDetail {
  type: "sort" | "filter" | "page" | string;
  sort: {
    column: number | null;
    direction: "asc" | "desc" | null;
  };
  filter: string;
  page: number;
  pageSize: number;
  filteredRows: number;
  visibleRows: number;
  [key: string]: unknown;
}

export class NetsiTable extends HTMLElement {
  static readonly observedAttributes: string[];
  static readonly messages: Record<string, Record<string, unknown>>;

  readonly language: NetsiTableLanguage;
  readonly page: number;
  readonly pageSize: number;
  readonly filteredRows: HTMLTableRowElement[];
  readonly visibleRows: HTMLTableRowElement[];
  readonly visibleData: {
    headers: string[];
    rows: string[][];
  };

  configure(options?: NetsiTableOptions): this;
  refresh(): void;
  setFilter(value?: string): void;
  clearFilter(): void;
  setPage(page: number): void;
  nextPage(): void;
  previousPage(): void;
  firstPage(): void;
  lastPage(): void;
  sortBy(column: number, direction?: SortDirection): void;
  resetSort(): void;
  copyCSV(): Promise<string>;
  copyMarkdown(): Promise<string>;
}

export function defineNetsiTable(tagName?: string): boolean;
export default NetsiTable;

declare global {
  interface HTMLElementTagNameMap {
    "netsi-table": NetsiTable;
  }

  interface HTMLElementEventMap {
    "netsi-table-change": CustomEvent<NetsiTableChangeDetail>;
  }
}
