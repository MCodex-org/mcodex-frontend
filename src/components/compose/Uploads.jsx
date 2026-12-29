import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp, Box, Download, Earth, ImagePlus, Images, Plus, X } from "lucide-react";
import { uploadError, uploadRules } from "@/lib/createPost";
import { Button } from "../ui/button";
import { Field, Panel } from "./Fields";

export function DraftImage({ file, className, decorative = false }) {
  const image = useRef(null);
  useEffect(() => {
    if (file.stored) {
      image.current.src = import.meta.env.VITE_CDN_URL + "/" + encodeURIComponent(file.stored);
      return;
    }
    const url = URL.createObjectURL(file);
    image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <img ref={image} alt={decorative ? "" : file.name} className={className} />;
}

function FileList({ files, change, images }) {
  const { t } = useTranslation();
  function move(index, offset) {
    const next = [...files];
    next.splice(index + offset, 0, ...next.splice(index, 1));
    change(next);
  }
  return files.map((file, i) => (
    <div key={i} className="flex min-w-0 items-center gap-1 rounded-lg border border-border bg-background/50 p-1.5 text-sm">
      {images && <DraftImage file={file} className="mr-1 size-10 shrink-0 rounded-md object-contain" />}
      <div className="min-w-0 flex-1 px-1">
        <p className="truncate" title={file.name}>{file.name}</p>
        {images && !i && <p className="text-xs font-medium text-highlight">{t("compose.cover")}</p>}
      </div>
      {files.length > 1 && [-1, 1].map(offset => (
        <Button key={offset} type="button" size="icon-xs" variant="ghost" disabled={!files[i + offset]}
          aria-label={t(offset < 0 ? "compose.moveUp" : "compose.moveDown") + " " + file.name}
          onClick={() => move(i, offset)}>
          {offset < 0 ? <ArrowUp /> : <ArrowDown />}
        </Button>
      ))}
      <Button type="button" size="icon-sm" variant="ghost" aria-label={t("compose.remove") + " " + file.name}
        className="text-muted-foreground hover:text-destructive" onClick={() => change(files.filter(f => f !== file))}><X /></Button>
    </div>
  ));
}

function Upload({ kind, files, change, error, icon, label }) {
  const { t } = useTranslation();
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [issue, setIssue] = useState(null);
  const { limit, accept } = uploadRules[kind];
  const images = kind === "images";
  const emptyCover = images && !files.length;
  function add(items) {
    const next = [...files, ...items];
    const problem = uploadError(kind, next);
    setIssue(problem);
    if (!problem) change(kind, next);
  }
  return (
    <Field name={kind} error={issue || error}>
      <input ref={input} className="hidden" type="file" name={kind} accept={accept} multiple={limit > 1}
        onChange={e => { add(e.target.files); e.target.value = ""; }} />
      {files.length < limit && (
        <button type="button" onClick={() => input.current.click()}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); add(e.dataTransfer.files); }}
          data-active={dragging}
          className={`flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-input px-2 py-4 text-center text-sm font-medium transition-colors outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-ring data-[active=true]:border-primary data-[active=true]:ring-2 data-[active=true]:ring-primary/30 [&>*]:pointer-events-none ${emptyCover ? "posts-hero compose-cover min-h-40 text-white" : "bg-background/40 hover:bg-accent/60"}`}>
          <span className="flex items-center gap-2 [&_svg]:size-5 [&_svg]:text-primary">
            {images && files.length ? <Plus /> : icon}{label}
          </span>
          <span className={`text-xs font-normal ${emptyCover ? "text-white/80" : "text-muted-foreground"}`}>{t("compose.drop")}</span>
        </button>
      )}
      {!!files.length && <div className="max-h-64 space-y-2 overflow-y-auto">
        <FileList files={files} images={images} change={next => { setIssue(null); change(kind, next); }} />
      </div>}
      <p className="text-xs leading-relaxed text-muted-foreground">{t("compose." + kind + "Hint")}</p>
    </Field>
  );
}

export function ImagePanel({ draft, change, errors }) {
  const { t } = useTranslation();
  return (
    <Panel title={t("gen.images")} required icon={<Images />} action={
      <span className="text-xs text-muted-foreground tabular-nums">{draft.images.length}/10</span>
    }>
      {!!draft.images.length && (
        <div className="relative overflow-hidden rounded-xl bg-background">
          <DraftImage decorative file={draft.images[0]} className="absolute inset-0 size-full scale-125 object-cover opacity-50 blur-xl" />
          <DraftImage file={draft.images[0]} className="relative aspect-video w-full object-contain" />
          <span className="absolute top-2 left-2 rounded-md bg-black/75 px-2 py-1 text-xs font-medium text-white">
            {t("compose.cover")}
          </span>
        </div>
      )}
      <Upload kind="images" files={draft.images} change={change} error={errors.images} icon={<ImagePlus />} label={t("compose.addImages")} />
    </Panel>
  );
}

export function DownloadsPanel({ draft, change, errors }) {
  const { t } = useTranslation();
  return (
    <Panel title={t("post.downloads")} required icon={<Download />}>
      <Field name="downloads" error={errors.downloads}>
        {!errors.downloads && <p className="-mt-2 text-sm text-muted-foreground">{t("compose.downloadHint")}</p>}
        <div className="grid gap-4 pt-2 sm:grid-cols-2">
          <Upload kind="schems" files={draft.schems} change={change} icon={<Box />} label={t("gen.schematics")} />
          <Upload kind="wdl" files={draft.wdl} change={change} icon={<Earth />} label={t("gen.world_download")} />
        </div>
      </Field>
    </Panel>
  );
}
