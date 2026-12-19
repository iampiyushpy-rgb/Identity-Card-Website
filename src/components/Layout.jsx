import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Menu } from 'lucide-react';

export const Layout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const location = useLocation();

  // Close mobile sidebar & reset scroll to top on route transition
  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.pathname]);

  // Close mobile drawer on Escape or when resizing to desktop
  useEffect(() => {
    if (!mobileOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    if (window.innerWidth <= 1024) {
      document.body.style.overflow = 'hidden';
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };

    const handleResize = () => {
      if (window.innerWidth > 1024) {
        setMobileOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [mobileOpen]);

  const toggleSidebar = () => setMobileOpen((prev) => !prev);
  const closeSidebar = () => setMobileOpen(false);
  const toggleSidebarExpand = () => setSidebarExpanded((prev) => !prev);

  return (
    <div className={`app-container ${sidebarExpanded ? 'sidebar-expanded' : 'sidebar-rail'}`}>
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={closeSidebar}
          aria-label="Close menu backdrop"
        />
      )}

      <Sidebar
        isOpen={mobileOpen}
        onClose={closeSidebar}
        expanded={sidebarExpanded}
        onToggleExpand={toggleSidebarExpand}
      />

      <div className="main-content">
        <button
          type="button"
          className="mobile-drawer-fab"
          onClick={toggleSidebar}
          title="Open Menu"
          aria-label="Open navigation menu"
          aria-expanded={mobileOpen}
        >
          <Menu size={20} />
        </button>
        <main className="page-wrapper">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

