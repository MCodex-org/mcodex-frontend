import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import { ArrowUpDown, Check, SearchX, TriangleAlert } from "lucide-react";
import { useFetchExtraPosts } from "@/hooks/usePosts";
import { extraFilters, extraParams, extraPost, extraSorts, extraSources } from "@/lib/extra";
import { cn } from "@/lib/utils";
import { PostSearch } from "@/components/posts/PostSearch";
import { Pagination, PostGrid } from "@/components/posts/PostGrid";
import { ViewSwitch } from "@/components/posts/PostBrowser";
import { Button } from "@/components/ui/button";
import { ChoiceMenu } from "@/components/ui/choice-menu";
import { Loading } from "@/components/ui/loading";

function ExtraHeader({ search, update }) {
  const { t } = useTranslation();
  return (
    <div className="posts-hero forum-hero">
      <header className="page-width py-7 sm:py-10">
        <h1 className="text-4xl font-bold tracking-[-0.045em] sm:text-5xl">
          {t("gen.extra")}<span aria-hidden className="ml-1 inline-block size-[0.17em] bg-primary" />
        </h1>
        <p className="mt-3 mb-6 max-w-2xl text-sm leading-relaxed text-foreground/80 sm:text-base">
          <Trans i18nKey="extra.intro" components={Object.fromEntries(extraSources.map(({ id }) => [
            id, <a key={id} href={`https://${id}.com/`} target="_blank" rel="noreferrer"
              className="font-medium text-foreground underline decoration-primary/70 underline-offset-4 hover:text-highlight" />,
          ]))} />
        </p>
        <PostSearch key={search} titleOnly search={search} placeholder={t("browser.search")}
          onSearch={({ search }) => update({ search })} />
      </header>
    </div>
  );
}

function SourceFilters({ posts, sources, update }) {
  const { t } = useTranslation();
  const toggle = id => {
    const next = sources.includes(id) ? sources.filter(value => value !== id) : [...sources, id];
    update({ sources: next });
  };
  const style = "h-9 gap-2 rounded-lg border-border px-3 text-foreground/80 aria-pressed:border-primary/45 aria-pressed:bg-primary/10 aria-pressed:text-highlight max-sm:text-xs";
  return (
    <div role="group" aria-label={t("gen.sources")} className="flex flex-wrap items-center gap-2 max-lg:col-span-full max-[520px]:grid max-[520px]:grid-cols-2">
      <Button variant="outline" className={style} aria-pressed={!sources.length} onClick={() => update({ sources: [] })}>
        {t("browser.any")}
      </Button>
      {extraSources.map(({ id, name, color }) => (
        <Button key={id} variant="outline" className={style} aria-pressed={sources.includes(id)} onClick={() => toggle(id)}>
          {sources.includes(id) ? <Check className="size-3.5" /> : <span className={cn("size-2 rounded-full", color)} />}
          {name}
          {posts && <span className="text-xs tabular-nums opacity-70">{posts.filter(post => post.source.id === id).length}</span>}
        </Button>
      ))}
    </div>
  );
}

export default function ExtraPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState(() => localStorage.getItem("extraView") === "list");
  const filters = extraFilters(params);
  const { data, isPending, isError, refetch } = useFetchExtraPosts(filters);
  // The API mixes vendors on each page and includes our own catalog. Only display external sources.
  const posts = data?.posts?.map(post => extraPost(post, i18n.resolvedLanguage)).filter(Boolean);
  const visible = filters.sources.length ? posts?.filter(post => filters.sources.includes(post.source.id)) : posts;
  const sorts = extraSorts.map(value => ({ value, label: t("filter." + (value === "newest" ? "latest" : value)) }));
  function update(patch) {
    const next = extraParams(filters, patch);
    if (filters.page !== Number(next.get("page") || 1)) window.scrollTo(0, 0);
    setParams(next, { preventScrollReset: true });
  }
  return (
    <div className="mc-ui posts-browser min-h-[calc(100dvh-4rem)] bg-background pb-16 text-foreground">
      <title>{t("gen.extra") + " · MCodex"}</title>
      <ExtraHeader search={filters.search} update={update} />
      <section className="page-width" aria-label={t("gen.extra")}>
        <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-3 pt-4 pb-6 lg:grid-cols-[auto_1fr_auto]">
          <h2 className="text-sm font-medium text-muted-foreground">{t("extra.sources")}</h2>
          <SourceFilters posts={posts} sources={filters.sources} update={update} />
          <div className="flex items-center gap-2 max-lg:col-start-2 max-lg:row-start-1">
            <ChoiceMenu icon={<ArrowUpDown />} label={t("filter.sort_by")} value={filters.sort}
              onChange={sort => update({ sort })} options={sorts}
              className="h-10 max-w-44 max-sm:size-10 max-sm:has-[>svg]:px-0 max-sm:[&>span]:sr-only max-sm:[&>svg:last-child]:hidden" />
            <ViewSwitch list={list} onChange={value => {
              setList(value);
              localStorage.setItem("extraView", value ? "list" : "grid");
            }} />
          </div>
        </div>
        {isPending ? <Loading className="min-h-[42vh]" /> : isError ? (
          <div role="alert" className="grid min-h-72 place-content-center justify-items-center gap-4 text-center">
            <TriangleAlert className="size-8 text-muted-foreground" />{t("browser.failed")}
            <Button onClick={() => refetch()}>{t("browser.retry")}</Button>
          </div>
        ) : (
          <>
            {visible?.length ? <PostGrid posts={visible} list={list} wide /> : (
              <div role="status" className="grid min-h-56 place-content-center justify-items-center gap-4 text-center">
                <SearchX className="size-8 text-muted-foreground" />
                {t(data.total_pages > 1 ? "extra.emptyPage" : "post.no_posts")}
                {filters.sources.length || filters.search ? (
                  <Button variant="outline" onClick={() => update({ sources: [], search: "" })}>{t("filter.clear_all")}</Button>
                ) : filters.page > 1 && (
                  <Button variant="outline" onClick={() => update({ page: 1 })}>{t("browser.firstPage")}</Button>
                )}
              </div>
            )}
            <Pagination page={filters.page} totalPageCount={data.total_pages} onChange={page => update({ page })} />
          </>
        )}
      </section>
    </div>
  );
}
