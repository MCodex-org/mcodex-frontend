import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowUpRight, Boxes, TriangleAlert } from "lucide-react";
import toast from "react-hot-toast";
import { useForumActions, useForumLabels, useForumThreads } from "@/hooks/useForums";
import ForumComposer from "@/components/ForumComposer";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";

export default function CreateForumPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const postId = params.get("post_id");
  const navigate = useNavigate();
  const { state } = useLocation();
  const [createdId, setCreatedId] = useState(null);
  const labels = useForumLabels();
  const forum = useForumThreads({ post_id: postId }, postId !== null);
  const actions = useForumActions();
  const farm = forum.data?.farm;
  const missingFarm = postId !== null && !farm;
  const pending = labels.isPending || (postId !== null && forum.isPending);
  const back = (farm ? `/posts/${farm.id}/forum` : "/forums") + (state?.forumSearch ?? "");
  const backState = farm ? { forumSearch: state?.communitySearch } : undefined;

  async function submit(data) {
    if (farm) data.append("post_id", farm.id);
    const response = await actions.create(data);
    toast.success(t("forum.posted"));
    setCreatedId(response.id);
  }

  // Unmount the draft guard before redirecting to a successfully posted question.
  if (createdId) return <Navigate to={`/forums/${createdId}`} state={state} replace />;

  return (
    <div className="mc-ui forum-browser min-h-[calc(100dvh-4rem)] bg-background pb-16 text-foreground">
      <title>{t("forum.new") + " · MCodex"}</title>
      {pending ? <Loading className="min-h-[calc(100dvh-4rem)]" /> : !labels.data || missingFarm ? (
        <div role="alert" className="page-width grid min-h-[65vh] place-content-center justify-items-center gap-4 text-center">
          <TriangleAlert className="size-8 text-muted-foreground" />
          <h1 className="text-xl font-semibold">{t(!labels.data ? "forum.labelsFailed" : "forum.farmFailed")}</h1>
          <Button onClick={() => {
            if (!labels.data) labels.refetch();
            if (missingFarm) forum.refetch();
          }}>{t("browser.retry")}</Button>
          <Button asChild variant="link"><Link to={back} state={backState}>{t(farm ? "browser.farmForum" : "forum.heading")}</Link></Button>
        </div>
      ) : (
        <>
          <div className="posts-hero forum-hero">
            <header className="page-width max-w-[1180px] space-y-4 pt-6 pb-6 sm:pt-8 sm:pb-8">
              <Link to={back} state={backState} className="inline-flex items-center gap-2 text-sm font-medium text-foreground/75 hover:text-highlight">
                <ArrowLeft className="size-4" />{t(farm ? "browser.farmForum" : "thread.community")}
              </Link>
              <h1 className="text-3xl leading-tight font-bold tracking-[-0.04em] sm:text-[40px]">
                <span className="relative pr-[0.28em] after:absolute after:right-0 after:bottom-[0.28em] after:size-[0.17em] after:bg-primary">{t("forum.new")}</span>
              </h1>
              {farm ? (
                <Link to={`/posts/${farm.id}`} target="_blank" rel="noreferrer"
                  className="inline-flex max-w-full items-center gap-2 text-sm font-medium hover:text-highlight">
                  <Boxes className="size-4 shrink-0 text-highlight" />
                  <span className="wrap-anywhere">{farm.title || t("forum.viewFarm")}</span><ArrowUpRight className="size-4 shrink-0" />
                </Link>
              ) : <p className="max-w-xl text-sm leading-relaxed text-foreground/75">{t("forum.standaloneHint")}</p>}
            </header>
          </div>
          <div className="page-width max-w-[1180px]">
            <ForumComposer key={postId} question labels={labels.data} onSubmit={submit}
              onCancel={() => navigate(back, { state: backState })} />
          </div>
        </>
      )}
    </div>
  );
}
