import { useState, useEffect, useRef, useTransition } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Hash, ArrowRight, Loader2 } from "lucide-react";
import { getThreads, getTags } from "../../api/client";

export default function HeaderSearch({ onSelectThread, onSelectTag }) {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ threads: [], tags: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [, startTransition] = useTransition();

  const inputRef = useRef(null);
  const containerRef = useRef(null);
  const debounceTimer = useRef(null);

  useEffect(() => {
    function handleGlobalKeydown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen(true);
      } else if (e.key === "Escape" && isOpen) {
        handleClose();
      }
    }
    window.addEventListener("keydown", handleGlobalKeydown);
    return () => window.removeEventListener("keydown", handleGlobalKeydown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
      setResults({ threads: [], tags: [] });
      setError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        handleClose();
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  function handleClose() {
    setIsOpen(false);
    setQuery("");
  }

  function handleQueryChange(e) {
    const val = e.target.value;
    setQuery(val);

    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    if (!val.trim()) {
      setResults({ threads: [], tags: [] });
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    debounceTimer.current = setTimeout(async () => {
      try {
        const [allThreads, allTags] = await Promise.all([
          getThreads().catch(() => []),
          getTags().catch(() => []),
        ]);

        const q = val.toLowerCase();
        const matchedThreads = (allThreads || []).filter(
          (t) =>
            t.title?.toLowerCase().includes(q) ||
            t.body?.toLowerCase().includes(q) ||
            (t.author_name || t.username || "").toLowerCase().includes(q)
        ).slice(0, 5);

        const matchedTags = (allTags || []).filter((t) =>
          t.name?.toLowerCase().includes(q)
        ).slice(0, 4);

        startTransition(() => {
          setResults({ threads: matchedThreads, tags: matchedTags });
          setLoading(false);
        });
      } catch (err) {
        setError(err.message || "Search failed");
        setLoading(false);
      }
    }, 240);
  }

  const hasMatches = results.threads.length > 0 || results.tags.length > 0;

  return (
    <div ref={containerRef} className="relative flex items-center">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="h-8 px-2.5 rounded-md text-text-muted hover:text-text hover:bg-surface-hover transition-colors flex items-center gap-2 cursor-pointer"
          aria-label="Search posts and tags (Ctrl+K)"
          title="Search (Ctrl+K)"
        >
          <Search className="w-4 h-4 stroke-[1.75]" />
          <span className="hidden xl:inline text-xs text-text-dim">Search</span>
          <kbd className="hidden xl:inline-block font-mono text-[10px] px-1 py-0.5 rounded bg-surface-sunken border border-border text-text-dim">
            ⌘K
          </kbd>
        </button>
      ) : (
        <div className="relative flex items-center animate-fade-in">
          <div className="flex items-center gap-2 h-8 w-[260px] sm:w-[320px] md:w-[360px] rounded-md bg-surface-sunken border border-border-strong px-2.5">
            <Search className="w-3.5 h-3.5 text-text-dim shrink-0 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={handleQueryChange}
              onKeyDown={(e) => {
                if (e.key === "Escape") handleClose();
              }}
              placeholder="Search posts, tags, users..."
              className="input-unstyled text-xs text-text placeholder:text-text-dim flex-1 min-w-0 h-full"
              aria-label="Search input"
            />
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 text-text-dim animate-spin shrink-0" />
            ) : query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-text-dim hover:text-text p-0.5 rounded cursor-pointer shrink-0 transition-colors"
                aria-label="Clear query"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleClose}
              className="font-mono text-[10px] text-text-dim hover:text-text px-1.5 py-0.5 border border-border rounded shrink-0 transition-colors cursor-pointer"
              title="Close search (Esc)"
            >
              Esc
            </button>
          </div>

          {query.trim() && (
            <div className="absolute top-10 right-0 sm:left-0 sm:right-auto w-[300px] sm:w-[380px] rounded-lg bg-surface-raised border border-border p-1.5 shadow-3 z-50 animate-slide-up text-left">
              {error ? (
                <div className="p-3 text-xs text-danger">{error}</div>
              ) : !hasMatches && !loading ? (
                <div className="p-5 text-center">
                  <p className="text-sm font-medium text-text m-0">No results</p>
                  <p className="text-xs text-text-dim m-0 mt-0.5">
                    Nothing matched "{query}".
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {results.tags.length > 0 && (
                    <div className="pb-1.5 border-b border-border">
                      <div className="px-2 py-1 text-xs font-medium text-text-dim">
                        Communities
                      </div>
                      <div className="flex flex-wrap gap-1 px-1.5">
                        {results.tags.map((tag) => (
                          <button
                            key={tag.id}
                            type="button"
                            onClick={() => {
                              if (onSelectTag) {
                                onSelectTag(tag);
                              } else if (tag?.name) {
                                navigate(`/c/${encodeURIComponent(tag.name)}`);
                              }
                              handleClose();
                            }}
                            className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-surface-hover text-text-muted hover:text-text transition-colors cursor-pointer"
                          >
                            <Hash className="w-3 h-3 text-text-dim" />
                            <span>{tag.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.threads.length > 0 && (
                    <div className="pt-0.5">
                      <div className="px-2 py-1 text-xs font-medium text-text-dim">
                        Posts
                      </div>
                      <div>
                        {results.threads.map((thread) => (
                          <button
                            key={thread.id}
                            type="button"
                            onClick={() => {
                              if (onSelectThread) {
                                onSelectThread(thread);
                              } else if (thread?.id) {
                                navigate(`/threads/${thread.id}`);
                              }
                              handleClose();
                            }}
                            className="w-full p-2 rounded-md hover:bg-surface-hover cursor-pointer transition-colors group flex items-start justify-between gap-2 text-left"
                          >
                            <div className="min-w-0">
                              <h4 className="text-sm font-medium text-text truncate m-0">
                                {thread.title}
                              </h4>
                              <p className="text-xs text-text-dim truncate m-0 mt-0.5">
                                {thread.body}
                              </p>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-text-dim group-hover:text-text shrink-0 mt-1" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
