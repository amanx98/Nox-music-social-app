import { useEffect, useState } from "react";
import { useOutletContext, Link } from "react-router-dom";
import { RefreshCw, ChevronDown } from "lucide-react";
import { getTasteVector } from "../../api/client";
import SectionHeader from "../ui/SectionHeader";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

function TagBar({ tag, score, maxScore, isTop }) {
  const pct = Math.round((score / maxScore) * 100);
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-text-muted truncate shrink-0 w-24">{tag}</span>
      <div className="flex-1 h-1.5 bg-surface-sunken rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${
            isTop ? "bg-accent" : "bg-text-dim/60"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="font-mono text-xs text-text-dim tabular-nums shrink-0 w-8 text-right">
        {pct}%
      </span>
    </div>
  );
}

export default function TasteVectorCard({ compact = false }) {
  const { user, onOpenAuth } = useOutletContext?.() || {};
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [expanded, setExpanded] = useState(false);

  async function load(refresh = false) {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const result = await getTasteVector(refresh);
      setData(result);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="rounded-lg border border-border bg-surface-raised p-4 space-y-3">
        <SectionHeader size="sm" title="Taste ID" />
        <div className="space-y-2.5 animate-pulse">
          {[80, 65, 50, 40, 30].map((w, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-2.5 bg-surface-hover rounded w-24" />
              <div className="flex-1 h-1.5 bg-surface-hover rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    const isGuest = !user || !user.id || user.id === "guest";
    const isUnlinked = error?.toLowerCase()?.includes("last.fm") || error?.includes("404");

    return (
      <div className="rounded-lg border border-border bg-surface-raised p-4 space-y-3">
        <SectionHeader size="sm" title="Taste ID" />
        {isGuest ? (
          <div className="space-y-3">
            <p className="text-sm text-text-dim m-0">Sign in to build your taste profile.</p>
            <Button size="sm" variant="primary" onClick={onOpenAuth}>Sign in</Button>
          </div>
        ) : isUnlinked ? (
          <div className="space-y-3">
            <p className="text-sm text-text-dim m-0">Connect Last.fm to calculate your taste profile.</p>
            <Link to="/profile?tab=settings">
              <Button size="sm" variant="primary">Connect Last.fm</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-text-dim m-0">{error}</p>
            <Button size="sm" variant="secondary" onClick={() => load(true)}>
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (!data) return null;

  const topTags = data.top_tags || [];
  const topGenres = data.top_genres || [];
  const maxScore = topTags.length > 0 ? topTags[0].score : 1;
  const displayTags = expanded ? topTags : topTags.slice(0, compact ? 5 : 8);

  return (
    <div className="rounded-lg border border-border bg-surface-raised p-4 space-y-4">
      <SectionHeader
        size="sm"
        title="Taste ID"
        description={data.dimension_count ? `${data.dimension_count} tags` : undefined}
        action={
          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing}
            className="p-1.5 rounded-md text-text-dim hover:text-text hover:bg-surface-hover transition-colors cursor-pointer disabled:opacity-40"
            title="Rebuild taste profile"
            aria-label="Refresh taste profile"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        }
      />

      {topGenres.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {topGenres.map((g) => (
            <Badge key={g}>{g}</Badge>
          ))}
        </div>
      )}

      <div className="space-y-2">
        {displayTags.map((item, i) => (
          <TagBar key={item.tag} tag={item.tag} score={item.score} maxScore={maxScore} isTop={i === 0} />
        ))}
      </div>

      {topTags.length > (compact ? 5 : 8) && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="inline-flex items-center gap-1 text-xs text-text-dim hover:text-text transition-colors cursor-pointer"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
          <span>{expanded ? "Show less" : `Show all ${topTags.length}`}</span>
        </button>
      )}

      {data.updated_at && (
        <p className="text-xs text-text-dim m-0 pt-3 border-t border-border">
          From @{data.lastfm_username} · {new Date(data.updated_at).toLocaleDateString()}
        </p>
      )}
    </div>
  );
}
