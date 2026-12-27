import { useState, useEffect, useCallback } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { Search, Plus, Loader2, X, Sparkles, Disc } from "lucide-react";
import { getTags, createTag, resolveImageUrl } from "../api/client";
import { useToast } from "../components/Toast";
import EngineCompareView from "../components/curation/EngineCompareView";
import PlaylistGeneratorModal from "../components/curation/PlaylistGeneratorModal";
import TasteVectorCard from "../components/curation/TasteVectorCard";
import TasteSoulmatesRail from "../components/curation/TasteSoulmatesRail";
import SocialDiscoveryDeck from "../components/curation/SocialDiscoveryDeck";
import SectionHeader from "../components/ui/SectionHeader";
import Tabs from "../components/ui/Tabs";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";

export default function DiscoverPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { user, onOpenAuth } = useOutletContext?.() || {};

  const [tab, setTab] = useState("communities");
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagDesc, setNewTagDesc] = useState("");
  const [newTagType, setNewTagType] = useState("genre");
  const [creating, setCreating] = useState(false);
  const [isPlaylistModalOpen, setIsPlaylistModalOpen] = useState(false);

  const loadTags = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getTags();
      setTags(data || []);
    } catch (err) {
      addToast(err.message || "Couldn't load communities", "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadTags();
  }, [loadTags]);

  async function handleCreateTag(e) {
    e.preventDefault();
    const trimmed = newTagName.trim().replace(/^#/, "").replace(/^c\//, "");
    if (!trimmed) return;

    if (!user || !user.id || user.id === "guest") {
      if (onOpenAuth) onOpenAuth();
      else addToast("Sign in to create a community.", "info");
      return;
    }

    setCreating(true);
    try {
      await createTag(trimmed, newTagType, {
        description: newTagDesc.trim() || null,
      });
      setNewTagName("");
      setNewTagDesc("");
      setIsCreateOpen(false);
      addToast(`Created c/${trimmed}`);
      navigate(`/c/${encodeURIComponent(trimmed)}`);
    } catch (err) {
      addToast(err.message || "Couldn't create community", "error");
    } finally {
      setCreating(false);
    }
  }

  const filteredTags = tags.filter((tag) => {
    const matchesQuery = tag.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = activeFilter === "all" ? true : tag.type === activeFilter;
    return matchesQuery && matchesFilter;
  });

  return (
    <div className="w-full space-y-6 text-left">
      <SectionHeader
        as="h1"
        size="lg"
        title="Discover"
        action={
          tab === "communities" ? (
            <Button size="sm" variant="primary" onClick={() => setIsCreateOpen((v) => !v)}>
              <Plus className="w-3.5 h-3.5" />
              <span>New community</span>
            </Button>
          ) : (
            <Button size="sm" variant="primary" onClick={() => setIsPlaylistModalOpen(true)}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate playlist</span>
            </Button>
          )
        }
      />

      <Tabs
        ariaLabel="Discover sections"
        value={tab}
        onChange={setTab}
        items={[
          { value: "communities", label: "Communities", count: tags.length },
          { value: "taste", label: "Taste engine" },
        ]}
      />

      {tab === "communities" ? (
        <div className="space-y-5">
          {isCreateOpen && (
            <form
              onSubmit={handleCreateTag}
              className="rounded-lg border border-border-strong bg-surface-raised p-4 space-y-3 animate-slide-up"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-text m-0">Create a community</h2>
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  aria-label="Close"
                  className="p-1 text-text-dim hover:text-text rounded-md hover:bg-surface-hover cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Name (e.g. Cocteau Twins, Minimal Wave)"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  disabled={creating}
                  className="flex-1 min-w-[200px] h-9 px-3 rounded-md bg-surface-sunken border border-border text-sm text-text placeholder:text-text-dim outline-none focus:border-border-hover"
                />
                <select
                  value={newTagType}
                  onChange={(e) => setNewTagType(e.target.value)}
                  disabled={creating}
                  className="h-9 px-3 rounded-md bg-surface-sunken border border-border text-sm text-text outline-none cursor-pointer"
                >
                  <option value="genre">Genre</option>
                  <option value="artist">Artist</option>
                  <option value="custom">Custom</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Short description (optional)"
                  value={newTagDesc}
                  onChange={(e) => setNewTagDesc(e.target.value)}
                  disabled={creating}
                  className="flex-1 min-w-[200px] h-9 px-3 rounded-md bg-surface-sunken border border-border text-sm text-text placeholder:text-text-dim outline-none focus:border-border-hover"
                />
                <Button type="submit" variant="primary" size="sm" disabled={creating || !newTagName.trim()}>
                  {creating ? "Creating..." : "Create"}
                </Button>
              </div>
            </form>
          )}

          {/* Search & filter bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md flex items-center">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-dim pointer-events-none" />
              <input
                type="text"
                placeholder="Search communities..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: "2.25rem", paddingRight: "2rem" }}
                className="input-unstyled w-full h-9 rounded-md bg-surface-sunken border border-border text-sm text-text placeholder:text-text-dim outline-none focus:border-border-hover transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-text-dim hover:text-text cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 p-0.5 rounded-md bg-surface-raised border border-border">
              {[
                { id: "all", label: "All" },
                { id: "genre", label: "Genre" },
                { id: "artist", label: "Artist" },
                { id: "custom", label: "Custom" },
              ].map((filter) => {
                const active = activeFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setActiveFilter(filter.id)}
                    className={`h-7 px-2.5 rounded text-xs transition-colors cursor-pointer ${
                      active
                        ? "bg-surface-hover text-text font-medium"
                        : "text-text-dim hover:text-text-muted"
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="py-16 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-text-dim" />
            </div>
          ) : filteredTags.length === 0 ? (
            <div className="rounded-lg border border-border bg-surface">
              <EmptyState
                icon={Disc}
                title={searchQuery ? `No communities match "${searchQuery}"` : "No communities yet"}
                description="Create one to start collecting posts around an artist or genre."
                action={
                  <Button size="sm" variant="secondary" onClick={() => setIsCreateOpen(true)}>
                    New community
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTags.map((tag) => {
                const themeColor = tag.theme_color || "#A1A7A2";
                const bannerSrc = tag.banner_url ? resolveImageUrl(tag.banner_url) : null;
                const iconSrc = tag.icon_url ? resolveImageUrl(tag.icon_url) : null;

                return (
                  <div
                    key={tag.id}
                    onClick={() => navigate(`/c/${encodeURIComponent(tag.name)}`)}
                    className="rounded-lg border border-border bg-surface-raised hover:border-border-strong transition-colors cursor-pointer group flex flex-col overflow-hidden"
                  >
                    <div className="relative w-full h-20 overflow-hidden bg-surface-sunken">
                      {bannerSrc ? (
                        <img
                          src={bannerSrc}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className="w-full h-full"
                          style={{
                            background: `linear-gradient(135deg, ${themeColor}22 0%, rgba(11, 12, 11, 0.95) 80%)`,
                          }}
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
                      <div className="absolute top-2 right-2">
                        <Badge className="bg-surface/80 backdrop-blur-xs capitalize">{tag.type}</Badge>
                      </div>
                    </div>

                    <div className="p-4 pt-0 flex-1 flex flex-col justify-between">
                      <div className="flex items-start gap-3 -mt-5 relative z-10 mb-2">
                        <div className="w-10 h-10 rounded-lg bg-surface-sunken border border-border-strong overflow-hidden flex items-center justify-center shrink-0">
                          {iconSrc ? (
                            <img src={iconSrc} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <Disc className="w-5 h-5 text-text-dim" />
                          )}
                        </div>
                        <div className="min-w-0 pt-5">
                          <h3 className="font-heading font-semibold text-sm text-text truncate m-0">
                            c/{tag.name}
                          </h3>
                          {tag.creator_username && (
                            <span className="text-xs text-text-dim">by @{tag.creator_username}</span>
                          )}
                        </div>
                      </div>

                      {tag.description && (
                        <p className="text-xs text-text-muted line-clamp-2 leading-relaxed m-0 mb-3">
                          {tag.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-2.5 border-t border-border text-xs text-text-dim mt-auto">
                        <span className="tabular-nums">
                          {tag.threads_count || 0} posts · {tag.posts_count || 0} replies
                        </span>
                        <span className="text-text-muted group-hover:text-text transition-colors">
                          Open →
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          <TasteSoulmatesRail currentUser={user} />
          <SocialDiscoveryDeck currentUser={user} />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-1">
              <TasteVectorCard />
            </div>
            <div className="lg:col-span-2">
              <EngineCompareView />
            </div>
          </div>
        </div>
      )}

      <PlaylistGeneratorModal
        isOpen={isPlaylistModalOpen}
        onClose={() => setIsPlaylistModalOpen(false)}
      />
    </div>
  );
}
