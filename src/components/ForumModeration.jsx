import ForumLabelSelector from "./ForumLabelSelector";
import { useState } from "react";
import { useFindOriginal, useForumLabels } from "../hooks/useForums";

// Collect moderation choices here; the parent performs writes and refreshes the question.
const ForumModeration = ({ thread, busy, onAction, onDelete }) => {
  const { data: labels = [], error: labelError } = useForumLabels();
  // Local label edits are saved only when Save labels is pressed. The parent remounts
  // this component after the question changes, restoring selections from the server.
  const [selected, setSelected] = useState(thread.labels.map(label => label.id));
  const [search, setSearch] = useState("");
  const [original, setOriginal] = useState("");
  const { mutate, reset, data: matches, isPending: searching, error } = useFindOriginal(thread);

  const findOriginal = (event) => {
    event.preventDefault();
    setOriginal("");
    mutate(search, { onSuccess: items => {
      if (items.length === 1) setOriginal(items[0].id);
    } });
  };

  return (
    <details className="collapse collapse-arrow border border-base-content/15 bg-base-200">
      <summary className="collapse-title font-semibold">Manage question</summary>
      <div className="collapse-content space-y-5">
        <p className="text-sm opacity-70">Closed questions still accept replies. {thread.can_moderate && "Locking prevents replies and edits."}</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-sm" disabled={busy} onClick={() => onAction({ action: thread.status === "open" ? "close" : "reopen" })}>{thread.status === "open" ? "Close question" : "Reopen question"}</button>
          {thread.can_moderate && <>
            <button className="btn btn-sm" disabled={busy} onClick={() => onAction({ action: "pin", value: !thread.pinned })}>{thread.pinned ? "Unpin" : "Pin question"}</button>
            <button className="btn btn-sm" disabled={busy} onClick={() => onAction({ action: "lock", value: !thread.locked })}>{thread.locked ? "Unlock" : "Lock question"}</button>
          </>}
          {thread.can_delete && <button className="btn btn-error btn-outline btn-sm" disabled={busy} onClick={onDelete}>Delete question</button>}
        </div>
        {!thread.can_delete && <p className="text-sm opacity-70">You can close this question, but you can't delete it while it has replies from others.</p>}
        <div>
          <p className="font-medium mb-2">Labels</p>
          <div className="mb-3">
            <ForumLabelSelector labels={labels} selected={selected} onChange={setSelected} disabled={busy} />
          </div>
          <button className="btn btn-sm" disabled={busy || labels.length === 0 || selected.length > 5 || selected.some(id => !labels.some(label => label.id === id))} onClick={() => onAction({ action: "labels", labels: selected })}>Save labels</button>
        </div>
        <form onSubmit={findOriginal} className="space-y-3">
          <label className="block">
            <span className="label mb-2">Mark as duplicate · find the original in this forum</span>
            <div className="join w-full">
              <input className="input join-item w-full" value={search} disabled={searching} onChange={event => { setSearch(event.target.value); setOriginal(""); reset(); }} maxLength={2048} placeholder="Search by title or paste a question link" required />
              <button className="btn join-item" disabled={searching || busy} type="submit">{searching ? "Searching…" : "Find"}</button>
            </div>
          </label>
          {matches && (matches.length ? <>
            <select className="select w-full" aria-label="Original question" value={original} onChange={event => setOriginal(event.target.value)}>
              <option value="">Choose the original question</option>
              {matches.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
            <button type="button" className="btn btn-warning btn-sm" disabled={!original || busy} onClick={() => onAction({ action: "duplicate", duplicate_of: original })}>Mark duplicate and close</button>
          </> : <p className="text-sm">No matching originals. Try a more specific title.</p>)}
        </form>
        {(error || labelError) && <div className="alert alert-error" role="alert">{(error || labelError).message}</div>}
      </div>
    </details>
  );
};

export default ForumModeration;
