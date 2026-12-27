import { useRef } from "react";
import { Play, Pause, Volume2, VolumeX, X, Disc3 } from "lucide-react";
import { useAudio } from "../../context/AudioContext";

function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export default function GlobalAudioDock() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    progress,
    volume,
    isMuted,
    playbackError,
    togglePlay,
    seek,
    setVolume,
    toggleMute,
    closePlayer,
  } = useAudio();

  const progressRef = useRef(null);

  if (!currentTrack) return null;

  const handleProgressClick = (e) => {
    if (!progressRef.current) return;
    const rect = progressRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const newPercent = Math.max(0, Math.min(100, (clickX / rect.width) * 100));
    seek(newPercent);
  };

  return (
    <aside
      aria-label="Audio player"
      className="fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-[720px] z-50 bg-surface-raised/95 backdrop-blur-md border border-border-strong rounded-lg shadow-3 px-3 py-2.5 text-text animate-slide-up"
    >
      <div className="flex items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-md overflow-hidden shrink-0 bg-surface-sunken border border-border flex items-center justify-center">
            {currentTrack.artwork_url ? (
              <img src={currentTrack.artwork_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <Disc3 className="w-4 h-4 text-text-dim" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium truncate text-text">
              {currentTrack.title || "Untitled track"}
            </div>
            <div className="text-xs text-text-dim truncate">
              {currentTrack.artist || "Unknown artist"}
              {currentTrack.album && <span className="hidden sm:inline"> · {currentTrack.album}</span>}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5 shrink-0 w-32 sm:w-56">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => togglePlay()}
              aria-label={isPlaying ? "Pause preview" : "Play preview"}
              className="w-7 h-7 rounded-full bg-text text-surface hover:opacity-90 flex items-center justify-center transition-opacity cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              )}
            </button>
            <span className="text-xs font-mono text-text-dim tabular-nums select-none">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div
            ref={progressRef}
            onClick={handleProgressClick}
            className="w-full h-1 bg-surface-hover rounded-full cursor-pointer relative overflow-hidden"
            title="Seek"
          >
            <div
              className="absolute left-0 top-0 bottom-0 bg-accent rounded-full transition-[width] duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? "Unmute" : "Mute"}
              className="p-1 rounded text-text-dim hover:text-text transition-colors cursor-pointer"
            >
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              aria-label="Volume"
              className="w-14 h-1 accent-text bg-surface-hover rounded-lg cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={closePlayer}
            aria-label="Close player"
            className="p-1.5 rounded-md text-text-dim hover:text-text hover:bg-surface-hover transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {playbackError && (
        <div className="mt-1.5 text-xs text-danger text-center">{playbackError}</div>
      )}
    </aside>
  );
}
