import { useState } from "react";
import { Boxes, ChevronDown, Folder, FolderOpen, ListTree, Layers, Minus, Plus, SlidersHorizontal, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { useMetaStore } from "@/stores/metaStore";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { ChoiceMenu } from "../ui/choice-menu";
import { Dialog, DialogContent, DialogFooter, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Input } from "../ui/input";
import { emptyFilters, toggleTag } from "./filters";

function useOptions() {
  const { categories, tags, versions } = useMetaStore();
  return {
    categories,
    subcategories: categories.flatMap(group => group.subcategories),
    versions: versions.flatMap(group => group.versions),
    tags: tags.flatMap(group => group.tags),
  };
}

function FilterSelect({ label, value, items, onChange, placeholder, className, ...props }) {
  const { t } = useTranslation();
  return (
    <ChoiceMenu
      label={label} value={String(value)} onChange={id => onChange(Number(id) || "")}
      className={className} align="start" placeholder={placeholder}
      options={[
        { label: t("browser.any"), value: "" },
        ...items.map(item => ({ label: item.name, value: String(item.id) })),
      ]}
      {...props}
    />
  );
}

function selectedCategory(categories, filters) {
  return categories.find(item => item.id === filters.category)
    ?? categories.find(item => item.subcategories.some(sub => sub.id === filters.subcategory));
}

function Selectors({ filters, onChange, compact = false }) {
  const { t } = useTranslation();
  const { categories, versions } = useOptions();
  const category = selectedCategory(categories, filters);
  const fields = [
    {
      key: "category", items: categories, value: category?.id || "",
      onChange: id => onChange({ category: id, subcategory: "" }),
    },
    category && {
      key: "subcategory", items: category.subcategories, value: filters.subcategory,
      onChange: id => onChange({ category: category.id, subcategory: id }),
    },
    {
      key: "version", items: versions, value: filters.version,
      onChange: id => onChange({ version: id }),
    },
  ];

  return fields.filter(Boolean).map(({ key, ...field }) => {
    const label = t("filter.by_" + key);
    const symbols = { category: Folder, subcategory: ListTree, version: Layers };
    const SymbolIcon = symbols[key];
    return compact ? (
      <FilterSelect key={key} label={label} {...field}
        title={label} icon={category && <SymbolIcon className="hidden max-[480px]:block" />}
        placeholder={t("browser." + key)}
        className={cn(
          "h-10 min-w-0 flex-1 justify-between gap-1 has-[>svg]:px-2 max-sm:text-xs sm:max-w-44 sm:has-[>svg]:px-3",
          category && "max-[480px]:justify-center max-[480px]:[&>span]:sr-only",
          field.value && "border-primary/60 text-highlight"
        )} />
    ) : (
      <div key={key} className={cn("grid min-w-0 gap-1.5 text-sm", category && key === "version" && "sm:col-span-2")}>
        {label}
        <FilterSelect label={label} {...field} className="w-full min-w-0 justify-between" />
      </div>
    );
  });
}

export function QuickFilters({ filters, onChange }) {
  return (
    <div className="flex min-w-0 flex-1 justify-end gap-1.5 sm:gap-2 xl:hidden">
      <Selectors filters={filters} onChange={onChange} compact />
    </div>
  );
}

export function FilterSidebar({ filters, onChange }) {
  const { t } = useTranslation();
  const { categories, versions } = useOptions();
  const selected = selectedCategory(categories, filters);
  const row = "h-auto min-h-10 w-full justify-start gap-2.5 whitespace-normal py-2 text-left font-normal text-foreground/80 aria-pressed:bg-primary/12 aria-pressed:font-medium aria-pressed:text-highlight";
  return (
    <aside aria-label={t("browser.filters")} className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] flex-col self-start pt-6 xl:flex">
      <h2 className="flex h-10 shrink-0 items-center text-lg font-semibold tracking-tight">{t("gen.categories")}</h2>
      <div className="mt-6 flex min-h-0 flex-col gap-1 overflow-y-auto">
        <Button variant="ghost" className={row} aria-pressed={!selected}
          onClick={() => onChange({ category: "", subcategory: "" })}>
          <Boxes />{t("browser.allCategories")}
        </Button>
        {categories.map(category => {
          const active = selected?.id === category.id;
          return (
            <div key={category.id}>
              <Button variant="ghost" className={row} aria-pressed={active} aria-expanded={active}
                onClick={() => onChange({ category: active ? "" : category.id, subcategory: "" })}>
                {active ? <FolderOpen /> : <Folder />}
                <span className="flex-1 wrap-anywhere">{category.name}</span>
                <ChevronDown className={active ? "rotate-180" : "text-muted-foreground"} />
              </Button>
              {active && (
                <div className="my-1 ml-5 border-l border-input pl-2">
                  {[{ id: "", name: t("browser.any") }, ...category.subcategories].map(sub => (
                    <Button key={sub.id} variant="ghost" aria-pressed={filters.subcategory === sub.id}
                      className="h-auto min-h-9 w-full justify-start whitespace-normal px-3 text-left font-normal wrap-anywhere text-muted-foreground aria-pressed:font-medium aria-pressed:text-highlight"
                      onClick={() => onChange({ category: category.id, subcategory: sub.id })}>
                      {sub.name}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-5 grid shrink-0 gap-3 border-t border-border pt-5 text-sm font-medium">
        {t("browser.version")}
        <FilterSelect label={t("filter.by_version")} value={filters.version} items={versions}
          icon={<Layers />} placeholder={t("browser.allVersions")} className="h-10 w-full [&>span]:mr-auto"
          onChange={version => onChange({ version })} />
      </div>
    </aside>
  );
}

function TagPicker({ items, tags, onChange }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const matches = items.filter(tag => tag.name.toLowerCase().includes(query.toLowerCase().trim()));
  return (
    <div className="grid gap-2 border-t border-border pt-4 text-sm">
      <label htmlFor="tag-query" className="flex items-center justify-between">
        {t("filter.by_tags")}
        <span className="text-xs text-muted-foreground">{query ? matches.length + " / " : ""}{items.length}</span>
      </label>
      <Input id="tag-query" placeholder={t("gen.search")} value={query} onChange={event => setQuery(event.target.value)} />
      <div className="max-h-40 overflow-y-auto overscroll-contain px-1">
        {!matches.length && <p className="py-2 text-muted-foreground">{t("browser.noTags")}</p>}
        {matches.map(tag => (
          <div className="flex items-center gap-2 py-1" key={tag.id}>
            <span className="mr-auto wrap-anywhere">{tag.name}</span>
            {["with", "without"].map(side => {
              const include = side === "with";
              const label = t(include ? "browser.include" : "browser.exclude");
              return (
                <Button key={side} type="button" size="icon-sm" variant="outline"
                  aria-pressed={tags[side].includes(tag.id)} aria-label={label + " " + tag.name} title={label}
                  className={include ? "aria-pressed:border-primary aria-pressed:text-highlight" : "aria-pressed:border-destructive aria-pressed:text-destructive"}
                  onClick={() => onChange(toggleTag(tags, tag.id, side))}>
                  {include ? <Plus /> : <Minus />}
                </Button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function FilterForm({ filters, onApply }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(filters);
  const update = patch => setDraft(prev => ({ ...prev, ...patch }));
  const { tags } = useOptions();
  return (
    <form className="flex min-h-0 flex-col" onSubmit={event => { event.preventDefault(); onApply(draft); }}>
      <div className="grid gap-4 overflow-y-auto px-1 py-1 pb-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Selectors filters={draft} onChange={update} />
        </div>
        <div className="grid gap-3 border-t border-border pt-4">
          {Object.entries({ recommended: "only_recommended", schems: "only_schem", wdl: "only_wdl", otherLang: "other_lang" }).map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center gap-2.5 text-sm">
              <Checkbox checked={draft[key]} onCheckedChange={checked => update({ [key]: checked })} />
              {t("filter." + label)}
            </label>
          ))}
        </div>
        <TagPicker items={tags} tags={draft.tags} onChange={next => update({ tags: next })} />
      </div>
      <DialogFooter className="flex-row flex-wrap items-center justify-between border-t border-border bg-popover py-4 sm:justify-between">
        <Button type="button" variant="ghost" onClick={() => onApply(emptyFilters)}>{t("filter.reset")}</Button>
        <Button type="submit">{t("filter.apply")}</Button>
      </DialogFooter>
    </form>
  );
}

export function PostFilters({ filters, onChange }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" aria-label={t("browser.filters")} className="h-10">
          <SlidersHorizontal /><span className="hidden sm:block">{t("browser.filters")}</span>
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="flex flex-col px-4 pb-0 sm:px-5">
        <DialogTitle className="px-1">{t("browser.filters")}</DialogTitle>
        <FilterForm filters={filters} onApply={next => {
          onChange({ ...next, page: 1 });
          setOpen(false);
        }} />
      </DialogContent>
    </Dialog>
  );
}

export function ActiveFilters({ filters, onChange }) {
  const { t } = useTranslation();
  const options = useOptions();
  const chips = [];
  const add = (label, change) => chips.push({ label, change });
  if (filters.search) add(filters.search, { search: "", by: "posts" });
  if (filters.recommended) add(t("gen.recommended"), { recommended: false });
  if (filters.schems) add(t("gen.schematics"), { schems: false });
  if (filters.wdl) add(t("gen.world_download"), { wdl: false });
  if (!filters.otherLang) add(t("browser.onlyLanguage"), { otherLang: true });
  const name = (list, id) => list.find(item => item.id === id)?.name || "#" + id;
  if (filters.category) add(name(options.categories, filters.category), { category: "", subcategory: "" });
  if (filters.subcategory) add(name(options.subcategories, filters.subcategory), { subcategory: "" });
  if (filters.version) add(name(options.versions, filters.version), { version: "" });
  for (const side of ["with", "without"]) {
    for (const id of filters.tags[side]) {
      const label = (side === "with" ? "+ " : "− ") + name(options.tags, id);
      add(label, { tags: toggleTag(filters.tags, id, side) });
    }
  }
  if (!chips.length) return null;
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      {chips.map(({ label, change }) => (
        <Button key={JSON.stringify(change)} variant="secondary" size="sm" className="max-w-full" aria-label={t("browser.close") + " · " + label} onClick={() => onChange(change)}>
          <span className="truncate">{label}</span> <X className="size-3.5" />
        </Button>
      ))}
      <Button variant="link" size="sm" onClick={() => onChange({ ...emptyFilters, search: "", by: "posts" })}>{t("filter.clear_all")}</Button>
    </div>
  );
}
