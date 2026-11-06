import { useState, useEffect } from "react";
import {
  Zap,
  Sparkles,
  Play,
  Pause,
  Disc,
  X,
  Share2,
  Users,
  Compass,
  ArrowRight,
  Loader2,
  Send,
  Plus,
} from "lucide-react";
import { getTasteMatch, generateBlendMixtape, resolveImageUrl } from "../../api/client";
import { useAudio } from "../../context/AudioContext";
import { useToast } from "../Toast";
import Avatar from "../Avatar";
import TrackDropModal from "./TrackDropModal";

export default function TasteComparisonModal({
  isOpen,
  onClose,
  targetUsername,
  currentUser,
}) {
  const { addToast } = useToast();
  const { currentTrack, isPlaying, playTrack, togglePlay } = useAudio();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [blending, setBlending] = useState(false);
  const [isDropModalOpen, setIsDropModalOpen] = useState(false);

  useEffect(() => {
    if (!isOpen || !targetUsername) return;
    let active = true;
    setLoading(true);
    setError(null);

    getTasteMatch(targetUsername)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load taste comparison");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, targetUsername]);

  if (!isOpen) return null;

  async function handleCreateBlend() {
    if (!targetUsername) return;
    setBlending(true);
    try {
      const blendResult = await generateBlendMixtape(targetUsername, { save: true });
      addToast(`Shared blend "${blendResult.name}" created!`);
      if (blendResult.tracks && blendResult.tracks.length > 0) {
        // Start playing the first track with preview
        const firstWithPreview = blendResult.tracks.find((t) => t.preview_url) || blendResult.tracks[0];
        playTrack({
          name: firstWithPreview.name,
          artist: firstWithPreview.artist,
          preview_url: firstWithPreview.preview_url,
          image_url: firstWithPreview.image_url,
        });
      }
      onClose();
    } catch (err) {
      addToast(err.message || "Failed to generate blend mixtape", "error");
    } finally {
      setBlending(false);
    }
  }

  const matchPct = data?.match_percentage ?? 0;
  const targetUser = data?.target_user || { username: targetUsername };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
        <div
          className="w-full max-w-lg bg-surface-raised border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-surface">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-accent animate-pulse" />
              <h2 className="text-xs font-mono font-bold tracking-wider uppercase text-text">
                Taste Match Matrix
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-md text-text-dim hover:text-text hover:bg-surface-hover transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Modal Body */}
          <div className="overflow-y-auto p-5 space-y-6">
            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-8 h-8 text-accent animate-spin" />
                <span className="font-mono text-xs text-text-dim tracking-wider uppercase">
                  Analyzing Sonic Fingerprints...
                </span>
              </div>
            ) : error ? (
              <div className="py-12 text-center text-xs font-mono text-danger space-y-2">
                <p>{error}</p>
                <button
                  onClick={onClose}
                  className="px-3 py-1 rounded border border-border text-text-dim hover:text-text"
                >
                  Close
                </button>
              </div>
            ) : (
              <>
                {/* Sonic Dial Header */}
                <div className="relative rounded-xl bg-surface border border-accent/20 p-5 flex flex-col items-center text-center overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-b from-accent/5 via-transparent to-transparent pointer-events-none" />

                  {/* Circular Match Dial */}
                  <div className="relative w-28 h-28 flex items-center justify-center my-2">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        className="stroke-surface-sunken"
                        strokeWidth="8"
                        fill="transparent"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        className="stroke-accent transition-all duration-1000 ease-out"
                        strokeWidth="8"
                        strokeDasharray={264}
                        strokeDashoffset={264 - (264 * matchPct) / 100}
                        strokeLinecap="round"
                        fill="transparent"
                      />
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className="font-mono text-3xl font-bold tracking-tight text-text">
                        {matchPct}%
                      </span>
                      <span className="text-[9px] font-mono uppercase tracking-widest text-accent">
                        Match
                      </span>
                    </div>
                  </div>

                  <div className="mt-1">
                    <div className="text-sm font-medium text-text">
                      You & @{targetUsername}
                    </div>
                    <div className="text-xs font-mono text-accent mt-0.5 flex items-center justify-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      {data.shared_vibe || "Shared Sonic Frequency"}
                    </div>
                  </div>
                </div>

                {/* Shared Sonic DNA Tags */}
                {data.shared_tags && data.shared_tags.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-text-dim flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-accent" />
                      Shared Sonic DNA
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {data.shared_tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 rounded-full text-xs font-mono bg-accent/10 border border-accent/20 text-accent font-medium"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Mutual Favorite Artists */}
                {data.shared_artists && data.shared_artists.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-text-dim flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-accent" />
                      Mutual Favorite Artists
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {data.shared_artists.map((artist) => (
                        <div
                          key={artist}
                          className="flex items-center gap-2 p-2 rounded-lg bg-surface border border-border"
                        >
                          <div className="w-7 h-7 rounded-md bg-surface-sunken flex items-center justify-center text-accent shrink-0">
                            <Disc className="w-4 h-4" />
                          </div>
                          <span className="text-xs font-medium text-text truncate">{artist}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Discover From Them (Their Unique Gems) */}
                {data.discover_from_them && data.discover_from_them.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-text-dim flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-accent" />
                        Gems In @{targetUsername}&apos;s Orbit
                      </span>
                      <span className="text-[10px] text-text-dim lowercase">not in your rotation yet</span>
                    </div>

                    <div className="space-y-1.5">
                      {data.sample_tracks && data.sample_tracks.length > 0
                        ? data.sample_tracks.map((track, i) => {
                            const isCurrent = currentTrack?.preview_url && currentTrack.preview_url === track.preview_url;
                            return (
                              <div
                                key={i}
                                className="flex items-center gap-2.5 p-2 rounded-lg bg-surface border border-border hover:border-accent/30 transition-colors group"
                              >
                                {track.preview_url ? (
                                  <button
                                    onClick={() => {
                                      if (isCurrent && isPlaying) togglePlay();
                                      else {
                                        playTrack({
                                          name: track.name,
                                          artist: track.artist,
                                          preview_url: track.preview_url,
                                          image_url: track.album_art || track.image_url,
                                        });
                                      }
                                    }}
                                    className="w-7 h-7 rounded-full bg-accent/10 border border-accent/20 text-accent flex items-center justify-center shrink-0 group-hover:bg-accent group-hover:text-surface transition-colors"
                                  >
                                    {isCurrent && isPlaying ? (
                                      <Pause className="w-3.5 h-3.5 fill-current" />
                                    ) : (
                                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                                    )}
                                  </button>
                                ) : (
                                  <div className="w-7 h-7 rounded-md bg-surface-sunken flex items-center justify-center text-text-dim shrink-0">
                                    <Disc className="w-3.5 h-3.5" />
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs font-medium text-text truncate">
                                    {track.name}
                                  </div>
                                  <div className="text-[11px] text-text-dim truncate">
                                    {track.artist}
                                  </div>
                                </div>
                                <button
                                  onClick={() => {
                                    setIsDropModalOpen(true);
                                  }}
                                  className="text-[10px] font-mono text-accent hover:underline shrink-0"
                                >
                                  Share back
                                </button>
                              </div>
                            );
                          })
                        : data.discover_from_them.map((artist, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between p-2 rounded-lg bg-surface border border-border"
                            >
                              <div className="flex items-center gap-2 truncate">
                                <div className="w-6 h-6 rounded bg-surface-sunken flex items-center justify-center text-text-dim text-[10px] font-mono shrink-0">
                                  {idx + 1}
                                </div>
                                <span className="text-xs font-medium text-text truncate">
                                  {artist}
                                </span>
                              </div>
                              <span className="text-[10px] font-mono text-accent bg-accent/10 px-2 py-0.5 rounded">
                                Recommended for you
                              </span>
                            </div>
                          ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Modal Footer Actions */}
          {!loading && !error && (
            <div className="p-4 border-t border-border bg-surface flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIsDropModalOpen(true)}
                className="px-3.5 py-2 text-xs font-mono rounded-lg border border-border text-text hover:bg-surface-hover flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5 text-accent" />
                Drop a Track
              </button>

              <button
                type="button"
                disabled={blending}
                onClick={handleCreateBlend}
                className="px-4 py-2 text-xs font-mono font-medium rounded-lg bg-accent text-surface hover:bg-accent-hover flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {blending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Synthesizing Blend...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 fill-current" /> Blend Our Tastes
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Embedded Drop Modal */}
      {isDropModalOpen && (
        <TrackDropModal
          isOpen={isDropModalOpen}
          onClose={() => setIsDropModalOpen(false)}
          targetUser={targetUser}
        />
      )}
    </>
  );
}
