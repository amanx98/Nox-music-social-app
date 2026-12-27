import { useState, useEffect, useCallback } from "react";
import { useOutletContext, useNavigate, useSearchParams } from "react-router-dom";
import { Plus, RefreshCw, AlertCircle, X, MessageSquare } from "lucide-react";
import { getThreads, getTag } from "../api/client";
import FeaturedDiscussion from "../components/feed/FeaturedDiscussion";
import ThreadCard from "../components/feed/ThreadCard";
import DiscoveryRail from "../components/feed/DiscoveryRail";
import TopsterSpotlight from "../components/feed/TopsterSpotlight";
import ForYouSection from "../components/feed/ForYouSection";
import ComposerModal from "../components/composer/ComposerModal";
import EditPostModal from "../components/composer/EditPostModal";
import CommunityBannerWindow from "../components/community/CommunityBannerWindow";
import CommunitySettingsModal from "../components/community/CommunitySettingsModal";
import SectionHeader from "../components/ui/SectionHeader";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";

export default function FeedPage({ user: propUser }) {
  const navigate = useNavigate();
  const context = useOutletContext?.() || {};
  const user = propUser || context?.user;
  const contextOpenComposer = context?.onOpenComposer;

  const [searchParams, setSearchParams] = useSearchParams();
  const tagParam = searchParams.get("tag");

  const [threads, setThreads] = useState([]);
  const [selectedTag, setSelectedTag] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [editingThread, setEditingThread] = useState(null);
  const [isCommunitySettingsOpen, setIsCommunitySettingsOpen] = useState(false);

  useEffect(() => {
    let active = true;
    if (tagParam) {
      getTag(tagParam)
        .then((data) => {
          if (active) setSelectedTag(data);
        })
        .catch(() => {
          if (active) setSelectedTag({ name: tagParam });
        });
    } else {
      setSelectedTag(null);
    }
    return () => {
      active = false;
    };
  }, [tagParam]);

  function handleSelectTag(tag) {
    if (!tag) {
      setSelectedTag(null);
      setSearchParams({});
    } else {
      getTag(tag.name || tag.id)
        .then((fullData) => {
          setSelectedTag(fullData);
          setSearchParams({ tag: fullData.name });
        })
        .catch(() => {
          setSelectedTag(tag);
          setSearchParams({ tag: tag.name });
        });
    }
  }

  const loadFeedData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const threadsData = await getThreads(selectedTag?.id || null);
      setThreads(Array.isArray(threadsData) ? threadsData : []);
    } catch (err) {
      setError(err.message || "Couldn't load posts.");
    } finally {
      setLoading(false);
    }
  }, [selectedTag]);

  useEffect(() => {
    loadFeedData();
  }, [loadFeedData]);

  function handleThreadUpdated(updatedThread) {
    if (!updatedThread) return;
    setThreads((prev) =>
      prev.map((t) => (t.id === updatedThread.id ? { ...t, ...updatedThread } : t))
    );
  }

  const featuredThread = !selectedTag && threads.length > 0 ? threads[0] : null;
  const circleThreads = !selectedTag && threads.length > 1 ? threads.slice(1) : threads;

  function handleOpenComposer() {
    if (contextOpenComposer) {
      contextOpenComposer();
    } else {
      setIsComposerOpen(true);
    }
  }

  return (
    <div className="w-full space-y-6 text-left">
      <SectionHeader
        as="h1"
        size="lg"
        title={selectedTag ? `c/${selectedTag.name}` : "Feed"}
        className="pb-4 border-b border-border"
        action={
          selectedTag && (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => navigate(`/c/${encodeURIComponent(selectedTag.name)}`)}
              >
                Open community
              </Button>
              <Button size="sm" variant="secondary" onClick={() => handleSelectTag(null)}>
                <X className="w-3.5 h-3.5" />
                <span>Clear</span>
              </Button>
            </div>
          )
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main feed */}
        <div className="lg:col-span-8 space-y-6 min-w-0">
          {selectedTag && (
            <CommunityBannerWindow
              tag={selectedTag}
              user={user}
              onOpenSettings={() => setIsCommunitySettingsOpen(true)}
              onOpenComposer={handleOpenComposer}
              onTagUpdated={(updated) => setSelectedTag(updated)}
            />
          )}

          {!selectedTag && featuredThread && (
            <FeaturedDiscussion
              thread={featuredThread}
              onSelectThread={(t) => {
                const target = t || featuredThread;
                if (target?.id) navigate(`/threads/${target.id}`);
              }}
              onSelectTag={handleSelectTag}
              onEdit={(t) => setEditingThread(t || featuredThread)}
              currentUser={user}
            />
          )}

          <section aria-labelledby="community-feed-heading" className="space-y-3">
            <SectionHeader
              id="community-feed-heading"
              size="sm"
              title={selectedTag ? `Posts in c/${selectedTag.name}` : "Recent posts"}
              className="pb-2 border-b border-border"
              action={
                <Button size="sm" variant="secondary" onClick={handleOpenComposer}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>New post</span>
                </Button>
              }
            />

            {error && (
              <div className="p-3.5 rounded-lg border border-danger/30 bg-danger-muted text-sm text-text flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <AlertCircle className="w-4 h-4 text-danger shrink-0" />
                  <span className="truncate">{error}</span>
                </div>
                <Button size="sm" variant="secondary" onClick={loadFeedData}>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </Button>
              </div>
            )}

            <div className="rounded-lg border border-border bg-surface overflow-hidden divide-y divide-border">
              {loading ? (
                [1, 2, 3, 4].map((i) => (
                  <div key={i} className="p-4 flex gap-3.5 animate-pulse" aria-busy="true">
                    <div className="w-10 h-10 rounded-full bg-surface-raised shrink-0" />
                    <div className="flex-1 space-y-2 pt-1">
                      <div className="h-3 bg-surface-raised rounded w-1/4" />
                      <div className="h-4 bg-surface-raised rounded w-3/4" />
                      <div className="h-3 bg-surface-raised rounded w-1/2" />
                    </div>
                  </div>
                ))
              ) : circleThreads.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="No posts yet"
                  description={
                    selectedTag
                      ? `Nothing posted in c/${selectedTag.name} yet.`
                      : "Start a conversation with a track, album, or take."
                  }
                  action={
                    <Button variant="primary" size="sm" onClick={handleOpenComposer}>
                      Write a post
                    </Button>
                  }
                />
              ) : (
                circleThreads.map((t) => (
                  <ThreadCard
                    key={t.id}
                    thread={t}
                    tag={selectedTag}
                    onSelect={() => {
                      if (t?.id) navigate(`/threads/${t.id}`);
                    }}
                    onSelectTag={handleSelectTag}
                    onEdit={(threadToEdit) => setEditingThread(threadToEdit)}
                    currentUser={user}
                  />
                ))
              )}
            </div>
          </section>
        </div>

        {/* Quiet right rail */}
        <div className="lg:col-span-4 space-y-6 min-w-0">
          <DiscoveryRail onSelectTag={handleSelectTag} selectedTag={selectedTag} />
          <TopsterSpotlight user={user} />
          <ForYouSection />
        </div>
      </div>

      {/* Floating mobile compose button */}
      <div className="sm:hidden fixed bottom-6 right-6 z-40">
        <button
          type="button"
          onClick={handleOpenComposer}
          className="w-12 h-12 rounded-full bg-accent text-accent-text hover:bg-accent-hover shadow-3 flex items-center justify-center transition-colors cursor-pointer"
          aria-label="New post"
        >
          <Plus className="w-5 h-5 stroke-[2.25]" />
        </button>
      </div>

      <ComposerModal
        isOpen={isComposerOpen}
        onClose={() => setIsComposerOpen(false)}
        user={user}
        defaultTagId={selectedTag?.id}
        onSuccess={loadFeedData}
      />

      <EditPostModal
        isOpen={Boolean(editingThread)}
        thread={editingThread}
        user={user}
        onClose={() => setEditingThread(null)}
        onSuccess={handleThreadUpdated}
      />

      {selectedTag && (
        <CommunitySettingsModal
          isOpen={isCommunitySettingsOpen}
          onClose={() => setIsCommunitySettingsOpen(false)}
          tag={selectedTag}
          user={user}
          onSuccess={(updated) => setSelectedTag(updated)}
        />
      )}
    </div>
  );
}
