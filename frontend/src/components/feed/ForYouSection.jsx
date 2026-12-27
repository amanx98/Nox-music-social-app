import { useState, useEffect } from "react";
import { Loader2, Play, Pause, Disc } from "lucide-react";
import { getRecommendations } from "../../api/client";
import { useAudio } from "../../context/AudioContext";
import SectionHeader from "../ui/SectionHeader";

function TrackRow({ track }) {
  const [showTags, setShowTags] = useState(false);
  const [imgError, setImgError] = useState(false);
  const { currentTrack, isPlaying, togglePlay } = useAudio();

  const isTrackPlaying = isPlaying && currentTrack?.preview_url === track.preview_url;
  const pct = Math.round((track.score || 0) * 100);

  function handlePlay(e) {
    e.stopPropagation();
    if (!track.preview_url) return;
    togglePlay({
      title: track.name,
      artist: track.artist,
      album: track.album || null,
      artwork_url: track.image_url || null,
      preview_url: track.preview_url,
    });
  }

  const image = track.image_url;
  const isValidImage = image && !image.includes("2a96cbd8b46e442fc41c2b86b821562f") && !imgError;

  return (
    <div className="flex items-center gap-3 py-2 px-2 rounded-md hover:bg-surface-raised transition-colors group">
      <div className="relative w-9 h-9 rounded-md bg-surface-raised border border-border shrink-0 overflow-hidden">
        {isValidImage ? (
          <img
            src={image}
            alt=""
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-text-dim bg-surface-sunken">
            <Disc className="w-4 h-4" />
          </div>
        )}
        {track.preview_url && (
          <button
            type="button"
            onClick={handlePlay}
            aria-label={isTrackPlaying ? "Pause preview" : "Play preview"}
            className="absolute inset-0 bg-black/55 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
          >
            {isTrackPlaying ? (
              <Pause className="w-3.5 h-3.5 text-white fill-white" />
            ) : (
              <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
            )}
          </button>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text truncate m-0 leading-tight">{track.name}</p>
        <p className="text-xs text-text-dim truncate m-0 mt-0.5">{track.artist}</p>
        {showTags && track.matching_tags?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {track.matching_tags.map((t) => (
              <span key={t} className="text-[11px] px-1.5 py-0.5 rounded bg-surface-hover text-text-muted">
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col items-end gap-0.5 shrink-0">
        <span className="font-mono text-xs text-text-dim tabular-nums">{pct}%</span>
        {track.matching_tags?.length > 0 && (
          <button
            type="button"
            onClick={() => setShowTags((s) => !s)}
            className="text-[11px] text-text-dim hover:text-text transition-colors cursor-pointer"
          >
            {showTags ? "hide" : "why?"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function ForYouSection() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    getRecommendations(6)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section aria-label="For you" className="space-y-3 text-left">
      <SectionHeader size="sm" title="For you" className="pb-2 border-b border-border" />

      {loading ? (
        <div className="py-6 flex items-center justify-center">
          <Loader2 className="w-4 h-4 animate-spin text-text-dim" />
        </div>
      ) : error ? (
        <div className="py-3 text-center space-y-2">
          <p className="text-xs text-text-dim m-0">
            {error.includes("Last.fm")
              ? "Connect Last.fm for personalized picks."
              : "Couldn't load recommendations."}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError(null);
              getRecommendations(6)
                .then(setData)
                .catch((e) => setError(e.message))
                .finally(() => setLoading(false));
            }}
            className="text-xs text-text-muted hover:text-text underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : !data?.recommendations?.length ? (
        <p className="text-xs text-text-dim py-3 m-0">
          Connect Last.fm to get recommendations.
        </p>
      ) : (
        <div className="-mx-2 space-y-0.5">
          {data.recommendations.map((track) => (
            <TrackRow key={`${track.name}-${track.artist}`} track={track} />
          ))}
        </div>
      )}

      {data?.taste_summary?.top_genres?.length > 0 && (
        <p className="text-xs text-text-dim m-0 pt-2 border-t border-border truncate">
          Based on {data.taste_summary.top_genres.slice(0, 3).join(", ")}
        </p>
      )}
    </section>
  );
}
