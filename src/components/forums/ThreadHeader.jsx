import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowUpRight, Boxes, CheckCheck, CircleCheck, CircleDot, Copy, Lock, Pin } from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { Tag } from "../posts/PostDetails";

export function ThreadHeader({ thread, forumPath, forumState, fromFarm }) {
  const { t } = useTranslation();
  const { state } = useLocation();
  const { user, profile } = useAuthStore();
  const canViewFarm = thread.farm_status === 1 || user === thread.farm_owner_id || profile?.access?.posts;
  const labelPath = thread.post_id ? `/posts/${thread.post_id}/forum` : "/forums";
  return (
    <div className="posts-hero forum-hero">
      <div className="page-width max-w-4xl space-y-4 pt-6 pb-6 sm:space-y-5 sm:pt-8 sm:pb-7">
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium text-foreground/75">
          <Link to={forumPath} state={forumState} className="flex shrink-0 items-center gap-2 hover:text-highlight">
            <ArrowLeft className="size-4" />{t(state?.staffSearch !== undefined ? "staff.title" : fromFarm ? "browser.farmForum" : "thread.community")}
          </Link>
          {thread.post_id && canViewFarm && (
            <Link to={`/posts/${thread.post_id}`} title={thread.farm_title} aria-label={t("forum.viewFarm")}
              className="flex min-w-0 items-center gap-1.5 hover:text-highlight sm:border-l sm:border-foreground/25 sm:pl-4">
              <Boxes className="size-4 shrink-0" /><span className="truncate">{thread.farm_title || t("forum.viewFarm")}</span>
              <ArrowUpRight className="size-3.5 shrink-0" />
            </Link>
          )}
        </nav>
        <h1 className="text-[1.7rem] leading-tight font-bold tracking-[-0.035em] wrap-anywhere sm:text-4xl">{thread.title}</h1>
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium [&_svg]:size-3.5 [&>span]:inline-flex [&>span]:items-center [&>span]:gap-1.5 [&>span]:rounded-md [&>span]:px-2 [&>span]:py-1">
          {thread.solution_comment_id ? (
            <span className="bg-emerald-500/15 text-emerald-800 dark:text-emerald-400"><CheckCheck />{t("forum.solved")}</span>
          ) : thread.status === "open" ? (
            <span className="bg-sky-500/15 text-sky-800 dark:text-sky-400"><CircleDot />{t("forum.open")}</span>
          ) : <span className="bg-muted"><CircleCheck />{t("forum.closed")}</span>}
          {thread.pinned && <span className="bg-primary/15 text-highlight"><Pin />{t("forum.pinned")}</span>}
          {thread.locked && <span className="bg-muted"><Lock />{t("forum.locked")}</span>}
          {thread.version_name && <span className="bg-muted">Minecraft {thread.version_name}</span>}
          {thread.game_setup && <span className="bg-muted">{thread.game_setup}</span>}
          {thread.labels.map(label => (
            <Link key={label.id} to={labelPath + "?label=" + label.id} title={label.description}
              state={fromFarm ? forumState : thread.post_id ? { forumSearch: state?.forumSearch } : undefined}
              className="inline-flex max-w-full hover:underline [&>span]:px-2 [&>span]:py-1"><Tag tag={label} /></Link>
          ))}
        </div>
        {thread.duplicate_of && (
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Copy className="mt-0.5 size-4 shrink-0" />
            <span>{t("thread.duplicateOf")} <Link className="font-medium wrap-anywhere text-highlight hover:underline" state={state}
              to={`/forums/${thread.duplicate_of}`}>{thread.duplicate_title || t("thread.original")}</Link></span>
          </p>
        )}
      </div>
    </div>
  );
}
