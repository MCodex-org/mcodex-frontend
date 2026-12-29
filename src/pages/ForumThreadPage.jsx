import { lazyWithReload } from "@/components/lazyWithReload.js";
import { Suspense, useEffect, useState } from "react";
import { createPath, Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { ArrowDown, CheckCheck, Lock, MessageSquare, Reply, ThumbsUp, TriangleAlert } from "lucide-react";
import { useForumActions, useForumThread } from "@/hooks/useForums";
import NotFoundPage from "./NotFoundPage";
import { useAuthStore } from "@/stores/authStore";
import { replyPageAfterDelete } from "@/lib/forums";
import { cn } from "@/lib/utils";
import ForumModeration from "@/components/ForumModeration";
import { ForumContent, MessageHeader, SolutionBadge } from "@/components/ForumContent";
import { ThreadHeader } from "@/components/forums/ThreadHeader";
import { Pagination } from "@/components/posts/PostGrid";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { Spinner } from "@/components/ui/spinner";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const Composer = lazyWithReload(() => import("@/components/ForumComposer"));

function ForumComposer(props) {
  return (
    <Suspense fallback={<Loading />}>
      <Composer {...props} />
    </Suspense>
  );
}

const panel = "min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-6";
const solution = "text-emerald-700 hover:bg-emerald-500/15 hover:text-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-300";

function jumpTo(id) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ block: "start", behavior: reduced ? "instant" : "smooth" });
}

export default function ForumThreadPage() {
  const { id } = useParams();
  const location = useLocation();
  const { t } = useTranslation();
  const user = useAuthStore(state => state.user);
  const page = new URLSearchParams(location.search).get("page") || "1";
  const commentId = location.hash.startsWith("#comment-") ? location.hash.slice(9) : "";
  const { data: thread, isPending, error, refetch, isPlaceholderData } = useForumThread(id, page, commentId);
  const path = `/forums/${id}`;
  const recover = commentId || page !== "1";
  if (!thread && !recover && error?.cause?.response?.status === 404) {
    return <NotFoundPage heading={t("site.missingThread")} />;
  }

  return (
    <div className="mc-ui forum-browser min-h-[calc(100dvh-4rem)] bg-background text-foreground">
      <title>{(thread?.title || t("forum.question")) + " · MCodex"}</title>
      {isPending ? <Loading className="min-h-[calc(100dvh-4rem)]" /> : !thread ? (
        <div role="alert" className="page-width grid min-h-[65vh] place-content-center justify-items-center gap-4 text-center">
          <TriangleAlert className="size-8 text-muted-foreground" />
          <h1 className="text-xl font-semibold">{t("thread.failed")}</h1>
          <p className="text-sm text-muted-foreground">{error.message}</p>
          <Button onClick={() => refetch()}>{t("browser.retry")}</Button>
          <Button variant="link" asChild>
            <Link to={recover ? path : "/forums"} state={location.state}>{t(recover ? "thread.view" : "forum.heading")}</Link>
          </Button>
        </div>
      ) : (
        <Discussion key={JSON.stringify([id, user])} thread={thread} path={path} commentId={commentId} paging={isPlaceholderData} />
      )}
    </div>
  );
}

function Discussion({ thread, path, commentId, paging }) {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();
  const actions = useForumActions(thread.id);
  const busy = actions.busy || paging;
  const [editId, setEditing] = useState(null);
  const editing = [thread, ...thread.comments].find(item => item.id === editId && item.can_edit)?.id;
  const [deleting, setDeleting] = useState(null);
  const [composerKey, setComposerKey] = useState(0);
  const fromFarm = thread.post_id && location.state?.fromFarm !== false;
  const forumPath = location.state?.staffSearch !== undefined ? "/staff" + location.state.staffSearch : (fromFarm ? `/posts/${thread.post_id}/forum` : "/forums") + (location.state?.forumSearch ?? "");
  const forumState = fromFarm ? { forumSearch: location.state?.communitySearch } : undefined;
  const authPath = !user ? "/login" : !profile ? "/createprofile" : null;
  const returnState = { returnTo: createPath(location) };
  const pagePath = page => page > 1 ? `${path}?page=${page}` : path;
  const replyLoaded = thread.comments.some(reply => reply.id === commentId);

  // A permalink may need a different reply page. Wait for the requested comment to mount.
  useEffect(() => {
    if (replyLoaded) jumpTo("comment-" + commentId);
  }, [replyLoaded, commentId, location.key]);

  async function action(data) {
    try {
      await actions.update(data);
      toast.success(t("thread.updated"));
    } catch (err) { toast.error(err.message); }
  }

  async function confirmDelete() {
    try {
      if (deleting === thread.id) {
        await actions.remove();
        toast.success(t("thread.deleted"));
        navigate(forumPath, { state: forumState, replace: true });
      } else {
        await actions.deleteReply(deleting);
        const nextPage = replyPageAfterDelete(thread, deleting, commentId);
        if (nextPage !== null) navigate(pagePath(nextPage), { replace: true, state: location.state });
        toast.success(t("thread.replyDeleted"));
      }
      setDeleting(null);
    } catch (err) { toast.error(err.message); }
  }

  async function helpful() {
    if (authPath) return navigate(authPath, { state: returnState });
    try { await actions.helpful(!thread.is_helpful); }
    catch (err) { toast.error(err.message); }
  }

  function message(item, reply = false) {
    const edit = editing === item.id;
    return (
      <>
        <MessageHeader message={item} path={reply ? path + "#comment-" + item.id : path} reply={reply}
          op={reply && item.author.id === thread.author.id} busy={busy}
          onEdit={item.can_edit && !editing ? () => setEditing(item.id) : undefined}
          onDelete={reply && item.can_delete && !edit ? () => setDeleting(item.id) : undefined} />
        {edit ? <ForumComposer key={item.id} editing question={!reply} initial={item} onCancel={() => setEditing(null)}
          onSubmit={async (_, data) => {
            if (reply) await actions.editReply(item.id, { body_html: data.body_html });
            else await actions.update({ action: "edit", ...data });
            setEditing(null);
            toast.success(t(reply ? "thread.replyUpdated" : "thread.updated"));
          }} /> : <ForumContent message={item} />}
      </>
    );
  }

  return (
    <>
      <ThreadHeader thread={thread} forumPath={forumPath} forumState={forumState} fromFarm={fromFarm} />
      <div className="page-width max-w-4xl pb-16">
        <article className={panel}>
          {message(thread)}
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <Button variant="outline" size="sm" disabled={busy} aria-pressed={thread.is_helpful} onClick={helpful}
              className="aria-pressed:border-primary/40 aria-pressed:bg-primary/10 aria-pressed:text-highlight">
              <ThumbsUp className={thread.is_helpful ? "fill-current" : ""} />{t("forum.helpful")}
              <span className="pl-1 tabular-nums">{thread.helpful_count}</span>
            </Button>
            {thread.solution_comment_id && (
              <Button asChild size="sm" variant="ghost" className={cn(solution, "max-sm:order-last max-sm:w-full max-sm:bg-emerald-500/10")}>
                <Link to={path + "#comment-" + thread.solution_comment_id} state={location.state} preventScrollReset>
                  <CheckCheck />{t("forum.solution")}<ArrowDown className="size-3.5" />
                </Link>
              </Button>
            )}
            {!thread.locked && <Button size="sm" className="ml-auto" onClick={() => {
              // Scroll before focusing so the browser doesn't stop at the editor's first line.
              const section = document.getElementById("reply");
              section.scrollIntoView({ block: "start", behavior: "instant" });
              section.querySelector("[role=textbox], a")?.focus({ preventScroll: true });
            }}><Reply />{t("thread.reply")}</Button>}
          </div>
        </article>
        {thread.can_manage && <ForumModeration expanded={location.state?.staffSearch !== undefined} key={thread.updated_at} thread={thread} busy={busy}
          onAction={action} onDelete={() => setDeleting(thread.id)} />}

        <section id="replies" className="mt-8 scroll-mt-20">
          <h2 className="mb-4 flex items-center gap-2.5 text-xl font-semibold tracking-tight">
            <MessageSquare className="size-5 text-highlight" />{t("forum.replies")}
            <span className="rounded-md bg-muted px-2 py-0.5 text-sm text-muted-foreground tabular-nums">{thread.comment_count}</span>
          </h2>
          {paging && !replyLoaded ? <Loading /> : <>
            {thread.comments.length === 0 && (
              thread.comment_page > 1 ? <Button asChild variant="outline"><Link to={path} state={location.state}>{t("browser.firstPage")}</Link></Button>
                : <p className="text-sm text-muted-foreground">{t("thread.empty")}</p>
            )}
            <div className="space-y-3">
              {thread.comments.map(comment => {
                const accepted = thread.solution_comment_id === comment.id;
                return (
                  <article key={comment.id} id={"comment-" + comment.id}
                    aria-current={comment.id === commentId ? "location" : undefined}
                    className={cn(panel, "scroll-mt-24 aria-[current=location]:ring-2 aria-[current=location]:ring-primary/65",
                      accepted && "border-emerald-500/50 bg-emerald-500/[0.065] aria-[current=location]:ring-emerald-500/50")}>
                    {accepted && <SolutionBadge />}
                    {message(comment, true)}
                    {thread.can_manage && editing !== comment.id && (
                      <Button variant="ghost" size="sm" className={cn(solution, "mt-4 -ml-2")} disabled={busy}
                        onClick={() => action({ action: "solution", comment_id: accepted ? null : comment.id })}>
                        <CheckCheck />{t(accepted ? "thread.unmark" : "thread.mark")}
                      </Button>
                    )}
                  </article>
                );
              })}
            </div>
            <Pagination page={thread.comment_page} count={thread.comment_count} pageSize={thread.comment_page_size}
              onChange={page => {
                if (editing !== thread.id) setEditing(null);
                navigate(pagePath(page), { state: location.state, preventScrollReset: true });
                jumpTo("replies");
              }} />
          </>}
        </section>

        <section id="reply" className={cn(panel, "mt-6 scroll-mt-24")}>
          {thread.locked ? <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Lock className="size-4 shrink-0" />{t("thread.locked")}
          </div> : authPath ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="font-semibold">{t("thread.join")}</h2>
              <Button asChild><Link to={authPath} state={returnState}>{t(user ? "create_profile.create_profile" : "gen.log_in")}</Link></Button>
            </div>
          ) : (
            <>
              <h2 className="mb-4 text-lg font-semibold tracking-tight">{t("thread.add")}</h2>
              {thread.status === "closed" && <p className="mb-4 text-sm text-muted-foreground">{t("thread.followUp")}</p>}
              <ForumComposer key={composerKey} onSubmit={async data => {
                const response = await actions.reply(data);
                setComposerKey(value => value + 1);
                navigate(path + "#comment-" + response.id, { state: location.state });
                toast.success(t("thread.posted"));
              }} />
            </>
          )}
        </section>
      </div>
      <Dialog open={!!deleting} onOpenChange={open => { if (!open && !busy) setDeleting(null); }}>
        <DialogContent showCloseButton={!busy}>
          <DialogHeader>
            <DialogTitle>{t(deleting === thread.id ? "thread.delete" : "thread.deleteReply")}</DialogTitle>
            <DialogDescription>{t(deleting === thread.id ? "thread.confirm" : "thread.confirmReply")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline" disabled={busy}>{t("browser.cancel")}</Button></DialogClose>
            <Button variant="destructive" disabled={busy} onClick={confirmDelete}>{busy && <Spinner />}{t("thread.remove")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
