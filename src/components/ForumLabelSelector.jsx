import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Checkbox } from "./ui/checkbox";
import { Input } from "./ui/input";
import { Tag } from "./posts/PostDetails";

export default function ForumLabelSelector({ labels, selected, onChange, disabled = false }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const searchable = labels.length > 10;
  const term = searchable && search.trim().toLowerCase();
  const visible = term ? labels.filter(label => selected.includes(label.id) || label.name.toLowerCase().includes(term)) : labels;
  return (
    <div className="space-y-3">
      {searchable && <Input type="search" placeholder={t("forum.searchLabels")} aria-label={t("forum.searchLabels")}
        value={search} disabled={disabled} onChange={event => setSearch(event.target.value)}
        onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }} />}
      <div className="-m-1 flex max-h-56 flex-wrap gap-2 overflow-y-auto p-1">
        {visible.map(label => {
          const checked = selected.includes(label.id);
          return (
            <label key={label.id} title={label.description}
              className="flex max-w-full cursor-pointer items-center gap-2 rounded-lg border border-border p-1.5 hover:bg-accent has-disabled:cursor-not-allowed has-disabled:opacity-50 has-[[data-state=checked]]:border-primary/60">
              <Checkbox checked={checked} disabled={disabled || (!checked && selected.length >= 5)}
                onCheckedChange={next => onChange(next ? [...selected, label.id] : selected.filter(id => id !== label.id))} />
              <Tag tag={label} />
            </label>
          );
        })}
        {!visible.length && <p className="text-sm text-muted-foreground">{t("compose.noMatches")}</p>}
      </div>
    </div>
  );
}
