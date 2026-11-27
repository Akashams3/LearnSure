import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  itemsPerPage?: number;
  itemName?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  itemsPerPage,
  itemName = "items",
}: PaginationProps) {
  if (totalPages <= 1 && (!totalItems || totalItems === 0)) return null;

  const startIdx = itemsPerPage ? (currentPage - 1) * itemsPerPage + 1 : 0;
  const endIdx = itemsPerPage && totalItems ? Math.min(currentPage * itemsPerPage, totalItems) : 0;

  // Generate page numbers array with ellipsis if many pages
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push("...");
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (currentPage < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 bg-white text-xs">
      {totalItems !== undefined && itemsPerPage !== undefined ? (
        <span className="text-slate-500 font-medium">
          Showing <strong className="text-slate-800 tabular-nums">{totalItems === 0 ? 0 : startIdx}</strong> to{" "}
          <strong className="text-slate-800 tabular-nums">{endIdx}</strong> of{" "}
          <strong className="text-slate-800 tabular-nums">{totalItems}</strong> {itemName}
        </span>
      ) : (
        <span className="text-slate-500 font-medium">
          Page <strong className="text-slate-800 tabular-nums">{currentPage}</strong> of{" "}
          <strong className="text-slate-800 tabular-nums">{totalPages}</strong>
        </span>
      )}

      {totalPages > 1 && (
        <div className="flex items-center gap-1 self-end sm:self-auto">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <div className="flex items-center gap-1">
            {getPageNumbers().map((p, idx) =>
              typeof p === "number" ? (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onPageChange(p)}
                  className={`min-w-[28px] h-7 px-2 rounded-lg font-semibold tabular-nums transition-colors cursor-pointer ${
                    currentPage === p
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {p}
                </button>
              ) : (
                <span key={idx} className="px-1 text-slate-400 select-none">
                  {p}
                </span>
              )
            )}
          </div>

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            aria-label="Next page"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
