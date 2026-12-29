import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, ChevronDown, FolderOpen, Layers, Search, Tags } from "lucide-react";
import { useMetaStore } from "@/stores/metaStore";
import { versionRanges } from "@/lib/versionRanges";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Field, Panel } from "./Fields";

function Selector({ name, groups, itemKey, selected, change, error, icon }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const versions = name === "versions";
  const label = t("gen." + (name === "subs" ? "categories" : name));
  const matches = text => text.toLowerCase().includes(search.trim().toLowerCase());
  const visible = groups.map(group => ({
    ...group, items: group[itemKey].filter(item => matches(group.name) || matches(item.name)),
  })).filter(group => group.items.length);
  const values = groups.flatMap(group => group[itemKey].filter(item => selected.includes(item.id)));
  const summary = versions ? versionRanges(values) : values.map(item => item.name);
  const toggle = ids => change(name, ids.every(id => selected.includes(id))
    ? selected.filter(id => !ids.includes(id)) : [...new Set([...selected, ...ids])]);

  return (
    <Field name={name} error={error}>
      <Dialog onOpenChange={() => setSearch("")}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" className="h-11 w-full justify-start bg-background/40 font-normal"
            aria-invalid={!!error}>
            {icon}{label}{!versions && <span className="text-highlight">*</span>}
            <span className="ml-auto text-xs text-muted-foreground">{selected.length || ""}</span><ChevronDown />
          </Button>
        </DialogTrigger>
        <DialogContent aria-describedby={undefined} className="grid-rows-[auto_auto_minmax(0,1fr)_auto] overflow-hidden sm:max-w-xl">
          <DialogTitle>{label}</DialogTitle>
          <div className="relative">
            <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <Input className="pl-9" type="search" placeholder={t("gen.search")} value={search}
              aria-label={t("gen.search")} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="max-h-[50dvh] space-y-5 overflow-y-auto overscroll-contain p-1">
            {!visible.length && <p className="text-sm text-muted-foreground">{t("compose.noMatches")}</p>}
            {visible.map(group => {
              const ids = group.items.map(item => item.id);
              return (
                <div key={group.id}>
                  <div className="mb-2 flex items-center justify-between text-sm font-medium">
                    {group.name}
                    {versions && <Button type="button" variant="ghost" size="xs" onClick={() => toggle(ids)}>
                      {ids.every(id => selected.includes(id)) ? t("filter.clear_all") : t("create_post.select_all")}
                    </Button>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {group.items.map(item => (
                      <Button key={item.id} type="button" size="sm" variant="outline"
                        aria-pressed={selected.includes(item.id)} onClick={() => toggle([item.id])}
                        className="h-auto max-w-full py-1.5 whitespace-normal aria-pressed:border-primary/50 aria-pressed:bg-primary/10 aria-pressed:text-highlight">
                        {selected.includes(item.id) && <Check />}{item.name}
                      </Button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between gap-2 border-t border-border pt-4">
            <Button type="button" variant="ghost" disabled={!selected.length} onClick={() => change(name, [])}>{t("filter.clear_all")}</Button>
            <DialogClose asChild><Button type="button">{t("compose.done")} ({selected.length})</Button></DialogClose>
          </div>
        </DialogContent>
      </Dialog>
      {!!summary.length && <div className="flex flex-wrap gap-1.5">
        {summary.map((text, i) => <span key={i} className="rounded-md bg-muted px-2 py-1 text-xs wrap-anywhere">{text}</span>)}
      </div>}
    </Field>
  );
}

export function Classification({ draft, errors, change }) {
  const { t } = useTranslation();
  const { categories, tags, versions, loaded, fetchMetaData } = useMetaStore();
  return (
    <Panel title={t("compose.classify")} icon={<Tags />}>
      {!loaded ? <Button type="button" variant="outline" onClick={() => fetchMetaData()}>{t("browser.retry")}</Button> :
        <div className="space-y-3">
          <Selector name="subs" itemKey="subcategories" groups={categories} error={errors.subs} icon={<FolderOpen />}
            selected={draft.subs} change={change} />
          <Selector name="tags" itemKey="tags" groups={tags} error={errors.tags} icon={<Tags />}
            selected={draft.tags} change={change} />
          <Selector name="versions" itemKey="versions" groups={versions} icon={<Layers />}
            selected={draft.versions} change={change} />
        </div>}
    </Panel>
  );
}
