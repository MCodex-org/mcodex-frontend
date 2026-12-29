import { lazyWithReload } from "@/components/lazyWithReload.js";
import { Suspense } from "react";
import { ArrowLeft, CalendarDays, Download, ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useParams } from "react-router-dom";
import { DesignersPanel, DownloadPanel, PostOutput, PostVersions } from "@/components/PostComponents";
import { ShareLink } from "@/components/ShareLink";
import { UserAvatar } from "@/components/UserAvatar";
import { Tag } from "@/components/posts/PostDetails";
import { PostGallery } from "@/components/posts/PostGallery";
import { PostImage } from "@/components/posts/PostImage";
import { PostArticle, PostPageFrame } from "@/components/posts/PostPageFrame";
import { Loading } from "@/components/ui/loading";
import { useFetchExtraPost } from "@/hooks/usePosts";
import { extraDetails } from "@/lib/extra";
import { cn } from "@/lib/utils";

const ExtraDescription = lazyWithReload(() => import("@/components/posts/ExtraDescription"));

function ExtraLink() {
  const { t } = useTranslation();
  const { state } = useLocation();
  return (
    <Link to={{ pathname: "/extra", search: state?.extraSearch ?? "" }}
      className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-highlight">
      <ArrowLeft className="size-4" />{t("gen.extra")}
    </Link>
  );
}

function ExtraHeader({ post }) {
  const { t, i18n } = useTranslation();
  const { source, tags, publishedAt, downloads } = post;
  const date = publishedAt && new Date(publishedAt);
  return (
    <header className="mb-6">
      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <ExtraLink />
        <a href={"https://" + source.id + ".com/"} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-2 border-l border-input pl-4 font-medium hover:text-highlight">
          <span className={cn("size-2 rounded-full", source.color)} />{source.name}<ExternalLink className="size-3.5" />
        </a>
      </div>
      <h1 className="mt-5 mb-4 text-3xl leading-tight font-bold tracking-[-0.035em] wrap-anywhere sm:text-4xl xl:text-[40px]">
        {post.title}
      </h1>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          {date && Number.isFinite(date.getTime()) && (
            <time dateTime={publishedAt} className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-4" />
              {date.toLocaleDateString(i18n.resolvedLanguage, { dateStyle: "medium" })}
            </time>
          )}
          {Number.isFinite(downloads) && (
            <span className="inline-flex items-center gap-1.5 tabular-nums" title={t("post.downloads")}>
              <Download className="size-4" />{downloads.toLocaleString(i18n.resolvedLanguage)}
              <span className="sr-only">{t("post.downloads")}</span>
            </span>
          )}
        </div>
        {tags.length > 0 && (
          <div className="flex min-w-0 flex-wrap gap-1.5 max-sm:order-last max-sm:basis-full sm:flex-1 sm:border-l sm:border-input sm:pl-4">
            {tags.map(tag => <Tag key={tag.id} tag={tag} />)}
          </div>
        )}
        <div className="ml-auto"><ShareLink /></div>
      </div>
    </header>
  );
}

function ExtraDesigners({ post }) {
  const { t } = useTranslation();
  const { creators, owner, profileUrl } = post;
  if (!creators && !profileUrl) return null;
  const separateCredit = creators && creators !== owner.display_name;
  return (
    <DesignersPanel>
      {separateCredit && <p className="text-sm font-medium wrap-anywhere">{creators}</p>}
      {profileUrl && (
        <a href={profileUrl} target="_blank" rel="noreferrer"
          className={cn("flex items-center gap-2.5 text-sm font-medium wrap-anywhere hover:text-highlight",
            separateCredit && "mt-4 border-t border-border pt-4")}>
          <UserAvatar profile={owner} previewUrl={owner.picture} />
          <span className="min-w-0">
            {separateCredit && <span className="block text-xs font-normal text-muted-foreground">{t("post.posted_by")}</span>}
            {owner.display_name}
          </span>
          <ExternalLink className="ml-auto size-4 shrink-0 text-muted-foreground" />
        </a>
      )}
    </DesignersPanel>
  );
}

export default function ExtraPostPage() {
  const { t, i18n } = useTranslation();
  const { vendor, id } = useParams();
  const query = useFetchExtraPost(vendor, id);
  const post = extraDetails(query.data, vendor, id, i18n.resolvedLanguage);

  return (
    <PostPageFrame query={query} back={<ExtraLink />}>
      {post && (
        <PostArticle key={vendor + "/" + id} title={post.title} header={<ExtraHeader post={post} />} sidebar={
          <>
            <ExtraDesigners post={post} />
            <PostOutput output={post.output} />
            <PostVersions ranges={post.versionLabels.length ? post.versionLabels : [t("gen.unknown")]} />
            <DownloadPanel post={post} />
          </>
        }>
          <PostGallery images={post.images} videos={post.videos} title={post.title} external
            fallback={!post.description && (
              <div className="grid aspect-video place-items-center rounded-2xl border border-border bg-muted">
                <PostImage large />
              </div>
            )} />
          {post.description && (
            <Suspense fallback={<Loading className="max-lg:order-3" />}>
              <ExtraDescription description={post.description} />
            </Suspense>
          )}
        </PostArticle>
      )}
    </PostPageFrame>
  );
}
