import { ArrowBigDown, ArrowBigUp, MessagesSquare } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { useVote } from "@/hooks/usePosts";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "../ui/button";
import { ReviewActions } from "../ReviewActions";
import { ShareLink } from "../ShareLink";

function Vote({ post }) {
  const { t } = useTranslation();
  const { user, profile } = useAuthStore();
  const { mutate, isPending } = useVote(post.id);
  const vote = direction => {
    if (!user) return toast.error(t("auth.vote_login"));
    if (!profile) return toast.error(t("auth.vote_profile"));
    mutate(direction, { onError: () => toast.error(t("auth.error_vote")) });
  };

  return (
    <div className="flex h-9 items-center rounded-lg border border-input bg-card text-sm font-semibold tabular-nums">
      <Button size="icon-sm" variant="ghost" disabled={isPending} onClick={() => vote(1)}
        aria-label={t("browser.upvote")} aria-pressed={post.vote === 1}
        className="h-full text-muted-foreground hover:text-highlight aria-pressed:text-highlight">
        <ArrowBigUp className="size-5" fill={post.vote === 1 ? "currentColor" : "none"} />
      </Button>
      <span aria-live="polite" className="min-w-5 text-center">{post.cached_vote_count ?? 0}</span>
      <Button size="icon-sm" variant="ghost" disabled={isPending} onClick={() => vote(-1)}
        aria-label={t("browser.downvote")} aria-pressed={post.vote === -1}
        className="h-full text-muted-foreground hover:text-sky-600 aria-pressed:text-sky-600 dark:aria-pressed:text-sky-400">
        <ArrowBigDown className="size-5" fill={post.vote === -1 ? "currentColor" : "none"} />
      </Button>
    </div>
  );
}

export function PostActions({ post }) {
  const { user, profile } = useAuthStore();
  const { state } = useLocation();
  const navigate = useNavigate();
  const forum = post.approval_status === 1 || post.owner_id === user || profile?.access?.forums;
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      {post.approval_status === 1 && <><Vote post={post} /><ShareLink /></>}
      {profile?.access?.posts && post.revision && state?.staffSearch !== undefined &&
        <ReviewActions item={{ ...post, title: post.translation?.title, username: post.owner?.username }} state={state}
          onDeleted={() => navigate("/staff" + state.staffSearch, { replace: true })} />}
      {forum && <Button asChild variant="outline" className="max-sm:ml-auto">
        <Link to={`/posts/${post.id}/forum`}><MessagesSquare />{t("browser.farmForum")}</Link>
      </Button>}
    </div>
  );
}
