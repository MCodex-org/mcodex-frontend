import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Boxes, CheckCheck, CircleCheck, CircleDot, Copy, Lock, MessageSquare, Pin, ThumbsUp } from "lucide-react";
import { UserAvatar } from "../UserAvatar";
import { Tag } from "../posts/PostDetails";
import { cn } from "@/lib/utils";

const statusStyle = "inline-flex items-center gap-1.5 text-xs font-medium [&_svg]:size-3.5";

function QuestionStatus({ thread, state }) {
  const { t } = useTranslation();
  if (thread.solution_comment_id) return (
    <Link to={`/forums/${thread.id}#comment-${thread.solution_comment_id}`} state={state}
      title={t("forum.solution")} className={cn(statusStyle, "relative text-emerald-700 hover:underline dark:text-emerald-400")}>
      <CheckCheck />{t("forum.solved")}
    </Link>
  );
  if (thread.duplicate_of) return (
    <Link to={`/forums/${thread.duplicate_of}`} state={state} title={thread.duplicate_title}
      className={cn(statusStyle, "relative text-amber-700 hover:underline dark:text-amber-400")}>
      <Copy />{t("forum.duplicate")}
    </Link>
  );
  return thread.status === "open" ? (
    <span className={cn(statusStyle, "text-sky-700 dark:text-sky-400")}><CircleDot />{t("forum.open")}</span>
  ) : (
    <span className={cn(statusStyle, "text-muted-foreground")}><CircleCheck />{t("forum.closed")}</span>
  );
}

const columns = "md:grid-cols-[minmax(0,1fr)_6rem_4.5rem_4.5rem] xl:grid-cols-[minmax(0,1fr)_7rem_5rem_5rem]";

export function Questions({ threads, state, onLabel }) {
  const { t, i18n } = useTranslation();
  const date = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: "medium" });
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card" aria-label={t("forum.questions")}>
      <div aria-hidden className={cn("hidden items-center gap-3 bg-muted/50 px-5 py-3 text-center text-[13px] font-medium text-muted-foreground md:grid", columns)}>
        <span className="text-left">{t("forum.question")}</span>
        <span>{t("gen.status")}</span>
        <span>{t("forum.replies")}</span>
        <span>{t("forum.helpful")}</span>
      </div>
      <ul className="divide-y divide-border md:border-t md:border-border">
        {threads.map(thread => {
          const author = thread.author;
          const created = new Date(thread.created_at);
          return (
            <li key={thread.id} className={cn("group relative grid grid-cols-[1fr_auto_auto] items-center gap-x-3 gap-y-3 p-4 transition-colors hover:bg-accent/40 focus-within:bg-accent/40 md:p-5", columns)}>
              <div className="col-span-full flex min-w-0 items-start gap-3 md:col-span-1 md:gap-4">
                <UserAvatar profile={author} className="mt-0.5 sm:size-10" />
                <div className="min-w-0 space-y-2">
                  <h2 className="text-base leading-snug font-semibold tracking-[-0.018em] wrap-anywhere sm:text-[17px]">
                    {thread.pinned && <span title={t("forum.pinned")}><Pin aria-hidden className="mr-2 inline size-4 -translate-y-0.5 rotate-45 fill-primary/25 text-highlight" /><span className="sr-only">{t("forum.pinned")} </span></span>}
                    {thread.locked && <span title={t("forum.locked")}><Lock aria-hidden className="mr-2 inline size-4 -translate-y-0.5 text-muted-foreground" /><span className="sr-only">{t("forum.locked")} </span></span>}
                    <Link to={`/forums/${thread.id}`} state={state}
                      className="outline-none after:absolute after:inset-0 group-hover:text-highlight focus-visible:text-highlight focus-visible:underline">
                      {thread.title}
                    </Link>
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
                    <Link to={`/u/${author.username}`} className="relative font-medium text-foreground/85 wrap-anywhere hover:underline">{author.display_name}</Link>
                    <span aria-hidden>·</span>
                    <time dateTime={thread.created_at} title={created.toLocaleString(i18n.resolvedLanguage)}>{date.format(created)}</time>
                    {!state.fromFarm && (thread.post_id ? (
                      <Link to={`/posts/${thread.post_id}/forum`} state={{ forumSearch: state.forumSearch }}
                        className="relative inline-flex min-w-0 max-w-full items-center gap-1.5 hover:text-highlight" title={thread.farm_title}>
                        <Boxes className="size-3.5 shrink-0" /><span className="truncate">{thread.farm_title || t("browser.farmForum")}</span>
                      </Link>
                    ) : <span>· {t("forum.standalone")}</span>)}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs empty:hidden">
                    {thread.labels?.map(label => (
                      <button type="button" key={label.id} onClick={() => onLabel(String(label.id))} title={label.description}
                        className="relative flex max-w-full cursor-pointer rounded-md hover:brightness-125 focus-visible:outline-ring">
                        <Tag tag={label} />
                      </button>
                    ))}
                    {thread.version_name && <span className="rounded-md bg-muted px-1.5 py-0.5 text-foreground/80">Minecraft {thread.version_name}</span>}
                    {thread.game_setup && <span className="rounded-md bg-muted px-1.5 py-0.5 text-foreground/80 wrap-anywhere">{thread.game_setup}</span>}
                  </div>
                </div>
              </div>
              <div className="flex max-md:pl-11 md:justify-center"><QuestionStatus thread={thread} state={state} /></div>
              <span className="inline-flex items-center justify-center gap-1.5 text-sm tabular-nums" title={t("forum.replies")}>
                <MessageSquare className="size-4 text-muted-foreground" /><span className="sr-only">{t("forum.replies")} </span>{thread.comment_count}
              </span>
              <span className="inline-flex items-center justify-center gap-1.5 text-sm tabular-nums" title={t("forum.helpful")}>
                <ThumbsUp className={cn("size-4 text-muted-foreground", thread.is_helpful && "fill-primary/20 text-highlight")} />
                <span className="sr-only">{t("forum.helpful")} </span>{thread.helpful_count}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
