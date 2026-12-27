import { useState } from "react";
import { useOutletContext, Link } from "react-router-dom";
import { Loader2, RefreshCw, ChevronDown } from "lucide-react";
import { getEngineComparison } from "../../api/client";
import SectionHeader from "../ui/SectionHeader";
import Button from "../ui/Button";

function TrackRow({ track, isOverlap, showScore = false }) {
  return (
    <div
      className={`flex items-center gap-2.5 p-2 rounded-md border transition-colors ${
        isOverlap ? "border-border-strong bg-surface-hover/50" : "border-border bg-surface"
      }`}
    >
      {track.image_url && !track.image_url.includes("2a96cbd8b46e442fc41c2b86b821562f") ? (
        <img src={track.image_url} alt="" className="w-8 h-8 rounded object-cover shrink-0" />
      ) : (
        <div className="w-8 h-8 rounded bg-surface-sunken border border-border shrink-0" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-text truncate m-0">{track.name}</p>
        <p className="text-[11px] text-text-dim truncate m-0">{track.artist}</p>
      </div>
      {showScore && track.score !== undefined && (
        <span className="font-mono text-xs text-text-dim tabular-nums shrink-0">
          {Math.round(track.score * 100)}%
        </span>
      )}
      {isOverlap && (
        <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" title="Both engines picked this" />
      )}
    </div>
  );
}

export default function EngineCompareView() {
  const { user, onOpenAuth } = useOutletContext?.() || {};
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [ran, setRan] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  async function runComparison() {
    setLoading(true);
    setError(null);
    setRan(true);
    try {
      const result = await getEngineComparison();
      setData(result);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const overlapSet = new Set(
    (data?.overlap || []).map((t) => `${t.name.toLowerCase()}::${t.artist.toLowerCase()}`)
  );
  const isOverlap = (track) =>
    overlapSet.has(`${track.name.toLowerCase()}::${track.artist.toLowerCase()}`);

  return (
    <div className="rounded-lg border border-border bg-surface-raised p-4 sm:p-5 space-y-4">
      <SectionHeader
        size="sm"
        title="NOX vs Last.fm"
        description="Compare tag-based and listener-based recommendations"
        action={
          <Button size="sm" variant={ran ? "secondary" : "primary"} onClick={runComparison} disabled={loading}>
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span>{ran ? "Re-run" : "Compare"}</span>
          </Button>
        }
      />

      {!ran ? (
        <div className="py-10 text-center space-y-1">
          <p className="text-sm text-text m-0">Not run yet</p>
          <p className="text-xs text-text-dim m-0">
            See where NOX's tag model overlaps with Last.fm's collaborative picks.
          </p>
        </div>
      ) : loading ? (
        <div className="py-10 flex flex-col items-center gap-2 text-text-dim">
          <Loader2 className="w-5 h-5 animate-spin" />
          <p className="text-xs m-0">Comparing recommendations...</p>
        </div>
      ) : error ? (
        <div className="py-6 text-center space-y-3">
          {!user || !user.id || user.id === "guest" ? (
            <>
              <p className="text-sm text-text-dim m-0">Sign in to run the comparison.</p>
              <Button size="sm" variant="primary" onClick={onOpenAuth}>Sign in</Button>
            </>
          ) : error.toLowerCase().includes("last.fm") || error.includes("404") ? (
            <>
              <p className="text-sm text-text-dim m-0">Connect Last.fm to run the comparison.</p>
              <Link to="/profile?tab=settings">
                <Button size="sm" variant="primary">Connect Last.fm</Button>
              </Link>
            </>
          ) : (
            <>
              <p className="text-sm text-danger m-0">{error}</p>
              <Button size="sm" variant="secondary" onClick={runComparison}>Retry</Button>
            </>
          )}
        </div>
      ) : data ? (
        <div className="space-y-4">
          {/* Headline stats */}
          <div className="grid grid-cols-3 gap-4 py-4 px-3 rounded-lg bg-surface border border-border text-center">
            <div>
              <div className="font-mono text-xl font-semibold text-text tabular-nums">
                {data.nox_recs?.length || 0}
              </div>
              <div className="text-xs text-text-dim mt-0.5">NOX picks</div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold text-accent tabular-nums">
                {data.overlap_pct || 0}%
              </div>
              <div className="text-xs text-text-dim mt-0.5">Overlap</div>
            </div>
            <div>
              <div className="font-mono text-xl font-semibold text-text tabular-nums">
                {data.lastfm_recs?.length || 0}
              </div>
              <div className="text-xs text-text-dim mt-0.5">Last.fm picks</div>
            </div>
          </div>

          {/* Progressive disclosure for track lists */}
          <button
            type="button"
            onClick={() => setShowDetails((s) => !s)}
            className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text transition-colors cursor-pointer"
          >
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showDetails ? "rotate-180" : ""}`} />
            <span>{showDetails ? "Hide track breakdown" : "Show track breakdown"}</span>
          </button>

          {showDetails && (
            <div className="space-y-4 pt-2 border-t border-border">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-text-muted">NOX (tag similarity)</div>
                  <div className="space-y-1.5">
                    {(data.nox_recs || []).map((track) => (
                      <TrackRow
                        key={`${track.name}-${track.artist}`}
                        track={track}
                        isOverlap={isOverlap(track)}
                        showScore
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-text-muted">Last.fm (collaborative)</div>
                  <div className="space-y-1.5">
                    {(data.lastfm_recs || []).map((track) => (
                      <TrackRow
                        key={`${track.name}-${track.artist}`}
                        track={track}
                        isOverlap={isOverlap(track)}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <p className="text-xs text-text-dim m-0 pt-3 border-t border-border leading-relaxed">
                {data.overlap_pct >= 50
                  ? `Strong agreement (${data.overlap_pct}%). Your listening aligns closely with tag predictions.`
                  : data.overlap_pct >= 20
                  ? `Moderate divergence (${data.overlap_pct}%). NOX surfaces different tracks than Last.fm's listener model.`
                  : `High divergence (${data.overlap_pct}%). Your taste spans genres that tag similarity reads differently from crowd behaviour.`}
              </p>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
