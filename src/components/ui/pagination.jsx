// src/components/ui/pagination.jsx
// Page numbers like the old vendor/pagination/custom.blade.php: all pages when ≤ 5, otherwise
// 1 … (current-1, current, current+1) … last. Keeps the other query parameters (filters) in every link.
import Link from "next/link";

const PREV = "M10.8284 12.0007L15.7782 16.9504L14.364 18.3646L8 12.0007L14.364 5.63672L15.7782 7.05093L10.8284 12.0007Z";
const NEXT = "M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z";

const Arrow = ({ d }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** @param {{ page: number, lastPage: number, basePath: string, params?: Record<string, string|undefined> }} props */
export default function Pagination({ page, lastPage, basePath, params = {} }) {
  if (lastPage <= 1) return null;
  const url = (n) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && k !== "page") sp.set(k, v);
    if (n > 1) sp.set("page", String(n));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  let pages;
  if (lastPage <= 5) pages = Array.from({ length: lastPage }, (_, i) => i + 1);
  else {
    let start, end;
    if (page <= 3) [start, end] = [2, 4];
    else if (page >= lastPage - 2) [start, end] = [lastPage - 3, lastPage - 1];
    else [start, end] = [page - 1, page + 1];
    pages = [1, ...(start > 2 ? ["…a"] : []), ...Array.from({ length: end - start + 1 }, (_, i) => start + i), ...(end < lastPage - 1 ? ["…b"] : []), lastPage];
  }

  return (
    <div className="pagination-area">
      <nav aria-label="Page navigation">
        <ul className="pagination">
          <li className={`page-item${page <= 1 ? " disabled" : ""}`}>
            {page <= 1 ? (
              <span className="page-link" aria-hidden="true">
                <Arrow d={PREV} />
              </span>
            ) : (
              <Link className="page-link" href={url(page - 1)} aria-label="Previous page" rel="prev">
                <Arrow d={PREV} />
              </Link>
            )}
          </li>
          {pages.map((n) =>
            typeof n === "string" ? (
              <li className="page-item disabled" key={n}>
                <span className="page-link">...</span>
              </li>
            ) : (
              <li className={`page-item${n === page ? " active" : ""}`} key={n}>
                <Link className="page-link" href={url(n)} aria-current={n === page ? "page" : undefined} aria-label={`Page ${n}`}>
                  {n}
                </Link>
              </li>
            ),
          )}
          <li className={`page-item${page >= lastPage ? " disabled" : ""}`}>
            {page >= lastPage ? (
              <span className="page-link" aria-hidden="true">
                <Arrow d={NEXT} />
              </span>
            ) : (
              <Link className="page-link" href={url(page + 1)} aria-label="Next page" rel="next">
                <Arrow d={NEXT} />
              </Link>
            )}
          </li>
        </ul>
      </nav>
    </div>
  );
}
