import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Zap, Sparkles, Send, Users, ChevronRight, Loader2 } from "lucide-react";
import { getTasteSoulmates } from "../../api/client";
import Avatar from "../Avatar";
import TasteComparisonModal from "./TasteComparisonModal";
import TrackDropModal from "./TrackDropModal";

export default function TasteSoulmatesRail({ currentUser }) {
  const [soulmates, setSoulmates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSoulmate, setSelectedSoulmate] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getTasteSoulmates(8)
      .then((data) => {
        if (active) setSoulmates(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setSoulmates([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (!loading && soulmates.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-accent animate-pulse" />
          <h2 className="text-xs font-mono font-bold tracking-wider uppercase text-text">
            Taste Soulmates
          </h2>
          <span className="text-[10px] font-mono text-text-dim px-2 py-0.5 rounded-full bg-surface-raised border border-border">
            Matching Sonic DNA
          </span>
        </div>
        <span className="text-xs font-mono text-text-dim flex items-center gap-1">
          Scroll to explore <ChevronRight className="w-3.5 h-3.5 text-accent" />
        </span>
      </div>

      {loading ? (
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="w-56 h-36 rounded-xl bg-surface border border-border p-4 animate-pulse flex flex-col justify-between shrink-0"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-surface-raised" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3 bg-surface-raised rounded w-20" />
                  <div className="h-2 bg-surface-raised rounded w-14" />
                </div>
              </div>
              <div className="h-6 bg-surface-raised rounded w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none snap-x">
          {soulmates.map((sm) => {
            const matchScore = sm.match_percentage || 0;
            return (
              <div
                key={sm.user_id}
                className="w-64 shrink-0 snap-start rounded-xl bg-surface-raised border border-border p-4 flex flex-col justify-between hover:border-accent/40 transition-all duration-200 group relative overflow-hidden"
              >
                {/* Glow backdrop on high match */}
                {matchScore >= 60 && (
                  <div className="absolute top-0 right-0 w-24 h-24 bg-accent/5 rounded-full blur-xl pointer-events-none" />
                )}

                <div>
                  {/* Top Bar: User info + Match badge */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <Link
                      to={`/profile/${sm.username}`}
                      className="flex items-center gap-2.5 min-w-0 group/link"
                    >
                      <Avatar
                        user={{ username: sm.username, avatar_url: sm.avatar_url }}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-text truncate group-hover/link:text-accent transition-colors font-mono">
                          @{sm.username}
                        </div>
                        <div className="text-[10px] text-text-dim truncate">
                          {sm.shared_vibe || "Tastemaker"}
                        </div>
                      </div>
                    </Link>

                    <span
                      className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 flex items-center gap-1 ${
                        matchScore >= 70
                          ? "bg-accent/15 text-accent border border-accent/30"
                          : matchScore >= 40
                          ? "bg-amber-400/10 text-amber-400 border border-amber-400/20"
                          : "bg-surface-sunken text-text-dim border border-border"
                      }`}
                    >
                      <Zap className="w-3 h-3 fill-current" />
                      {matchScore}%
                    </span>
                  </div>

                  {/* Shared Tag Pills */}
                  {sm.shared_tags && sm.shared_tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {sm.shared_tags.map((t) => (
                        <span
                          key={t}
                          className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-surface border border-border text-text-dim truncate max-w-[100px]"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bottom Actions */}
                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-border/60">
                  <button
                    onClick={() => setSelectedSoulmate(sm.username)}
                    className="px-2 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-border text-[11px] font-mono text-text flex items-center justify-center gap-1 transition-colors"
                  >
                    <Sparkles className="w-3 h-3 text-accent" />
                    Compare
                  </button>
                  <button
                    onClick={() => setDropTarget({ id: sm.user_id, username: sm.username, avatar_url: sm.avatar_url })}
                    className="px-2 py-1.5 rounded-lg bg-accent/10 hover:bg-accent/20 border border-accent/20 text-[11px] font-mono text-accent flex items-center justify-center gap-1 transition-colors"
                  >
                    <Send className="w-3 h-3" />
                    Drop Track
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Comparison Modal */}
      {selectedSoulmate && (
        <TasteComparisonModal
          isOpen={Boolean(selectedSoulmate)}
          onClose={() => setSelectedSoulmate(null)}
          targetUsername={selectedSoulmate}
          currentUser={currentUser}
        />
      )}

      {/* Track Drop Modal */}
      {dropTarget && (
        <TrackDropModal
          isOpen={Boolean(dropTarget)}
          onClose={() => setDropTarget(null)}
          targetUser={dropTarget}
        />
      )}
    </div>
  );
}
