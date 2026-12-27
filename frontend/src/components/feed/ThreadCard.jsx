import { Link, useNavigate } from "react-router-dom";
import { Mic, Hash, Repeat2, Pencil } from "lucide-react";
import Avatar from "../Avatar";
import SocialActions from "../SocialActions";
import Badge from "../ui/Badge";
import { cn } from "../../lib/cn";

function formatTimeAgo(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  const diffInSecs = Math.floor((Date.now() - date) / 1000);

  if (diffInSecs < 60) return "now";
  if (diffInSecs < 3600) return `${Math.floor(diffInSecs / 60)}m`;
  if (diffInSecs < 86400) return `${Math.floor(diffInSecs / 3600)}h`;
  if (diffInSecs < 604800) return `${Math.floor(diffInSecs / 86400)}d`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function ThreadCard({
  thread,
  tag,
  onSelect,
  onSelectTag,
  onEdit,
  currentUser,
  className,
}) {
  const navigate = useNavigate();
  const authorName = thread.author_name || thread.username || `user_${thread.user_id || 1}`;
  const authorHandle = authorName.toLowerCase().replace(/\s+/g, "_");
  const tagInfo = tag || (thread.tag_name ? { id: thread.tag_id, name: thread.tag_name, type: thread.tag_type } : null);

  const isAuthor = Boolean(
    currentUser &&
      ((currentUser.id && thread.user_id && currentUser.id === thread.user_id) ||
        (currentUser.username &&
          (thread.author_username === currentUser.username || thread.author_name === currentUser.username)))
  );

  const flairMatch = thread.body?.match(/^\[(.*?)\]\s*(.*)/s);
  const flair = flairMatch ? flairMatch[1] : null;
  const cleanBody = flairMatch ? flairMatch[2] : thread.body;

  return (
    <article
      onClick={onSelect}
      className={cn(
        "group relative p-4 bg-surface hover:bg-surface-raised/50 transition-colors duration-150 cursor-pointer flex flex-col gap-1.5 text-left",
        className
      )}
    >
      {thread.is_repost && (
        <div className="flex items-center gap-1.5 text-xs text-text-dim mb-0.5 pl-12">
          <Repeat2 className="w-3.5 h-3.5" />
          <span>{thread.reposted_by ? `${thread.reposted_by} reposted` : "Reposted"}</span>
        </div>
      )}

      <div className="flex gap-3 w-full">
        <div className="shrink-0 pt-0.5">
          <Link
            to={`/profile/${thread.author_username || authorName}`}
            onClick={(e) => e.stopPropagation()}
            className="block hover:opacity-85 transition-opacity"
            title={`@${authorHandle}`}
          >
            <Avatar
              username={authorName}
              src={thread.author_avatar_url || thread.avatar_url}
              size={38}
            />
          </Link>
        </div>

        <div className="min-w-0 flex-1 flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
            <div className="flex items-baseline gap-1.5 min-w-0 text-sm">
              <Link
                to={`/profile/${thread.author_username || authorName}`}
                onClick={(e) => e.stopPropagation()}
                className="font-medium text-text truncate hover:underline"
              >
                {authorName}
              </Link>
              <Link
                to={`/profile/${thread.author_username || authorName}`}
                onClick={(e) => e.stopPropagation()}
                className="text-xs text-text-dim truncate hover:text-text-muted"
              >
                @{authorHandle}
              </Link>
              <span className="text-text-dim text-xs" aria-hidden="true">·</span>
              <span className="text-xs text-text-dim tabular-nums shrink-0">
                {formatTimeAgo(thread.created_at)}
              </span>
              {thread.updated_at && (
                <span className="text-[11px] text-text-dim italic" title={new Date(thread.updated_at).toLocaleString()}>
                  (edited)
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isAuthor && onEdit && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(thread);
                  }}
                  title="Edit post"
                  className="inline-flex items-center gap-1 text-xs text-text-dim hover:text-text transition-colors cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}

              {tagInfo && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onSelectTag) {
                      onSelectTag(tagInfo);
                    } else if (tagInfo?.name) {
                      navigate(`/c/${encodeURIComponent(tagInfo.name)}`);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <Badge className="hover:text-text hover:border-border-strong">
                    {tagInfo.type === "artist" ? (
                      <Mic className="w-2.5 h-2.5" />
                    ) : (
                      <Hash className="w-2.5 h-2.5" />
                    )}
                    <span>c/{tagInfo.name}</span>
                  </Badge>
                </button>
              )}
            </div>
          </div>

          {/* Title & Body */}
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              {flair && <Badge variant="outline">{flair}</Badge>}
              <h2 className="font-heading font-semibold text-[15px] text-text leading-snug tracking-tight m-0">
                {thread.title}
              </h2>
            </div>

            {cleanBody && (
              <p className="text-sm text-text-muted leading-relaxed line-clamp-4 whitespace-pre-line m-0">
                {cleanBody}
              </p>
            )}

            {thread.image_url && (
              <div
                className="mt-2.5 rounded-lg overflow-hidden border border-border bg-surface-sunken max-h-[440px] w-full flex items-center justify-center relative"
                onClick={(e) => e.stopPropagation()}
              >
                {thread.media_type === "video" ? (
                  <video
                    src={thread.image_url}
                    controls
                    preload="metadata"
                    className="max-h-[440px] w-auto max-w-full object-contain bg-black"
                  />
                ) : (
                  <>
                    <div
                      className="absolute inset-0 bg-cover bg-center filter blur-xl opacity-15 scale-110 pointer-events-none"
                      style={{ backgroundImage: `url(${thread.image_url})` }}
                    />
                    <img
                      src={thread.image_url}
                      alt={thread.title || "Attached media"}
                      loading="lazy"
                      className="relative z-10 max-h-[440px] w-auto max-w-full object-contain block mx-auto"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                    {(thread.media_type === "gif" ||
                      thread.image_url.toLowerCase().includes(".gif") ||
                      thread.image_url.toLowerCase().includes("giphy") ||
                      thread.image_url.toLowerCase().includes("tenor")) && (
                      <span className="absolute bottom-2 left-2 z-20 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-medium text-text pointer-events-none">
                        GIF
                      </span>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="mt-2.5 pt-1 flex items-center justify-between">
            <SocialActions
              id={thread.id}
              type="thread"
              replyCount={thread.post_count || 0}
              initialLikes={thread.likes_count || 0}
              initialReposts={thread.reposts_count || 0}
              isLiked={thread.is_liked}
              isReposted={thread.is_reposted}
              isBookmarked={thread.is_bookmarked}
            />
          </div>
        </div>
      </div>
    </article>
  );
}
