import Avatar from "./Avatar";
import { Link } from "react-router-dom";
import { CheckCircle2, CircleDot, Copy, Lock, Pin } from "lucide-react";
import toast from "react-hot-toast";

// Used on both lists and question pages so status, moderation flags, and labels match.
export const ForumBadges = ({ thread, compact = false }) => (
  <div className="flex flex-wrap items-center gap-2">
    <span className={`badge ${thread.status === "open" ? "badge-success" : "badge-neutral"}`}>
      {thread.status === "open" ? <CircleDot size={14} /> : <CheckCircle2 size={14} />}{thread.status === "open" ? "Open" : "Closed"}
    </span>
    {thread.pinned && <span className="badge badge-outline"><Pin size={12} />Pinned</span>}
    {thread.locked && <span className="badge badge-outline"><Lock size={12} />Locked</span>}
    {!compact && thread.duplicate_of && <span className="badge badge-warning badge-outline">Duplicate</span>}
    {!compact && thread.solution_comment_id && <span className="badge badge-success badge-outline">Solved</span>}
    {thread.version_name && <span className="badge badge-ghost">Minecraft {thread.version_name}</span>}
    {thread.game_setup && <span className="badge badge-ghost">{thread.game_setup}</span>}
    {thread.labels?.map(label => <span key={label.id} className="badge badge-primary badge-soft">{label.name}</span>)}
  </div>
);

// Display dates in the reader's locale while retaining the API timestamp in <time>.
const forumDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export const ForumAuthor = ({ author, date, picture = false }) => picture ? (
  <Link className="flex items-center gap-3 min-w-0 group" to={`/u/${author.username}`}>
    <Avatar key={author.id} avatarUrl={author.avatar_url} />
    <span className="min-w-0">
      <span className="block font-semibold wrap-anywhere group-hover:underline">{author.display_name}</span>
      <time className="block text-xs text-base-content/65" dateTime={date}>{forumDate.format(new Date(date))}</time>
    </span>
  </Link>
) : (
  <span className="text-sm opacity-70">
    <Link className="link link-hover font-medium" to={`/u/${author.username}`}>{author.display_name}</Link>
    {" · "}<time dateTime={date}>{forumDate.format(new Date(date))}</time>
  </span>
);

// Add the current site origin to the stable route (and optional reply fragment).
// Clipboard access can fail, so report that instead of claiming the link was copied.
export const ForumShare = ({ path, label = "Copy link" }) => (
  <button type="button" className="btn btn-ghost btn-sm" aria-label={label} onClick={async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}${path}`); toast.success("Link copied"); }
    catch { toast.error("Could not copy the link. Use the address bar or the reply’s permalink."); }
  }}><Copy size={14} />{label}</button>
);

// html must come from the API after cleanForumBody sanitization. React does not sanitize
// dangerouslySetInnerHTML: never pass raw editor/user HTML directly to this renderer.
export const ForumContent = ({ html, attachments = [], videos = [] }) => (
  <div>
    <div className="prose max-w-none wrap-break-word [&_pre]:overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
    {/* The API extracts structured video links. Only a validated YouTube ID can enter an iframe. */}
    {videos.map(({ youtube, src }) => {
      if (youtube && /^[\w-]{11}$/.test(youtube)) return (
        <iframe key={youtube} title="YouTube video" loading="lazy" allowFullScreen
          className="mt-4 aspect-video w-full max-w-2xl rounded-box"
          referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen"
          src={`https://www.youtube-nocookie.com/embed/${youtube}`} />
      );
      if (!src || !/^https:\/\//i.test(src) || !/\.(mp4|webm)(?:[?#]|$)/i.test(src)) return null;
      return <video key={src} className="mt-4 w-full max-w-2xl rounded-box" controls playsInline preload="none" src={src} />;
    })}
    {attachments.length > 0 && <div className="mt-5 grid gap-4 sm:grid-cols-2">
      {attachments.map(file => {
        // Store only the object key in PostgreSQL; the configured CDN serves the file itself.
        const url = `${import.meta.env.VITE_CDN_URL}/${file.key}`;
        return <figure key={file.key} className="flex! flex-col! items-stretch! justify-between! min-w-0 rounded-box bg-base-200 p-3">
          {file.type.startsWith("image/")
            ? <a className="my-auto" href={url} target="_blank" rel="noreferrer"><img src={url} alt={file.name} loading="lazy" className="max-h-96 w-full object-contain rounded" /></a>
            : <video src={url} controls preload="metadata" className="max-h-96 w-full rounded" aria-label={file.name}><a href={url}>Download {file.name}</a></video>}
          <figcaption className="w-full wrap-anywhere text-center text-sm mt-3"><a href={url} target="_blank" rel="noreferrer" className="link">{file.name}</a></figcaption>
        </figure>;
      })}
    </div>}
  </div>
);
