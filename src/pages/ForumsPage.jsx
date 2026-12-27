import { useEffect } from "react";
import { useForumLabels, useForumThreads } from "../hooks/useForums";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { MessageCircle, Plus, ThumbsUp } from "lucide-react";
import { ForumAuthor, ForumBadges } from "../components/ForumContent";

// Reused by /forums and /posts/:id/forum; the route ID restricts the latter to one farm.
const ForumsPage = () => {
  const { id: postId } = useParams();
  // Filters live in the URL, so copied links and browser Back/Forward retain the selection.
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries([...params].filter(([key]) => ["kind", "status", "search", "label", "page"].includes(key)));
  // The farm route takes priority over filters from the main forum.
  if (postId) { filters.post_id = postId; delete filters.kind; }
  else delete filters.post_id;
  const { data, error } = useForumThreads(filters);
  const { data: labels = [], error: labelError } = useForumLabels();
  const page = data?.page || 1;
  const farmTitle = data?.farm?.title;
  const heading = postId ? (farmTitle ? `${farmTitle} · Farm forum` : "Farm forum") : "Community forums";

  // Keep farm forums identifiable in browser tabs and restore the title on navigation.
  useEffect(() => {
    const previous = document.title;
    document.title = `${heading} | MCodex`;
    return () => { document.title = previous; };
  }, [heading]);

  // Changing a filter starts at page 1; changing just the page preserves all filters.
  // setParams updates the URL, which causes React Query to load the new results.
  const filter = (name, value) => {
    const next = new URLSearchParams(params);
    if (value && value !== "all") next.set(name, value); else next.delete(name);
    if (name !== "page") next.delete("page");
    setParams(next);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-72">
          {postId && <Link to={`/posts/${postId}`} className="link link-hover text-sm">← Back to farm</Link>}
          <h1 className="text-3xl font-bold mt-2 wrap-anywhere">{heading}</h1>
          <p className="opacity-70 mt-2">Ask questions, troubleshoot builds, and share what worked.</p>
          {postId && <Link to="/forums" className="link text-sm">Browse all forums</Link>}
        </div>
        <Link to={`/forums/new${postId ? `?post_id=${encodeURIComponent(postId)}` : ""}`} className="btn btn-primary"><Plus size={18} />New question</Link>
      </div>
      {!postId && <div className="tabs tabs-box w-fit" role="tablist" aria-label="Forum type">
        {[["all", "All questions"], ["standalone", "Standalone"], ["farms", "Farm discussions"]].map(([value, text]) => <button key={value} role="tab" aria-selected={(params.get("kind") || "all") === value} className={`tab ${(params.get("kind") || "all") === value ? "tab-active" : ""}`} onClick={() => filter("kind", value)}>{text}</button>)}
      </div>}
      <div className="flex flex-wrap gap-3">
        <form className="join flex-1 min-w-56" onSubmit={event => { event.preventDefault(); filter("search", new FormData(event.currentTarget).get("search").trim()); }}>
          <input key={params.get("search") || ""} name="search" defaultValue={params.get("search") || ""} maxLength={160} className="input join-item w-full" placeholder="Search question titles…" aria-label="Search questions" />
          <button className="btn join-item" type="submit">Search</button>
        </form>
        <select className="select w-full sm:w-48 bg-base-100 text-base-content border-base-content/20" aria-label="Filter by label" value={params.get("label") || ""} onChange={event => filter("label", event.target.value)}>
          <option value="">All labels</option>{labels.map(label => <option key={label.id} value={label.id}>{label.name}</option>)}
        </select>
        <select className="select w-full sm:w-48 bg-base-100 text-base-content border-base-content/20" aria-label="Filter by status" value={params.get("status") || "all"} onChange={event => filter("status", event.target.value)}>
          <option value="all">Open and closed</option><option value="open">Open only</option><option value="closed">Closed only</option>
        </select>
      </div>
      {labelError && <div className="alert alert-warning">{labelError.message}</div>}
      {error ? <div className="alert alert-error" role="alert">{error.message}</div> : !data ? <div className="flex justify-center py-16"><span className="loading loading-spinner loading-lg" /></div> : <>
        <div className="text-sm opacity-70">{data.open_count} open · {data.closed_count} closed</div>
        {data.threads.length === 0 ? <div className="card bg-base-200 p-10 text-center"><MessageCircle className="mx-auto mb-3" /><h2 className="text-xl font-semibold">No questions found</h2><p className="opacity-70 mt-2">Try different filters or start a discussion.</p></div> : <div className="border border-base-content/15 rounded-box overflow-hidden">
          {/* Pins are sorted before pagination on the server, even for closed questions. */}
          {["pinned", "open", "closed"].map(status => {
            const threads = data.threads.filter(thread => status === "pinned" ? thread.pinned : !thread.pinned && thread.status === status);
            return threads.length > 0 && <section key={status} aria-label={`${status} questions`}>
              <h2 className="bg-base-200 px-5 py-3 font-semibold">{status === "pinned" ? "Pinned questions" : status === "open" ? "Open questions" : "Closed questions"}</h2>
              {threads.map(thread => <article key={thread.id} className="p-5 border-t border-base-content/10 hover:bg-base-200/50 space-y-2">
                <div className="flex justify-between gap-4">
                  <Link to={`/forums/${thread.id}`} className="text-lg font-semibold link link-hover wrap-break-word min-w-0">{thread.title}</Link>
                  <div className="flex gap-3 text-sm opacity-70 shrink-0"><span className="flex gap-1 items-center" title="Replies"><MessageCircle size={16} />{thread.comment_count}</span><span className="flex gap-1 items-center" title="Helpful"><ThumbsUp size={16} />{thread.helpful_count}</span></div>
                </div>
                <ForumBadges thread={thread} />
                <div className="flex flex-wrap gap-x-3 gap-y-1"><ForumAuthor author={thread.author} date={thread.created_at} />{!postId && (thread.post_id ? <Link to={`/posts/${thread.post_id}/forum`} className="text-sm link link-hover">{thread.farm_title || "Farm discussion"}</Link> : <span className="text-sm opacity-50">Standalone</span>)}</div>
              </article>)}
            </section>;
          })}
        </div>}
        <div className="flex items-center justify-between">
          <button className="btn btn-sm" disabled={page <= 1} onClick={() => filter("page", String(page - 1))}>Previous</button>
          <span className="text-sm">Page {page} of {Math.max(1, Math.ceil(data.total / data.page_size))}</span>
          <button className="btn btn-sm" disabled={page * data.page_size >= data.total} onClick={() => filter("page", String(page + 1))}>Next</button>
        </div>
      </>}
    </div>
  );
};

export default ForumsPage;
