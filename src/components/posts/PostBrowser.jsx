import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpDown, LayoutGrid, List, SearchX, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ActiveFilters, FilterSidebar, PostFilters, QuickFilters } from "@/components/posts/PostFilters";
import { PostSearch } from "@/components/posts/PostSearch";
import { Pagination, PostGrid } from "@/components/posts/PostGrid";
import { emptyFilters, readFilters, sortKeys, writeFilters } from "@/components/posts/filters";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { ChoiceMenu } from "@/components/ui/choice-menu";
import { useFetchPosts } from "@/hooks/usePosts";

function SortMenu({ sort, onChange }) {
  const { t } = useTranslation();
  const labels = {
    latest: t("filter.latest"),
    oldest: t("filter.oldest"),
    total_votes: t("filter.total_votes"),
    downloads: t("filter.downloads"),
  };
  return (
    <ChoiceMenu icon={<ArrowUpDown />} className="h-10 max-w-36 max-sm:size-10 max-sm:has-[>svg]:px-0 max-sm:[&>span]:sr-only max-sm:[&>svg:last-child]:hidden"
      value={sort} onChange={next => onChange({ sort: next })} label={t("filter.sort_by") + " · " + labels[sort]}
      options={sortKeys.map(value => ({ value, label: labels[value] }))} />
  );
}

export function ViewSwitch({ list, onChange }) {
  const { t } = useTranslation();
  return (
    <div className="flex h-10 items-center rounded-lg border border-input bg-card p-1">
      {[LayoutGrid, List].map((Icon, index) => (
        <Button key={index} variant="ghost" size="icon-sm" aria-label={t(index ? "browser.list" : "browser.grid")}
          aria-pressed={list === Boolean(index)} onClick={() => onChange(Boolean(index))}
          className="h-full rounded-md text-muted-foreground aria-pressed:bg-accent aria-pressed:text-foreground">
          <Icon className="size-[17px]" />
        </Button>
      ))}
    </div>
  );
}

export function PostBrowser({ designerId, renderHeader }) {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [otherLang, setOtherLang] = useState(() => localStorage.getItem("onlySelectedLang") !== "true");
  const [list, setList] = useState(() => localStorage.getItem("postsView") === "list");
  const filters = readFilters(params, otherLang);
  const { data: posts, isPending, isError, refetch } = useFetchPosts({ ...filters, designer: designerId }, i18n.resolvedLanguage);
  const count = Number(posts?.[0]?.count || 0);

  const update = patch => {
    const next = { ...filters, page: 1, ...patch };
    if (next.otherLang !== otherLang) {
      setOtherLang(next.otherLang);
      localStorage.setItem("onlySelectedLang", String(!next.otherLang));
    }
    // Scroll before navigation, since ScrollRestoration records the position by pathname.
    if (next.page !== filters.page) window.scrollTo(0, 0);
    setParams(writeFilters(next), { preventScrollReset: true });
  };

  return (
    <div className="mc-ui posts-browser min-h-[calc(100dvh-4rem)] bg-background pb-16 text-foreground">
      {renderHeader(
        <PostSearch key={JSON.stringify([filters.search, filters.by])} search={filters.search} by={filters.by} onSearch={update} />
      )}
      <div className="page-width grid grid-cols-1 gap-x-9 xl:grid-cols-[13.5rem_minmax(0,1fr)] 2xl:gap-x-11">
        <FilterSidebar filters={filters} onChange={update} />
        <section className="min-w-0" aria-labelledby="posts-heading">
          <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-3 pt-4 pb-5 sm:py-6 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
            <h2 id="posts-heading" className="flex items-center gap-2 text-lg sm:gap-3 font-semibold tracking-tight sm:text-2xl">
              {filters.search ? t("browser.results") : t(designerId ? "gen.posts" : "browser.all")}
              <span aria-live="polite" className="rounded-md bg-muted empty:hidden px-2 py-0.5 text-sm font-medium text-foreground/80">
                {!isPending && !isError && count}
              </span>
            </h2>
            <div className="col-span-2 row-start-2 flex min-w-0 items-center justify-end gap-1.5 sm:gap-2 lg:col-span-1 lg:row-start-1 lg:col-start-2">
              <QuickFilters filters={filters} onChange={update} />
              <PostFilters filters={filters} onChange={update} />
              <SortMenu sort={filters.sort} onChange={update} />
            </div>
            <div className="justify-self-end">
              <ViewSwitch list={list} onChange={value => {
                setList(value);
                localStorage.setItem("postsView", value ? "list" : "grid");
              }} />
            </div>
          </div>
          <ActiveFilters filters={filters} onChange={update} />
          {isPending ? <Loading className="min-h-[42vh]" /> : isError ? (
            <div role="alert" className="grid min-h-72 place-content-center justify-items-center gap-4">
              <TriangleAlert className="size-8 text-muted-foreground" />
              {t("browser.failed")}
              <Button onClick={() => refetch()}>{t("browser.retry")}</Button>
            </div>
          ) : !posts.length ? (
            <div className="grid min-h-72 place-content-center justify-items-center gap-4">
              <SearchX className="size-8 text-muted-foreground" />
              <p role="status">{t("post.no_posts")}</p>
              {filters.page > 1 ? (
                <Button variant="outline" onClick={() => update({ page: 1 })}>{t("browser.firstPage")}</Button>
              ) : params.size > 0 || !otherLang ? (
                <Button variant="outline" onClick={() => update({ ...emptyFilters, search: "", by: "posts" })}>{t("filter.clear_all")}</Button>
              ) : null}
            </div>
          ) : (
            <>
              <PostGrid posts={posts} list={list} />
              <Pagination page={filters.page} count={count}
                onChange={page => update({ page })} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
