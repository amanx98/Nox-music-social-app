import { useState, useEffect, useCallback, useMemo } from "react";
import { useOutletContext, useSearchParams, Link, useParams, useNavigate } from "react-router-dom";
import { useAudio } from "../context/AudioContext";
import {
  User,
  LayoutGrid,
  BarChart2,
  Settings,
  Edit2,
  Check,
  Zap,
  CheckCircle2,
  XCircle,
  X,
  ArrowRight,
  Sparkles,
  Clock,
  MessageSquare,
  Repeat2,
  Heart,
  Bookmark,
  FileText,
  Camera,
  Upload,
  Trash2,
  Radio,
  Disc,
  Play,
  Pause,
  Music2,
  UserPlus,
  UserCheck,
  UserX,
  Users,
  Send,
  RefreshCw,
  Loader2,
} from "lucide-react";
import QuiltGallery from "../QuiltGallery";
import TopAlbums from "../TopAlbums";
import TopArtists from "../TopArtists";
import ThemeSelector from "../components/ThemeSelector";
import Avatar from "../components/Avatar";
import ThreadCard from "../components/feed/ThreadCard";
import TasteComparisonModal from "../components/curation/TasteComparisonModal";
import TrackDropModal from "../components/curation/TrackDropModal";
import {
  apiRequest,
  getUserThreads,
  getUserLikes,
  getUserBookmarks,
  getUserReposts,
  getUserReplies,
  uploadAvatar,
  uploadBanner,
  updateProfile,
  resolveImageUrl,
  getNowPlaying,
  getLastfmStatus,
  getUserProfile,
  getUserFollowers,
  getUserFollowing,
  getUserFriends,
  followUser,
  unfollowUser,
  sendFriendRequest,
  acceptFriendRequest,
  declineFriendRequest,
  cancelFriendRequest,
  removeFriend,
  getFriendRequests,
  getTasteMatch,
  getTrackDrops,
  markTrackDropRead,
} from "../api/client";
import { useToast } from "../components/Toast";
import Button from "../components/ui/Button";
import ErrorBoundary from "../components/ErrorBoundary";
import { cn } from "../lib/cn";

function formatTimeAgo(dateString) {
  if (!dateString) return "Recently";
  const date = new Date(dateString);
  const now = new Date();
  const diffInSecs = Math.floor((now - date) / 1000);

  if (diffInSecs < 60) return "just now";
  if (diffInSecs < 3600) return `${Math.floor(diffInSecs / 60)}m`;
  if (diffInSecs < 86400) return `${Math.floor(diffInSecs / 3600)}h`;
  if (diffInSecs < 604800) return `${Math.floor(diffInSecs / 86400)}d`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function EmptyState({ icon: Icon, title, description, buttonText, buttonLink }) {
  return (
    <div className="p-10 text-center flex flex-col items-center justify-center">
      <div className="w-10 h-10 rounded-md bg-surface-raised border border-border flex items-center justify-center text-text-dim mb-3">
        <Icon className="w-5 h-5 stroke-[1.75]" />
      </div>
      <h3 className="font-heading font-bold text-sm text-text mb-1">
        {title}
      </h3>
      <p className="font-sans text-xs text-text-muted max-w-xs mb-4">
        {description}
      </p>
      {buttonText && (
        <Link
          to={buttonLink || "/"}
          className="h-8 px-4 rounded-md bg-accent text-black hover:bg-accent-hover hover:text-black font-heading font-bold text-xs inline-flex items-center justify-center transition-all active:translate-y-px cursor-pointer shadow-1"
        >
          {buttonText}
        </Link>
      )}
    </div>
  );
}

function LoadingSkeleton({ count = 3 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="p-4 flex gap-3.5 animate-pulse" aria-busy="true">
          <div className="w-12 h-12 rounded bg-surface-raised shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3 bg-surface-raised rounded w-1/4" />
            <div className="h-4 bg-surface-raised rounded w-3/4" />
            <div className="h-3 bg-surface-raised rounded w-1/2" />
          </div>
        </div>
      ))}
    </>
  );
}

export default function ProfilePage({ user: propUser, initialTab = "posts", onLogout: _onLogout }) {
  const { addToast } = useToast();
  const outlet = useOutletContext?.() || {};
  const navigate = useNavigate();
  const { currentTrack, isPlaying, togglePlay } = useAudio();
  const user = propUser || outlet.user || {};
  const userId = user?.id ?? "guest";
  const username = user?.username || "Listener";

  const { username: routeUsername } = useParams();
  const isSelf = !routeUsername || Boolean(user?.username && routeUsername.toLowerCase() === user.username.toLowerCase());
  const displayUsername = isSelf ? (user?.username || "Listener") : routeUsername;

  // Real database profile & social graph state
  const [profileData, setProfileData] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  // Community lists
  const [friendsList, setFriendsList] = useState([]);
  const [friendsListLoading, setFriendsListLoading] = useState(false);
  const [followersList, setFollowersList] = useState([]);
  const [followersListLoading, setFollowersListLoading] = useState(false);
  const [followingList, setFollowingList] = useState([]);
  const [followingListLoading, setFollowingListLoading] = useState(false);
  const [friendRequests, setFriendRequests] = useState([]);
  const [friendRequestsLoading, setFriendRequestsLoading] = useState(false);

  // Taste Match & Music Drops State
  const [tasteMatchData, setTasteMatchData] = useState(null);
  const [isTasteModalOpen, setIsTasteModalOpen] = useState(false);
  const [isDropModalOpen, setIsDropModalOpen] = useState(false);
  const [trackDrops, setTrackDrops] = useState([]);
  const [trackDropsLoading, setTrackDropsLoading] = useState(false);

  // Load taste match when visiting another user's profile
  useEffect(() => {
    if (!isSelf && displayUsername && user?.id && user.id !== "guest") {
      getTasteMatch(displayUsername)
        .then((data) => setTasteMatchData(data))
        .catch(() => setTasteMatchData(null));
    } else {
      setTasteMatchData(null);
    }
  }, [isSelf, displayUsername, user?.id]);

  // Load track drops inbox
  const loadTrackDrops = useCallback(async () => {
    if (!user?.id || user.id === "guest") return;
    setTrackDropsLoading(true);
    try {
      const data = await getTrackDrops();
      setTrackDrops(Array.isArray(data) ? data : []);
    } catch {
      // quiet fail
    } finally {
      setTrackDropsLoading(false);
    }
  }, [user?.id]);

  const incomingRequests = useMemo(() => {
    return friendRequests.filter((r) => r.receiver_id === user?.id);
  }, [friendRequests, user?.id]);

  const outgoingRequests = useMemo(() => {
    return friendRequests.filter((r) => r.sender_id === user?.id);
  }, [friendRequests, user?.id]);

  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(() => tabParam || initialTab || "posts");

  useEffect(() => {
    setActiveTab(tabParam || initialTab || "posts");
  }, [tabParam, initialTab]);

  function handleTabChange(tabKey) {
    setActiveTab(tabKey);
    if (tabKey === "posts") {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("tab");
      setSearchParams(nextParams, { replace: true });
    } else {
      setSearchParams({ tab: tabKey }, { replace: true });
    }
  }

  // Profile bio and tags state
  const [bio, setBio] = useState(() => {
    return localStorage.getItem(`nox_bio_${userId}`) || "Crate digger & vinyl enthusiast exploring soundscapes on Nox.";
  });
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [bioInput, setBioInput] = useState(bio);

  const [tags, setTags] = useState(() => {
    try {
      const saved = localStorage.getItem(`nox_tags_${userId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore corrupted data
    }
    return ["Shoegaze", "Post-Punk", "Ambient", "Jazz Fusion"];
  });
  const [newTag, setNewTag] = useState("");

  const [customAvatar, setCustomAvatar] = useState(() => {
    return localStorage.getItem(`nox_avatar_${userId}`) || "";
  });
  const [avatarUrl, setAvatarUrl] = useState(() => {
    return user?.avatar_url || localStorage.getItem(`nox_avatar_img_${userId}`) || "";
  });
  const [bannerUrl, setBannerUrl] = useState(() => {
    return user?.banner_url || localStorage.getItem(`nox_banner_img_${userId}`) || "";
  });
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [showBannerModal, setShowBannerModal] = useState(false);
  const [avatarModalTab, setAvatarModalTab] = useState("photo");
  const [avatarUrlInput, setAvatarUrlInput] = useState("");
  const [bannerUrlInput, setBannerUrlInput] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  // Banner mode: "custom" vs "now_playing"
  const [bannerMode, setBannerMode] = useState(() => {
    return localStorage.getItem(`nox_banner_mode_${userId}`) || "custom";
  });
  const [nowPlaying, setNowPlaying] = useState(null);
  const isPlayingPreview = Boolean(
    isPlaying &&
    nowPlaying?.preview_url &&
    currentTrack?.preview_url === nowPlaying.preview_url
  );

  const fetchNowPlaying = useCallback(async () => {
    if (!displayUsername || displayUsername === "Listener" || displayUsername === "guest") return;
    try {
      const data = await getNowPlaying(displayUsername);
      if (data?.name && data?.artist) {
        setNowPlaying(data);
      } else {
        setNowPlaying(null);
      }
    } catch {
      // Ignore
    }
  }, [displayUsername]);

  useEffect(() => {
    fetchNowPlaying();
    const interval = setInterval(fetchNowPlaying, 20000);
    return () => clearInterval(interval);
  }, [fetchNowPlaying]);

  function handleSetBannerMode(mode) {
    setBannerMode(mode);
    localStorage.setItem(`nox_banner_mode_${userId}`, mode);
    if (username) localStorage.setItem(`nox_banner_mode_${username}`, mode);
    if (mode === "now_playing") {
      fetchNowPlaying();
      addToast("Live Now Playing banner active!");
    } else {
      addToast("Custom banner active!");
    }
  }

  function togglePreview(e) {
    e?.stopPropagation();
    if (!nowPlaying?.preview_url) return;
    togglePlay({
      id: `profile-${nowPlaying.name}-${nowPlaying.artist}`,
      name: nowPlaying.name,
      artist: nowPlaying.artist,
      album: nowPlaying.album,
      preview_url: nowPlaying.preview_url,
      album_art: nowPlaying.album_art || nowPlaying.image || "",
    });
  }

  useEffect(() => {
    if (user?.avatar_url !== undefined) {
      setAvatarUrl(user.avatar_url || "");
    }
    if (user?.banner_url !== undefined) {
      setBannerUrl(user.banner_url || "");
    }
    if (user?.bio !== undefined && user?.bio !== null) {
      setBio(user.bio);
      setBioInput(user.bio);
    }
  }, [user?.avatar_url, user?.banner_url, user?.bio]);

  const [lastfmConnected, setLastfmConnected] = useState(() => {
    return localStorage.getItem("lastfm_connected") === "true";
  });

  const [spotlightMode, setSpotlightMode] = useState(() => {
    try {
      return localStorage.getItem("nox_topster_spotlight_mode") || "all_time";
    } catch {
      return "all_time";
    }
  });

  // Twitter-style social streams state
  const [userThreads, setUserThreads] = useState([]);
  const [userThreadsLoading, setUserThreadsLoading] = useState(false);

  const [userReplies, setUserReplies] = useState([]);
  const [userRepliesLoading, setUserRepliesLoading] = useState(false);

  const [userReposts, setUserReposts] = useState([]);
  const [userRepostsLoading, setUserRepostsLoading] = useState(false);

  const [userLikes, setUserLikes] = useState([]);
  const [userLikesLoading, setUserLikesLoading] = useState(false);

  const [userBookmarks, setUserBookmarks] = useState([]);
  const [userBookmarksLoading, setUserBookmarksLoading] = useState(false);

  // Sync spotlight mode across tabs
  useEffect(() => {
    function handleModeSync(e) {
      const nextMode = e.detail || (e.key === "nox_topster_spotlight_mode" ? e.newValue : null);
      if (nextMode && (nextMode === "all_time" || nextMode === "latest")) {
        setSpotlightMode(nextMode);
      }
    }
    window.addEventListener("nox-spotlight-mode-change", handleModeSync);
    window.addEventListener("storage", handleModeSync);
    return () => {
      window.removeEventListener("nox-spotlight-mode-change", handleModeSync);
      window.removeEventListener("storage", handleModeSync);
    };
  }, []);

  function handleSpotlightModeChange(newMode) {
    if (newMode === spotlightMode) return;
    setSpotlightMode(newMode);
    try {
      localStorage.setItem("nox_topster_spotlight_mode", newMode);
    } catch {}
    window.dispatchEvent(new CustomEvent("nox-spotlight-mode-change", { detail: newMode }));
    addToast(newMode === "latest" ? "Spotlight set to Latest Topster" : "Spotlight set to All Time");
  }

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("lastfm_success") === "true" || urlParams.get("lastfm") === "connected") {
      setLastfmConnected(true);
      localStorage.setItem("lastfm_connected", "true");
      addToast("Last.fm account connected");
      window.history.replaceState({}, document.title, window.location.pathname);
    } else {
      getLastfmStatus()
        .then((res) => {
          if (res?.connected) {
            setLastfmConnected(true);
            localStorage.setItem("lastfm_connected", "true");
          }
        })
        .catch(() => {});
    }
  }, [addToast]);

  // Social data fetchers
  const loadPosts = useCallback(async () => {
    const targetUid = isSelf ? userId : profileData?.id;
    if (!targetUid || targetUid === "guest") return;
    setUserThreadsLoading(true);
    try {
      const data = await getUserThreads(targetUid, true);
      setUserThreads(Array.isArray(data) ? data : []);
    } catch {
      setUserThreads([]);
    } finally {
      setUserThreadsLoading(false);
    }
  }, [isSelf, userId, profileData?.id]);

  const loadReplies = useCallback(async () => {
    const targetUid = isSelf ? userId : profileData?.id;
    if (!targetUid || targetUid === "guest") return;
    setUserRepliesLoading(true);
    try {
      const data = await getUserReplies(targetUid);
      setUserReplies(Array.isArray(data) ? data : []);
    } catch {
      setUserReplies([]);
    } finally {
      setUserRepliesLoading(false);
    }
  }, [isSelf, userId, profileData?.id]);

  const loadReposts = useCallback(async () => {
    const targetUid = isSelf ? userId : profileData?.id;
    if (!targetUid || targetUid === "guest") return;
    setUserRepostsLoading(true);
    try {
      const data = await getUserReposts(targetUid);
      setUserReposts(Array.isArray(data) ? data : []);
    } catch {
      setUserReposts([]);
    } finally {
      setUserRepostsLoading(false);
    }
  }, [isSelf, userId, profileData?.id]);

  const loadLikes = useCallback(async () => {
    const targetUid = isSelf ? userId : profileData?.id;
    if (!targetUid || targetUid === "guest") return;
    setUserLikesLoading(true);
    try {
      const data = await getUserLikes(targetUid);
      setUserLikes(Array.isArray(data) ? data : []);
    } catch {
      setUserLikes([]);
    } finally {
      setUserLikesLoading(false);
    }
  }, [isSelf, userId, profileData?.id]);

  const loadBookmarks = useCallback(async () => {
    setUserBookmarksLoading(true);
    try {
      const data = await getUserBookmarks();
      setUserBookmarks(Array.isArray(data) ? data : []);
    } catch {
      setUserBookmarks([]);
    } finally {
      setUserBookmarksLoading(false);
    }
  }, []);

  // Community lists loaders
  const loadFriends = useCallback(async () => {
    const target = isSelf ? user?.username : routeUsername;
    if (!target) return;
    setFriendsListLoading(true);
    try {
      const data = await getUserFriends(target);
      setFriendsList(Array.isArray(data) ? data : []);
    } catch {
      setFriendsList([]);
    } finally {
      setFriendsListLoading(false);
    }
  }, [isSelf, user?.username, routeUsername]);

  const loadFollowers = useCallback(async () => {
    const target = isSelf ? user?.username : routeUsername;
    if (!target) return;
    setFollowersListLoading(true);
    try {
      const data = await getUserFollowers(target);
      setFollowersList(Array.isArray(data) ? data : []);
    } catch {
      setFollowersList([]);
    } finally {
      setFollowersListLoading(false);
    }
  }, [isSelf, user?.username, routeUsername]);

  const loadFollowing = useCallback(async () => {
    const target = isSelf ? user?.username : routeUsername;
    if (!target) return;
    setFollowingListLoading(true);
    try {
      const data = await getUserFollowing(target);
      setFollowingList(Array.isArray(data) ? data : []);
    } catch {
      setFollowingList([]);
    } finally {
      setFollowingListLoading(false);
    }
  }, [isSelf, user?.username, routeUsername]);

  const loadFriendRequests = useCallback(async () => {
    if (!isSelf || !user?.id) return;
    setFriendRequestsLoading(true);
    try {
      const data = await getFriendRequests();
      setFriendRequests(Array.isArray(data) ? data : []);
    } catch {
      setFriendRequests([]);
    } finally {
      setFriendRequestsLoading(false);
    }
  }, [isSelf, user?.id]);

  // Load target public profile and initialize
  useEffect(() => {
    const targetName = isSelf ? user?.username : routeUsername;
    if (!targetName) return;

    setLoadingProfile(true);
    getUserProfile(targetName)
      .then((data) => {
        setProfileData(data);
      })
      .catch((err) => {
        if (!isSelf) {
          addToast(err.message || "Failed to load user profile", "error");
        }
      })
      .finally(() => {
        setLoadingProfile(false);
      });

    if (isSelf) {
      loadFriendRequests();
    }
  }, [isSelf, routeUsername, user?.username, addToast, loadFriendRequests]);

  // Social action handlers
  async function handleToggleFollow() {
    if (!profileData?.id) return;
    if (!user?.id || user.id === "guest") {
      if (outlet.onOpenAuth) outlet.onOpenAuth();
      else addToast("Please sign in to follow tastemakers", "info");
      return;
    }
    const willFollow = !profileData.is_following;
    setProfileData((prev) => ({
      ...prev,
      is_following: willFollow,
      followers_count: willFollow ? ((prev?.followers_count || 0) + 1) : Math.max(0, (prev?.followers_count || 1) - 1),
    }));
    try {
      if (willFollow) {
        await followUser(profileData.id);
        addToast(`Followed @${displayUsername}`);
      } else {
        await unfollowUser(profileData.id);
        addToast(`Unfollowed @${displayUsername}`);
      }
      loadFollowers();
    } catch (err) {
      setProfileData((prev) => ({
        ...prev,
        is_following: !willFollow,
        followers_count: willFollow ? Math.max(0, (prev?.followers_count || 1) - 1) : ((prev?.followers_count || 0) + 1),
      }));
      addToast(err.message || "Failed to update follow", "error");
    }
  }

  async function handleSendFriendRequest() {
    if (!profileData?.id) return;
    if (!user?.id || user.id === "guest") {
      if (outlet.onOpenAuth) outlet.onOpenAuth();
      else addToast("Please sign in to connect with friends", "info");
      return;
    }
    setProfileData((prev) => ({ ...prev, friendship_status: "pending_sent" }));
    try {
      const res = await sendFriendRequest(profileData.id);
      setProfileData((prev) => ({
        ...prev,
        friendship_status: res.status,
        friendship_id: res.friendship_id,
        friends_count: res.friends_count,
      }));
      addToast(res.status === "friends" ? `You and @${displayUsername} are now friends!` : "Friend request sent!");
    } catch (err) {
      setProfileData((prev) => ({ ...prev, friendship_status: "none" }));
      addToast(err.message || "Failed to send friend request", "error");
    }
  }

  async function handleAcceptFriendRequest(reqId) {
    const fId = reqId || profileData?.friendship_id;
    if (!fId) return;
    try {
      const res = await acceptFriendRequest(fId);
      if (profileData) {
        setProfileData((prev) => ({
          ...prev,
          friendship_status: "friends",
          friends_count: res.friends_count,
        }));
      }
      addToast("Friend request accepted!");
      loadFriendRequests();
      loadFriends();
    } catch (err) {
      addToast(err.message || "Failed to accept friend request", "error");
    }
  }

  async function handleDeclineFriendRequest(reqId) {
    const fId = reqId || profileData?.friendship_id;
    if (!fId) return;
    try {
      await declineFriendRequest(fId);
      if (profileData) {
        setProfileData((prev) => ({ ...prev, friendship_status: "none", friendship_id: null }));
      }
      addToast("Friend request declined");
      loadFriendRequests();
    } catch (err) {
      addToast(err.message || "Failed to decline friend request", "error");
    }
  }

  async function handleCancelFriendRequest(reqId) {
    const fId = reqId || profileData?.friendship_id;
    if (!fId) return;
    try {
      await cancelFriendRequest(fId);
      if (profileData) {
        setProfileData((prev) => ({ ...prev, friendship_status: "none", friendship_id: null }));
      }
      addToast("Friend request cancelled");
      loadFriendRequests();
    } catch (err) {
      addToast(err.message || "Failed to cancel friend request", "error");
    }
  }

  async function handleRemoveFriend(targetId) {
    const uId = targetId || profileData?.id;
    if (!uId) return;
    try {
      const res = await removeFriend(uId);
      if (profileData && profileData.id === uId) {
        setProfileData((prev) => ({
          ...prev,
          friendship_status: "none",
          friendship_id: null,
          friends_count: res.friends_count,
        }));
      }
      addToast("Friend removed");
      loadFriends();
    } catch (err) {
      addToast(err.message || "Failed to remove friend", "error");
    }
  }

  // Fetch active tab data
  useEffect(() => {
    if (activeTab === "posts") loadPosts();
    else if (activeTab === "replies") loadReplies();
    else if (activeTab === "reposts") loadReposts();
    else if (activeTab === "likes") loadLikes();
    else if (activeTab === "bookmarks") loadBookmarks();
    else if (activeTab === "friends") loadFriends();
    else if (activeTab === "followers") loadFollowers();
    else if (activeTab === "following") loadFollowing();
    else if (activeTab === "requests") loadFriendRequests();
    else if (activeTab === "inbox") loadTrackDrops();
  }, [activeTab, loadPosts, loadReplies, loadReposts, loadLikes, loadBookmarks, loadFriends, loadFollowers, loadFollowing, loadFriendRequests, loadTrackDrops]);

  // Initial load of counts for tab badges
  useEffect(() => {
    const targetUid = isSelf ? userId : profileData?.id;
    if (targetUid && targetUid !== "guest") {
      loadPosts();
      loadReplies();
      if (isSelf) {
        loadReposts();
        loadLikes();
        loadBookmarks();
      }
    }
  }, [isSelf, userId, profileData?.id, loadPosts, loadReplies, loadReposts, loadLikes, loadBookmarks]);

  // Listen for real-time social actions dispatched from anywhere in the app
  useEffect(() => {
    function handleSocialUpdate() {
      if (activeTab === "posts") loadPosts();
      else if (activeTab === "replies") loadReplies();
      else if (activeTab === "reposts") loadReposts();
      else if (activeTab === "likes") loadLikes();
      else if (activeTab === "bookmarks") loadBookmarks();
      else if (activeTab === "friends") loadFriends();
      else if (activeTab === "followers") loadFollowers();
      else if (activeTab === "following") loadFollowing();
      else if (activeTab === "requests") loadFriendRequests();
    }
    window.addEventListener("nox-social-action", handleSocialUpdate);
    return () => window.removeEventListener("nox-social-action", handleSocialUpdate);
  }, [activeTab, loadPosts, loadReplies, loadReposts, loadLikes, loadBookmarks, loadFriends, loadFollowers, loadFollowing, loadFriendRequests]);

  async function handleSaveBio() {
    setBio(bioInput);
    localStorage.setItem(`nox_bio_${userId}`, bioInput);
    setIsEditingBio(false);
    try {
      await updateProfile({ bio: bioInput });
      window.dispatchEvent(new CustomEvent("nox-profile-updated", { detail: { bio: bioInput } }));
    } catch {
      // Bio still saved in localStorage
    }
    addToast("Bio updated");
  }

  async function handleAvatarFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      addToast("Image must be smaller than 5MB", "error");
      return;
    }
    setUploadingAvatar(true);
    try {
      const updatedUser = await uploadAvatar(file);
      const newUrl = updatedUser.avatar_url;
      setAvatarUrl(newUrl);
      localStorage.setItem(`nox_avatar_img_${userId}`, newUrl);
      if (username) localStorage.setItem(`nox_avatar_img_${username}`, newUrl);
      window.dispatchEvent(new CustomEvent("nox-profile-updated", { detail: updatedUser }));
      addToast("Profile picture updated!");
      setShowAvatarPicker(false);
    } catch (err) {
      addToast(err.message || "Failed to upload avatar", "error");
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  }

  async function handleAvatarUrlSubmit(e) {
    e.preventDefault();
    if (!avatarUrlInput.trim()) return;
    setUploadingAvatar(true);
    try {
      const updatedUser = await uploadAvatar(avatarUrlInput.trim());
      const newUrl = updatedUser.avatar_url;
      setAvatarUrl(newUrl);
      localStorage.setItem(`nox_avatar_img_${userId}`, newUrl);
      if (username) localStorage.setItem(`nox_avatar_img_${username}`, newUrl);
      window.dispatchEvent(new CustomEvent("nox-profile-updated", { detail: updatedUser }));
      addToast("Profile picture updated!");
      setAvatarUrlInput("");
      setShowAvatarPicker(false);
    } catch (err) {
      addToast(err.message || "Failed to set avatar URL", "error");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleRemoveAvatar() {
    setUploadingAvatar(true);
    try {
      const updatedUser = await uploadAvatar(null);
      setAvatarUrl("");
      localStorage.removeItem(`nox_avatar_img_${userId}`);
      if (username) localStorage.removeItem(`nox_avatar_img_${username}`);
      window.dispatchEvent(new CustomEvent("nox-profile-updated", { detail: updatedUser }));
      addToast("Profile picture removed");
      setShowAvatarPicker(false);
    } catch (err) {
      addToast(err.message || "Failed to remove avatar", "error");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleBannerFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      addToast("Banner must be smaller than 8MB", "error");
      return;
    }
    setUploadingBanner(true);
    try {
      const updatedUser = await uploadBanner(file);
      const newUrl = updatedUser.banner_url;
      setBannerUrl(newUrl);
      localStorage.setItem(`nox_banner_img_${userId}`, newUrl);
      if (username) localStorage.setItem(`nox_banner_img_${username}`, newUrl);
      window.dispatchEvent(new CustomEvent("nox-profile-updated", { detail: updatedUser }));
      addToast("Banner image updated!");
      setShowBannerModal(false);
    } catch (err) {
      addToast(err.message || "Failed to upload banner", "error");
    } finally {
      setUploadingBanner(false);
      e.target.value = "";
    }
  }

  async function handleBannerUrlSubmit(e) {
    e.preventDefault();
    if (!bannerUrlInput.trim()) return;
    setUploadingBanner(true);
    try {
      const updatedUser = await uploadBanner(bannerUrlInput.trim());
      const newUrl = updatedUser.banner_url;
      setBannerUrl(newUrl);
      localStorage.setItem(`nox_banner_img_${userId}`, newUrl);
      if (username) localStorage.setItem(`nox_banner_img_${username}`, newUrl);
      window.dispatchEvent(new CustomEvent("nox-profile-updated", { detail: updatedUser }));
      addToast("Banner image updated!");
      setBannerUrlInput("");
      setShowBannerModal(false);
    } catch (err) {
      addToast(err.message || "Failed to set banner URL", "error");
    } finally {
      setUploadingBanner(false);
    }
  }

  async function handleRemoveBanner() {
    setUploadingBanner(true);
    try {
      const updatedUser = await uploadBanner(null);
      setBannerUrl("");
      localStorage.removeItem(`nox_banner_img_${userId}`);
      if (username) localStorage.removeItem(`nox_banner_img_${username}`);
      window.dispatchEvent(new CustomEvent("nox-profile-updated", { detail: updatedUser }));
      addToast("Banner removed");
      setShowBannerModal(false);
    } catch (err) {
      addToast(err.message || "Failed to remove banner", "error");
    } finally {
      setUploadingBanner(false);
    }
  }

  function handleAddTag(e) {
    e.preventDefault();
    const trimmed = newTag.trim();
    if (trimmed && !tags.includes(trimmed)) {
      const updated = [...tags, trimmed];
      setTags(updated);
      localStorage.setItem(`nox_tags_${userId}`, JSON.stringify(updated));
      setNewTag("");
    }
  }

  function handleRemoveTag(tagToRemove) {
    const updated = tags.filter((t) => t !== tagToRemove);
    setTags(updated);
    localStorage.setItem(`nox_tags_${userId}`, JSON.stringify(updated));
  }

  function handleSelectAvatar(char) {
    setCustomAvatar(char);
    setAvatarUrl("");
    localStorage.setItem(`nox_avatar_${userId}`, char);
    localStorage.removeItem(`nox_avatar_img_${userId}`);
    if (username) {
      localStorage.setItem(`nox_avatar_symbol_${username}`, char);
      localStorage.removeItem(`nox_avatar_img_${username}`);
    }
    uploadAvatar(null).catch(() => {});
    window.dispatchEvent(new CustomEvent("nox-profile-updated", { detail: { avatar_url: null } }));
    setShowAvatarPicker(false);
    addToast("Avatar symbol updated");
  }

  async function connectLastfm() {
    try {
      const data = await apiRequest("/lastfm/login");
      window.location.href = data.login_url;
    } catch (err) {
      addToast(err.message || "Failed to connect to Last.fm", "error");
    }
  }

  return (
    <div className="space-y-6 max-w-[960px] mx-auto w-full">
      {/* Profile Banner */}
      {(() => {
        const isNowPlayingMode = bannerMode === "now_playing" && nowPlaying?.name;
        const currentBanner = isSelf ? bannerUrl : (profileData?.banner_url || "");
        const activeBg = isNowPlayingMode
          ? (nowPlaying.landscape_art || nowPlaying.album_art || currentBanner)
          : currentBanner;

        return (
          <div
            className="profile-banner rounded-md relative group overflow-hidden border border-border min-h-[140px] sm:min-h-[160px]"
            style={
              activeBg
                ? {
                    backgroundImage: `url("${resolveImageUrl(activeBg)}")`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }
                : undefined
            }
          >
            {/* Atmospheric dark gradient for contrast and readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/25 pointer-events-none" />

            {isNowPlayingMode ? (
              <>
                {/* Top-left: Live On-Air Pill */}
                <div className="absolute top-3.5 left-3.5 z-10 flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/70 border border-accent/40 backdrop-blur-md shadow-2">
                  <span className={`w-2 h-2 rounded-full ${nowPlaying.is_now_playing ? "bg-accent animate-pulse" : "bg-text-dim"}`} />
                  <span className="font-mono text-[9px] font-bold tracking-widest text-accent uppercase">
                    {nowPlaying.is_now_playing ? "LIVE ON-AIR" : "RECENT SCROBBLE"}
                  </span>
                  {nowPlaying.is_now_playing && (
                    <div className="flex items-end gap-0.5 h-2.5 ml-0.5" aria-hidden="true">
                      <span className="w-0.5 h-2 bg-accent animate-bounce" />
                      <span className="w-0.5 h-3 bg-accent animate-bounce [animation-delay:150ms]" />
                      <span className="w-0.5 h-1.5 bg-accent animate-bounce [animation-delay:300ms]" />
                    </div>
                  )}
                </div>

                {/* Bottom-left: Compact floating track card */}
                <div className="absolute bottom-3.5 left-3.5 right-14 sm:right-auto z-10 flex items-center gap-3 p-2.5 rounded-lg bg-surface/85 border border-border/80 backdrop-blur-md max-w-sm sm:max-w-md shadow-4">
                  <div className="relative w-12 h-12 rounded bg-surface-raised border border-border/60 shrink-0 overflow-hidden shadow-2 group/play">
                    {nowPlaying.album_art ? (
                      <img src={nowPlaying.album_art} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-surface-sunken">
                        <Disc className="w-5 h-5 text-text-dim" />
                      </div>
                    )}
                    {nowPlaying.preview_url && (
                      <button
                        type="button"
                        onClick={togglePreview}
                        className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover/play:opacity-100 transition-opacity cursor-pointer"
                        title={isPlayingPreview ? "Pause preview" : "Play 30s preview"}
                      >
                        {isPlayingPreview ? (
                          <Pause className="w-4 h-4 text-white" />
                        ) : (
                          <Play className="w-4 h-4 text-white fill-white" />
                        )}
                      </button>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="font-heading font-black text-xs sm:text-sm text-text truncate leading-tight">
                      {nowPlaying.name}
                    </div>
                    <div className="font-sans text-[11px] sm:text-xs text-accent font-medium truncate mt-0.5">
                      {nowPlaying.artist}
                    </div>
                    {nowPlaying.album && (
                      <div className="font-mono text-[9px] sm:text-[10px] text-text-dim truncate">
                        {nowPlaying.album}
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : null}

            {isSelf && (
              <button
                type="button"
                onClick={() => setShowBannerModal(true)}
                className="absolute top-3 right-3 px-3 py-1.5 rounded-md bg-surface/85 hover:bg-accent hover:text-black text-text border border-border/80 backdrop-blur-md font-heading font-semibold text-xs flex items-center gap-1.5 transition-all shadow-2 cursor-pointer z-10"
                title="Customize Profile Banner"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{bannerMode === "now_playing" ? "Live Banner" : bannerUrl ? "Change Banner" : "Add Banner"}</span>
              </button>
            )}
          </div>
        );
      })()}

      {/* Profile Header Card */}
      <div className="profile-header-card rounded-md border border-border bg-surface-raised p-5 sm:p-6 shadow-2">
        <div className="flex justify-between items-start flex-wrap gap-4">
          {/* Avatar and User Info */}
          <div className="flex gap-4 items-end">
            <div className="relative">
              <Avatar
                username={displayUsername}
                src={isSelf ? avatarUrl : profileData?.avatar_url}
                size={84}
                customIcon={isSelf ? customAvatar : null}
                onClick={isSelf ? () => setShowAvatarPicker(true) : undefined}
                className={cn("border-2 border-accent shadow-3", isSelf && "cursor-pointer")}
              />
              {isSelf && (
                <button
                  type="button"
                  onClick={() => setShowAvatarPicker(true)}
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-accent text-black flex items-center justify-center shadow-2 border border-surface cursor-pointer hover:scale-110 transition-transform"
                  title="Change profile picture"
                  aria-label="Change profile picture"
                >
                  <Camera className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading font-black text-2xl text-text m-0">{displayUsername}</h1>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/30">
                  {isSelf ? "Archivist" : "Tastemaker"}
                </span>
                {!isSelf && profileData?.is_followed_by && (
                  <span className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-surface-sunken text-text-dim border border-border">
                    Follows you
                  </span>
                )}
              </div>
              <div className="font-mono text-xs text-text-muted mt-0.5">
                @{displayUsername.toLowerCase()}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2 items-center flex-wrap">
            {isSelf ? (
              <>
                <Button
                  variant={lastfmConnected ? "outline" : "primary"}
                  size="sm"
                  onClick={connectLastfm}
                >
                  {lastfmConnected ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Last.fm Synced</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3.5 h-3.5" />
                      <span>Connect Last.fm</span>
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditingBio(!isEditingBio)}
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Bio</span>
                </Button>
              </>
            ) : (
              <>
                {/* Follow / Unfollow */}
                <Button
                  variant={profileData?.is_following ? "outline" : "primary"}
                  size="sm"
                  onClick={handleToggleFollow}
                  className="min-w-[100px]"
                >
                  {profileData?.is_following ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5 text-accent" />
                      <span>Following</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Follow</span>
                    </>
                  )}
                </Button>

                {/* Friendship button */}
                {profileData?.friendship_status === "friends" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (window.confirm(`Remove @${displayUsername} from your friends?`)) {
                        handleRemoveFriend();
                      }
                    }}
                    className="hover:text-danger hover:border-danger transition-colors"
                    title="Click to unfriend"
                  >
                    <Users className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Friends</span>
                  </Button>
                ) : profileData?.friendship_status === "pending_sent" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCancelFriendRequest()}
                    className="hover:text-danger hover:border-danger transition-colors"
                    title="Click to cancel sent friend request"
                  >
                    <Clock className="w-3.5 h-3.5 text-accent" />
                    <span>Request Sent</span>
                  </Button>
                ) : profileData?.friendship_status === "pending_received" ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleAcceptFriendRequest()}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeclineFriendRequest()}
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSendFriendRequest}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add Friend</span>
                  </Button>
                )}

                {/* Taste Match Matrix Trigger */}
                <button
                  type="button"
                  onClick={() => setIsTasteModalOpen(true)}
                  className="px-3 py-1.5 rounded-md bg-accent/10 border border-accent/30 text-accent font-mono text-xs font-semibold flex items-center gap-1.5 hover:bg-accent/20 transition-all hover:scale-[1.02] cursor-pointer"
                  title="Compare music taste and mutual sonic DNA"
                >
                  <Zap className="w-3.5 h-3.5 fill-current text-accent animate-pulse" />
                  <span>
                    {tasteMatchData?.match_percentage !== undefined
                      ? `${tasteMatchData.match_percentage}% Match`
                      : "Taste Match"}
                  </span>
                </button>

                {/* Drop Track Trigger */}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsDropModalOpen(true)}
                  className="flex items-center gap-1.5 text-xs font-mono"
                  title="Send a track recommendation with personal note"
                >
                  <Send className="w-3.5 h-3.5 text-accent" />
                  <span>Drop Track</span>
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Bio Section */}
        <div className="mt-4 max-w-xl">
          {isSelf && isEditingBio ? (
            <div className="space-y-2">
              <textarea
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                placeholder="Share your taste, favourite music eras, or audio gear..."
                rows={3}
                className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text outline-none focus:border-accent"
              />
              <div className="flex gap-2">
                <Button variant="primary" size="sm" onClick={handleSaveBio}>
                  Save
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setIsEditingBio(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <p className="font-sans text-sm text-text-muted leading-relaxed m-0">
              {isSelf ? bio : (profileData?.bio || "Crate digger & vinyl enthusiast exploring soundscapes on Nox.")}
            </p>
          )}
        </div>

        {/* Social Counts Row */}
        <div className="flex items-center gap-4 sm:gap-6 mt-4 pt-3 text-xs font-mono text-text-dim border-t border-border">
          <button
            type="button"
            onClick={() => handleTabChange("followers")}
            className="hover:text-text hover:underline transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <strong className="text-text font-bold font-sans text-sm">{profileData?.followers_count ?? 0}</strong>
            <span>Followers</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("following")}
            className="hover:text-text hover:underline transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <strong className="text-text font-bold font-sans text-sm">{profileData?.following_count ?? 0}</strong>
            <span>Following</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("friends")}
            className="hover:text-text hover:underline transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <strong className="text-text font-bold font-sans text-sm">{profileData?.friends_count ?? 0}</strong>
            <span>Friends</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("posts")}
            className="hover:text-text hover:underline transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <strong className="text-text font-bold font-sans text-sm">
              {isSelf ? userThreads.length : (profileData?.threads_count ?? userThreads.length)}
            </strong>
            <span>Posts</span>
          </button>
        </div>

        {/* Music Tags */}
        <div className="flex items-center gap-1.5 flex-wrap mt-3 pt-3 border-t border-border/50">
          {tags.map((t) => (
            <span
              key={t}
              className={cn(
                "inline-flex items-center gap-1 font-mono text-2xs uppercase tracking-wider px-2.5 py-1 rounded-full border border-border bg-surface text-text-muted",
                isSelf && "cursor-pointer hover:border-danger hover:text-danger transition-colors"
              )}
              onClick={isSelf ? () => handleRemoveTag(t) : undefined}
              title={isSelf ? "Click to remove" : undefined}
            >
              <span>{t}</span>
              {isSelf && <X className="w-2.5 h-2.5 opacity-60" />}
            </span>
          ))}

          {isSelf && (
            <form onSubmit={handleAddTag} className="inline-flex">
              <input
                type="text"
                placeholder="+ add genre"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                className="h-6 px-2.5 rounded-full border border-dashed border-border bg-transparent font-mono text-2xs text-text placeholder:text-text-dim outline-none focus:border-accent"
              />
            </form>
          )}
        </div>
      </div>

      {/* Twitter-style Navigation Tabs Bar */}
      <div className="flex items-center gap-1.5 pb-2 border-b border-border overflow-x-auto select-none no-scrollbar">
        {/* Tab 1: Posts (Includes Retweets, like Twitter) */}
        <button
          className={cn(
            "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0",
            activeTab === "posts"
              ? "bg-accent text-black font-bold shadow-1"
              : "text-text-muted hover:text-text hover:bg-surface-raised"
          )}
          onClick={() => handleTabChange("posts")}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Posts</span>
          {userThreads.length > 0 && (
            <span className={cn("font-mono text-2xs px-1.5 py-0.2 rounded-full", activeTab === "posts" ? "bg-black/20 text-black" : "bg-surface-raised text-text-dim")}>
              {userThreads.length}
            </span>
          )}
        </button>

        {/* Tab 2: Replies */}
        <button
          className={cn(
            "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0",
            activeTab === "replies"
              ? "bg-accent text-black font-bold shadow-1"
              : "text-text-muted hover:text-text hover:bg-surface-raised"
          )}
          onClick={() => handleTabChange("replies")}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Replies</span>
          {userReplies.length > 0 && (
            <span className={cn("font-mono text-2xs px-1.5 py-0.2 rounded-full", activeTab === "replies" ? "bg-black/20 text-black" : "bg-surface-raised text-text-dim")}>
              {userReplies.length}
            </span>
          )}
        </button>

        {/* Tab: Friends */}
        <button
          className={cn(
            "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0",
            activeTab === "friends"
              ? "bg-accent text-black font-bold shadow-1"
              : "text-text-muted hover:text-text hover:bg-surface-raised"
          )}
          onClick={() => handleTabChange("friends")}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Friends</span>
          {(profileData?.friends_count || friendsList.length) > 0 && (
            <span className={cn("font-mono text-2xs px-1.5 py-0.2 rounded-full", activeTab === "friends" ? "bg-black/20 text-black" : "bg-surface-raised text-text-dim")}>
              {profileData?.friends_count || friendsList.length}
            </span>
          )}
        </button>

        {/* Tab: Followers */}
        <button
          className={cn(
            "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0",
            activeTab === "followers"
              ? "bg-accent text-black font-bold shadow-1"
              : "text-text-muted hover:text-text hover:bg-surface-raised"
          )}
          onClick={() => handleTabChange("followers")}
        >
          <User className="w-3.5 h-3.5" />
          <span>Followers</span>
          {(profileData?.followers_count || followersList.length) > 0 && (
            <span className={cn("font-mono text-2xs px-1.5 py-0.2 rounded-full", activeTab === "followers" ? "bg-black/20 text-black" : "bg-surface-raised text-text-dim")}>
              {profileData?.followers_count || followersList.length}
            </span>
          )}
        </button>

        {/* Tab: Following */}
        <button
          className={cn(
            "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0",
            activeTab === "following"
              ? "bg-accent text-black font-bold shadow-1"
              : "text-text-muted hover:text-text hover:bg-surface-raised"
          )}
          onClick={() => handleTabChange("following")}
        >
          <UserCheck className="w-3.5 h-3.5" />
          <span>Following</span>
          {(profileData?.following_count || followingList.length) > 0 && (
            <span className={cn("font-mono text-2xs px-1.5 py-0.2 rounded-full", activeTab === "following" ? "bg-black/20 text-black" : "bg-surface-raised text-text-dim")}>
              {profileData?.following_count || followingList.length}
            </span>
          )}
        </button>

        {/* Tab: Friend Requests (Self only) */}
        {isSelf && (
          <button
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0 relative",
              activeTab === "requests"
                ? "bg-accent text-black font-bold shadow-1"
                : "text-text-muted hover:text-text hover:bg-surface-raised"
            )}
            onClick={() => handleTabChange("requests")}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Requests</span>
            {incomingRequests.length > 0 && (
              <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-accent text-black animate-pulse">
                {incomingRequests.length}
              </span>
            )}
          </button>
        )}

        {/* Tab: Track Drops (Inbox - Self only) */}
        {isSelf && (
          <button
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0 relative",
              activeTab === "inbox"
                ? "bg-accent text-black font-bold shadow-1"
                : "text-text-muted hover:text-text hover:bg-surface-raised"
            )}
            onClick={() => handleTabChange("inbox")}
          >
            <Music2 className="w-3.5 h-3.5" />
            <span>Track Drops</span>
            {trackDrops.filter((d) => !d.is_read).length > 0 && (
              <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-accent text-black animate-pulse">
                {trackDrops.filter((d) => !d.is_read).length}
              </span>
            )}
          </button>
        )}

        {isSelf && (
          <>
            {/* Tab: Reposts */}
            <button
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0",
                activeTab === "reposts"
                  ? "bg-accent text-black font-bold shadow-1"
                  : "text-text-muted hover:text-text hover:bg-surface-raised"
              )}
              onClick={() => handleTabChange("reposts")}
            >
              <Repeat2 className="w-3.5 h-3.5" />
              <span>Reposts</span>
              {userReposts.length > 0 && (
                <span className={cn("font-mono text-2xs px-1.5 py-0.2 rounded-full", activeTab === "reposts" ? "bg-black/20 text-black" : "bg-surface-raised text-text-dim")}>
                  {userReposts.length}
                </span>
              )}
            </button>

            {/* Tab: Likes */}
            <button
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0",
                activeTab === "likes"
                  ? "bg-accent text-black font-bold shadow-1"
                  : "text-text-muted hover:text-text hover:bg-surface-raised"
              )}
              onClick={() => handleTabChange("likes")}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>Likes</span>
              {userLikes.length > 0 && (
                <span className={cn("font-mono text-2xs px-1.5 py-0.2 rounded-full", activeTab === "likes" ? "bg-black/20 text-black" : "bg-surface-raised text-text-dim")}>
                  {userLikes.length}
                </span>
              )}
            </button>

            {/* Tab: Bookmarks */}
            <button
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0",
                activeTab === "bookmarks"
                  ? "bg-accent text-black font-bold shadow-1"
                  : "text-text-muted hover:text-text hover:bg-surface-raised"
              )}
              onClick={() => handleTabChange("bookmarks")}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Bookmarks</span>
              {userBookmarks.length > 0 && (
                <span className={cn("font-mono text-2xs px-1.5 py-0.2 rounded-full", activeTab === "bookmarks" ? "bg-black/20 text-black" : "bg-surface-raised text-text-dim")}>
                  {userBookmarks.length}
                </span>
              )}
            </button>
          </>
        )}

        {/* Divider */}
        <div className="w-px h-5 bg-border mx-1 shrink-0" />

        {/* Tab: Topsters & Quilts */}
        <button
          className={cn(
            "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0",
            activeTab === "quilts"
              ? "bg-accent text-black font-bold shadow-1"
              : "text-text-muted hover:text-text hover:bg-surface-raised"
          )}
          onClick={() => handleTabChange("quilts")}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>Topsters &amp; Quilts</span>
        </button>

        {/* Tab: Listening Stats */}
        <button
          className={cn(
            "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0",
            activeTab === "stats"
              ? "bg-accent text-black font-bold shadow-1"
              : "text-text-muted hover:text-text hover:bg-surface-raised"
          )}
          onClick={() => handleTabChange("stats")}
        >
          <BarChart2 className="w-3.5 h-3.5" />
          <span>Listening Stats</span>
        </button>

        {isSelf && (
          <>
            {/* Tab: Settings */}
            <button
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0",
                activeTab === "settings"
                  ? "bg-accent text-black font-bold shadow-1"
                  : "text-text-muted hover:text-text hover:bg-surface-raised"
              )}
              onClick={() => handleTabChange("settings")}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Settings</span>
            </button>

            {/* Tab: Overview */}
            <button
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-heading font-semibold transition-all cursor-pointer shrink-0",
                activeTab === "overview"
                  ? "bg-accent text-black font-bold shadow-1"
                  : "text-text-muted hover:text-text hover:bg-surface-raised"
              )}
              onClick={() => handleTabChange("overview")}
            >
              <User className="w-3.5 h-3.5" />
              <span>Overview</span>
            </button>
          </>
        )}
      </div>

      {/* CONTENT FOR TAB: POSTS (Includes Retweets, exactly like Twitter) */}
      {activeTab === "posts" && (
        <div className="space-y-4">
          <div className="rounded-md border border-border bg-surface overflow-hidden divide-y divide-border shadow-1">
            {userThreadsLoading ? (
              <LoadingSkeleton count={3} />
            ) : userThreads.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No transmissions yet"
                description="You haven't transmitted any takes or reposted any records yet. Join discussions from the live wire."
                buttonText="Explore The Live Wire"
                buttonLink="/"
              />
            ) : (
              userThreads.map((thread) => (
                <ThreadCard
                  key={`${thread.id}-${thread.is_repost ? "repost" : "orig"}`}
                  thread={thread}
                  onSelect={() => navigate(`/threads/${thread.id}`)}
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* CONTENT FOR TAB: REPLIES */}
      {activeTab === "replies" && (
        <div className="space-y-4">
          <div className="rounded-md border border-border bg-surface overflow-hidden divide-y divide-border shadow-1">
            {userRepliesLoading ? (
              <LoadingSkeleton count={3} />
            ) : userReplies.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No replies yet"
                description="When you drop your takes in community discussions, your replies will appear here."
                buttonText="Browse Discussions"
                buttonLink="/"
              />
            ) : (
              userReplies.map((reply) => (
                <article
                  key={reply.id}
                  onClick={() => {
                    if (reply.thread_id) {
                      navigate(`/threads/${reply.thread_id}`);
                    }
                  }}
                  className="p-4 hover:bg-surface-raised/60 transition-colors cursor-pointer space-y-2 text-left"
                >
                  <div className="flex items-center justify-between text-xs text-text-dim font-mono">
                    <div className="flex items-center gap-1.5 truncate">
                      <MessageSquare className="w-3.5 h-3.5 text-accent shrink-0" />
                      <span>
                        Replying to <strong className="text-text font-semibold">@{reply.thread_author || "listener"}</strong>
                      </span>
                      {reply.thread_title && (
                        <span className="truncate text-text-muted">&middot; {reply.thread_title}</span>
                      )}
                    </div>
                    <span className="shrink-0">{formatTimeAgo(reply.created_at)}</span>
                  </div>
                  <p className="font-sans text-sm text-text leading-relaxed m-0 pl-3 border-l-2 border-accent/40">
                    {reply.body}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      )}

      {/* CONTENT FOR TAB: FRIENDS */}
      {activeTab === "friends" && (
        <div className="space-y-4">
          <div className="rounded-md border border-border bg-surface overflow-hidden divide-y divide-border shadow-1">
            {friendsListLoading ? (
              <LoadingSkeleton count={3} />
            ) : friendsList.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No friends in circle yet"
                description={
                  isSelf
                    ? "Connect with fellow audiophiles and archivists by sending friend requests across the platform."
                    : `@${displayUsername} hasn't added any friends to their circle yet.`
                }
                buttonText={isSelf ? "Explore Discussions" : undefined}
                buttonLink="/"
              />
            ) : (
              friendsList.map((friend) => (
                <div
                  key={friend.id}
                  className="p-4 hover:bg-surface-raised/40 transition-colors flex items-center justify-between gap-4 text-left"
                >
                  <Link
                    to={`/profile/${friend.username}`}
                    className="flex items-center gap-3.5 min-w-0 flex-1 group"
                  >
                    <Avatar username={friend.username} src={friend.avatar_url} size={44} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-sm text-text group-hover:text-accent transition-colors truncate">
                          {friend.username}
                        </span>
                        <span className="font-mono text-2xs px-1.5 py-0.2 rounded bg-accent/15 text-accent font-semibold shrink-0">
                          Friend
                        </span>
                      </div>
                      {friend.bio && (
                        <p className="font-sans text-xs text-text-muted truncate mt-0.5 max-w-md">
                          {friend.bio}
                        </p>
                      )}
                    </div>
                  </Link>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/profile/${friend.username}`}
                      className="h-7 px-3 rounded border border-border hover:border-border-strong hover:bg-surface-raised text-text font-heading font-semibold text-xs flex items-center justify-center transition-colors"
                    >
                      Profile
                    </Link>
                    {isSelf && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFriend(friend.id)}
                        className="h-7 px-2.5 rounded border border-danger/30 hover:bg-danger/10 text-danger hover:border-danger text-xs font-heading font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                        title="Remove Friend"
                      >
                        <UserX className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Unfriend</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CONTENT FOR TAB: FOLLOWERS */}
      {activeTab === "followers" && (
        <div className="space-y-4">
          <div className="rounded-md border border-border bg-surface overflow-hidden divide-y divide-border shadow-1">
            {followersListLoading ? (
              <LoadingSkeleton count={3} />
            ) : followersList.length === 0 ? (
              <EmptyState
                icon={User}
                title="No followers yet"
                description={
                  isSelf
                    ? "Share records, publish topsters, and participate in transmissions to build your audience."
                    : `No one is following @${displayUsername} yet.`
                }
                buttonText={isSelf ? "Start a Transmission" : undefined}
                buttonLink="/"
              />
            ) : (
              followersList.map((follower) => (
                <div
                  key={follower.id}
                  className="p-4 hover:bg-surface-raised/40 transition-colors flex items-center justify-between gap-4 text-left"
                >
                  <Link
                    to={`/profile/${follower.username}`}
                    className="flex items-center gap-3.5 min-w-0 flex-1 group"
                  >
                    <Avatar username={follower.username} src={follower.avatar_url} size={44} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-sm text-text group-hover:text-accent transition-colors truncate">
                          {follower.username}
                        </span>
                        {follower.is_friend && (
                          <span className="font-mono text-2xs px-1.5 py-0.2 rounded bg-accent/15 text-accent font-semibold shrink-0">
                            Friend
                          </span>
                        )}
                      </div>
                      {follower.bio && (
                        <p className="font-sans text-xs text-text-muted truncate mt-0.5 max-w-md">
                          {follower.bio}
                        </p>
                      )}
                    </div>
                  </Link>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/profile/${follower.username}`}
                      className="h-7 px-3 rounded border border-border hover:border-border-strong hover:bg-surface-raised text-text font-heading font-semibold text-xs flex items-center justify-center transition-colors"
                    >
                      Profile
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CONTENT FOR TAB: FOLLOWING */}
      {activeTab === "following" && (
        <div className="space-y-4">
          <div className="rounded-md border border-border bg-surface overflow-hidden divide-y divide-border shadow-1">
            {followingListLoading ? (
              <LoadingSkeleton count={3} />
            ) : followingList.length === 0 ? (
              <EmptyState
                icon={UserCheck}
                title="Not following anyone yet"
                description={
                  isSelf
                    ? "Follow fellow listeners to see their latest topsters and transmissions in your feed."
                    : `@${displayUsername} is not following anyone yet.`
                }
                buttonText={isSelf ? "Discover Listeners" : undefined}
                buttonLink="/"
              />
            ) : (
              followingList.map((targetUser) => (
                <div
                  key={targetUser.id}
                  className="p-4 hover:bg-surface-raised/40 transition-colors flex items-center justify-between gap-4 text-left"
                >
                  <Link
                    to={`/profile/${targetUser.username}`}
                    className="flex items-center gap-3.5 min-w-0 flex-1 group"
                  >
                    <Avatar username={targetUser.username} src={targetUser.avatar_url} size={44} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-sm text-text group-hover:text-accent transition-colors truncate">
                          {targetUser.username}
                        </span>
                        {targetUser.is_friend && (
                          <span className="font-mono text-2xs px-1.5 py-0.2 rounded bg-accent/15 text-accent font-semibold shrink-0">
                            Friend
                          </span>
                        )}
                      </div>
                      {targetUser.bio && (
                        <p className="font-sans text-xs text-text-muted truncate mt-0.5 max-w-md">
                          {targetUser.bio}
                        </p>
                      )}
                    </div>
                  </Link>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/profile/${targetUser.username}`}
                      className="h-7 px-3 rounded border border-border hover:border-border-strong hover:bg-surface-raised text-text font-heading font-semibold text-xs flex items-center justify-center transition-colors"
                    >
                      Profile
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CONTENT FOR TAB: REQUESTS (Self only) */}
      {activeTab === "requests" && isSelf && (
        <div className="space-y-6">
          {/* Incoming Friend Requests */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-sm text-text flex items-center gap-2">
                <span>Incoming Friend Requests</span>
                <span className="font-mono text-2xs px-1.5 py-0.2 rounded-full bg-accent text-black font-bold">
                  {incomingRequests.length}
                </span>
              </h3>
            </div>
            <div className="rounded-md border border-border bg-surface overflow-hidden divide-y divide-border shadow-1">
              {friendRequestsLoading ? (
                <LoadingSkeleton count={2} />
              ) : incomingRequests.length === 0 ? (
                <div className="p-8 text-center text-text-muted font-sans text-xs">
                  No incoming friend requests at the moment.
                </div>
              ) : (
                incomingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 hover:bg-surface-raised/40 transition-colors flex items-center justify-between gap-4 text-left"
                  >
                    <Link
                      to={`/profile/${req.sender_username}`}
                      className="flex items-center gap-3.5 min-w-0 flex-1 group"
                    >
                      <Avatar username={req.sender_username} src={req.sender_avatar_url} size={44} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-bold text-sm text-text group-hover:text-accent transition-colors truncate">
                            {req.sender_username}
                          </span>
                          <span className="font-mono text-2xs text-text-dim shrink-0">
                            &middot; {formatTimeAgo(req.created_at)}
                          </span>
                        </div>
                        <span className="font-mono text-2xs text-text-dim block mt-0.5">
                          Wants to connect as audiophile friends
                        </span>
                      </div>
                    </Link>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleAcceptFriendRequest(req.id)}
                        className="flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeclineFriendRequest(req.id)}
                        className="flex items-center gap-1.5 text-text-muted hover:text-danger hover:border-danger/40"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Outgoing Sent Requests */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-sm text-text flex items-center gap-2">
                <span>Sent Requests</span>
                <span className="font-mono text-2xs px-1.5 py-0.2 rounded-full bg-surface-raised text-text-dim font-bold">
                  {outgoingRequests.length}
                </span>
              </h3>
            </div>
            <div className="rounded-md border border-border bg-surface overflow-hidden divide-y divide-border shadow-1">
              {friendRequestsLoading ? (
                <LoadingSkeleton count={2} />
              ) : outgoingRequests.length === 0 ? (
                <div className="p-8 text-center text-text-muted font-sans text-xs">
                  No pending sent friend requests.
                </div>
              ) : (
                outgoingRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 hover:bg-surface-raised/40 transition-colors flex items-center justify-between gap-4 text-left"
                  >
                    <Link
                      to={`/profile/${req.receiver_username}`}
                      className="flex items-center gap-3.5 min-w-0 flex-1 group"
                    >
                      <Avatar username={req.receiver_username} src={req.receiver_avatar_url} size={44} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-bold text-sm text-text group-hover:text-accent transition-colors truncate">
                            {req.receiver_username}
                          </span>
                          <span className="font-mono text-2xs text-text-dim shrink-0">
                            &middot; {formatTimeAgo(req.created_at)}
                          </span>
                        </div>
                        <span className="font-mono text-2xs text-text-muted block mt-0.5">
                          Pending response...
                        </span>
                      </div>
                    </Link>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancelFriendRequest(req.id)}
                        className="flex items-center gap-1.5 text-text-muted hover:text-danger hover:border-danger/40"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Cancel Request</span>
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* CONTENT FOR TAB: TRACK DROPS INBOX */}
      {activeTab === "inbox" && isSelf && (
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <div>
              <h3 className="font-heading font-bold text-sm text-text flex items-center gap-2">
                <Music2 className="w-4 h-4 text-accent" />
                <span>Track Drops Inbox</span>
              </h3>
              <p className="font-sans text-xs text-text-dim mt-0.5">
                Song recommendations dropped directly to you by friends and soulmates.
              </p>
            </div>
            <button
              onClick={loadTrackDrops}
              className="p-1 rounded-md text-text-dim hover:text-text hover:bg-surface-raised transition-colors cursor-pointer"
              title="Refresh inbox"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${trackDropsLoading ? "animate-spin text-accent" : ""}`} />
            </button>
          </div>

          {trackDropsLoading && trackDrops.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-accent" />
              <span className="font-mono text-xs text-text-dim">Loading dropped tracks...</span>
            </div>
          ) : trackDrops.length === 0 ? (
            <EmptyState
              icon={Music2}
              title="Inbox is quiet"
              description="No tracks dropped for you yet. Visit other profiles or the Discover page to compare tastes and start exchanging music!"
            />
          ) : (
            <div className="space-y-2.5">
              {trackDrops.map((drop) => {
                const isCurrent = currentTrack?.preview_url === drop.preview_url;
                return (
                  <div
                    key={drop.id}
                    className={`rounded-xl border p-4 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      !drop.is_read
                        ? "bg-surface border-accent/40 shadow-sm"
                        : "bg-surface-raised border-border"
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {/* Album art or vinyl placeholder */}
                      <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-surface-sunken border border-border shrink-0">
                        {drop.album_art ? (
                          <img
                            src={resolveImageUrl(drop.album_art)}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-text-dim">
                            <Disc className="w-6 h-6" />
                          </div>
                        )}
                        {drop.preview_url && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!drop.is_read) {
                                markTrackDropRead(drop.id);
                                drop.is_read = true;
                              }
                              if (isCurrent && isPlaying) togglePlay();
                              else {
                                playTrack({
                                  name: drop.track_name,
                                  artist: drop.artist_name,
                                  preview_url: drop.preview_url,
                                  image_url: drop.album_art,
                                });
                              }
                            }}
                            className="absolute inset-0 bg-black/50 opacity-90 sm:opacity-0 hover:opacity-100 flex items-center justify-center text-accent transition-opacity backdrop-blur-xs cursor-pointer"
                          >
                            {isCurrent && isPlaying ? (
                              <Pause className="w-5 h-5 fill-current" />
                            ) : (
                              <Play className="w-5 h-5 fill-current ml-0.5" />
                            )}
                          </button>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-heading font-bold text-sm text-text truncate">
                            {drop.track_name}
                          </span>
                          <span className="text-xs text-text-dim">by</span>
                          <span className="text-xs font-semibold text-accent truncate">
                            {drop.artist_name}
                          </span>
                          {!drop.is_read && (
                            <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-accent text-surface uppercase">
                              New
                            </span>
                          )}
                        </div>

                        {drop.message && (
                          <p className="font-sans text-xs text-text-muted mt-1 italic bg-surface-sunken/50 p-2 rounded-md border border-border/50">
                            &ldquo;{drop.message}&rdquo;
                          </p>
                        )}

                        <div className="flex items-center gap-2 mt-2 text-[11px] text-text-dim">
                          <Link
                            to={`/profile/${drop.sender_username}`}
                            className="flex items-center gap-1 font-mono text-text hover:text-accent font-medium"
                          >
                            <Avatar
                              user={{ username: drop.sender_username, avatar_url: drop.sender_avatar_url }}
                              size="xs"
                            />
                            <span>@{drop.sender_username}</span>
                          </Link>
                          <span>•</span>
                          <span>{formatTimeAgo(drop.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsDropModalOpen(true);
                        }}
                        className="text-xs font-mono flex items-center gap-1"
                      >
                        <Send className="w-3 h-3 text-accent" />
                        <span>Share Back</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* CONTENT FOR TAB: REPOSTS */}
      {activeTab === "reposts" && (
        <div className="space-y-4">
          <div className="rounded-md border border-border bg-surface overflow-hidden divide-y divide-border shadow-1">
            {userRepostsLoading ? (
              <LoadingSkeleton count={3} />
            ) : userReposts.length === 0 ? (
              <EmptyState
                icon={Repeat2}
                title="No reposts yet"
                description="When you repost discussions or music takes from other listeners, they will show up here."
                buttonText="Find Takes to Repost"
                buttonLink="/"
              />
            ) : (
              userReposts.map((thread) => (
                <ThreadCard
                  key={thread.id}
                  thread={thread}
                  onSelect={() => navigate(`/threads/${thread.id}`)}
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* CONTENT FOR TAB: LIKES */}
      {activeTab === "likes" && (
        <div className="space-y-4">
          <div className="rounded-md border border-border bg-surface overflow-hidden divide-y divide-border shadow-1">
            {userLikesLoading ? (
              <LoadingSkeleton count={3} />
            ) : userLikes.length === 0 ? (
              <EmptyState
                icon={Heart}
                title="No liked transmissions yet"
                description="Tap the heart on any take in your feed to save your favorite discussions here."
                buttonText="Explore Feed"
                buttonLink="/"
              />
            ) : (
              userLikes.map((thread) => (
                <ThreadCard
                  key={thread.id}
                  thread={thread}
                  onSelect={() => navigate(`/threads/${thread.id}`)}
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* CONTENT FOR TAB: BOOKMARKS */}
      {activeTab === "bookmarks" && (
        <div className="space-y-4">
          <div className="rounded-md border border-border bg-surface overflow-hidden divide-y divide-border shadow-1">
            {userBookmarksLoading ? (
              <LoadingSkeleton count={3} />
            ) : userBookmarks.length === 0 ? (
              <EmptyState
                icon={Bookmark}
                title="No bookmarks yet"
                description="Save transmissions to your private bookmarks to revisit them anytime."
                buttonText="Browse Discussions"
                buttonLink="/"
              />
            ) : (
              userBookmarks.map((thread) => (
                <ThreadCard
                  key={thread.id}
                  thread={thread}
                  onSelect={() => navigate(`/threads/${thread.id}`)}
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* CONTENT FOR TAB: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Quick Hub Action Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div
              onClick={() => handleTabChange("quilts")}
              className="p-5 rounded-md border border-border bg-surface-raised hover:border-border-strong transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="w-9 h-9 rounded-md bg-surface border border-border flex items-center justify-center text-accent mb-3 group-hover:scale-105 transition-transform">
                  <LayoutGrid className="w-4 h-4" />
                </div>
                <h3 className="font-heading font-bold text-base text-text group-hover:text-accent transition-colors">
                  Topsters &amp; Quilts
                </h3>
                <p className="font-sans text-xs text-text-muted mt-1 leading-relaxed">
                  Generate bento album topsters, collages, and 1:1 vinyl cover quilts.
                </p>
              </div>
              <div className="flex items-center gap-1 text-xs font-semibold text-accent mt-4">
                <span>View Topsters</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>

            <div
              onClick={() => handleTabChange("stats")}
              className="p-5 rounded-md border border-border bg-surface-raised hover:border-border-strong transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="w-9 h-9 rounded-md bg-surface border border-border flex items-center justify-center text-accent mb-3 group-hover:scale-105 transition-transform">
                  <BarChart2 className="w-4 h-4" />
                </div>
                <h3 className="font-heading font-bold text-base text-text group-hover:text-accent transition-colors">
                  Listening Stats
                </h3>
                <p className="font-sans text-xs text-text-muted mt-1 leading-relaxed">
                  Track top albums, artist play counts, and rotation history over time.
                </p>
              </div>
              <div className="flex items-center gap-1 text-xs font-semibold text-accent mt-4">
                <span>View Stats</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>

            <div
              onClick={() => handleTabChange("settings")}
              className="p-5 rounded-md border border-border bg-surface-raised hover:border-border-strong transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="w-9 h-9 rounded-md bg-surface border border-border flex items-center justify-center text-accent mb-3 group-hover:scale-105 transition-transform">
                  <Settings className="w-4 h-4" />
                </div>
                <h3 className="font-heading font-bold text-base text-text group-hover:text-accent transition-colors">
                  Theme &amp; Settings
                </h3>
                <p className="font-sans text-xs text-text-muted mt-1 leading-relaxed">
                  Customize atmospheric color themes, spotlights, and Last.fm sync.
                </p>
              </div>
              <div className="flex items-center gap-1 text-xs font-semibold text-accent mt-4">
                <span>Configure</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          </div>

          {/* Quick Preview of Top Albums */}
          <div className="p-6 rounded-md border border-border bg-surface-raised space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-heading font-bold text-lg text-text">Recent Top Rotation</h2>
                <p className="font-sans text-xs text-text-muted mt-0.5">
                  High-rotation records synchronized from your listening profile.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleTabChange("stats")}
              >
                <span>All Stats</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
            <TopAlbums username={displayUsername} limit={4} compact isSelf={isSelf} />
          </div>
        </div>
      )}

      {/* CONTENT FOR TAB: QUILTS */}
      {activeTab === "quilts" && (
        <div className="space-y-4">
          <QuiltGallery user={isSelf ? user : (profileData || { username: displayUsername })} />
        </div>
      )}

      {/* CONTENT FOR TAB: STATS */}
      {activeTab === "stats" && (
        <div className="space-y-8">
          <ErrorBoundary>
            <TopAlbums username={displayUsername} isSelf={isSelf} />
          </ErrorBoundary>
          <ErrorBoundary>
            <TopArtists username={displayUsername} isSelf={isSelf} />
          </ErrorBoundary>
        </div>
      )}

      {/* CONTENT FOR TAB: SETTINGS */}
      {activeTab === "settings" && (
        <div className="space-y-6 max-w-2xl">
          {/* Section 1: Appearance & Themes */}
          <div className="p-6 rounded-md border border-border bg-surface-raised space-y-4">
            <div>
              <h2 className="font-heading font-black text-lg text-text">Theme &amp; Look and Feel</h2>
              <p className="font-sans text-xs text-text-muted mt-0.5">
                Atmospheric studio dark themes with subtle cursor spotlight tracking.
              </p>
            </div>
            <ThemeSelector />
          </div>

          {/* Section 2: Last.fm Integration */}
          <div className="p-6 rounded-md border border-border bg-surface-raised space-y-4">
            <div>
              <h2 className="font-heading font-black text-lg text-text">Integrations</h2>
              <p className="font-sans text-xs text-text-muted mt-0.5">
                Connect external music services to power scrobbles, topsters, and quilts.
              </p>
            </div>

            <div className="p-4 rounded-md bg-surface border border-border flex items-center justify-between gap-4">
              <div>
                <div className="font-semibold text-sm text-text">Last.fm Account</div>
                <div className="flex items-center gap-1.5 font-mono text-xs mt-1">
                  {lastfmConnected ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-accent" />
                      <span className="text-accent font-semibold">Connected &amp; Syncing</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5 text-text-dim" />
                      <span className="text-text-dim">Not Connected</span>
                    </>
                  )}
                </div>
              </div>

              <Button
                variant={lastfmConnected ? "secondary" : "primary"}
                size="sm"
                onClick={connectLastfm}
              >
                {lastfmConnected ? "Re-authorize" : "Connect Last.fm"}
              </Button>
            </div>
          </div>

          {/* Section 3: Topster Spotlight Preferences */}
          <div className="p-6 rounded-md border border-border bg-surface-raised space-y-4">
            <div>
              <h2 className="font-heading font-black text-lg text-text">Topster Spotlight Display</h2>
              <p className="font-sans text-xs text-text-muted mt-0.5">
                Choose whether the broadcast feed &quot;Topster of the Hour&quot; spotlight features your latest topster or your default all-time favorite rotation.
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Topster spotlight mode preference"
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <button
                type="button"
                role="radio"
                aria-checked={spotlightMode === "all_time"}
                onClick={() => handleSpotlightModeChange("all_time")}
                style={spotlightMode === "all_time" ? { borderColor: "#C7F43D", backgroundColor: "#151815" } : undefined}
                className={cn(
                  "p-4 rounded-md border text-left transition-all cursor-pointer flex flex-col justify-between gap-3",
                  spotlightMode === "all_time"
                    ? "border-accent bg-surface shadow-md ring-1 ring-accent"
                    : "border-border bg-surface hover:border-border-strong hover:bg-surface-hover"
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-accent" />
                    <span className="font-heading font-bold text-sm text-text">All Time (Default)</span>
                  </div>
                  {spotlightMode === "all_time" && (
                    <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                  )}
                </div>
                <p className="font-sans text-xs text-text-muted m-0">
                  Feature your all-time favorite albums and classic quilts in the feed spotlight.
                </p>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={spotlightMode === "latest"}
                onClick={() => handleSpotlightModeChange("latest")}
                style={spotlightMode === "latest" ? { borderColor: "#C7F43D", backgroundColor: "#151815" } : undefined}
                className={cn(
                  "p-4 rounded-md border text-left transition-all cursor-pointer flex flex-col justify-between gap-3",
                  spotlightMode === "latest"
                    ? "border-accent bg-surface shadow-md ring-1 ring-accent"
                    : "border-border bg-surface hover:border-border-strong hover:bg-surface-hover"
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-accent" />
                    <span className="font-heading font-bold text-sm text-text">Latest Topster</span>
                  </div>
                  {spotlightMode === "latest" && (
                    <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                  )}
                </div>
                <p className="font-sans text-xs text-text-muted m-0">
                  Automatically feature your most recently generated topster or past 7-day high-rotation scrobbles.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Avatar Customization Modal */}
      {showAvatarPicker && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setShowAvatarPicker(false)}
        >
          <div
            className="w-full max-w-sm rounded-md border border-border bg-surface-raised p-5 shadow-5 text-left space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-2 border-b border-border">
              <div>
                <div className="font-mono text-[9px] uppercase tracking-widest text-accent font-bold">
                  ARCHIVIST IDENTITY
                </div>
                <h3 className="font-heading font-bold text-sm text-text m-0">Profile Picture</h3>
              </div>
              <button
                type="button"
                className="w-6 h-6 rounded flex items-center justify-center text-text-muted hover:text-text cursor-pointer"
                onClick={() => setShowAvatarPicker(false)}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Current Preview */}
            <div className="flex items-center gap-3 p-3 rounded-md bg-surface-sunken border border-border">
              <Avatar
                username={username}
                src={avatarUrl}
                customIcon={customAvatar}
                size={52}
              />
              <div className="min-w-0">
                <div className="font-heading font-bold text-xs text-text truncate">{username}</div>
                <div className="font-mono text-2xs text-text-dim">
                  {avatarUrl ? "Custom image active" : customAvatar ? `Symbol active (${customAvatar})` : "Monogram active"}
                </div>
              </div>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex items-center gap-1.5 p-1 rounded-md bg-surface-sunken border border-border">
              <button
                type="button"
                onClick={() => setAvatarModalTab("photo")}
                className={cn(
                  "flex-1 h-7 rounded text-xs font-heading font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                  avatarModalTab === "photo"
                    ? "bg-accent text-black font-bold shadow-1"
                    : "text-text-muted hover:text-text"
                )}
              >
                <Upload className="w-3 h-3" />
                <span>Photo / URL</span>
              </button>
              <button
                type="button"
                onClick={() => setAvatarModalTab("symbols")}
                className={cn(
                  "flex-1 h-7 rounded text-xs font-heading font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                  avatarModalTab === "symbols"
                    ? "bg-accent text-black font-bold shadow-1"
                    : "text-text-muted hover:text-text"
                )}
              >
                <Sparkles className="w-3 h-3" />
                <span>Symbols</span>
              </button>
            </div>

            {avatarModalTab === "photo" ? (
              <div className="space-y-3">
                {/* File Upload Button */}
                <div>
                  <label className="cursor-pointer flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-md border border-dashed border-border hover:border-accent bg-surface hover:bg-surface-hover text-xs font-heading font-semibold text-text transition-colors">
                    <Upload className="w-4 h-4 text-accent" />
                    <span>{uploadingAvatar ? "Uploading photo..." : "Upload photo from device"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarFileUpload}
                      disabled={uploadingAvatar}
                    />
                  </label>
                  <p className="font-mono text-[10px] text-text-dim text-center mt-1">
                    JPEG, PNG, WEBP, or GIF up to 5MB
                  </p>
                </div>

                {/* Or URL Input */}
                <form onSubmit={handleAvatarUrlSubmit} className="space-y-2 pt-1 border-t border-border/60">
                  <label className="block font-mono text-2xs text-text-dim uppercase tracking-wider">
                    Or paste image link:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder="https://images.example.com/pfp.jpg"
                      value={avatarUrlInput}
                      onChange={(e) => setAvatarUrlInput(e.target.value)}
                      className="flex-1 h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-text placeholder:text-text-dim outline-none focus:border-accent"
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={uploadingAvatar || !avatarUrlInput.trim()}
                    >
                      Set URL
                    </Button>
                  </div>
                </form>

                {/* Remove Image Action if present */}
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    disabled={uploadingAvatar}
                    className="w-full h-8 flex items-center justify-center gap-1.5 rounded-md text-xs font-medium text-danger hover:bg-danger/10 border border-danger/20 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Photo</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-2">
                  {["✦", "★", "▲", "◆", "●", "■", "✶", "❖"].map((char) => (
                    <button
                      key={char}
                      type="button"
                      onClick={() => handleSelectAvatar(char)}
                      className={cn(
                        "h-10 rounded-md border border-border bg-surface hover:border-accent hover:bg-accent hover:text-black text-lg font-bold text-text flex items-center justify-center transition-colors cursor-pointer",
                        customAvatar === char && "border-accent bg-accent text-black"
                      )}
                    >
                      {char}
                    </button>
                  ))}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  full
                  onClick={() => {
                    setCustomAvatar("");
                    localStorage.removeItem(`nox_avatar_${userId}`);
                    if (username) localStorage.removeItem(`nox_avatar_symbol_${username}`);
                    setShowAvatarPicker(false);
                    addToast("Avatar reset to monogram");
                  }}
                >
                  Reset to Monogram
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Banner Customization Modal */}
      {showBannerModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setShowBannerModal(false)}
        >
          <div
            className="w-full max-w-md rounded-md border border-border bg-surface-raised p-5 shadow-5 text-left space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-2 border-b border-border">
              <div>
                <div className="font-mono text-[9px] uppercase tracking-widest text-accent font-bold">
                  DESK CUSTOMIZATION
                </div>
                <h3 className="font-heading font-bold text-sm text-text m-0">Profile Banner</h3>
              </div>
              <button
                type="button"
                className="w-6 h-6 rounded flex items-center justify-center text-text-muted hover:text-text cursor-pointer"
                onClick={() => setShowBannerModal(false)}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Mode Tabs: Custom vs Live Now Playing */}
            <div className="flex rounded-md bg-surface p-1 border border-border gap-1">
              <button
                type="button"
                onClick={() => handleSetBannerMode("custom")}
                className={cn(
                  "flex-1 py-1.5 px-3 rounded text-xs font-heading font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5",
                  bannerMode === "custom"
                    ? "bg-accent text-black shadow-1"
                    : "text-text-muted hover:text-text"
                )}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Custom Image</span>
              </button>
              <button
                type="button"
                onClick={() => handleSetBannerMode("now_playing")}
                className={cn(
                  "flex-1 py-1.5 px-3 rounded text-xs font-heading font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5",
                  bannerMode === "now_playing"
                    ? "bg-accent text-black shadow-1"
                    : "text-text-muted hover:text-text"
                )}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Live Now Playing</span>
              </button>
            </div>

            {bannerMode === "now_playing" ? (
              /* Live Now Playing Mode Configuration */
              <div className="space-y-4">
                {/* Banner Preview */}
                <div
                  className="h-32 rounded-md border border-border overflow-hidden relative"
                  style={
                    (nowPlaying?.landscape_art || nowPlaying?.album_art || bannerUrl)
                      ? {
                          backgroundImage: `url("${resolveImageUrl(nowPlaying?.landscape_art || nowPlaying?.album_art || bannerUrl)}")`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }
                      : {
                          background: "linear-gradient(135deg, #24201a 0%, #171512 50%, #2b251d 100%)",
                        }
                  }
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />
                  
                  {/* Floating Live Card Preview */}
                  {nowPlaying?.name ? (
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center gap-2.5 p-2 rounded bg-surface/90 border border-border/80 backdrop-blur-md">
                      <div className="w-9 h-9 rounded bg-surface-raised border border-border/60 shrink-0 overflow-hidden">
                        {nowPlaying.album_art ? (
                          <img src={nowPlaying.album_art} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-surface-sunken">
                            <Disc className="w-4 h-4 text-text-dim" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${nowPlaying.is_now_playing ? "bg-accent animate-pulse" : "bg-text-dim"}`} />
                          <span className="font-mono text-[8px] font-bold text-accent uppercase">
                            {nowPlaying.is_now_playing ? "LIVE ON-AIR" : "RECENT SCROBBLE"}
                          </span>
                        </div>
                        <div className="font-heading font-bold text-xs text-text truncate">
                          {nowPlaying.name}
                        </div>
                        <div className="font-sans text-[10px] text-text-muted truncate">
                          {nowPlaying.artist}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center p-3 text-center">
                      <p className="font-sans text-xs text-text-muted">
                        No active scrobbles detected on Last.fm. Start playing music to broadcast live!
                      </p>
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-md bg-surface border border-border space-y-1">
                  <div className="flex items-center gap-1.5 text-accent font-heading font-bold text-xs">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Real-Time Broadcast Banner</span>
                  </div>
                  <p className="font-sans text-xs text-text-muted">
                    When active, your profile banner dynamically displays your currently playing music with wide 16:9 artist landscape photography and album cover art.
                  </p>
                </div>

                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() => {
                    handleSetBannerMode("now_playing");
                    setShowBannerModal(false);
                  }}
                >
                  Confirm Live Banner
                </Button>
              </div>
            ) : (
              /* Custom Banner Upload Mode */
              <div className="space-y-4">
                {/* Banner Preview */}
                <div
                  className="h-28 rounded-md border border-border overflow-hidden relative"
                  style={
                    bannerUrl
                      ? {
                          backgroundImage: `url("${resolveImageUrl(bannerUrl)}")`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }
                      : {
                          background: "linear-gradient(135deg, #24201a 0%, #171512 50%, #2b251d 100%)",
                        }
                  }
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-3">
                    <span className="font-mono text-[10px] text-text-muted">
                      {bannerUrl ? "Custom banner preview" : "Default atmospheric desk background"}
                    </span>
                  </div>
                </div>

                {/* File Upload */}
                <div>
                  <label className="cursor-pointer flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-md border border-dashed border-border hover:border-accent bg-surface hover:bg-surface-hover text-xs font-heading font-semibold text-text transition-colors">
                    <Upload className="w-4 h-4 text-accent" />
                    <span>{uploadingBanner ? "Uploading banner..." : "Upload banner image"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleBannerFileUpload}
                      disabled={uploadingBanner}
                    />
                  </label>
                  <p className="font-mono text-[10px] text-text-dim text-center mt-1">
                    Recommended: 1200x300 or wide panorama (up to 8MB)
                  </p>
                </div>

                {/* URL Input */}
                <form onSubmit={handleBannerUrlSubmit} className="space-y-2 pt-2 border-t border-border/60">
                  <label className="block font-mono text-2xs text-text-dim uppercase tracking-wider">
                    Or paste image link:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder="https://images.example.com/banner.jpg"
                      value={bannerUrlInput}
                      onChange={(e) => setBannerUrlInput(e.target.value)}
                      className="flex-1 h-8 rounded-md border border-border bg-surface px-2.5 text-xs text-text placeholder:text-text-dim outline-none focus:border-accent"
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={uploadingBanner || !bannerUrlInput.trim()}
                    >
                      Set URL
                    </Button>
                  </div>
                </form>

                {/* Remove Banner if present */}
                {bannerUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveBanner}
                    disabled={uploadingBanner}
                    className="w-full h-8 flex items-center justify-center gap-1.5 rounded-md text-xs font-medium text-danger hover:bg-danger/10 border border-danger/20 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Reset to Default Banner</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Taste Comparison Modal */}
      {isTasteModalOpen && (
        <TasteComparisonModal
          isOpen={isTasteModalOpen}
          onClose={() => setIsTasteModalOpen(false)}
          targetUsername={displayUsername}
          currentUser={user}
        />
      )}

      {/* Track Drop Modal */}
      {isDropModalOpen && (
        <TrackDropModal
          isOpen={isDropModalOpen}
          onClose={() => setIsDropModalOpen(false)}
          targetUser={profileData || { id: profileData?.id, username: displayUsername }}
          onDropped={() => {
            if (activeTab === "inbox") loadTrackDrops();
          }}
        />
      )}
    </div>
  );
}