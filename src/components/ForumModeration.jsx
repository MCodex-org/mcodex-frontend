import { useTranslation } from "react-i18next";
import { ChevronDown, CircleCheck, CircleDot, Lock, LockOpen, Pin, PinOff, Search, Settings2, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { ChoiceMenu } from "./ui/choice-menu";
import { Input } from "./ui/input";
import { Spinner } from "./ui/spinner";
import ForumLabelSelector from "./ForumLabelSelector";
import { useState } from "react";
import { useFindOriginal, useForumLabels } from "../hooks/useForums";

// Collect moderation choices here; the parent performs writes and refreshes the question.
const ForumModeration = ({ thread, busy, onAction, onDelete, expanded }) => {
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

  const { t } = useTranslation();
  const open = thread.status === "open";
  const changed = selected.length !== thread.labels.length || thread.labels.some(label => !selected.includes(label.id));
  return (
    <details open={expanded} className="group mt-4 rounded-xl border border-border bg-card text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl p-4 font-medium hover:bg-accent/40">
        <Settings2 className="size-4 text-muted-foreground" />{t("thread.manage")}
        <ChevronDown className="ml-auto size-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="divide-y divide-border border-t border-border px-4 sm:px-6">
        <div className="space-y-3 py-5">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={busy} onClick={() => onAction({ action: open ? "close" : "reopen" })}>
              {open ? <CircleCheck /> : <CircleDot />}{t(open ? "thread.close" : "thread.reopen")}
            </Button>
            {thread.can_moderate && <>
              <Button variant="outline" disabled={busy} onClick={() => onAction({ action: "pin", value: !thread.pinned })}>
                {thread.pinned ? <PinOff /> : <Pin />}{t(thread.pinned ? "thread.unpin" : "thread.pin")}
              </Button>
              <Button variant="outline" disabled={busy} onClick={() => onAction({ action: "lock", value: !thread.locked })}>
                {thread.locked ? <LockOpen /> : <Lock />}{t(thread.locked ? "thread.unlock" : "thread.lock")}
              </Button>
            </>}
            {thread.can_delete && <Button variant="ghost" className="text-destructive hover:text-destructive sm:ml-auto" disabled={busy} onClick={onDelete}>
              <Trash2 />{t("thread.delete")}
            </Button>}
          </div>
          <p className="text-muted-foreground">{t("thread.closeHint")} {thread.can_moderate && t("thread.lockHint")}</p>
          {!thread.can_delete && <p className="text-muted-foreground">{t("thread.keep")}</p>}
        </div>
        <div className="space-y-3 py-5">
          <p className="font-medium">{t("thread.pickLabels")}</p>
          <ForumLabelSelector labels={labels} selected={selected} onChange={setSelected} disabled={busy} />
          {labelError && <p className="text-destructive" role="alert">{t("forum.labelsFailed")}</p>}
          <Button variant="secondary" disabled={busy || !changed || !labels.length || selected.some(id => !labels.some(label => label.id === id))}
            onClick={() => onAction({ action: "labels", labels: selected })}>{t("thread.saveLabels")}</Button>
        </div>
        <form onSubmit={findOriginal} className="space-y-3 py-5">
          <label htmlFor="find-original" className="block font-medium">{t("thread.find")}</label>
          <div className="flex gap-2">
            <Input id="find-original" value={search} disabled={searching} onChange={event => { setSearch(event.target.value); setOriginal(""); reset(); }}
              maxLength={2048} placeholder={t("thread.search")} required />
            <Button variant="outline" disabled={searching || busy} type="submit" aria-label={t("gen.search")}>
              {searching ? <Spinner /> : <Search />}<span className="max-sm:hidden">{t("gen.search")}</span>
            </Button>
          </div>
          {matches && (matches.length ? <>
            <ChoiceMenu label={t("thread.original")} placeholder={t("thread.original")} align="start" value={original}
              className="w-full justify-between" options={matches.map(item => ({ value: item.id, label: item.title }))} onChange={setOriginal} />
            <Button type="button" variant="secondary" className="h-auto whitespace-normal" disabled={!original || busy}
              onClick={() => onAction({ action: "duplicate", duplicate_of: original })}>{t("thread.duplicate")}</Button>
          </> : <p className="text-muted-foreground">{t("forum.noMatches")}</p>)}
          {error && <p className="text-destructive" role="alert">{error.message}</p>}
        </form>
      </div>
    </details>
  );
};

export default ForumModeration;
