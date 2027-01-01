import { ArrowLeft, ChevronRight, CircleX, Clock3, Download, FileText, Gauge, Layers, UsersRound } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { versionRanges } from "@/lib/versionRanges";
import { useMetaStore } from "@/stores/metaStore";
import { UserAvatar, VerifiedBadge } from "./UserAvatar";
import { ExtraFiles, FileGroup } from "./posts/Downloads";
import { PostActions } from "./posts/PostActions";
import { Tag } from "./posts/PostDetails";

export function PostsLink() {
  const { t } = useTranslation();
  const { state } = useLocation();
  if (state?.staffSearch !== undefined) return (
    <Link to={"/staff" + state.staffSearch} className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-highlight">
      <ArrowLeft className="size-4" />{t("staff.title")}
    </Link>
  );
  const designer = state?.designer;
  const dashboard = state?.dashboardSearch !== undefined;
  const pathname = dashboard ? "/dashboard" : designer ? `/u/${encodeURIComponent(designer)}` : "/posts";
  return (
    <Link to={{ pathname, search: state?.dashboardSearch ?? state?.postsSearch ?? "" }}
      className="inline-flex min-w-0 items-center gap-2 text-sm font-medium wrap-anywhere text-muted-foreground transition-colors hover:text-highlight">
      <ArrowLeft className="size-4 shrink-0" />{designer ? "@" + designer : t(dashboard ? "gen.dashboard" : "gen.posts")}
    </Link>
  );
}

function Breadcrumbs({ post }) {
  const { t } = useTranslation();
  const categories = useMetaStore(state => state.categories);
  const groups = categories.filter(category => post.categories?.includes(category.id));
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
      <PostsLink />
      {groups.length > 0 && (
        <div className="flex min-w-0 flex-wrap gap-x-4 gap-y-1.5 max-sm:order-last max-sm:w-full">
          {groups.map(group => (
            <div key={group.id} className="flex min-w-0 flex-wrap items-center gap-2 wrap-anywhere sm:border-l sm:border-input sm:pl-4">
              <Link className="hover:text-highlight" to={`/posts?category=${group.id}`}>{group.name}</Link>
              {group.subcategories.filter(sub => post.sub_categories?.includes(sub.id)).map((sub, i) => (
                <span key={sub.id} className="inline-flex items-center gap-2">
                  {i === 0 ? <ChevronRight className="size-3.5 shrink-0 opacity-60" /> : <span aria-hidden>·</span>}
                  <Link className="hover:text-highlight" to={`/posts?category=${group.id}&subcategory=${sub.id}`}>{sub.name}</Link>
                </span>
              ))}
            </div>
          ))}
        </div>
      )}
      {post.recommended && (
        <span className="ml-auto text-[11px] font-bold tracking-[0.08em] text-highlight">{t("gen.recommended")}</span>
      )}
    </div>
  );
}

function Author({ person, op = false }) {
  const { t } = useTranslation();
  const content = (
    <>
      <UserAvatar profile={person} />
      <span className="min-w-0 wrap-anywhere">{person.display_name || person.name || person.username || t("gen.unknown")}</span>
      {person.verified && <VerifiedBadge className="-ml-1" />}
      {op && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-xs text-highlight">{t("post.op")}</span>}
    </>
  );
  const style = "inline-flex min-w-0 items-center gap-2.5 text-sm font-medium";
  return person.username ? (
    <Link to={`/u/${encodeURIComponent(person.username)}`} className={style + " hover:text-highlight"}>{content}</Link>
  ) : <span className={style}>{content}</span>;
}

function ReviewNotice({ post }) {
  const { t } = useTranslation();
  if (post.approval_status === -1) {
    return (
      <div role="status" className="mt-4 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm">
        <CircleX aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-rose-700 dark:text-rose-400" />
        <div className="min-w-0">
          <p className="font-semibold text-rose-700 dark:text-rose-400">{t("post.rejected")}</p>
          <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{post.reject_reason?.trim() || t("post.noReason")}</p>
        </div>
      </div>
    );
  }
  if (post.approval_status === 0) {
    return (
      <p role="status" className="mt-4 flex items-center gap-2.5 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm font-medium text-highlight">
        <Clock3 aria-hidden="true" className="size-4 shrink-0" />{t("post.pending")}
      </p>
    );
  }
  return null;
}

export function PostHeader({ post }) {
  const { t, i18n } = useTranslation();
  const tagGroups = useMetaStore(state => state.tags);
  const tags = tagGroups.flatMap(group => group.tags).filter(tag => post.tags?.includes(tag.id));
  const date = post.created_at && new Date(post.created_at);
  return (
    <header className="mb-6">
      <Breadcrumbs post={post} />
      <h1 className="mt-5 mb-4 text-3xl leading-tight font-bold tracking-[-0.035em] wrap-anywhere sm:text-4xl xl:text-[40px]">
        {post.translation?.title}
      </h1>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-sm">
          {post.owner && <Author person={post.owner} />}
          {post.posted_by_staff && <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-highlight">
            {t("staff.posted")}
          </span>}
          {date && (
            <time dateTime={post.created_at} className="text-muted-foreground">
              <span className="mr-3" aria-hidden>·</span>
              {date.toLocaleDateString(i18n.resolvedLanguage, { dateStyle: "medium" })}
            </time>
          )}
          {tags.length > 0 && (
            <div className="flex min-w-0 flex-wrap gap-1.5 sm:ml-1 sm:border-l sm:border-input sm:pl-4">
              {tags.map(tag => (
                <Link key={tag.id} to={`/posts?with=${tag.id}`} className="flex min-w-0 rounded-md hover:ring-1 hover:ring-current">
                  <Tag tag={tag} />
                </Link>
              ))}
            </div>
          )}
        </div>
        <PostActions post={post} />
      </div>
      <ReviewNotice post={post} />
    </header>
  );
}

function SectionHeading({ icon, children }) {
  return (
    <h2 className="mb-4 flex items-center gap-2.5 text-lg font-semibold tracking-tight [&>svg]:size-[19px] [&>svg]:text-highlight">
      {icon}{children}
    </h2>
  );
}

const panel = "min-w-0 rounded-2xl border border-border bg-card p-5";

export function DownloadPanel({ post }) {
  const { t, i18n } = useTranslation();
  const count = (post.schem_urls?.length || 0) + (post.wdl_urls?.length || 0);
  return (
    <section className={panel + " max-lg:order-2" + (post.source ? "" : " pb-2")}>
      <SectionHeading icon={<Download />}>
        {t("post.downloads")}
        {!post.source && post.downloads != null && <span className="ml-auto rounded-md bg-muted px-2 py-0.5 text-sm font-semibold tabular-nums">
          {post.downloads.toLocaleString(i18n.resolvedLanguage)}
        </span>}
      </SectionHeading>
      {post.source ? (
        <div className="grid min-w-0 grid-cols-1 gap-3">
          <ExtraFiles post={post} />
        </div>
      ) : count ? (
        <div className="space-y-3">
          <FileGroup names={post.file_names} counts={post.file_downloads} files={post.schem_urls} schematics />
          <FileGroup names={post.file_names} counts={post.file_downloads} files={post.wdl_urls} />
        </div>
      ) : <p className="pb-3 text-sm text-muted-foreground">{t("post.no_downloads")}</p>}
    </section>
  );
}

export function DesignersPanel({ children }) {
  const { t } = useTranslation();
  return (
    <section className={panel + " max-lg:order-4"}>
      <SectionHeading icon={<UsersRound />}>{t("post.designers")}</SectionHeading>
      {children}
    </section>
  );
}

export function PostDesigners({ post }) {
  if (!post.designers?.length) return null;
  return (
    <DesignersPanel>
      <ul className="space-y-3">
        {post.designers.map((person, index) => (
          <li key={person.user_id || index} className="flex">
            <Author person={person} op={!!person.user_id && person.user_id === post.owner?.id} />
          </li>
        ))}
      </ul>
    </DesignersPanel>
  );
}

export function PostVersions({ versions, ranges = versionRanges(versions) }) {
  const { t } = useTranslation();
  if (!ranges.length) return null;
  return (
    <section className={panel + " max-lg:order-4"}>
      <SectionHeading icon={<Layers />}>{t("gen.versions")}</SectionHeading>
      <div className="flex flex-wrap gap-2">
        {ranges.map(range => (
          <span key={range} className="rounded-md bg-muted px-2.5 py-1 text-sm tabular-nums wrap-anywhere">{range}</span>
        ))}
      </div>
    </section>
  );
}

export function PostOutput({ output }) {
  const { t } = useTranslation();
  if (!output?.trim()) return null;
  return (
    <section className={panel + " max-lg:order-4"}>
      <SectionHeading icon={<Gauge />}>{t("gen.output")}</SectionHeading>
      <div className="space-y-1.5 text-sm leading-relaxed whitespace-pre-wrap text-foreground/85 tabular-nums wrap-anywhere">
        {output.trim().split("\n").map((line, i) => {
          const pair = line.match(/^([^:]+:)\s*(\d.*)$/);
          return pair ? (
            <div key={i} className="flex justify-between gap-4">
              <span className="text-muted-foreground">{pair[1]}</span>
              <span className="font-medium">{pair[2]}</span>
            </div>
          ) : <p className="min-h-2 font-medium not-first:mt-3" key={i}>{line}</p>;
        })}
      </div>
    </section>
  );
}

export function PostDescription({ translation }) {
  const { t } = useTranslation();
  return (
    <section className="min-w-0 max-lg:order-3 lg:mt-1">
      <SectionHeading icon={<FileText />}>{t("gen.description")}</SectionHeading>
      <div className="prose max-w-none border-t border-border pt-5 wrap-anywhere prose-headings:tracking-tight prose-h1:text-2xl prose-h2:text-xl prose-a:text-highlight dark:prose-invert [&_table]:block [&_table]:overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: translation?.description_html || "" }} />
      {translation?.credits?.trim() && (
        <div className="mt-7 border-t border-border pt-5">
          <h2 className="mb-2 font-semibold">{t("gen.credits")}</h2>
          <p className="whitespace-pre-wrap text-foreground/80 wrap-anywhere">{translation.credits}</p>
        </div>
      )}
    </section>
  );
}
