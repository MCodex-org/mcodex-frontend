import { useEffect, useRef, useState } from "react";
import { Boxes, Gauge, Layers, Tags } from "lucide-react";
import { Popover, Slot } from "radix-ui";
import { useTranslation } from "react-i18next";
import { tagHue } from "@/lib/utils";
import { versionRanges } from "@/lib/versionRanges";
import { useMetaStore } from "@/stores/metaStore";

export function Tag({ tag }) {
  return (
    <span className="post-tag max-w-full truncate rounded-md px-1.5 py-0.5 text-xs font-medium"
      style={{ "--tag-hue": tagHue(tag.id) }}>
      {tag.name}
    </span>
  );
}

function Details({ post, tags }) {
  const { t } = useTranslation();
  const categories = useMetaStore(state => state.categories);
  const groups = categories.filter(group => post.categories?.includes(group.id));
  const ranges = post.versionLabels ?? versionRanges(post.versions);
  return (
    <div className="grid gap-4 p-4 text-sm wrap-anywhere">
      <h4 className="text-base leading-tight font-semibold">{post.title}</h4>
      {groups.length > 0 && (
        <div className="grid gap-1 text-muted-foreground">
          {groups.map(group => {
            const subs = group.subcategories.filter(sub => post.sub_categories?.includes(sub.id));
            return (
              <div key={group.id} className="flex items-start gap-2">
                <Boxes className="mt-0.5 size-4 shrink-0" />
                {[group.name, ...subs.map(sub => sub.name)].join(" / ")}
              </div>
            );
          })}
        </div>
      )}
      <section>
        <h5 className="mb-2 flex items-center gap-2 font-medium"><Layers className="size-4 text-highlight" />{t("gen.versions")}</h5>
        <div className="flex flex-wrap gap-1.5 text-xs">
          {ranges.length ? ranges.map(range => (
            <span key={range} className="rounded-md bg-muted px-2 py-1 whitespace-nowrap">{range}</span>
          )) : t("gen.unknown")}
        </div>
      </section>
      {(!post.source || post.output) && <section>
        <h5 className="mb-2 flex items-center gap-2 font-medium"><Gauge className="size-4 text-highlight" />{t("gen.output")}</h5>
        <p className="text-[13px] whitespace-pre-wrap text-foreground/80">{post.output?.trim() || t("post.not_applicable")}</p>
      </section>}
      {tags.length > 3 && (
        <section>
          <h5 className="mb-2 flex items-center gap-2 font-medium"><Tags className="size-4 text-highlight" />{t("gen.tags")}</h5>
          <div className="flex flex-wrap gap-1">{tags.map(tag => <Tag key={tag.id} tag={tag} />)}</div>
        </section>
      )}
    </div>
  );
}

// Use the whole card as the anchor. Touch and keyboard users can open the same panel explicitly.
export function PostDetails({ post, tags, children, triggerRef }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState(null);
  const timer = useRef();
  const card = useRef(null);
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => () => clearTimeout(timer.current), []);

  const enter = event => {
    cancel();
    if (mode || event.pointerType !== "mouse" || window.innerWidth < 640) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const side = Math.max(rect.left, window.innerWidth - rect.right) >= 316 ? "right" : "top";
    timer.current = setTimeout(() => setMode(side), 300);
  };
  const leave = () => {
    cancel();
    if (mode && mode !== "manual") timer.current = setTimeout(() => setMode(null), 140);
  };

  return (
    <Popover.Root open={!!mode} onOpenChange={open => {
      cancel();
      setMode(open ? "manual" : null);
    }}>
      <Popover.Anchor virtualRef={mode === "manual" ? triggerRef : card} />
      <Slot.Root ref={card} onPointerEnter={enter} onPointerLeave={leave} onPointerDown={cancel}>
        {children}
      </Slot.Root>
      <Popover.Portal>
        <Popover.Content side={mode === "manual" ? "top" : mode || "right"} sideOffset={10}
          collisionPadding={{ top: 76, bottom: 12, left: 12, right: 12 }} hideWhenDetached
          aria-label={t("browser.details")} onPointerEnter={cancel} onPointerLeave={leave}
          onOpenAutoFocus={event => { if (mode !== "manual") event.preventDefault(); }}
          onCloseAutoFocus={event => { if (mode !== "manual") event.preventDefault(); }}
          className="mc-ui z-30 max-h-[min(65dvh,var(--radix-popover-content-available-height))] w-72 max-w-[90vw] overflow-auto overscroll-contain rounded-2xl border border-input bg-popover text-popover-foreground shadow-2xl outline-none motion-safe:animate-in motion-safe:fade-in-0">
          <Details post={post} tags={tags} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
