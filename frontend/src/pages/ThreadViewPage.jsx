import { useState, useEffect } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router-dom";
import { ArrowLeft, AlertCircle, Loader2 } from "lucide-react";
import { getThread } from "../api/client";
import ThreadView from "../ThreadView";
import EditPostModal from "../components/composer/EditPostModal";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";

export default function ThreadViewPage({ user: propUser }) {
  const { threadId } = useParams();
  const navigate = useNavigate();
  const context = useOutletContext?.() || {};
  const user = propUser || context?.user;

  const [thread, setThread] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingThread, setEditingThread] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function fetchThread() {
      if (!threadId) return;
      setLoading(true);
      setError(null);
      try {
        const data = await getThread(threadId);
        if (mounted) setThread(data);
      } catch (err) {
        if (mounted) {
          setError(err.message || "Couldn't load post.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchThread();
    return () => {
      mounted = false;
    };
  }, [threadId]);

  function handleThreadUpdated(updated) {
    if (!updated) return;
    setThread(updated);
  }

  function handleBack() {
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate("/");
    }
  }

  if (loading) {
    return (
      <div className="w-full py-20 flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-text-dim" />
      </div>
    );
  }

  if (error || !thread) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Post not found"
        description={error || "This post may have been deleted."}
        className="py-20"
        action={
          <Button onClick={() => navigate("/")} variant="secondary" size="sm">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to feed</span>
          </Button>
        }
      />
    );
  }

  return (
    <div className="w-full py-1 text-left">
      <ThreadView
        thread={thread}
        onBack={handleBack}
        user={user}
        onThreadUpdated={handleThreadUpdated}
      />
      <EditPostModal
        isOpen={Boolean(editingThread)}
        thread={editingThread}
        user={user}
        onClose={() => setEditingThread(null)}
        onSuccess={handleThreadUpdated}
      />
    </div>
  );
}
