import { useState, useRef, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Bell, Flame, MessageSquare, CheckCheck, Radio, Repeat, UserPlus, Loader2, Music2, Play, Pause } from "lucide-react";
import { getNotifications } from "../../api/client";
import { useAudio } from "../../context/AudioContext";

function formatTimeAgo(dateString) {
  if (!dateString) return "now";
  const date = new Date(dateString);
  const diffInSecs = Math.floor((Date.now() - date) / 1000);

  if (diffInSecs < 60) return "now";
  if (diffInSecs < 3600) return `${Math.floor(diffInSecs / 60)}m`;
  if (diffInSecs < 86400) return `${Math.floor(diffInSecs / 3600)}h`;
  if (diffInSecs < 604800) return `${Math.floor(diffInSecs / 86400)}d`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function getIconForType(type) {
  switch (type) {
    case "track_drop":
      return Music2;
    case "reply":
      return MessageSquare;
    case "like":
      return Flame;
    case "repost":
      return Repeat;
    case "friend_request":
      return UserPlus;
    default:
      return Radio;
  }
}

export default function NotificationsPanel() {
  const { currentTrack, isPlaying, playTrack, togglePlay } = useAudio();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [readIds, setReadIds] = useState(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem("nox_read_notifs") || "[]"));
    } catch {
      return new Set();
    }
  });
  const panelRef = useRef(null);

  const fetchNotifs = useCallback(async () => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setNotifications([]);
      return;
    }
    setLoading(true);
    try {
      const data = await getNotifications();
      setNotifications(Array.isArray(data) ? data : []);
    } catch {
      // quiet fail on network issues
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 45000);
    return () => clearInterval(interval);
  }, [fetchNotifs]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const unreadCount = notifications.filter((n) => !readIds.has(n.id)).length;

  function handleMarkAllRead() {
    const allIds = new Set([...readIds, ...notifications.map((n) => n.id)]);
    setReadIds(allIds);
    localStorage.setItem("nox_read_notifs", JSON.stringify([...allIds]));
  }

  function handleItemClick(id) {
    const updated = new Set(readIds);
    updated.add(id);
    setReadIds(updated);
    localStorage.setItem("nox_read_notifs", JSON.stringify([...updated]));
    setIsOpen(false);
  }

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label={`Notifications (${unreadCount} unread)`}
        className="relative h-8 w-8 flex items-center justify-center rounded-md text-text-muted hover:text-text hover:bg-surface-hover transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4 stroke-[1.75]" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-accent" />
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-10 w-80 sm:w-96 rounded-lg bg-surface-raised border border-border p-2 shadow-3 z-50 animate-slide-up text-left">
          <div className="flex items-center justify-between px-2 py-1.5 mb-1 border-b border-border">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text">Notifications</span>
              {unreadCount > 0 && (
                <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-surface-hover text-text-muted tabular-nums">
                  {unreadCount}
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-xs text-text-dim hover:text-text transition-colors cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark read</span>
              </button>
            )}
          </div>

          {loading && notifications.length === 0 ? (
            <div className="py-8 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-text-dim" />
              <span className="text-xs text-text-dim">Loading...</span>
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-text m-0">You're all caught up</p>
              <p className="text-xs text-text-dim m-0 mt-0.5">No new notifications.</p>
            </div>
          ) : (
            <div className="space-y-0.5 max-h-[340px] overflow-y-auto">
              {notifications.map((item) => {
                const Icon = getIconForType(item.type);
                const isRead = readIds.has(item.id);
                const Content = (
                  <div
                    onClick={() => handleItemClick(item.id)}
                    className={`p-2.5 rounded-md transition-colors flex gap-2.5 cursor-pointer hover:bg-surface-hover ${
                      !isRead ? "bg-surface-hover/40" : ""
                    }`}
                  >
                    <div className="shrink-0 mt-0.5 w-7 h-7 rounded-full flex items-center justify-center bg-surface text-text-muted border border-border">
                      <Icon className="w-3.5 h-3.5 stroke-[1.75]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-sm truncate ${!isRead ? "font-medium text-text" : "text-text-muted"}`}>
                          {item.title}
                        </span>
                        <span className="text-xs text-text-dim tabular-nums shrink-0">
                          {formatTimeAgo(item.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-text-dim m-0 mt-0.5 leading-snug">
                        {item.detail}
                      </p>
                    </div>

                    {item.type === "track_drop" && item.preview_url && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          const isCurrent = currentTrack?.preview_url === item.preview_url;
                          if (isCurrent && isPlaying) togglePlay();
                          else {
                            playTrack({
                              name: item.track_name || "Dropped Track",
                              artist: item.artist_name || "",
                              preview_url: item.preview_url,
                              image_url: item.album_art,
                            });
                          }
                        }}
                        className="self-center w-7 h-7 rounded-full bg-surface border border-border-strong text-text hover:bg-surface-raised flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                        title="Play preview"
                      >
                        {currentTrack?.preview_url === item.preview_url && isPlaying ? (
                          <Pause className="w-3 h-3 fill-current" />
                        ) : (
                          <Play className="w-3 h-3 fill-current ml-0.5" />
                        )}
                      </button>
                    )}
                  </div>
                );

                return item.link ? (
                  <Link key={item.id} to={item.link} className="block no-underline">
                    {Content}
                  </Link>
                ) : (
                  <div key={item.id}>{Content}</div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
