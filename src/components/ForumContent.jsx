import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowUpRight, CheckCheck, Expand, ImageOff, Link2, Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import { UserAvatar } from "./UserAvatar";
import { cn } from "@/lib/utils";

export function MessageHeader({ message, path, reply, op, onEdit, onDelete, busy }) {
  const { t, i18n } = useTranslation();
  const { state } = useLocation();
  const { author, created_at: date } = message;
  const timestamp = (
    <time dateTime={date} className="text-xs text-muted-foreground">
      {new Date(date).toLocaleString(i18n.resolvedLanguage, { dateStyle: "medium", timeStyle: "short" })}
    </time>
  );
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.origin + path);
      toast.success(t("thread.copied"));
    } catch { toast.error(t("thread.copyFailed")); }
  }
  const copyLabel = t(reply ? "thread.copyReply" : "thread.copy");
  return (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-3">
        <UserAvatar profile={author} className="sm:size-10" />
        <div className="grid min-w-0 gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/u/${author.username}`} className="text-sm font-semibold wrap-anywhere hover:text-highlight">{author.display_name}</Link>
            {op && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-highlight">{t("post.op")}</span>}
          </div>
          {reply ? <Link to={path} state={state} title={t("thread.permalink")} className="w-fit text-xs hover:underline">{timestamp}</Link> : timestamp}
        </div>
      </div>
      <div className="ml-auto flex items-center gap-1 text-muted-foreground">
        {onEdit && <Button variant="ghost" size="icon-sm" disabled={busy} onClick={onEdit}
          title={t("gen.edit")} aria-label={t("gen.edit")}><Pencil /></Button>}
        {onDelete && <Button variant="ghost" size="icon-sm" disabled={busy} onClick={onDelete} className="hover:text-destructive"
          title={t("thread.deleteReply")} aria-label={t("thread.deleteReply")}><Trash2 /></Button>}
        <Button variant="ghost" size="icon-sm" aria-label={copyLabel} title={copyLabel} onClick={copy}><Link2 /></Button>
      </div>
    </header>
  );
}

function Attachment({ file, single }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  const url = `${import.meta.env.VITE_CDN_URL}/${file.key}`;
  const frame = cn("w-full object-contain", single ? "h-[min(58vw,20rem)]" : "h-48");
  return (
    <figure className="min-w-0 overflow-hidden rounded-xl border border-border bg-background/70">
      {failed ? (
        <div className={cn("flex items-center justify-center gap-2 text-sm text-muted-foreground", frame)}>
          <ImageOff className="size-4" />{t("thread.unavailable")}
        </div>
      ) : file.type.startsWith("image/") ? (
        <Dialog>
          <DialogTrigger className="group relative block w-full cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
            aria-label={t("browser.expandImage") + " · " + file.name}>
            <img src={url} alt={file.name} loading="lazy" onError={() => setFailed(true)} className={frame} />
            <span className="absolute right-2 bottom-2 rounded-md bg-black/70 p-2 text-white transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100">
              <Expand className="size-4" />
            </span>
          </DialogTrigger>
          <DialogContent aria-describedby={undefined} className="max-h-[96dvh] grid-cols-1 gap-3 p-3 sm:max-w-[min(94vw,90rem)]">
            <DialogTitle className="truncate px-1 pt-1 pr-10 text-sm font-medium">{file.name}</DialogTitle>
            <img src={url} alt={file.name} className="max-h-[80dvh] w-full rounded-lg object-contain" />
          </DialogContent>
        </Dialog>
      ) : (
        <video src={url} controls playsInline preload="metadata" aria-label={file.name} className={frame} onError={() => setFailed(true)} />
      )}
      <figcaption className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
        <a href={url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 hover:text-highlight">
          <span className="truncate">{file.name}</span><ArrowUpRight className="size-3.5 shrink-0" />
        </a>
      </figcaption>
    </figure>
  );
}

// Only render HTML sanitized by the forum API. Editor drafts must never enter this component.
export function ForumContent({ message }) {
  const { attachments = [], videos = [] } = message;
  return (
    <div className="space-y-4">
      <div className="prose max-w-none text-[15px] leading-7 wrap-anywhere text-foreground/95 prose-headings:tracking-tight prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg prose-a:text-highlight prose-blockquote:border-primary dark:prose-invert"
        dangerouslySetInnerHTML={{ __html: message.body_html }} />
      {videos.map(({ youtube, src }) => {
        if (youtube && /^[\w-]{11}$/.test(youtube)) return (
          <iframe key={youtube} title="YouTube" loading="lazy"
            className="aspect-video w-full max-w-2xl rounded-xl bg-black"
            referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen"
            src={`https://www.youtube-nocookie.com/embed/${youtube}`} />
        );
        if (!src || !/^https:\/\//i.test(src) || !/\.(mp4|webm)(?:[?#]|$)/i.test(src)) return null;
        return <video key={src} className="aspect-video w-full max-w-2xl rounded-xl bg-black" controls playsInline preload="none" src={src} />;
      })}
      {!!attachments.length && (
        <div className={cn("grid gap-3", attachments.length > 1 && "sm:grid-cols-2")}>
          {attachments.map(file => <Attachment key={file.key} file={file} single={attachments.length === 1} />)}
        </div>
      )}
    </div>
  );
}

export function SolutionBadge() {
  const { t } = useTranslation();
  return (
    <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
      <CheckCheck className="size-5" />{t("thread.accepted")}
    </div>
  );
}
