import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getQuilts, getTopAlbums, resolveImageUrl } from "../../api/client";
import SectionHeader from "../ui/SectionHeader";
import { cn } from "../../lib/cn";

const PERIOD_NAMES = {
  overall: "All time",
  "7day": "Last 7 days",
  "1month": "Last month",
  "3month": "Last 3 months",
  "6month": "Last 6 months",
  "12month": "Past year",
};

export default function TopsterSpotlight({ user }) {
  const [mode, setMode] = useState(() => {
    try {
      return localStorage.getItem("nox_topster_spotlight_mode") || "all_time";
    } catch {
      return "all_time";
    }
  });

  const [quilts, setQuilts] = useState([]);
  const [fallbackAlbums, setFallbackAlbums] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    function handleModeSync(e) {
      const nextMode = e.detail || (e.key === "nox_topster_spotlight_mode" ? e.newValue : null);
      if (nextMode && (nextMode === "all_time" || nextMode === "latest")) {
        setMode(nextMode);
      }
    }
    window.addEventListener("nox-spotlight-mode-change", handleModeSync);
    window.addEventListener("storage", handleModeSync);
    return () => {
      window.removeEventListener("nox-spotlight-mode-change", handleModeSync);
      window.removeEventListener("storage", handleModeSync);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    getQuilts()
      .then((data) => {
        if (isMounted && Array.isArray(data)) setQuilts(data);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (quilts.length > 0) return;
    let isMounted = true;
    const albumPeriod = mode === "latest" ? "7day" : "overall";
    getTopAlbums(albumPeriod, user?.username)
      .then((data) => {
        if (isMounted && Array.isArray(data) && data.length > 0) setFallbackAlbums(data);
      })
      .catch(() => {
        if (isMounted) setFallbackAlbums([]);
      });
    return () => {
      isMounted = false;
    };
  }, [quilts.length, mode, user?.username]);

  function handleModeChange(newMode) {
    if (newMode === mode) return;
    setMode(newMode);
    try {
      localStorage.setItem("nox_topster_spotlight_mode", newMode);
    } catch {}
    window.dispatchEvent(new CustomEvent("nox-spotlight-mode-change", { detail: newMode }));
  }

  const sortedQuilts = [...quilts].sort((a, b) => {
    const dateDiff = new Date(b.created_at || 0) - new Date(a.created_at || 0);
    if (dateDiff !== 0) return dateDiff;
    return (b.id || 0) - (a.id || 0);
  });

  const displayedQuilt =
    mode === "latest"
      ? sortedQuilts[0] || null
      : sortedQuilts.find((q) => q.period === "overall") || sortedQuilts[sortedQuilts.length - 1] || null;

  const fallbackAlbum = fallbackAlbums[0];
  const imageSrc =
    displayedQuilt?.image_url || fallbackAlbum?.image_url || "/assets/editorial/topster-nine.svg";

  const periodLabel = displayedQuilt
    ? PERIOD_NAMES[displayedQuilt.period] || displayedQuilt.period
    : mode === "latest"
    ? "Last 7 days"
    : "All time";

  const title = displayedQuilt
    ? `${displayedQuilt.quilt_type} quilt`
    : fallbackAlbum
    ? `${fallbackAlbum.name} — ${fallbackAlbum.artist}`
    : "Your top albums";

  return (
    <aside aria-label="Topster spotlight" className="space-y-3 text-left">
      <SectionHeader
        size="sm"
        title="Topster"
        className="pb-2 border-b border-border"
        action={
          <div role="tablist" aria-label="Topster period" className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-surface-raised border border-border">
            {[
              { id: "all_time", label: "All time" },
              { id: "latest", label: "Latest" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={mode === item.id}
                onClick={() => handleModeChange(item.id)}
                className={cn(
                  "px-2 py-0.5 rounded text-xs transition-colors cursor-pointer",
                  mode === item.id
                    ? "bg-surface-hover text-text font-medium"
                    : "text-text-dim hover:text-text-muted"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        }
      />

      <Link
        to="/topsters"
        className="block relative aspect-square rounded-lg overflow-hidden border border-border bg-surface-sunken group"
      >
        {loading ? (
          <div className="w-full h-full bg-surface-raised animate-pulse" />
        ) : (
          <img
            src={resolveImageUrl(imageSrc)}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
            onError={(e) => {
              e.currentTarget.src = "/assets/editorial/topster-nine.svg";
            }}
          />
        )}
      </Link>

      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-text-muted truncate capitalize">
          {title} <span className="text-text-dim">· {periodLabel}</span>
        </span>
        <Link
          to="/topsters"
          className="inline-flex items-center gap-1 text-text-dim hover:text-text transition-colors shrink-0"
        >
          <span>View all</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </aside>
  );
}
