import { useState, useEffect } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { getTags } from "../../api/client";
import SectionHeader from "../ui/SectionHeader";

const EDITORIAL_GENRES = [
  { name: "ambient", title: "Ambient & Drone", artwork: "/assets/editorial/ambient.svg", signal: "1.4k" },
  { name: "industrial", title: "Industrial Synth", artwork: "/assets/editorial/industrial.svg", signal: "890" },
  { name: "acid-house", title: "Acid House & 303", artwork: "/assets/editorial/acid-house.svg", signal: "640" },
  { name: "lofi-tape", title: "Lo-Fi Tape & Dub", artwork: "/assets/editorial/lofi-tape.svg", signal: "510" },
];

export default function DiscoveryRail({ onSelectTag, selectedTag }) {
  const [dbTags, setDbTags] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    getTags()
      .then((data) => {
        if (isMounted) setDbTags(data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  function handleTagClick(genre) {
    const matched = dbTags.find((t) => t.name.toLowerCase() === genre.name.toLowerCase());
    if (matched) {
      onSelectTag?.(matched);
    } else {
      onSelectTag?.({ id: genre.name, name: genre.name, type: "genre" });
    }
  }

  return (
    <aside aria-label="Communities" className="space-y-3 text-left">
      <SectionHeader size="sm" title="Communities" className="pb-2 border-b border-border" />

      {loading && (
        <div className="py-4 flex items-center justify-center">
          <Loader2 className="w-4 h-4 animate-spin text-text-dim" />
        </div>
      )}

      <div className="space-y-1">
        {EDITORIAL_GENRES.map((genre) => {
          const isSelected = selectedTag?.name?.toLowerCase() === genre.name.toLowerCase();
          return (
            <button
              key={genre.name}
              type="button"
              onClick={() => handleTagClick(genre)}
              className={`w-full p-2 rounded-lg border transition-colors cursor-pointer flex items-center gap-3 text-left group ${
                isSelected
                  ? "bg-surface-raised border-border-strong"
                  : "bg-transparent border-transparent hover:bg-surface-raised"
              }`}
            >
              <img
                src={genre.artwork}
                alt=""
                className="w-10 h-10 rounded-md object-cover border border-border shrink-0 bg-surface-sunken"
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-text truncate">{genre.title}</div>
                <div className="text-xs text-text-dim tabular-nums">
                  #{genre.name} · {genre.signal}
                </div>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-text-dim group-hover:text-text transition-colors shrink-0" />
            </button>
          );
        })}
      </div>

      {selectedTag && (
        <button
          type="button"
          onClick={() => onSelectTag?.(null)}
          className="w-full py-1.5 px-2 rounded-md text-xs text-text-dim hover:text-text hover:bg-surface-raised text-center transition-colors cursor-pointer"
        >
          Clear #{selectedTag.name} filter
        </button>
      )}
    </aside>
  );
}
