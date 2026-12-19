import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Compute compact page number sequence with ellipsis markers for pagination controls.
 * @param {number} currentPage
 * @param {number} totalPages
 * @returns {Array<number|string>}
 */
function buildPageItems(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const items = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) {
    items.push('ellipsis-left');
  }
  for (let page = left; page <= right; page += 1) {
    items.push(page);
  }
  if (right < totalPages - 1) {
    items.push('ellipsis-right');
  }
  items.push(totalPages);

  return items;
}

export function scrollToListTop(targetEl) {
  if (typeof window === 'undefined') return;
  document.querySelectorAll('.table-scroll-wrapper').forEach((wrapper) => {
    wrapper.scrollLeft = 0;
  });
  if (!targetEl) {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    return;
  }
  const stickyHeader = document.querySelector('.sticky-page-navbar, .page-header');
  const stickyOffset = stickyHeader ? Math.ceil(stickyHeader.getBoundingClientRect().height) + 20 : 108;
  const targetY = Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY - stickyOffset);
  window.scrollTo({ top: targetY, left: 0, behavior: 'instant' });
}

/**
 * Reusable pagination bar for backend-paginated and local lists, showing item range and page navigation buttons.
 */
export const Pagination = ({
  currentPage = 1,
  totalItems = 0,
  pageSize = 20,
  onPageChange,
  itemLabel = 'students',
}) => {
  if (!totalItems || totalItems <= 0) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);
  const pageItems = buildPageItems(safePage, totalPages);

  const handleSelectPage = (page) => {
    if (!onPageChange || page < 1 || page > totalPages || page === safePage) {
      return;
    }
    onPageChange(page);
  };

  return (
    <nav
      aria-label="Pagination"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.5rem 0.85rem',
        marginTop: '0.75rem',
        padding: '0.5rem 0.85rem',
        borderRadius: '12px',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      <div
        style={{
          fontSize: '0.84rem',
          fontWeight: 500,
          color: 'var(--text-secondary)',
        }}
      >
        Showing{' '}
        <strong style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
          {startItem}–{endItem}
        </strong>{' '}
        of{' '}
        <strong style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
          {totalItems}
        </strong>{' '}
        {itemLabel}
        <span style={{ marginLeft: '0.45rem', opacity: 0.8 }}>
          (Page {safePage} of {totalPages})
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.35rem',
        }}
      >
        <button
          type="button"
          className="btn btn-outline"
          disabled={safePage <= 1}
          onClick={() => handleSelectPage(safePage - 1)}
          aria-label="Previous page"
          style={{
            padding: '0.38rem 0.72rem',
            fontSize: '0.82rem',
            borderRadius: '10px',
            opacity: safePage <= 1 ? 0.5 : 1,
            cursor: safePage <= 1 ? 'not-allowed' : 'pointer',
          }}
        >
          <ChevronLeft size={15} />
          <span>Prev</span>
        </button>

        {pageItems.map((item) => {
          if (typeof item === 'string') {
            return (
              <span
                key={item}
                aria-hidden="true"
                style={{
                  padding: '0 0.35rem',
                  color: 'var(--text-muted, var(--text-secondary))',
                  fontWeight: 600,
                  userSelect: 'none',
                }}
              >
                …
              </span>
            );
          }

          const isActive = item === safePage;
          return (
            <button
              key={item}
              type="button"
              onClick={() => handleSelectPage(item)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={`Page ${item}`}
              style={{
                minWidth: '34px',
                height: '34px',
                padding: '0 0.55rem',
                borderRadius: '10px',
                border: isActive
                  ? '1px solid var(--primary)'
                  : '1px solid var(--border-color)',
                background: isActive
                  ? 'linear-gradient(135deg, var(--primary) 0%, var(--primary-hover, var(--primary)) 100%)'
                  : 'var(--bg-glass, transparent)',
                color: isActive ? '#ffffff' : 'var(--text-primary)',
                fontWeight: isActive ? 700 : 600,
                fontSize: '0.83rem',
                cursor: isActive ? 'default' : 'pointer',
                boxShadow: isActive
                  ? '0 4px 12px rgba(var(--primary-rgb, 79, 70, 229), 0.25)'
                  : 'none',
                transition: 'all 0.16s ease',
              }}
            >
              {item}
            </button>
          );
        })}

        <button
          type="button"
          className="btn btn-outline"
          disabled={safePage >= totalPages}
          onClick={() => handleSelectPage(safePage + 1)}
          aria-label="Next page"
          style={{
            padding: '0.38rem 0.72rem',
            fontSize: '0.82rem',
            borderRadius: '10px',
            opacity: safePage >= totalPages ? 0.5 : 1,
            cursor: safePage >= totalPages ? 'not-allowed' : 'pointer',
          }}
        >
          <span>Next</span>
          <ChevronRight size={15} />
        </button>
      </div>
    </nav>
  );
};

