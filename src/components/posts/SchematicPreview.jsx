import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Box, ExternalLink, ScanEye } from "lucide-react";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../ui/dialog";

let warming;
function warmViewer() {
  const connection = navigator.connection;
  if (warming || !matchMedia("(hover: hover)").matches || connection?.saveData || /2g/.test(connection?.effectiveType)) return;
  // Fetch only static assets, never the build itself. The viewer runs solely inside its own document.
  warming = fetch("/viewer/index.html", { priority: "low" }).then(async response => {
    if (!response.ok) return;
    const html = new DOMParser().parseFromString(await response.text(), "text/html");
    for (const tag of html.querySelectorAll('script[type="module"][src],link[rel="modulepreload"],link[rel="preload"]')) {
      const url = new URL(tag.getAttribute("src") || tag.getAttribute("href"), location.href);
      if (url.origin === location.origin && url.pathname.startsWith("/viewer/assets/")) {
        fetch(url, { priority: "low" }).catch(() => {});
      }
    }
  }).catch(() => { warming = null; });
}

export function SchematicPreview({ url, name }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const frame = useRef(null);
  const timer = useRef(null);
  function prepare() {
    clearTimeout(timer.current);
    timer.current = setTimeout(warmViewer, 160);
  }
  function cancel() {
    clearTimeout(timer.current);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  const title = t("gen.litematic_viewer");
  // The fragment stays in the browser, including for unlisted posts and signed URLs.
  const params = new URLSearchParams({
    url: new URL(url, location.href).href, name, lang: i18n.resolvedLanguage,
    theme: document.documentElement.dataset.theme || "dark",
  });
  const viewer = "/viewer/index.html#" + params;
  useEffect(() => {
    if (!open) return;
    function listen(event) {
      if (event.origin === location.origin && event.source === frame.current?.contentWindow &&
          event.data === "close-preview") setOpen(false);
    }
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="icon" title={title} aria-label={title + " · " + name}
          onPointerEnter={prepare} onPointerLeave={cancel} onFocus={prepare} onBlur={cancel} onClick={cancel}>
          <ScanEye />
        </Button>
      </DialogTrigger>
      <DialogContent data-schematic-preview="" aria-describedby={undefined}
        className="flex h-dvh max-h-dvh max-w-full flex-col gap-0 overflow-hidden rounded-none p-0 sm:h-[85dvh] sm:max-w-[92vw] sm:rounded-2xl">
        <div className="flex items-center gap-3 border-b border-border py-2 pr-12 pl-4">
          <Box className="size-5 shrink-0 text-highlight" />
          <DialogTitle className="mr-auto truncate text-sm" title={name}>{name}</DialogTitle>
          <Button asChild size="sm" variant="outline">
            <a href={viewer} target="_blank" rel="noopener noreferrer">
              {t("browser.fullViewer")} <ExternalLink />
            </a>
          </Button>
        </div>
        <iframe title={title} className="min-h-0 w-full flex-1" src={viewer + "&preview=1"}
          ref={frame} />
      </DialogContent>
    </Dialog>
  );
}
