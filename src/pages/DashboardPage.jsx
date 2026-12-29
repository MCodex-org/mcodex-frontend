import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowUpRight, ListFilter, Pencil, Plus, Search, SearchX, TriangleAlert, X } from "lucide-react";
import { DashboardPosts } from "@/components/Dashboard";
import { ProfileHeader } from "@/components/ProfileComponents";
import { Pagination } from "@/components/posts/PostGrid";
import { readPage } from "@/components/posts/filters";
import { Button } from "@/components/ui/button";
import { ChoiceMenu } from "@/components/ui/choice-menu";
import { Input } from "@/components/ui/input";
import { Loading } from "@/components/ui/loading";
import { useFetchDashboard } from "@/hooks/usePosts";
import { useAuthStore } from "@/stores/authStore";

export function DashboardSearch({ search, onChange, placeholder }) {
  const { t } = useTranslation();
  const [term, setTerm] = useState(search);
  return (
    <form role="search" className="relative flex min-w-0 flex-1 items-center sm:max-w-xs"
      onSubmit={event => {
        event.preventDefault();
        onChange({ search: term.trim() });
      }}>
      <Input value={term} onChange={event => setTerm(event.target.value)}
        placeholder={placeholder ?? t("browser.search")} aria-label={placeholder ?? t("browser.search")} maxLength={placeholder ? 160 : undefined}
        className="h-10 rounded-lg bg-card px-10 placeholder-shown:pr-2 dark:bg-card" />
      <Button size="icon-sm" variant="ghost" aria-label={t("gen.search")} className="absolute left-1 text-muted-foreground">
        <Search />
      </Button>
      {term && (
        <Button type="button" size="icon-sm" variant="ghost" aria-label={t("browser.clearSearch")}
          className="absolute right-1 text-muted-foreground" onClick={() => {
            setTerm("");
            if (search) onChange({ search: "" });
          }}>
          <X />
        </Button>
      )}
    </form>
  );
}

export default function DashboardPage() {
  const { t, i18n } = useTranslation();
  const profile = useAuthStore(state => state.profile);
  const [params, setParams] = useSearchParams();
  const options = [
    { value: "", label: t("browser.allStatuses") },
    { value: "approved", label: t("gen.approved") },
    { value: "pending", label: t("browser.pending") },
    { value: "rejected", label: t("browser.rejected") },
  ];
  const status = options.find(item => item.value === params.get("status")) ?? options[0];
  const search = params.get("search")?.trim() || "";
  const page = readPage(params);
  const { data: posts, isPending, isError, refetch } = useFetchDashboard({
    lang: i18n.resolvedLanguage, page, search, status: status.value,
  });
  const count = Number(posts?.[0]?.count || 0);

  function update(patch, replace = false) {
    const next = { search, status: status.value, page: 1, ...patch };
    const query = new URLSearchParams();
    if (next.search) query.set("search", next.search);
    if (next.status) query.set("status", next.status);
    if (next.page > 1) query.set("page", next.page);
    if (next.page !== page) window.scrollTo(0, 0);
    setParams(query, { replace, preventScrollReset: true });
  }

  return (
    <div className="mc-ui dashboard-page min-h-[calc(100dvh-4rem)] bg-background pb-16 text-foreground">
      <title>{t("gen.dashboard") + " · MCodex"}</title>
      <ProfileHeader profile={profile}>
        <Button asChild variant="outline">
          <Link to={`/u/${encodeURIComponent(profile.username)}`} aria-label={t("browser.viewProfile")} title={t("browser.viewProfile")}>
            <span className="hidden lg:inline">{t("browser.viewProfile")}</span><ArrowUpRight />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/profilesettings" aria-label={t("browser.editProfile")} title={t("browser.editProfile")}>
            <Pencil /><span className="hidden sm:inline">{t("browser.editProfile")}</span>
          </Link>
        </Button>
      </ProfileHeader>
      <section className="page-width" aria-labelledby="dashboard-posts">
        <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-4 py-5 md:grid-cols-[auto_minmax(0,1fr)_auto] md:py-6">
          <h2 id="dashboard-posts" className="flex items-center gap-2 text-xl font-semibold tracking-tight max-[380px]:text-lg sm:gap-3 sm:text-2xl">
            {t("browser.myPosts")}
            {!isPending && !isError && <span aria-live="polite" className="rounded-md bg-muted px-2 py-0.5 text-sm font-medium text-foreground/80">{count}</span>}
          </h2>
          <div className="flex min-w-0 items-center justify-end gap-2 max-md:col-span-2 max-md:row-start-2">
            <DashboardSearch key={search} search={search} onChange={update} />
            <ChoiceMenu icon={<ListFilter />} label={t("gen.status") + " · " + status.label}
              options={options} value={status.value} onChange={value => update({ status: value })}
              className="h-10 max-w-[47%] max-sm:gap-1 max-sm:has-[>svg]:px-2 max-[380px]:[&>svg:first-child]:hidden" />
          </div>
          <Button asChild className="h-10 max-[380px]:has-[>svg]:px-2.5 max-[380px]:text-xs">
            <Link to="/createpost"><Plus className="max-[380px]:hidden" />{t("browser.newPost")}</Link>
          </Button>
        </div>
        {isPending ? <Loading className="min-h-[42vh]" /> : isError ? (
          <div role="alert" className="grid min-h-72 place-content-center justify-items-center gap-4">
            <TriangleAlert className="size-8 text-muted-foreground" />
            {t("browser.failed")}
            <Button onClick={() => refetch()}>{t("browser.retry")}</Button>
          </div>
        ) : !posts.length ? (
          <div className="grid min-h-72 place-content-center justify-items-center gap-4 rounded-2xl border border-border bg-card">
            <SearchX className="size-8 text-muted-foreground" />
            <p role="status">{t("post.no_posts")}</p>
            {page > 1 ? (
              <Button variant="outline" onClick={() => update({ page: 1 })}>{t("browser.firstPage")}</Button>
            ) : (search || status.value) && (
              <Button variant="outline" onClick={() => update({ search: "", status: "" })}>{t("filter.clear_all")}</Button>
            )}
          </div>
        ) : (
          <>
            <DashboardPosts posts={posts} onDeleted={() => {
              if (posts.length === 1 && page > 1) update({ page: page - 1 }, true);
            }} />
            <Pagination page={page} count={count} onChange={page => update({ page })} />
          </>
        )}
      </section>
    </div>
  );
}
