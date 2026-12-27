import { useState, useEffect, useCallback } from "react";
import { Play, Pause, Send, RefreshCw, Disc } from "lucide-react";
import { getRecommendations, resolveImageUrl } from "../../api/client";
import { useAudio } from "../../context/AudioContext";
import { useToast } from "../Toast";
import SectionHeader from "../ui/SectionHeader";
import EmptyState from "../ui/EmptyState";
import TrackDropModal from "./TrackDropModal";

const DISCOVERY_MODES = [
  { id: "curated", label: "Curated", desc: "Balanced cosine matching" },
  { id: "deep_cuts", label: "Deep cuts", desc: "Underground gems" },
  { id: "orbit", label: "Circle", desc: "Artists from your circle" },
];

const MOOD_FILTERS = [
  { id: null, label: "All" },
  { id: "dreamy", label: "Dreamy" },
  { id: "melancholic", label: "Melancholic" },
  { id: "hypnotic", label: "Hypnotic" },
  { id: "chill", label: "Chill" },
  { id: "euphoric", label: "Euphoric" },
  { id: "dark", label: "Dark" },
];

export default function SocialDiscoveryDeck({ currentUser }) {
  const { addToast } = useToast();
  const { currentTrack, isPlaying, playTrack, togglePlay } = useAudio();

  const [mode, setMode] = useState("curated");
  const [selectedMood, setSelectedMood] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dropTrackTarget, setDropTrackTarget] = useState(null);

  const loadRecs = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const res = await getRecommendations(16, {
          mood: selectedMood,
          discoveryMode: mode,
          refresh: isRefresh,
        });
        setTracks(res.recommendations || []);
      } catch (err) {
        addToast(err.message || "Couldn't load recommendations", "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [mode, selectedMood, addToast]
  );

  useEffect(() => {
    loadRecs();
  }, [loadRecs]);

  return (
    <section className="space-y-4">
      <SectionHeader
        size="sm"
        title="Recommendations"
        className="pb-2 border-b border-border"
        action={
          <div className="flex items-center gap-2">
            <div className="flex items-center p-0.5 rounded-md bg-surface-raised border border-border">
              {DISCOVERY_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`px-2.5 py-1 text-xs rounded transition-colors cursor-pointer ${
                    mode === m.id
                      ? "bg-surface-hover text-text font-medium"
                      : "text-text-dim hover:text-text-muted"
                  }`}
                  title={m.desc}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => loadRecs(true)}
              disabled={refreshing || loading}
              className="p-1.5 rounded-md border border-border bg-surface-raised text-text-dim hover:text-text transition-colors cursor-pointer disabled:opacity-40"
              title="Refresh"
              aria-label="Refresh recommendations"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
        }
      />

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {MOOD_FILTERS.map((f) => {
          const active = selectedMood === f.id;
          return (
            <button
              key={f.label}
              type="button"
              onClick={() => setSelectedMood(f.id)}
              className={`px-2.5 py-1 rounded-full text-xs whitespace-nowrap transition-colors cursor-pointer border ${
                active
                  ? "bg-surface-hover border-border-strong text-text font-medium"
                  : "bg-transparent border-border text-text-dim hover:text-text-muted"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div
              key={n}
              className="h-16 rounded-lg bg-surface-raised border border-border p-2.5 animate-pulse flex items-center gap-3"
            >
              <div className="w-11 h-11 rounded-md bg-surface-hover shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="h-3 bg-surface-hover rounded w-3/4" />
                <div className="h-2.5 bg-surface-hover rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : tracks.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface">
          <EmptyState
            icon={Disc}
            title="No tracks for this mood"
            description="Try another mode or clear the mood filter."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {tracks.map((track, idx) => {
            const isCurrent = currentTrack?.preview_url && currentTrack.preview_url === track.preview_url;
            const topTag = track.matching_tags?.[0] || track.top_tag;

            return (
              <div
                key={`${track.name}-${idx}`}
                className="group rounded-lg bg-surface-raised border border-border p-2.5 flex items-center gap-3 hover:border-border-strong transition-colors"
              >
                <div className="relative w-11 h-11 rounded-md overflow-hidden bg-surface-sunken border border-border shrink-0">
                  {track.image_url ? (
                    <img
                      src={resolveImageUrl(track.image_url)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Disc className="w-4 h-4 text-text-dim" />
                    </div>
                  )}

                  {track.preview_url && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isCurrent && isPlaying) togglePlay();
                        else {
                          playTrack({
                            title: track.name,
                            artist: track.artist,
                            preview_url: track.preview_url,
                            artwork_url: track.image_url,
                          });
                        }
                      }}
                      className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity cursor-pointer"
                      aria-label={isCurrent && isPlaying ? "Pause preview" : "Play preview"}
                    >
                      {isCurrent && isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      )}
                    </button>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-text truncate">{track.name}</div>
                  <div className="text-xs text-text-dim truncate">{track.artist}</div>
                  {(topTag || track.score) && (
                    <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-text-dim">
                      {topTag && <span className="truncate max-w-[90px]">{topTag}</span>}
                      {topTag && track.score && <span aria-hidden="true">·</span>}
                      {track.score && <span className="font-mono tabular-nums">{Math.round(track.score * 100)}%</span>}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setDropTrackTarget(track)}
                  className="p-1.5 rounded-md text-text-dim hover:text-text hover:bg-surface-hover transition-colors shrink-0 cursor-pointer"
                  title="Drop track to a friend"
                  aria-label="Drop track"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {dropTrackTarget && (
        <TrackDropModal
          isOpen={Boolean(dropTrackTarget)}
          onClose={() => setDropTrackTarget(null)}
          initialTrack={dropTrackTarget}
          targetUser={currentUser}
        />
      )}
    </section>
  );
}
