import { useMemo, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  widthClass?: string;
  sortValue?: (row: T) => string | number | null | undefined;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  rows: T[];
  columns: TableColumn<T>[];
  getRowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  defaultPageSize?: number;
  emptyMessage?: string;
  onResetFilters?: () => void;
}

export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  onRowClick,
  defaultPageSize = 25,
  emptyMessage = 'No records match your filters.',
  onResetFilters,
}: DataTableProps<T>) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const sortedRows = useMemo(() => {
    if (!sortCol) return rows;
    const col = columns.find((c) => c.key === sortCol);
    if (!col?.sortValue) return rows;
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = col.sortValue!(a);
      const bv = col.sortValue!(b);
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      let cmp = 0;
      if (typeof av === 'number' && typeof bv === 'number') {
        cmp = av - bv;
      } else {
        cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [rows, columns, sortCol, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageRows = sortedRows.slice(startIdx, startIdx + pageSize);

  const toggleSort = (col: TableColumn<T>) => {
    if (!col.sortValue) return;
    if (sortCol === col.key) {
      if (sortDir === 'asc') setSortDir('desc');
      else {
        setSortCol(null);
        setSortDir('asc');
      }
    } else {
      setSortCol(col.key);
      setSortDir('asc');
    }
    setPage(1);
  };

  if (rows.length === 0) {
    return (
      <div className="sheet px-6 py-12 text-center">
        <p className="text-sm text-[#475569]">{emptyMessage}</p>
        {onResetFilters ? (
          <button type="button" onClick={onResetFilters} className="btn btn-primary mt-3">
            Reset filters
          </button>
        ) : null}
      </div>
    );
  }

  // Build compact page number list (e.g. 1 ... 4 5 6 ... 29)
  const pageNumbers: Array<number | 'ellipsis'> = [];
  for (let p = 1; p <= totalPages; p += 1) {
    if (p === 1 || p === totalPages || Math.abs(p - safePage) <= 1) {
      pageNumbers.push(p);
    } else if (pageNumbers[pageNumbers.length - 1] !== 'ellipsis') {
      pageNumbers.push('ellipsis');
    }
  }

  return (
    <div className="sheet overflow-hidden">
      <div className="max-h-[960px] overflow-auto">
        <table className="w-full border-collapse text-left text-[12.5px]">
          <thead className="sticky top-0 z-10 bg-[#f1f4f9] text-[11.5px] font-semibold text-[#334155]">
            <tr>
              <th className="w-11 border-r border-b border-[#dde3ec] px-3 py-2.5 text-center text-[#64748b]">
                #
              </th>
              {columns.map((col, idx) => {
                const isSorted = sortCol === col.key;
                const alignClass =
                  col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                    ? 'text-center'
                    : 'text-left';
                const justifyClass =
                  col.align === 'right'
                    ? 'justify-end'
                    : col.align === 'center'
                    ? 'justify-center'
                    : 'justify-start';
                return (
                  <th
                    key={col.key}
                    className={`whitespace-nowrap border-b border-[#dde3ec] px-3.5 py-2.5 ${
                      idx < columns.length - 1 ? 'border-r border-[#dde3ec]' : ''
                    } ${alignClass} ${col.widthClass ?? ''}`}
                  >
                    {col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col)}
                        className={`inline-flex cursor-pointer items-center gap-1 hover:text-[#0f172a] ${justifyClass}`}
                      >
                        <span>{col.header}</span>
                        {isSorted ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="h-3 w-3 text-[#1d4ed8]" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-[#1d4ed8]" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 text-[#94a3b8]" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {pageRows.map((row, rIdx) => (
              <tr
                key={getRowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`border-b border-[#e8ecf2] last:border-b-0 odd:bg-white even:bg-[#fafbfd] ${
                  onRowClick ? 'cursor-pointer hover:bg-[#eff6ff]/70' : ''
                }`}
              >
                <td className="tabular-nums border-r border-[#eef1f5] px-2 py-2.5 text-center text-[11px] text-[#94a3b8]">
                  {startIdx + rIdx + 1}
                </td>
                {columns.map((col, cIdx) => {
                  const alignClass =
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                      ? 'text-center'
                      : 'text-left';
                  return (
                    <td
                      key={col.key}
                      className={`px-3.5 py-2.5 align-middle ${
                        cIdx < columns.length - 1 ? 'border-r border-[#eef1f5]' : ''
                      } ${alignClass}`}
                    >
                      {col.render(row)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Proper spreadsheet pagination footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dde3ec] bg-[#f8f9fb] px-4 py-2.5 text-xs text-[#475569]">
        <div className="flex items-center gap-3">
          <span className="tabular-nums font-medium">
            {startIdx + 1}–{Math.min(startIdx + pageSize, sortedRows.length)} of{' '}
            {sortedRows.length.toLocaleString()}
          </span>
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#e2e8f0] bg-white p-0.5">
            {[25, 50, 100].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => {
                  setPageSize(size);
                  setPage(1);
                }}
                className={`tabular-nums cursor-pointer rounded-[5px] px-2 py-0.5 font-semibold transition-colors ${
                  pageSize === size
                    ? 'bg-[#1d4ed8] text-white'
                    : 'text-[#64748b] hover:text-[#0f172a]'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
          <span className="hidden text-[#64748b] sm:inline">per page</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="btn btn-sm !h-7 !px-2 disabled:cursor-not-allowed disabled:opacity-45"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          {pageNumbers.map((num, idx) =>
            num === 'ellipsis' ? (
              <span key={`e-${idx}`} className="px-1 text-[#94a3b8]">
                …
              </span>
            ) : (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`tabular-nums h-7 min-w-7 cursor-pointer rounded-[7px] px-2 text-xs font-semibold transition-colors ${
                  num === safePage
                    ? 'bg-[#1d4ed8] text-white'
                    : 'border border-transparent text-[#475569] hover:border-[#cbd5e1] hover:bg-white'
                }`}
              >
                {num}
              </button>
            )
          )}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="btn btn-sm !h-7 !px-2 disabled:cursor-not-allowed disabled:opacity-45"
            aria-label="Next page"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
