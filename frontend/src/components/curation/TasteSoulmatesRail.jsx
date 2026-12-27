import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Send } from "lucide-react";
import { getTasteSoulmates } from "../../api/client";
import Avatar from "../Avatar";
import SectionHeader from "../ui/SectionHeader";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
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
    <section className="space-y-3">
      <SectionHeader size="sm" title="Taste matches" className="pb-2 border-b border-border" />

      {loading ? (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="w-60 h-32 rounded-lg bg-surface-raised border border-border p-4 animate-pulse shrink-0"
            />
          ))}
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
          {soulmates.map((sm) => {
            const matchScore = sm.match_percentage || 0;
            return (
              <div
                key={sm.user_id}
                className="w-64 shrink-0 snap-start rounded-lg bg-surface-raised border border-border p-4 flex flex-col justify-between gap-3 hover:border-border-strong transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/profile/${sm.username}`}
                      className="flex items-center gap-2.5 min-w-0 group"
                    >
                      <Avatar username={sm.username} src={sm.avatar_url} size={32} />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-text truncate group-hover:underline">
                          @{sm.username}
                        </div>
                        <div className="text-xs text-text-dim truncate">
                          {sm.shared_vibe || "Listener"}
                        </div>
                      </div>
                    </Link>

                    <Badge variant={matchScore >= 70 ? "accent" : "default"} className="font-mono tabular-nums shrink-0">
                      {matchScore}%
                    </Badge>
                  </div>

                  {sm.shared_tags?.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {sm.shared_tags.slice(0, 3).map((t) => (
                        <span
                          key={t}
                          className="text-[11px] px-1.5 py-0.5 rounded bg-surface border border-border text-text-dim truncate max-w-[100px]"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-border">
                  <Button size="sm" variant="secondary" onClick={() => setSelectedSoulmate(sm.username)}>
                    Compare
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setDropTarget({ id: sm.user_id, username: sm.username, avatar_url: sm.avatar_url })
                    }
                  >
                    <Send className="w-3 h-3" />
                    <span>Drop</span>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedSoulmate && (
        <TasteComparisonModal
          isOpen={Boolean(selectedSoulmate)}
          onClose={() => setSelectedSoulmate(null)}
          targetUsername={selectedSoulmate}
          currentUser={currentUser}
        />
      )}

      {dropTarget && (
        <TrackDropModal
          isOpen={Boolean(dropTarget)}
          onClose={() => setDropTarget(null)}
          targetUser={dropTarget}
        />
      )}
    </section>
  );
}
