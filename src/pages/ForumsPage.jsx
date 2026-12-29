import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowUpRight, MessagesSquare, Plus, SearchX, TriangleAlert, X } from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { useForumLabels, useForumThreads } from "@/hooks/useForums";
import { forumFilters, forumParams } from "@/lib/forums";
import { ForumFilters, StatusFilter } from "@/components/forums/ForumFilters";
import { Questions } from "@/components/forums/Questions";
import { Pagination } from "@/components/posts/PostGrid";
import { PostSearch } from "@/components/posts/PostSearch";
import { Loading } from "@/components/ui/loading";
import { Button } from "@/components/ui/button";

export default function ForumsPage() {
  const { t } = useTranslation();
  const { id: postId } = useParams();
  const { state, search } = useLocation();
  const [params, setParams] = useSearchParams();
  const filters = forumFilters(params, postId);
  const { data, isPending, isPlaceholderData, isError, refetch } = useForumThreads(filters);
  const { user, profile } = useAuthStore();
  const restricted = data?.farm && data.farm.approval_status !== 1 && data.farm.owner_id !== user;
  const labels = useForumLabels();
  const selected = labels.data?.find(label => String(label.id) === filters.label);
  const filtered = !!(filters.search || filters.kind || filters.label || filters.status);
  const title = postId ? data?.farm?.title || t("browser.farmForum") : t("forum.heading");
  const backSearch = state?.forumSearch ?? "";
  const questionState = { forumSearch: search, fromFarm: !!postId, communitySearch: backSearch };

  function update(patch) {
    if (patch.page || filters.page) window.scrollTo(0, 0);
    setParams(forumParams(filters, patch), { state, preventScrollReset: true });
  }

  const clear = () => {
    window.scrollTo(0, 0);
    setParams({}, { state });
  };
  const newQuestion = (
    <Button asChild className="h-10 min-w-0 max-sm:gap-1 max-sm:has-[>svg]:px-2 max-[380px]:text-xs">
      <Link to={postId ? `/forums/new?post_id=${encodeURIComponent(postId)}` : "/forums/new"}
        state={questionState}>
        <Plus />{t("forum.new")}
      </Link>
    </Button>
  );

  return (
    <div className="mc-ui forum-browser min-h-[calc(100dvh-4rem)] bg-background pb-16 text-foreground">
      <title>{[title, postId && data?.farm?.title && t("browser.farmForum"), "MCodex"].filter(Boolean).join(" · ")}</title>
      <div className="posts-hero forum-hero">
        <div className="page-width flex min-h-48 flex-col justify-center gap-5 py-7 sm:min-h-56 sm:gap-6 sm:py-9">
          {postId && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
              <Link to={"/forums" + backSearch} className="inline-flex items-center gap-2 text-foreground/80 hover:text-highlight">
                <ArrowLeft className="size-4" />{t("forum.heading")}
              </Link>
              {(!restricted || profile?.access?.posts) && <Link to={`/posts/${postId}`} className="inline-flex items-center gap-1.5 text-highlight hover:underline">
                {t("forum.viewFarm")}<ArrowUpRight className="size-4" />
              </Link>}
            </div>
          )}
          <h1 className={postId ? "max-w-3xl text-2xl font-bold tracking-tight wrap-anywhere sm:text-4xl" :
            "text-3xl font-bold tracking-[-0.045em] sm:text-5xl"}>
            <span className="relative pr-[0.28em] after:absolute after:right-0 after:bottom-[0.28em] after:size-[0.17em] after:bg-primary">{title}</span>
          </h1>
          <PostSearch key={filters.search ?? ""} search={filters.search} placeholder={t("forum.search")} titleOnly
            onSearch={({ search }) => update({ search })} />
        </div>
      </div>
      <div className="page-width grid grid-cols-1 items-start gap-x-8 pt-5 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:pt-7 xl:gap-x-10">
        <ForumFilters filters={filters} labels={labels.data ?? []} update={update} />
        <section className="min-w-0" aria-label={t("browser.forums")}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <StatusFilter filters={filters} data={data} update={update} />
            <div className="flex min-w-0 items-center gap-2 max-sm:w-full max-sm:[&>a]:flex-1">
              {filtered && <Button variant="outline" className="h-10 gap-1 has-[>svg]:px-2 max-[380px]:text-xs sm:hidden" onClick={clear}>
                <X />{t("filter.clear_all")}
              </Button>}
              {!restricted && newQuestion}
            </div>
          </div>
          {labels.isError && (
            <div role="alert" className="mb-4 flex items-center gap-3 text-sm text-muted-foreground">
              {t("forum.labelsFailed")}
              <Button size="sm" variant="outline" onClick={() => labels.refetch()}>{t("browser.retry")}</Button>
            </div>
          )}
          {filtered && (
            <div className="mb-4 hidden flex-wrap items-center gap-2 sm:flex">
              {["kind", "label", "status", "search"].map(key => {
                const value = filters[key];
                if (!value) return null;
                const text = key === "label" ? selected?.name ?? "#" + value : key === "search" ? value : t("forum." + value);
                return (
                  <Button key={key} size="sm" variant="secondary" className="max-w-full" onClick={() => update({ [key]: "" })}>
                    <span className="truncate">{text}</span><X /><span className="sr-only">{t("compose.remove")}</span>
                  </Button>
                );
              })}
              <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={clear}>{t("filter.clear_all")}</Button>
            </div>
          )}
          {isPending || isPlaceholderData ? <Loading className="min-h-[42vh]" /> : isError || !data.threads.length ? (
            <ForumNotice error={isError} filtered={filtered} page={filters.page} retry={refetch} update={update} />
          ) : (
            <>
              <Questions threads={data.threads} state={questionState} onLabel={label => update({ label: filters.label === label ? "" : label })} />
              <Pagination page={data.page} pageSize={data.page_size} count={data.total} onChange={page => update({ page })} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function ForumNotice({ error, filtered, page, retry, update }) {
  const { t } = useTranslation();
  const empty = !filtered && !page;
  const Icon = error ? TriangleAlert : empty ? MessagesSquare : SearchX;
  const title = error ? "forum.failed" : empty ? "forum.empty" : "forum.noMatches";
  return (
    <div role={error ? "alert" : "status"} className="grid min-h-72 place-content-center justify-items-center gap-4 rounded-2xl border border-border bg-card p-5 text-center">
      <Icon className="size-8 text-muted-foreground" />
      <h2 className="text-lg font-semibold">{t(title)}</h2>
      {error ? <Button variant="outline" onClick={() => retry()}>{t("browser.retry")}</Button>
        : page ? <Button variant="outline" onClick={() => update({ page: 1 })}>{t("browser.firstPage")}</Button>
        : <p className="text-sm text-muted-foreground">{t(empty ? "forum.start" : "forum.adjust")}</p>}
    </div>
  );
}
