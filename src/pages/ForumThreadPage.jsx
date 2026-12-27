import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useForumActions, useForumThread } from "../hooks/useForums";
import toast from "react-hot-toast";
import { ArrowLeft, CheckCircle2, Lock, ThumbsUp } from "lucide-react";
import { useAuthStore } from "../stores/authStore";
import ForumComposer from "../components/ForumComposer";
import ForumModeration from "../components/ForumModeration";
import { ForumAuthor, ForumBadges, ForumContent, ForumShare } from "../components/ForumContent";

const scrollToReply = id => {
  const reply = document.getElementById(`comment-${id}`);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  reply?.scrollIntoView({ block: "start", behavior: reduced ? "instant" : "smooth" });
};

// Displays one question, its paginated replies, and the actions allowed for the current user.
const ForumThreadPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();
  const actions = useForumActions(id);
  const busy = actions.busy;
  // Store the ID so only one message is edited at a time.
  const [editing, setEditing] = useState(null);
  // Changing this React key creates a fresh reply form after a successful submission.
  const [composerKey, setComposerKey] = useState(0);
  // Read ?page=2 and #comment-abc from the URL so pagination and reply links can be shared.
  // The API locates the reply page when a comment ID is supplied.
  const page = new URLSearchParams(location.search).get("page") || "1";
  const commentId = location.hash.startsWith("#comment-") ? location.hash.slice(9) : "";
  const { data: thread, error, refetch, isPlaceholderData } = useForumThread(id, page, commentId);
  const path = `/forums/${id}`;
  const replyLoaded = Boolean(!isPlaceholderData && thread?.comments.some(reply => reply.id === commentId));

  // A permalink may require a different page. Scroll once its reply exists in the DOM.
  useEffect(() => {
    if (replyLoaded) scrollToReply(commentId);
  }, [replyLoaded, commentId]);

  const action = async data => {
    try {
      await actions.update(data);
      toast.success("Question updated");
    } catch (err) { toast.error(err.message); }
  };

  const deleteThread = async () => {
    if (!window.confirm("Delete this question and all its replies? This cannot be undone.")) return;
    try {
      await actions.remove();
      toast.success("Question deleted");
      navigate(thread.post_id ? `/posts/${thread.post_id}/forum` : "/forums");
    } catch (err) { toast.error(err.message); }
  };

  const deleteComment = async comment => {
    if (!window.confirm("Delete this reply? This cannot be undone.")) return;
    try {
      await actions.deleteReply(comment.id);
      if (commentId === comment.id || thread.comments.length === 1) {
        const nextPage = thread.comment_page - (thread.comments.length === 1 ? 1 : 0);
        navigate(nextPage > 1 ? `${path}?page=${nextPage}` : path, { replace: true });
      }
      toast.success("Reply deleted");
    } catch (err) { toast.error(err.message); }
  };

  const helpful = async () => {
    if (!user || !profile) return toast.error("Sign in and create a profile to mark questions helpful.");
    try { await actions.helpful(!thread.is_helpful); }
    catch (err) { toast.error(err.message); }
  };

  if (error && !thread) return (
    <div className="max-w-4xl mx-auto p-8 space-y-4">
      <Link to={commentId ? path : "/forums"} className="link">{commentId ? "View question" : "Back to forums"}</Link>
      <div role="alert" className="alert alert-error">{error.message}</div>
      <button className="btn" onClick={() => refetch()}>Retry</button>
    </div>
  );
  if (!thread) return <div className="flex justify-center py-20"><span className="loading loading-spinner loading-lg" /></div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <nav className="flex flex-wrap items-center justify-between gap-3 text-sm text-base-content/70">
        <Link to={thread.post_id ? `/posts/${thread.post_id}/forum` : "/forums?kind=standalone"} className="flex items-center gap-2 link link-hover">
          <ArrowLeft size={16} />{thread.post_id ? "Farm forum" : "Community forum"}
        </Link>
        {thread.post_id && <Link className="link link-hover" to={`/posts/${thread.post_id}`}>View farm</Link>}
      </nav>
      {error && <div role="alert" className="alert alert-error">{error.message}</div>}
      <header className="space-y-4">
        <h1 className="text-2xl sm:text-3xl font-bold wrap-anywhere">{thread.title}</h1>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ForumBadges thread={thread} compact />
          {thread.solution_comment_id && <Link className="btn btn-sm btn-success btn-soft"
            to={`${path}#comment-${thread.solution_comment_id}`} preventScrollReset
            onClick={event => {
              // Scroll directly when the answer is already visible. Otherwise the API finds its page.
              if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey &&
                  thread.comments.some(reply => reply.id === thread.solution_comment_id)) {
                event.preventDefault();
                scrollToReply(thread.solution_comment_id);
              }
            }}><CheckCircle2 size={16} />Jump to solution</Link>}
        </div>
        {thread.duplicate_of && <p className="text-sm">Duplicate of <Link className="link link-primary" to={`/forums/${thread.duplicate_of}`}>{thread.duplicate_title || "the original question"}</Link></p>}
      </header>
      <article className="card bg-base-100 border border-base-content/15 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <ForumAuthor author={thread.author} date={thread.created_at} picture />
          <ForumShare path={path} />
        </div>
        {editing === id && thread.can_edit ? <ForumComposer key={`edit-${id}`} question editing initial={thread} onCancel={() => setEditing(null)} onSubmit={async (_, data) => {
          await actions.update({ action: "edit", ...data });
          setEditing(null);
        }} /> : <ForumContent html={thread.body_html} attachments={thread.attachments} videos={thread.videos} />}
        <div className="flex flex-wrap gap-2 border-t border-base-content/10 pt-4 mt-5">
          <button className={`btn btn-sm ${thread.is_helpful ? "btn-primary" : "btn-outline"}`} disabled={busy} aria-pressed={thread.is_helpful} onClick={helpful}><ThumbsUp size={16} />Helpful · {thread.helpful_count}</button>
          {thread.can_edit && editing !== id && <button className="btn btn-ghost btn-sm" onClick={() => setEditing(id)}>Edit question</button>}
        </div>
      </article>
      {/* Permission flags control the UI; the API independently checks every write.
          The updated_at key reloads the moderation form state after a successful change. */}
      {thread.can_manage && <ForumModeration key={`${id}-${thread.updated_at}`} thread={thread} busy={busy} onAction={action} onDelete={deleteThread} />}
      <h2 className="text-xl font-semibold">{thread.comment_count} {thread.comment_count === 1 ? "reply" : "replies"}</h2>
      {/* Each reply has a stable HTML id for links; target styles highlight the linked reply. */}
      {thread.comments.map(comment => <article key={comment.id} id={`comment-${comment.id}`} className={`card border p-5 sm:p-6 scroll-mt-24 target:ring-2 target:ring-primary ${thread.solution_comment_id === comment.id ? "border-success bg-success/5" : "border-base-content/15 bg-base-100"}`}>
        <div className="flex flex-wrap justify-between gap-2 mb-5">
          <ForumAuthor author={comment.author} date={comment.created_at} picture />
          <Link className="link link-hover text-xs opacity-60" to={`${path}#comment-${comment.id}`}>Permalink</Link>
        </div>
        {thread.solution_comment_id === comment.id && <div className="badge badge-success mb-4"><CheckCircle2 size={14} />Accepted solution</div>}
        {editing === comment.id && comment.can_edit ? <ForumComposer key={`edit-${comment.id}`} editing initial={comment} onCancel={() => setEditing(null)} onSubmit={async (_, data) => {
          await actions.editReply(comment.id, { body_html: data.body_html });
          setEditing(null);
        }} /> : <ForumContent html={comment.body_html} attachments={comment.attachments} videos={comment.videos} />}
        <div className="flex flex-wrap gap-2 mt-5 border-t border-base-content/10 pt-3">
          <ForumShare path={`${path}#comment-${comment.id}`} label="Copy reply link" />
          {thread.can_manage && <button className="btn btn-ghost btn-sm text-success" disabled={busy} onClick={() => action({ action: "solution", comment_id: thread.solution_comment_id === comment.id ? null : comment.id })}>{thread.solution_comment_id === comment.id ? "Unmark solution" : "Mark as solution"}</button>}
          {comment.can_edit && editing !== comment.id && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setEditing(comment.id)}>Edit</button>}
          {comment.can_delete && <button className="btn btn-ghost btn-sm text-error" disabled={busy} onClick={() => deleteComment(comment)}>Delete</button>}
        </div>
      </article>)}
      {thread.comment_count > thread.comment_page_size && <div className="flex items-center justify-between gap-2">
        <button className="btn btn-sm" disabled={thread.comment_page <= 1} onClick={() => navigate(`${path}?page=${thread.comment_page - 1}`)}>Previous replies</button>
        <span className="text-sm">Page {thread.comment_page} of {Math.ceil(thread.comment_count / thread.comment_page_size)}</span>
        <button className="btn btn-sm" disabled={thread.comment_page * thread.comment_page_size >= thread.comment_count} onClick={() => navigate(`${path}?page=${thread.comment_page + 1}`)}>Next replies</button>
      </div>}
      {/* Closed questions still allow follow-ups. Locked questions hide the reply form. */}
      {thread.locked ? <div className="alert"><Lock size={18} /><span>This question is locked. New replies and content edits are disabled.</span></div> : !user ? <div className="alert"><span><Link className="link" to="/login">Sign in</Link> to join the discussion.</span></div> : !profile ? <div className="alert"><span><Link className="link" to="/createprofile">Create a profile</Link> to reply.</span></div> : <section className="card border border-base-content/15 p-5 sm:p-6 space-y-4">
        <h2 className="text-xl font-semibold">Add a reply</h2>
        {thread.status === "closed" && <p className="text-sm opacity-70">This question is closed, but follow-up replies are welcome.</p>}
        <ForumComposer key={`${id}-${composerKey}`} onSubmit={async (data) => {
          const response = await actions.reply(data);
          // Reset only after saving, then navigate to the new reply even if it is on a later page.
          setComposerKey(value => value + 1);
          navigate(`${path}#comment-${response.id}`);
          toast.success("Reply posted");
        }} />
      </section>}
    </div>
  );
};

export default ForumThreadPage;
