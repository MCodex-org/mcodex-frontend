import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Play, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { videoSource } from "@/lib/postMedia";
import { Button } from "../ui/button";
import { PostImage } from "./PostImage";

const overlayButton = "absolute z-10 rounded-full border border-white/15 bg-black/65 text-white backdrop-blur-md hover:bg-black/90 hover:text-white dark:hover:bg-black/90";

function YouTubePlayer({ src, title, active }) {
  const frame = useRef(null);
  const wasActive = useRef(false);
  const url = new URL(src);
  url.searchParams.set("enablejsapi", "1");
  url.searchParams.set("origin", window.location.origin);

  useEffect(() => {
    if (wasActive.current && !active) {
      frame.current.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func: "pauseVideo", args: [] }),
        url.origin,
      );
    }
    wasActive.current = active;
  }, [active, url.origin]);

  // YouTube chooses the poster resolution at load time. Keep inactive players full-sized.
  return (
    <iframe ref={frame} src={url.href} title={title} loading="eager" inert={!active}
      className={cn("absolute inset-0 size-full bg-black", !active && "invisible")}
      allow="encrypted-media; picture-in-picture; fullscreen" />
  );
}

// Expand in place so switching views never recreates the embedded players.
function GalleryFrame({ items, index, select, title }) {
  const { t } = useTranslation();
  const touch = useRef(null);
  const frame = useRef(null);
  const toggle = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const item = items[index];
  const label = `${title} · ${index + 1} / ${items.length}`;
  const step = delta => select((index + delta + items.length) % items.length);

  useLayoutEffect(() => {
    if (!expanded) return;
    // Keep focus and interaction inside the expanded gallery.
    const gallery = frame.current;
    const outside = [];
    for (let node = gallery; node !== document.body; node = node.parentElement) {
      for (const sibling of node.parentElement.children) {
        if (sibling !== node && !sibling.inert) {
          sibling.inert = true;
          outside.push(sibling);
        }
      }
    }
    toggle.current.focus({ preventScroll: true });
    return () => {
      for (const sibling of outside) sibling.inert = false;
      gallery.focus({ preventScroll: true });
    };
  }, [expanded]);

  return (
    <div
      ref={frame} tabIndex={-1}
      role={expanded ? "dialog" : "group"} aria-label={title} aria-modal={expanded || undefined}
      onKeyDown={event => { if (event.key === "Escape") setExpanded(false); }}
      className={cn("grid min-w-0 place-items-center overflow-hidden outline-none",
        expanded ? "fixed inset-0 z-50 bg-black" : "relative size-full rounded-2xl border border-border bg-muted")}
      onTouchStart={event => { touch.current = event.touches.length === 1 ? event.touches[0] : null; }}
      onTouchEnd={event => {
        if (!touch.current || event.touches.length) return;
        const end = event.changedTouches[0];
        const dx = end.clientX - touch.current.clientX;
        const dy = end.clientY - touch.current.clientY;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      {items.map((video, i) => video.provider === "YouTube" && (
        <YouTubePlayer key={video.src} src={video.src} title={`YouTube · ${title} · ${i + 1}`}
          active={index === i} />
      ))}
      {item.provider === "Bilibili" && (
        <iframe key={item.src} src={item.src} title={item.provider + " · " + title}
          className="absolute inset-0 size-full bg-black" allow="encrypted-media; picture-in-picture; fullscreen" />
      )}
      {!item.provider && (
        <PostImage key={item.file} file={item.file} external={item.external} alt={label} large backdrop={!expanded} />
      )}
      {items.length > 1 && (
        <>
          <span aria-live="polite" className="absolute top-3 left-3 rounded-lg bg-black/65 px-2.5 py-1 text-xs font-medium text-white tabular-nums backdrop-blur-md">
            {index + 1} / {items.length}
          </span>
          <Button size="icon" variant="ghost" className={cn(overlayButton, "left-2 sm:left-4")}
            onClick={() => step(-1)} aria-label={t("browser.previousMedia")}>
            <ChevronLeft className="size-5" />
          </Button>
          <Button size="icon" variant="ghost" className={cn(overlayButton, "right-2 sm:right-4")}
            onClick={() => step(1)} aria-label={t("browser.nextMedia")}>
            <ChevronRight className="size-5" />
          </Button>
        </>
      )}
      {(expanded || !item.provider) && (
        <Button ref={toggle} size="icon" variant="ghost" onClick={() => setExpanded(!expanded)}
          className={cn(overlayButton, "top-3 right-3", !expanded && "rounded-lg")}
          title={t(expanded ? "browser.close" : "browser.expandImage")}
          aria-label={t(expanded ? "browser.close" : "browser.expandImage")}>
          {expanded ? <X /> : <Expand className="size-[18px]" />}
        </Button>
      )}
    </div>
  );
}

export function PostGallery({ images, videos, title, external = false, fallback = null }) {
  const { t } = useTranslation();
  const [selected, select] = useState(0);
  const strip = useRef(null);
  const items = [
    ...(images ?? []).map(file => ({ file, external })),
    ...(videos ?? []).map(videoSource).filter(Boolean),
  ];
  const index = Math.min(selected, Math.max(0, items.length - 1));

  useEffect(() => {
    const row = strip.current;
    const thumb = row?.children[index];
    if (!thumb) return;
    const left = thumb.offsetLeft - (row.clientWidth - thumb.offsetWidth) / 2;
    row.scrollTo({ left, behavior: "instant" });
  }, [index]);

  if (!items.length) return fallback;
  const handleKey = event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = (index + (event.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
    select(next);
    if (strip.current?.contains(event.target)) strip.current.children[next].focus({ preventScroll: true });
  };
  const frameProps = { items, index, select, title };

  return (
    <section aria-label={t("browser.gallery")} className="min-w-0" onKeyDown={handleKey}>
      <div className="aspect-video">
        <GalleryFrame {...frameProps} />
      </div>
      {items.length > 1 && (
        <div ref={strip} className="relative mt-3 flex gap-2 overflow-x-auto overscroll-x-contain pb-1">
          {items.map((item, i) => (
            <button key={item.file ?? item.src} type="button" aria-pressed={i === index} onClick={() => select(i)}
              aria-label={`${item.provider ?? t("gen.images")} · ${i + 1}`}
              className="relative grid aspect-video w-20 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-lg border-2 border-transparent bg-muted opacity-70 outline-none hover:opacity-100 focus-visible:border-foreground aria-pressed:border-primary aria-pressed:opacity-100 sm:w-24">
              {item.provider ? (
                <span className="grid justify-items-center gap-0.5 text-xs"><Play className="size-4" />{item.provider}</span>
              ) : (
                <PostImage file={item.file} external={item.external} />
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
