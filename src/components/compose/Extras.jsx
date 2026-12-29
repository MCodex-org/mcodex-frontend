import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link2, Plus, Settings2, Users, Video, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Checkbox } from "../ui/checkbox";
import { UserAvatar } from "../UserAvatar";
import { Field, Panel } from "./Fields";

function Option({ name, draft, change }) {
  const { t } = useTranslation();
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
      <Checkbox className="mt-1" checked={draft[name]} onCheckedChange={value => change(name, value)} />
      {t("compose." + name)}
    </label>
  );
}

export function Permissions(props) {
  const { t } = useTranslation();
  return (
    <Panel title={t("compose.permissions")} icon={<Settings2 />}>
      <div className="space-y-3">
        {["allow_changes", "allow_translations", "allow_addons"].map(name => <Option key={name} name={name} {...props} />)}
      </div>
    </Panel>
  );
}

export function Designers({ draft, change, errors }) {
  const { t } = useTranslation();
  const profile = useAuthStore(state => state.profile);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const term = draft.designers.match(/(?:^|,)\s*@([\w-]+)$/)?.[1];
  const { data = [] } = useQuery({
    queryKey: ["designerSearch", term],
    enabled: !!term && open,
    queryFn: async ({ signal }) => {
      const response = await fetch(`${import.meta.env.VITE_SERVER_URL}/api/profiles/search?q=${encodeURIComponent(term)}`, { signal });
      if (!response.ok) return [];
      return response.json();
    },
  });
  const options = open && term ? data.filter(user => user.id !== profile.id) : [];
  function select(user) {
    change("designers", draft.designers.replace(/@[\w-]+$/, "@" + user.username + ", "));
    setOpen(false);
  }
  function handleKey(e) {
    if (!options.length) return;
    if (e.key === "Escape") setOpen(false);
    if (e.key === "Enter" || e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (e.key === "Enter") select(options[index] ?? options[0]);
      else setIndex((index + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
    }
  }

  return (
    <Panel title={t("post.designers")} icon={<Users />}>
      <div className="flex items-center gap-3">
        <UserAvatar profile={profile} className="size-10" />
        <div className="min-w-0 text-sm">
          <p className="truncate font-semibold">{profile.display_name}</p>
          <p className="truncate text-muted-foreground">@{profile.username}</p>
        </div>
        <span className="ml-auto text-xs text-muted-foreground">{t("gen.uploader")}</span>
      </div>
      <Field name="designers" label={t("create_post.other_designers")} error={errors.designers}>
        <div className="relative">
          <Input id="designers" autoComplete="off" placeholder={t("create_post.@_to_mention")} value={draft.designers}
            role="combobox" aria-autocomplete="list" aria-expanded={!!options.length} aria-controls="designers-list"
            aria-activedescendant={options.length ? "designer-" + index : undefined}
            onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={handleKey}
            onChange={e => { change("designers", e.target.value); setOpen(true); setIndex(0); }} />
          {!!options.length && (
            <div role="listbox" id="designers-list" className="absolute inset-x-0 top-full z-10 mt-1 rounded-lg border border-border bg-popover p-1 shadow-xl">
              {options.map((user, i) => (
                <button key={user.id} role="option" type="button" aria-selected={index === i} id={"designer-" + i}
                  className="block w-full cursor-pointer truncate rounded-md px-2 py-2 text-left text-sm hover:bg-accent aria-selected:bg-accent"
                  onMouseDown={e => e.preventDefault()} onClick={() => select(user)}>
                  {user.display_name} <span className="text-muted-foreground">@{user.username}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">{t("compose.designersHint")}</p>
      </Field>
    </Panel>
  );
}

export function Videos({ draft, change, errors }) {
  const { t } = useTranslation();
  const urls = draft.video_urls;
  return (
    <Panel icon={<Video />} title={t("gen.videos")} action={
      <Button type="button" size="sm" variant="outline" disabled={urls.length >= 5}
        onClick={() => change("video_urls", [...urls, ""])}><Plus />{t("create_post.add_another")}</Button>
    }>
      <Field name="videos" error={errors.videos}>
        {urls.map((url, i) => (
          <div key={i} className="relative flex items-center gap-2">
            <Link2 className="absolute left-3 size-4 text-muted-foreground" />
            <Input type="url" className="h-10 pl-10" placeholder="YouTube / Bilibili" aria-label={t("gen.videos") + " " + (i + 1)}
              value={url} onChange={e => change("video_urls", urls.map((v, j) => j === i ? e.target.value : v))} />
            {urls.length > 1 && <Button type="button" variant="ghost" size="icon" aria-label={t("compose.remove")}
              onClick={() => change("video_urls", urls.filter((_, j) => j !== i))}><X /></Button>}
          </div>
        ))}
      </Field>
      <Option name="has_tutorial" draft={draft} change={change} />
    </Panel>
  );
}
