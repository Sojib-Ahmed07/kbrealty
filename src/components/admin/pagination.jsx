// src/components/admin/pagination.jsx
// Page links with the old vendor/pagination/bootstrap-4.blade.php markup (‹ 1 2 3 … ›), Laravel's window rule.
import Link from "next/link";

function pages(cur, last) {
  if (last <= 13) return Array.from({ length: last }, (_, i) => i + 1);
  const win = 3;
  if (cur <= win * 2 + 1) return [...Array.from({ length: win * 2 + 3 }, (_, i) => i + 1), "...", last - 1, last];
  if (cur >= last - win * 2) return [1, 2, "...", ...Array.from({ length: win * 2 + 3 }, (_, i) => last - win * 2 - 2 + i)];
  return [1, 2, "...", ...Array.from({ length: win * 2 + 1 }, (_, i) => cur - win + i), "...", last - 1, last];
}

export default function Pagination({ page, total, perPage, base }) {
  const last = Math.ceil(total / perPage);
  if (last <= 1) return null;
  const href = (p) => (p === 1 ? base : `${base}?page=${p}`);
  return (
    <nav>
      <ul className="pagination">
        {page === 1 ? (
          <li className="page-item disabled" aria-disabled="true" aria-label="« Previous">
            <span className="page-link" aria-hidden="true">
              &lsaquo;
            </span>
          </li>
        ) : (
          <li className="page-item">
            <Link className="page-link" href={href(page - 1)} rel="prev" aria-label="« Previous">
              &lsaquo;
            </Link>
          </li>
        )}
        {pages(page, last).map((p, i) =>
          p === "..." ? (
            <li key={`d${i}`} className="page-item disabled" aria-disabled="true">
              <span className="page-link">...</span>
            </li>
          ) : p === page ? (
            <li key={p} className="page-item active" aria-current="page">
              <span className="page-link">{p}</span>
            </li>
          ) : (
            <li key={p} className="page-item">
              <Link className="page-link" href={href(p)}>
                {p}
              </Link>
            </li>
          ),
        )}
        {page < last ? (
          <li className="page-item">
            <Link className="page-link" href={href(page + 1)} rel="next" aria-label="Next »">
              &rsaquo;
            </Link>
          </li>
        ) : (
          <li className="page-item disabled" aria-disabled="true" aria-label="Next »">
            <span className="page-link" aria-hidden="true">
              &rsaquo;
            </span>
          </li>
        )}
      </ul>
    </nav>
  );
}
