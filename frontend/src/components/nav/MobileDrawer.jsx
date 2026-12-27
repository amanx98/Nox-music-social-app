import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { X, MessageSquare, LayoutGrid, Radio, LogOut, User } from "lucide-react";
import Avatar from "../Avatar";
import { cn } from "../../lib/cn";

export default function MobileDrawer({ isOpen, onClose, user, onLogout, triggerRef }) {
  const location = useLocation();
  const drawerRef = useRef(null);
  const [dragOffset, setDragOffset] = useState(0);
  const touchStartX = useRef(0);
  const touchCurrentX = useRef(0);
  const touchStartTime = useRef(0);
  const prevPathRef = useRef(location.pathname);

  useEffect(() => {
    if (prevPathRef.current !== location.pathname) {
      prevPathRef.current = location.pathname;
      if (isOpen) onClose();
    }
  }, [location.pathname, isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement;
    const drawerElement = drawerRef.current;

    const getFocusables = () => {
      if (!drawerElement) return [];
      return drawerElement.querySelectorAll(
        'a[href], button:not([disabled]), textarea:not([disabled]), input[type="text"]:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
    };

    const focusables = getFocusables();
    if (focusables.length > 0) focusables[0].focus();

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const triggerEl = triggerRef?.current;
    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
      if (triggerEl) triggerEl.focus();
      else if (previouslyFocused?.focus) previouslyFocused.focus();
    };
  }, [isOpen, onClose, triggerRef]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchCurrentX.current = e.touches[0].clientX;
    touchStartTime.current = Date.now();
  };

  const handleTouchMove = (e) => {
    touchCurrentX.current = e.touches[0].clientX;
    const diff = touchCurrentX.current - touchStartX.current;
    if (diff < 0) setDragOffset(diff);
  };

  const handleTouchEnd = () => {
    const distance = touchCurrentX.current - touchStartX.current;
    const duration = Date.now() - touchStartTime.current;
    const velocity = Math.abs(distance) / (duration || 1);
    if (distance < -80 || (distance < -30 && velocity > 0.35)) onClose();
    setDragOffset(0);
  };

  if (!isOpen && dragOffset === 0) return null;

  return (
    <div className="fixed inset-0 z-[300]" aria-hidden={!isOpen}>
      <div
        className={cn(
          "fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-200",
          isOpen ? "opacity-100" : "opacity-0"
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <nav
        ref={drawerRef}
        id="mobile-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ transform: dragOffset ? `translateX(${dragOffset}px)` : undefined }}
        className={cn(
          "fixed top-0 bottom-0 left-0 z-[310] w-[272px] max-w-[85vw] bg-surface-raised border-r border-border p-4 flex flex-col justify-between shadow-4 transition-transform ease-out",
          isOpen ? "translate-x-0 duration-300" : "-translate-x-full duration-250"
        )}
      >
        <div>
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-border">
            <Link to="/" onClick={onClose} className="rounded-sm">
              <span className="font-heading font-bold text-xl tracking-tighter text-text">
                NOX<span className="text-accent">.</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="w-8 h-8 flex items-center justify-center rounded-md text-text-muted hover:text-text hover:bg-surface-hover transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col gap-0.5">
            <DrawerLink to="/" label="Feed" icon={MessageSquare} active={location.pathname === "/"} onClick={onClose} />
            <DrawerLink to="/topsters" label="Topsters" icon={LayoutGrid} active={location.pathname.startsWith("/topsters")} onClick={onClose} />
            <DrawerLink to="/discover" label="Discover" icon={Radio} active={location.pathname.startsWith("/discover")} onClick={onClose} />
            <DrawerLink to="/profile" label="Profile" icon={User} active={location.pathname === "/profile"} onClick={onClose} />
          </div>
        </div>

        {user && (
          <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
            <Link to="/profile" onClick={onClose} className="flex items-center gap-2.5 min-w-0 hover:opacity-85 transition-opacity">
              <Avatar username={user.username} src={user.avatar_url} size={32} />
              <div className="min-w-0">
                <div className="text-sm font-medium text-text truncate">{user.username}</div>
                <div className="text-xs text-text-dim truncate">@{user.username.toLowerCase()}</div>
              </div>
            </Link>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="w-8 h-8 flex items-center justify-center rounded-md text-text-muted hover:text-danger hover:bg-danger-muted transition-colors cursor-pointer"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </nav>
    </div>
  );
}

function DrawerLink({ to, label, icon: Icon, active, onClick }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "h-10 px-3 flex items-center gap-3 rounded-md text-sm transition-colors",
        active
          ? "bg-surface-hover text-text font-medium"
          : "text-text-muted hover:text-text hover:bg-surface-hover/60"
      )}
    >
      <Icon className="w-4 h-4 stroke-[1.75] shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  );
}
