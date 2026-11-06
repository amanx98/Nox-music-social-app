import { useState } from "react";
import { Send, Music2, Play, Pause, X, Disc, Sparkles, Loader2, Check } from "lucide-react";
import { dropTrack, resolveImageUrl } from "../../api/client";
import { useToast } from "../Toast";
import { useAudio } from "../../context/AudioContext";
import Avatar from "../Avatar";

export default function TrackDropModal({
  isOpen,
  onClose,
  targetUser,
  initialTrack = null,
  onDropped = null,
}) {
  const { addToast } = useToast();
  const { currentTrack, isPlaying, playTrack, togglePlay } = useAudio();

  const [trackName, setTrackName] = useState(initialTrack?.name || initialTrack?.track_name || "");
  const [artistName, setArtistName] = useState(initialTrack?.artist || initialTrack?.artist_name || "");
  const [albumArt, setAlbumArt] = useState(initialTrack?.image_url || initialTrack?.album_art || "");
  const [previewUrl, setPreviewUrl] = useState(initialTrack?.preview_url || "");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);

  if (!isOpen) return null;

  async function handleSearchDeezer(e) {
    e.preventDefault();
    const query = `${trackName} ${artistName}`.trim();
    if (!query) return;
    setSearching(true);
    try {
      const res = await fetch(`https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=5`);
      const data = await res.json();
      if (data && data.data) {
        setSearchResults(data.data);
      }
    } catch {
      // Fallback: search silently fails
    } finally {
      setSearching(false);
    }
  }

  function handleSelectResult(item) {
    setTrackName(item.title);
    setArtistName(item.artist?.name || "");
    setAlbumArt(item.album?.cover_medium || item.album?.cover_big || "");
    setPreviewUrl(item.preview || "");
    setSearchResults([]);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!targetUser?.id) {
      addToast("No recipient selected", "error");
      return;
    }
    if (!trackName.trim() || !artistName.trim()) {
      addToast("Please provide track name and artist", "error");
      return;
    }

    setSubmitting(true);
    try {
      await dropTrack({
        receiverId: targetUser.id,
        trackName: trackName.trim(),
        artistName: artistName.trim(),
        albumArt: albumArt || null,
        previewUrl: previewUrl || null,
        message: message.trim() || null,
      });

      addToast(`Track dropped to @${targetUser.username}!`);
      if (onDropped) onDropped();
      onClose();
    } catch (err) {
      addToast(err.message || "Failed to drop track", "error");
    } finally {
      setSubmitting(false);
    }
  }

  const isCurrentAudio = currentTrack?.preview_url === previewUrl;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div
        className="w-full max-w-md bg-surface-raised border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-surface">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
              <Music2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-text tracking-wide uppercase font-mono">
                Drop Track
              </h2>
              {targetUser && (
                <div className="flex items-center gap-1.5 text-xs text-text-dim">
                  <span>To</span>
                  <Avatar user={targetUser} size="xs" />
                  <span className="text-accent font-mono font-medium">@{targetUser.username}</span>
                </div>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-text-dim hover:text-text hover:bg-surface-hover transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Track and Artist Inputs */}
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-text-dim mb-1">
                Track Title
              </label>
              <input
                type="text"
                required
                value={trackName}
                onChange={(e) => setTrackName(e.target.value)}
                placeholder="e.g. When the Sun Hits"
                className="w-full px-3 py-2 bg-surface border border-border rounded-lg text-sm text-text focus:outline-none focus:border-accent transition-colors"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-text-dim mb-1">
                Artist Name
              </label>
              <input
                type="text"
                required
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                placeholder="e.g. Slowdive"
                className="w-full px-3 py-2 bg-surface border border-border rounded-lg text-sm text-text focus:outline-none focus:border-accent transition-colors"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={handleSearchDeezer}
                disabled={searching || (!trackName && !artistName)}
                className="text-xs font-mono text-accent hover:underline flex items-center gap-1 disabled:opacity-40"
              >
                {searching ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                Auto-find 30s Deezer Audio Preview & Cover
              </button>
            </div>

            {/* Live Search Results */}
            {searchResults.length > 0 && (
              <div className="border border-border rounded-lg bg-surface p-2 space-y-1.5 max-h-48 overflow-y-auto">
                <div className="text-[10px] font-mono text-text-dim px-1 uppercase tracking-wider">
                  Select matching preview:
                </div>
                {searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectResult(item)}
                    className="w-full flex items-center gap-2 p-1.5 rounded hover:bg-surface-hover text-left transition-colors group"
                  >
                    <img
                      src={item.album?.cover_small || item.album?.cover_medium}
                      alt=""
                      className="w-8 h-8 rounded object-cover border border-border shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-text truncate group-hover:text-accent">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-text-dim truncate">
                        {item.artist?.name}
                      </div>
                    </div>
                    {item.preview && (
                      <span className="text-[10px] font-mono text-accent bg-accent/10 px-1.5 py-0.5 rounded shrink-0">
                        Preview OK
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Preview Card If Loaded */}
          {(previewUrl || albumArt) && (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-surface border border-accent/20">
              {albumArt ? (
                <img
                  src={resolveImageUrl(albumArt)}
                  alt=""
                  className="w-12 h-12 rounded-md object-cover border border-border shadow shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-md bg-surface-sunken flex items-center justify-center border border-border shrink-0">
                  <Disc className="w-6 h-6 text-text-dim" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-text truncate">{trackName}</div>
                <div className="text-[11px] text-text-dim truncate">{artistName}</div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[9px] font-mono uppercase bg-accent/10 text-accent px-1.5 py-0.5 rounded flex items-center gap-1">
                    <Check className="w-2.5 h-2.5" /> 30s Audio Attached
                  </span>
                </div>
              </div>
              {previewUrl && (
                <button
                  type="button"
                  onClick={() => {
                    if (isCurrentAudio && isPlaying) {
                      togglePlay();
                    } else {
                      playTrack({
                        name: trackName,
                        artist: artistName,
                        preview_url: previewUrl,
                        image_url: albumArt,
                      });
                    }
                  }}
                  className="w-9 h-9 rounded-full bg-accent text-surface flex items-center justify-center shrink-0 hover:scale-105 transition-transform"
                >
                  {isCurrentAudio && isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
              )}
            </div>
          )}

          {/* Personal Message */}
          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-text-dim mb-1">
              Personal Note (Optional)
            </label>
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. You'll love this guitar tone — reminds me of that Slowdive demo"
              className="w-full px-3 py-2 bg-surface border border-border rounded-lg text-sm text-text focus:outline-none focus:border-accent transition-colors resize-none placeholder:text-text-dim/50"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-3.5 py-1.5 text-xs font-mono rounded-lg border border-border text-text-dim hover:text-text hover:bg-surface-hover transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !trackName.trim() || !artistName.trim()}
              className="px-4 py-1.5 text-xs font-mono font-medium rounded-lg bg-accent text-surface hover:bg-accent-hover flex items-center gap-1.5 transition-colors disabled:opacity-40"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Dropping...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" /> Drop Track
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
