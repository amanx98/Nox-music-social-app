import { useState, useEffect, useCallback } from "react";
import {
  Sparkles,
  Radio,
  Play,
  Pause,
  Send,
  RefreshCw,
  Sliders,
  Disc,
  Compass,
  Flame,
  Moon,
  Zap,
  Loader2,
} from "lucide-react";
import { getRecommendations, resolveImageUrl } from "../../api/client";
import { useAudio } from "../../context/AudioContext";
import { useToast } from "../Toast";
import TrackDropModal from "./TrackDropModal";

const DISCOVERY_MODES = [
  { id: "curated", label: "Curated Orbit", desc: "Balanced cosine matching" },
  { id: "deep_cuts", label: "Deep Cuts", desc: "Obscure & underground gems" },
  { id: "orbit", label: "Circle Orbit", desc: "Similar artists from your circle" },
];

const MOOD_FILTERS = [
  { id: null, label: "All Vibes" },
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
        addToast(err.message || "Failed to fetch discovery tracks", "error");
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
    <div className="rounded-xl border border-border bg-surface-raised p-5 space-y-4 shadow-2">
      {/* Deck Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Radio className="w-4 h-4 text-accent" />
            <span className="font-mono text-[10px] font-bold tracking-widest text-accent uppercase">
              NOX DISCOVERY DECK // REALTIME CURATION
            </span>
          </div>
          <h3 className="font-heading font-black text-lg text-text tracking-tight uppercase m-0">
            Algorithmic Transmissions
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {/* Mode Selector Tabs */}
          <div className="flex items-center p-0.5 rounded-lg bg-surface-sunken border border-border">
            {DISCOVERY_MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`px-2.5 py-1 text-[11px] font-mono rounded-md transition-all cursor-pointer ${
                  mode === m.id
                    ? "bg-accent text-surface font-semibold shadow-xs"
                    : "text-text-dim hover:text-text"
                }`}
                title={m.desc}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => loadRecs(true)}
            disabled={refreshing || loading}
            className="p-1.5 rounded-lg border border-border bg-surface text-text-dim hover:text-text hover:bg-surface-hover transition-colors"
            title="Refresh discovery deck"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-accent" : ""}`} />
          </button>
        </div>
      </div>

      {/* Mood Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {MOOD_FILTERS.map((f) => {
          const active = selectedMood === f.id;
          return (
            <button
              key={f.label}
              onClick={() => setSelectedMood(f.id)}
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? "bg-accent/15 border border-accent/40 text-accent font-semibold"
                  : "bg-surface border border-border text-text-dim hover:text-text hover:border-border-hover"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Track Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 py-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div
              key={n}
              className="h-24 rounded-lg bg-surface border border-border p-3 animate-pulse flex items-center gap-3"
            >
              <div className="w-14 h-14 rounded bg-surface-sunken shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="h-3 bg-surface-sunken rounded w-3/4" />
                <div className="h-2 bg-surface-sunken rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : tracks.length === 0 ? (
        <div className="py-12 text-center text-xs font-mono text-text-dim">
          No tracks currently found for this vibe. Try switching modes or clearing filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {tracks.map((track, idx) => {
            const isCurrent = currentTrack?.preview_url && currentTrack.preview_url === track.preview_url;
            const topTag = track.matching_tags?.[0] || track.top_tag || "sonic";

            return (
              <div
                key={`${track.name}-${idx}`}
                className="group relative rounded-lg bg-surface border border-border p-2.5 flex items-center gap-3 hover:border-accent/40 hover:bg-surface-hover transition-all"
              >
                {/* Album Artwork & Play overlay */}
                <div className="relative w-12 h-12 rounded-md overflow-hidden bg-surface-sunken border border-border shrink-0 shadow-sm">
                  {track.image_url ? (
                    <img
                      src={resolveImageUrl(track.image_url)}
                      alt=""
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Disc className="w-5 h-5 text-text-dim" />
                    </div>
                  )}

                  {track.preview_url && (
                    <button
                      onClick={() => {
                        if (isCurrent && isPlaying) togglePlay();
                        else {
                          playTrack({
                            name: track.name,
                            artist: track.artist,
                            preview_url: track.preview_url,
                            image_url: track.image_url,
                          });
                        }
                      }}
                      className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-accent transition-opacity backdrop-blur-xs"
                      aria-label="Play 30s preview"
                    >
                      {isCurrent && isPlaying ? (
                        <Pause className="w-5 h-5 fill-current" />
                      ) : (
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      )}
                    </button>
                  )}
                </div>

                {/* Track Details */}
                <div className="flex-1 min-w-0 pr-1">
                  <div className="text-xs font-medium text-text truncate group-hover:text-accent transition-colors">
                    {track.name}
                  </div>
                  <div className="text-[11px] text-text-dim truncate">{track.artist}</div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-[9px] font-mono uppercase bg-accent/10 text-accent px-1.5 py-0.2 rounded truncate max-w-[90px]">
                      #{topTag}
                    </span>
                    {track.score && (
                      <span className="text-[9px] font-mono text-text-dim">
                        {Math.round(track.score * 100)}%
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick Drop Action Button */}
                <button
                  type="button"
                  onClick={() => setDropTrackTarget(track)}
                  className="p-1.5 rounded-md text-text-dim hover:text-accent hover:bg-surface-raised transition-colors shrink-0"
                  title="Drop track to a friend"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Track Drop Modal */}
      {dropTrackTarget && (
        <TrackDropModal
          isOpen={Boolean(dropTrackTarget)}
          onClose={() => setDropTrackTarget(null)}
          initialTrack={dropTrackTarget}
          targetUser={currentUser}
        />
      )}
    </div>
  );
}
