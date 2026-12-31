import { useRef } from "react";
import { ArrowBigUp, ChevronLeft, ChevronRight, CornerDownLeft, Info } from "lucide-react";
import { Popover } from "radix-ui";
import { Link, useLocation, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMetaStore } from "@/stores/metaStore";
import { cn } from "@/lib/utils";
import { UserAvatar } from "../UserAvatar";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { PostDetails, Tag } from "./PostDetails";
import { POSTS_PER_PAGE } from "./filters";
import { PostImage } from "./PostImage";
import { Downloads } from "./Downloads";

function PostCard({ post, tags, list }) {
  const { t, i18n } = useTranslation();
  const { search } = useLocation();
  const { username } = useParams();
  const detailsButton = useRef(null);
  const source = post.source;
  const names = source ? post.tags : post.tags?.map(id => tags.get(id)).filter(Boolean) ?? [];
  return (
    <PostDetails post={post} tags={names} triggerRef={detailsButton}>
      <article className={cn(
        "group relative flex min-w-0 overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-neutral-500 focus-within:border-primary",
        !list && "flex-col"
      )}>
        <div className={cn("relative grid place-items-center overflow-hidden bg-muted",
          list ? "w-[30%] shrink-0 sm:w-52 lg:w-64" : "aspect-video")}>
          <PostImage key={post.thumbnail} file={post.thumbnail} external={!!source} />
        </div>
        <div className="@container flex min-w-0 flex-1 flex-col p-4">
          {source && (
            <span className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
              <span className={cn("size-2 rounded-full", source.color)} />{source.name}
              {post.publishedAt && <time dateTime={post.publishedAt} className={cn("ml-auto font-normal", list && "max-sm:hidden")}>
                {new Date(post.publishedAt).toLocaleDateString(i18n.resolvedLanguage, { dateStyle: "medium" })}
              </time>}
            </span>
          )}
          {post.recommended && (
            <span className="mb-1.5 text-[11px] font-bold tracking-[0.08em] text-highlight">
              {t("gen.recommended")}
            </span>
          )}
          <h3 className="mb-3 text-[17px] leading-[1.35] font-semibold tracking-[-0.02em]">
            <Link to={source ? `/extra/${source.id}/${post.id}` : `/posts/${post.id}`}
              state={source ? { extraSearch: search } : { postsSearch: search, designer: username }}
              className="line-clamp-2 wrap-anywhere outline-none after:absolute after:inset-0">
              {post.title}
            </Link>
          </h3>
          <div className="mt-auto flex flex-wrap gap-1 min-[1400px]:gap-1.5">
            {names.slice(0, 3).map(tag => <Tag key={tag.id} tag={tag} />)}
            {names.length > 3 && <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs">+{names.length - 3}</span>}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3 text-[13px] text-foreground/80">
            <div className="flex min-w-0 flex-1 items-center gap-2 @max-[16rem]:basis-full">
              <UserAvatar profile={post.owner} previewUrl={source && post.owner?.picture} size="sm" />
              <span className="mr-auto truncate" title={t("post.posted_by")}>{post.owner?.display_name || t("gen.unknown")}</span>
              <Popover.Trigger asChild ref={detailsButton}>
                <Button variant="ghost" size="icon-sm" aria-label={t("browser.details") + " · " + post.title}
                  className="relative size-7 text-muted-foreground sm:[@media(hover:hover)]:not-focus-visible:sr-only">
                  <Info />
                </Button>
              </Popover.Trigger>
            </div>
            {!source && <span className="mr-1 inline-flex items-center @max-[16rem]:mr-auto gap-1 text-sm font-medium tabular-nums" title={t("filter.total_votes")}>
              <ArrowBigUp className="size-4.5 fill-primary text-primary" />
              <span className="sr-only">{t("filter.total_votes")} </span>{post.cached_vote_count ?? 0}
            </span>}
            <Downloads post={post} />
          </div>
        </div>
      </article>
    </PostDetails>
  );
}

export function PostGrid({ posts, list = false, wide = false }) {
  const groups = useMetaStore(state => state.tags);
  const tags = new Map(groups.flatMap(group => group.tags.map(tag => [tag.id, tag])));
  return (
    <div className={cn("mc-ui grid gap-5 text-foreground",
      !list && "sm:grid-cols-2 lg:grid-cols-3 min-[1600px]:grid-cols-4", !list && wide && "xl:grid-cols-4")}>
      {posts.map(post => <PostCard key={post.source ? post.source.id + "/" + post.id : post.id} post={post} tags={tags} list={list} />)}
    </div>
  );
}

export function Pagination({ page, count, onChange, pageSize = POSTS_PER_PAGE, totalPageCount = Math.ceil(count / pageSize) }) {
  const { t } = useTranslation();
  if (!(totalPageCount > 1)) return null;
  return (
    <nav aria-label={t("gen.page")} className="mc-ui mt-8 flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground sm:gap-4">
      <Button variant="outline" size="icon" disabled={page <= 1} aria-label={t("browser.previous")} onClick={() => onChange(page - 1)}><ChevronLeft /></Button>
      <form key={page} className="flex items-center gap-2 tabular-nums" onSubmit={event => {
        event.preventDefault();
        const next = event.currentTarget.elements.namedItem("page").valueAsNumber;
        if (next !== page) onChange(next);
      }}>
        <label className="flex items-center gap-2">
          <span className="max-sm:sr-only">{t("gen.page")}</span>
          <Input type="number" inputMode="numeric" enterKeyHint="go" name="page" defaultValue={page}
            min={1} max={totalPageCount} step={1} required onFocus={event => event.target.select()}
            className="w-16 appearance-none bg-card px-1 text-center text-foreground [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
        </label>
        <span>/ {totalPageCount}</span>
        <Button type="submit" variant="secondary" size="icon" aria-label={t("site.jump")} title={t("site.jump")}>
          <CornerDownLeft />
        </Button>
      </form>
      <Button variant="outline" size="icon" disabled={page >= totalPageCount} aria-label={t("browser.next")} onClick={() => onChange(page + 1)}><ChevronRight /></Button>
    </nav>
  );
}
