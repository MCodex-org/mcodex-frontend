import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Box, Camera, Check, ImagePlus, Minus } from "lucide-react";
import { mediaUrl } from "@/lib/media";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Spinner } from "../ui/spinner";
import { DraftImage } from "./DraftImage";

const views = [0, 1, 2, 3];

function Picker({
  schematics, images, setCache, startAngles, added, removed, selected, capacity, toggle, onApply, close,
}) {
  const { t } = useTranslation();
  const frame = useRef(null);
  const count = added.length - removed.length + selected.length;
  const completed = images.flat().length;
  const total = schematics.length * views.length;
  const [failed, setFailed] = useState([]);
  const [status, setStatus] = useState(completed === total ? "done" : "loading");

  useEffect(() => {
    // Keep the renderer in its own document. Closing the picker releases its
    // WebGL context, even when the user cancels halfway through the batch.
    const iframe = frame.current;
    if (!iframe) return;
    const { port1, port2 } = new MessageChannel();
    let timeout;
    function watch() {
      clearTimeout(timeout);
      timeout = setTimeout(() => setStatus("error"), 120000);
    }
    watch();
    iframe.onload = () => {
      // Preserve the original draft entries as cache keys and for the edit payload.
      const files = schematics.map(file => file.stored
        ? { name: file.name, url: new URL(mediaUrl(file.stored), location.href).href }
        : file);
      iframe.contentWindow.postMessage({ type: "generate", files, startAngles }, location.origin, [port2]);
    };
    iframe.src = "/viewer/generate.html";
    port1.onmessage = ({ data }) => {
      const { type, index, angle, blob } = data;
      if (type === "done" || type === "error") {
        clearTimeout(timeout);
        setStatus(type);
        return;
      }
      watch();
      if (type === "failed") {
        setFailed(prev => [...prev, index]);
      } else if (type === "image") {
        const name = schematics[index].name.replace(/\.[^.]+$/, "") + "-" + (angle + 1) + ".png";
        const file = new File([blob], name, { type: "image/png" });
        const source = schematics[index];
        setCache(prev => {
          const group = [...(prev.get(source) ?? [])];
          group[angle] = file;
          return new Map(prev).set(source, group);
        });
      }
    };
    return () => {
      clearTimeout(timeout);
      port1.close();
      iframe.onload = null;
    };
  }, [schematics, startAngles, setCache]);

  return (
    <>
      {status === "loading" && <iframe ref={frame} aria-hidden="true" tabIndex={-1} title={t("compose.generateImages")}
        className="pointer-events-none absolute inset-0 size-full opacity-0" />}
      <div className="relative space-y-2 border-b border-border p-4 pr-10 sm:px-6 sm:pr-12">
        <DialogTitle className="leading-snug">{t("compose.generateImages")}</DialogTitle>
        <DialogDescription>{t("compose.pickViews")}</DialogDescription>
        {status === "loading" && <div className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden" aria-hidden="true">
          <div className="h-full bg-primary transition-[width]" style={{ width: (completed / total) * 100 + "%" }} />
        </div>}
      </div>
      <div className="min-h-0 space-y-5 overflow-y-auto overscroll-contain p-4 sm:px-6">
        {status === "error" && <p role="alert" className="text-sm text-destructive">{t("compose.renderError")}</p>}
        {schematics.map((file, index) => (
          <section key={index} className="space-y-2">
            <h3 className="flex items-center gap-2 text-sm font-medium">
              <Box className="size-4 shrink-0 text-highlight" />
              <span className="truncate" title={file.name}>{file.name}</span>
            </h3>
            {failed.includes(index) && <p className="text-sm text-destructive">{t("compose.schematicError")}</p>}
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              {views.map(angle => {
                const image = images[index][angle];
                if (!image) return status === "loading" && !failed.includes(index) &&
                  <div key={angle} className="aspect-video rounded-xl bg-muted motion-safe:animate-pulse" />;
                const removing = removed.includes(image);
                const kept = added.includes(image) && !removing;
                const order = selected.indexOf(image);
                const checked = kept || order >= 0;
                const badge = kept ? t("compose.alreadyAdded") : removing ? t("compose.remove") : null;
                return (
                  <button type="button" key={angle} aria-pressed={checked} aria-label={image.name}
                    aria-description={badge ?? undefined}
                    disabled={!checked && count >= capacity} onClick={() => toggle(image)}
                    className="group relative aspect-video cursor-pointer overflow-hidden rounded-xl border border-border bg-muted/50 outline-offset-2 transition hover:border-primary focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-45 aria-pressed:border-primary aria-pressed:ring-2 aria-pressed:ring-primary">
                    <DraftImage file={image} decorative className="size-full object-contain" />
                    <span className="absolute top-2 right-2 flex h-6 min-w-6 items-center justify-center gap-1 rounded-full border border-white/70 bg-black/45 px-1.5 text-xs font-semibold text-white group-aria-pressed:border-primary group-aria-pressed:bg-primary group-aria-pressed:text-primary-foreground">
                      {checked && <><Check className="size-3" />{badge ?? order + 1}</>}
                      {removing && <><Minus className="size-3" />{badge}</>}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          TMCC Renderer
          <a className="underline underline-offset-2" href="/viewer/source.zip" download>{t("compose.rendererSource")}</a>
          <a className="underline underline-offset-2" href="/viewer/licenses.txt" target="_blank" rel="noopener">{t("compose.rendererLicenses")}</a>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border p-4 sm:px-6">
        <div role="status" className="mr-auto flex items-center gap-2 text-sm text-muted-foreground tabular-nums">
          {status === "loading" && <Spinner aria-label={t("browser.loading")} />}
          {t("compose.selectedViews", { selected: count, limit: capacity })}
        </div>
        <Button type="button" variant="ghost" onClick={close}>{t("browser.close")}</Button>
        <Button type="button" disabled={(!selected.length && !removed.length) || count > capacity} onClick={onApply}>
          {removed.length ? <><Check />{t("compose.applyImages")}</> : <><ImagePlus />{t("compose.addImages")}</>}
        </Button>
      </div>
    </>
  );
}

export function SchematicImages({ schematics, draftImages, limit, onApply, defaultOpen }) {
  const { t } = useTranslation();
  const [cache, setCache] = useState(() => new Map());
  const [startAngles, setStartAngles] = useState(() =>
    defaultOpen && schematics.length && draftImages.length < limit ? schematics.map(() => 0) : null
  );
  const [selected, setSelected] = useState([]);
  const [removed, setRemoved] = useState([]);
  const images = schematics.map(file => cache.get(file) ?? []);
  const available = new Set(images.flat());
  const added = draftImages.filter(file => available.has(file));
  // Only images from the current schematics can be changed in this picker.
  const capacity = limit - draftImages.length + added.length;

  function setOpen(open) {
    if (!open) return setStartAngles(null);
    const removals = removed.filter(file => added.includes(file));
    const free = limit - draftImages.length + removals.length;
    setRemoved(removals);
    setSelected(prev => prev.filter(file => available.has(file) && !added.includes(file)).slice(0, free));
    setCache(new Map(schematics.map((file, i) => [file, images[i]])));
    setStartAngles(images.map(group => group.length));
  }

  function toggle(file) {
    const update = added.includes(file) ? setRemoved : setSelected;
    update(prev => prev.includes(file) ? prev.filter(item => item !== file) : [...prev, file]);
  }

  function apply() {
    const kept = draftImages.filter(file => !removed.includes(file));
    onApply([...kept, ...selected]);
    setSelected([]);
    setRemoved([]);
    setOpen(false);
  }

  return (
    <Dialog open={!!startAngles} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" disabled={!schematics.length || capacity <= 0}
          className="h-auto w-full whitespace-normal disabled:bg-muted disabled:text-muted-foreground">
          <Camera />{t("compose.generateImages")}
        </Button>
      </DialogTrigger>
      {startAngles && <DialogContent data-schematic-preview="" className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <Picker {...{ schematics, images, setCache, startAngles, added, removed, selected, capacity, toggle }}
          onApply={apply} close={() => setOpen(false)} />
      </DialogContent>}
    </Dialog>
  );
}
