import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { MessageSquare, ArrowUpRight, Play, Pause, Disc3, Pencil } from "lucide-react";
import { resolveMusicArt } from "../../api/client";
import { useAudio } from "../../context/AudioContext";
import Avatar from "../Avatar";
import Badge from "../ui/Badge";

function formatTimeAgo(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  const diffInSecs = Math.floor((Date.now() - date) / 1000);

  if (diffInSecs < 60) return "now";
  if (diffInSecs < 3600) return `${Math.floor(diffInSecs / 60)}m`;
  if (diffInSecs < 86400) return `${Math.floor(diffInSecs / 3600)}h`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function FeaturedDiscussion({ thread, onSelectThread, onSelectTag, onEdit, currentUser }) {
  const title = thread?.title || "";
  const rawBody = thread?.body || "";

  const flairMatch = rawBody?.match(/^\[(.*?)\]\s*(.*)/s);
  const flair = flairMatch ? flairMatch[1] : null;
  const cleanBody = flairMatch ? flairMatch[2] : rawBody;

  const authorName = thread?.author_name || thread?.username || "listener";
  const tagName = thread?.tag_name || "general";
  const replyCount = thread?.post_count ?? 0;

  const [resolvedArt, setResolvedArt] = useState(null);
  const { currentTrack, isPlaying, togglePlay } = useAudio();

  useEffect(() => {
    if (!thread) return;
    let isMounted = true;
    const sampleText = `${title} ${cleanBody}`.slice(0, 140);

    resolveMusicArt(sampleText, tagName)
      .then((data) => {
        if (isMounted && data) setResolvedArt(data);
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [thread, title, cleanBody, tagName]);

  if (!thread) return null;

  const isPlayingPreview = isPlaying && currentTrack?.preview_url === resolvedArt?.preview_url;

  function togglePreviewAudio(e) {
    e.stopPropagation();
    if (!resolvedArt?.preview_url) return;
    togglePlay({
      title: resolvedArt.title || title,
      artist: resolvedArt.artist || authorName,
      album: resolvedArt.album || null,
      artwork_url: thread?.image_url || resolvedArt?.artwork_url || "/assets/editorial/vinyl-desk.svg",
      preview_url: resolvedArt.preview_url,
      threadId: thread?.id,
    });
  }

  const artworkSrc = thread?.image_url || resolvedArt?.artwork_url || "/assets/editorial/vinyl-desk.svg";
  const canEdit = Boolean(
    currentUser &&
      (currentUser.id === thread.user_id || currentUser.username === thread.author_username) &&
      onEdit
  );

  return (
    <article
      onClick={() => onSelectThread?.(thread)}
      className="rounded-lg border border-border bg-surface-raised p-4 sm:p-5 transition-colors hover:border-border-strong cursor-pointer group"
      aria-label="Featured post"
    >
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-5 items-start">
        {/* Square artwork */}
        <div className="relative w-full sm:w-40 aspect-square rounded-md overflow-hidden border border-border bg-surface-sunken shrink-0 flex items-center justify-center">
          {(thread?.media_type === "gif" || thread?.image_url) && (
            <div
              className="absolute inset-0 bg-cover bg-center filter blur-md opacity-25 scale-110 pointer-events-none"
              style={{ backgroundImage: `url(${artworkSrc})` }}
            />
          )}
          <img
            src={artworkSrc}
            alt={resolvedArt?.title || title}
            className={`relative z-10 w-full h-full ${
              thread?.media_type === "gif" ? "object-contain" : "object-cover"
            }`}
            onError={(e) => {
              e.currentTarget.src = "/assets/editorial/vinyl-desk.svg";
            }}
          />

          {resolvedArt?.preview_url && (
            <button
              type="button"
              onClick={togglePreviewAudio}
              title={isPlayingPreview ? "Pause preview" : "Play preview"}
              aria-label={isPlayingPreview ? "Pause preview" : "Play preview"}
              className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-surface/90 backdrop-blur-sm border border-border-strong text-text hover:bg-surface flex items-center justify-center transition-colors cursor-pointer z-20"
            >
              {isPlayingPreview ? (
                <Pause className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              )}
            </button>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch gap-3">
          <div className="space-y-2">
            {/* Meta row */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="default">Featured</Badge>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTag?.({ name: tagName, id: thread?.tag_id });
                  }}
                  className="text-xs text-text-dim hover:text-text transition-colors cursor-pointer"
                >
                  c/{tagName}
                </button>
                {flair && (
                  <span className="text-xs text-text-dim">· {flair}</span>
                )}
              </div>

              {canEdit && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(thread);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-text-dim hover:text-text transition-colors cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}
            </div>

            {/* Title & body */}
            <h2 className="font-heading font-semibold text-lg sm:text-xl text-text leading-snug tracking-tight m-0">
              {title}
            </h2>

            {cleanBody && (
              <p className="text-sm text-text-muted leading-relaxed line-clamp-3 whitespace-pre-line m-0">
                {cleanBody}
              </p>
            )}

            {resolvedArt?.artist && (
              <div className="inline-flex items-center gap-1.5 text-xs text-text-dim pt-0.5">
                <Disc3 className={`w-3.5 h-3.5 ${isPlayingPreview ? "text-accent animate-spin" : ""}`} />
                <span className="truncate max-w-[260px]">
                  {resolvedArt.artist}
                  {resolvedArt.album ? ` — ${resolvedArt.album}` : resolvedArt.title ? ` — ${resolvedArt.title}` : ""}
                </span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="pt-2.5 border-t border-border flex items-center justify-between gap-3 flex-wrap">
            <Link
              to={`/profile/${thread?.author_username || authorName}`}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-2 text-xs text-text-dim hover:text-text transition-colors"
            >
              <Avatar username={authorName} src={thread?.author_avatar_url || thread?.avatar_url} size={20} />
              <span className="font-medium text-text-muted">{authorName}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatTimeAgo(thread.created_at)}</span>
              {thread?.updated_at && <span className="italic">(edited)</span>}
            </Link>

            <div className="flex items-center gap-4 text-xs text-text-dim">
              <span className="inline-flex items-center gap-1 tabular-nums">
                <MessageSquare className="w-3.5 h-3.5" />
                {replyCount}
              </span>
              <span className="inline-flex items-center gap-1 text-text-muted group-hover:text-text transition-colors font-medium">
                <span>Read</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
