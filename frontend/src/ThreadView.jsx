import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Send, Heart, MessageSquare, Pencil, Trash2 } from "lucide-react";
import { getPosts, createPost, updatePost, deleteThread, deletePost } from "./api/client";
import { useToast } from "./components/Toast";
import Avatar from "./components/Avatar";
import SocialActions from "./components/SocialActions";
import Button from "./components/ui/Button";
import Badge from "./components/ui/Badge";
import EmptyState from "./components/ui/EmptyState";
import EditPostModal from "./components/composer/EditPostModal";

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

export default function ThreadView({ thread: initialThread, onBack, user, onThreadUpdated }) {
  const { addToast } = useToast();
  const [thread, setThread] = useState(initialThread);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [isEditingThread, setIsEditingThread] = useState(false);
  const [editingPostId, setEditingPostId] = useState(null);
  const [editBody, setEditBody] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    setThread(initialThread);
  }, [initialThread]);

  useEffect(() => {
    loadPosts();
  }, [thread?.id]);

  async function loadPosts() {
    if (!thread?.id) return;
    setLoading(true);
    try {
      const data = await getPosts(thread.id);
      setPosts(data || []);
    } catch (err) {
      addToast(err.message || "Couldn't load replies", "error");
    } finally {
      setLoading(false);
    }
  }

  function startEditingPost(post) {
    setEditingPostId(post.id);
    setEditBody(post.body || "");
  }

  function cancelEditingPost() {
    setEditingPostId(null);
    setEditBody("");
  }

  async function handleSavePostEdit(postId) {
    if (!editBody.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      const updated = await updatePost(postId, editBody.trim());
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, body: updated.body, updated_at: updated.updated_at } : p))
      );
      addToast("Reply updated");
      setEditingPostId(null);
      setEditBody("");
    } catch (err) {
      addToast(err.message || "Couldn't update reply", "error");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleReply(e) {
    e.preventDefault();
    if (!reply.trim() || submitting) return;

    setSubmitting(true);
    try {
      await createPost(thread.id, reply.trim());
      setReply("");
      addToast("Reply posted");
      loadPosts();
    } catch (err) {
      addToast(err.message || "Couldn't post reply", "error");
    } finally {
      setSubmitting(false);
    }
  }

  function handleKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      handleReply(e);
    }
  }

  async function handleDeleteThread() {
    if (!window.confirm("Delete this post?")) return;
    try {
      await deleteThread(thread.id);
      addToast("Post deleted");
      onBack();
    } catch (err) {
      addToast(err.message || "Couldn't delete post", "error");
    }
  }

  async function handleDeletePost(postId) {
    if (!window.confirm("Delete this reply?")) return;
    try {
      await deletePost(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      addToast("Reply deleted");
    } catch (err) {
      addToast(err.message || "Couldn't delete reply", "error");
    }
  }

  const threadAuthor = thread.author_name || thread.username || `user_${thread.user_id}`;
  const authorHandle = threadAuthor.toLowerCase().replace(/\s+/g, "_");
  const isThreadAuthor = Boolean(
    user &&
      ((user.id && thread.user_id && user.id === thread.user_id) ||
        (user.username && (thread.author_username === user.username || thread.author_name === user.username)))
  );

  return (
    <div className="max-w-[720px] mx-auto w-full space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm text-text-dim hover:text-text transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      {/* Main post */}
      <article className="rounded-lg border border-border bg-surface-raised p-5 text-left space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to={`/profile/${thread.author_username || threadAuthor}`} className="shrink-0">
              <Avatar username={threadAuthor} src={thread.author_avatar_url || thread.avatar_url} size={38} />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Link
                  to={`/profile/${thread.author_username || threadAuthor}`}
                  className="text-sm font-medium text-text hover:underline truncate"
                >
                  {threadAuthor}
                </Link>
                <Badge>OP</Badge>
              </div>
              <div className="flex items-baseline gap-1.5 text-xs text-text-dim">
                <Link to={`/profile/${thread.author_username || threadAuthor}`} className="hover:text-text-muted truncate">
                  @{authorHandle}
                </Link>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatTimeAgo(thread.created_at)}</span>
                {thread.updated_at && (
                  <span className="italic" title={new Date(thread.updated_at).toLocaleString()}>
                    (edited)
                  </span>
                )}
              </div>
            </div>
          </div>

          {isThreadAuthor && (
            <div className="flex items-center gap-1.5 shrink-0">
              <Button size="sm" variant="ghost" onClick={() => setIsEditingThread(true)}>
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </Button>
              <Button size="sm" variant="ghost" onClick={handleDeleteThread} className="hover:text-danger hover:bg-danger-muted">
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h1 className="font-heading font-semibold text-xl sm:text-2xl text-text leading-snug tracking-tight m-0">
            {thread.title}
          </h1>
          <p className="text-[15px] text-text-muted leading-relaxed whitespace-pre-line m-0">
            {thread.body}
          </p>
        </div>

        {thread.image_url && (
          <div className="rounded-lg overflow-hidden border border-border bg-surface-sunken relative flex items-center justify-center max-h-[540px] w-full">
            {thread.media_type === "video" ? (
              <video
                src={thread.image_url}
                controls
                className="max-h-[540px] w-auto max-w-full object-contain bg-black"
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
                  className="relative z-10 max-h-[540px] w-auto max-w-full object-contain mx-auto block"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
                {(thread.media_type === "gif" ||
                  thread.image_url.toLowerCase().includes(".gif") ||
                  thread.image_url.toLowerCase().includes("giphy") ||
                  thread.image_url.toLowerCase().includes("tenor")) && (
                  <span className="absolute bottom-2.5 left-2.5 z-20 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-medium text-text pointer-events-none">
                    GIF
                  </span>
                )}
              </>
            )}
          </div>
        )}

        <div className="pt-3 border-t border-border">
          <SocialActions
            id={thread.id}
            type="thread"
            replyCount={posts.length}
            initialLikes={thread.likes_count || 0}
            initialReposts={thread.reposts_count || 0}
            isLiked={thread.is_liked}
            isReposted={thread.is_reposted}
            isBookmarked={thread.is_bookmarked}
          />
        </div>
      </article>

      {/* Reply composer */}
      <form onSubmit={handleReply} className="rounded-lg border border-border bg-surface p-4 flex gap-3">
        <div className="pt-0.5 shrink-0">
          <Avatar username={user?.username || "me"} src={user?.avatar_url} size={32} />
        </div>
        <div className="flex-1 space-y-2.5">
          <textarea
            placeholder="Write a reply..."
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={submitting}
            rows={2}
            className="w-full rounded-md border border-border bg-surface-sunken px-3 py-2 text-sm text-text placeholder:text-text-dim outline-none focus:border-border-hover transition-colors resize-none"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-text-dim">
              Ctrl+Enter to send
            </span>
            <Button type="submit" variant="primary" size="sm" disabled={submitting || !reply.trim()}>
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? "Sending..." : "Reply"}</span>
            </Button>
          </div>
        </div>
      </form>

      {/* Replies */}
      <section className="space-y-3">
        <h2 className="text-sm font-medium text-text m-0 px-0.5">
          Replies <span className="text-text-dim tabular-nums ml-1">{posts.length}</span>
        </h2>

        {loading ? (
          <div className="rounded-lg border border-border bg-surface p-6 text-center text-text-dim text-sm">
            Loading replies...
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface">
            <EmptyState
              icon={MessageSquare}
              title="No replies yet"
              description="Be the first to respond."
            />
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-surface overflow-hidden divide-y divide-border">
            {posts.map((post) => {
              const replyAuthor =
                post.author_username ||
                post.username ||
                post.author_name ||
                (user?.id === post.user_id ? user.username : null) ||
                `user_${post.user_id}`;
              const isOP = post.user_id === thread.user_id;
              const isPostAuthor = Boolean(
                user &&
                  ((user.id && post.user_id && user.id === post.user_id) ||
                    (user.username && (post.username === user.username || post.author_username === user.username)))
              );
              const isEditingThisPost = editingPostId === post.id;

              return (
                <div key={post.id} className="p-4 flex gap-3 text-left">
                  <div className="shrink-0 pt-0.5">
                    <Link to={`/profile/${replyAuthor}`}>
                      <Avatar username={replyAuthor} src={post.author_avatar_url || post.avatar_url} size={32} />
                    </Link>
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-1.5 flex-wrap text-sm">
                        <Link to={`/profile/${replyAuthor}`} className="font-medium text-text hover:underline">
                          {replyAuthor}
                        </Link>
                        {isOP && <Badge>OP</Badge>}
                        <span className="text-xs text-text-dim tabular-nums">{formatTimeAgo(post.created_at)}</span>
                        {post.updated_at && (
                          <span className="text-[11px] text-text-dim italic">(edited)</span>
                        )}
                      </div>

                      {isPostAuthor && !isEditingThisPost && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditingPost(post)}
                            className="p-1 text-text-dim hover:text-text rounded hover:bg-surface-hover transition-colors cursor-pointer"
                            title="Edit reply"
                            aria-label="Edit reply"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePost(post.id)}
                            className="p-1 text-text-dim hover:text-danger rounded hover:bg-danger-muted transition-colors cursor-pointer"
                            title="Delete reply"
                            aria-label="Delete reply"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {isEditingThisPost ? (
                      <div className="space-y-2 pt-1">
                        <textarea
                          value={editBody}
                          onChange={(e) => setEditBody(e.target.value)}
                          disabled={savingEdit}
                          rows={3}
                          className="w-full rounded-md border border-border bg-surface-sunken px-3 py-2 text-sm text-text outline-none focus:border-border-hover transition-colors resize-none"
                          autoFocus
                        />
                        <div className="flex items-center justify-end gap-2">
                          <Button type="button" variant="ghost" size="sm" onClick={cancelEditingPost} disabled={savingEdit}>
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            onClick={() => handleSavePostEdit(post.id)}
                            disabled={savingEdit || !editBody.trim()}
                          >
                            {savingEdit ? "Saving..." : "Save"}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-sm text-text-muted leading-relaxed whitespace-pre-line m-0">
                          {post.body}
                        </p>
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 text-xs text-text-dim hover:text-text transition-colors cursor-pointer pt-0.5"
                          onClick={() => addToast("Liked reply")}
                        >
                          <Heart className="w-3.5 h-3.5" />
                          <span>Like</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {isEditingThread && (
        <EditPostModal
          isOpen={isEditingThread}
          thread={thread}
          user={user}
          onClose={() => setIsEditingThread(false)}
          onSuccess={(updated) => {
            setThread(updated);
            onThreadUpdated?.(updated);
          }}
        />
      )}
    </div>
  );
}
