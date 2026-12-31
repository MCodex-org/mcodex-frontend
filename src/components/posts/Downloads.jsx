import { mediaName, mediaUrl } from "@/lib/media";
import { SchematicPreview } from "./SchematicPreview";
import { Box, Download, Earth, ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { httpsUrl } from "@/lib/extra";
import { useFetchDownloads, useFetchExtraDownloads } from "@/hooks/usePosts";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Loading } from "../ui/loading";

export function FileGroup({ files, names, counts, schematics = false, label }) {
  const { t, i18n } = useTranslation();
  if (!files?.length) return null;
  return (
    <section className="min-w-0">
      <h3 className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
        {schematics ? <Box size={16} /> : <Earth size={16} />}
        {label || t(schematics ? "gen.schematics" : "gen.world_download")}
      </h3>
      {files.map(file => {
        const url = file.url || mediaUrl(file);
        const name = file.name || mediaName(file, names);
        const total = counts?.[file];
        return (
          <div key={url} className="border-t border-border py-3">
            <div className="flex items-center gap-2">
              <span className="mr-auto min-w-0 text-sm wrap-anywhere">
                {name}
                {total != null && <span className="mt-0.5 block text-xs text-muted-foreground tabular-nums">
                  {t("filter.downloads")} · {total.toLocaleString(i18n.resolvedLanguage)}
                </span>}
              </span>
              {schematics && <SchematicPreview url={url} name={name} />}
              <Button size="icon" asChild>
                <a href={url} download={name} aria-label={t("post.downloads") + " " + name}><Download /></a>
              </Button>
            </div>
          </div>
        );
      })}
    </section>
  );
}

function Files({ postId }) {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useFetchDownloads(postId);
  if (isPending) return <Loading />;
  if (isError) return (
    <div className="grid justify-items-center gap-3 py-5">
      {t("browser.filesFailed")}
      <Button variant="outline" onClick={() => refetch()}>{t("browser.retry")}</Button>
    </div>
  );
  if (!data?.schem_urls?.length && !data?.wdl_urls?.length) {
    return <p className="py-6 text-center text-muted-foreground">{t("post.no_downloads")}</p>;
  }
  return (
    <>
      <FileGroup names={data.file_names} counts={data.file_downloads} files={data.schem_urls} schematics />
      <FileGroup names={data.file_names} counts={data.file_downloads} files={data.wdl_urls} />
    </>
  );
}

export function ExtraFiles({ post }) {
  const { t } = useTranslation();
  if (post.redirect) return (
    <Button asChild className="h-auto min-h-10 w-full whitespace-normal">
      <a href={post.redirect} target="_blank" rel="noreferrer">{t("site.reden")} <ExternalLink /></a>
    </Button>
  );
  return <StaticFiles vendor={post.source.id} postId={post.id} />;
}

function StaticFiles({ vendor, postId }) {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useFetchExtraDownloads(vendor, postId);
  if (isPending) return <Loading />;
  if (isError || !Array.isArray(data)) return (
    <div role="alert" className="grid justify-items-center gap-3 py-5">
      {t("browser.filesFailed")}
      <Button variant="outline" onClick={() => refetch()}>{t("browser.retry")}</Button>
    </div>
  );
  const files = data.map(file => ({
    url: httpsUrl(file.file), name: file.default_file_name || t("post.downloads"),
    schematic: /(?:^|\.)(litematic|schem|schematic|nbt)$/i.test(file.file_type) || /\.(litematic|schem|schematic|nbt)$/i.test(file.default_file_name),
  })).filter(file => file.url);
  if (!files.length) return <p className="py-6 text-center text-muted-foreground">{t("post.no_downloads")}</p>;
  return (
    <>
      <FileGroup files={files.filter(file => file.schematic)} schematics />
      <FileGroup files={files.filter(file => !file.schematic)} label={t("post.downloads")} />
    </>
  );
}

export function Downloads({ post }) {
  const { t, i18n } = useTranslation();
  const style = "relative border-border bg-muted/60 text-foreground hover:bg-primary hover:text-primary-foreground";
  const total = post.downloads?.toLocaleString(i18n.resolvedLanguage);
  const count = total != null && <span className="tabular-nums">
    {post.downloads.toLocaleString(i18n.resolvedLanguage, { notation: "compact", maximumFractionDigits: 1 })}
  </span>;
  const label = [t("post.downloads"), total, post.title].filter(Boolean).join(" · ");
  if (post.redirect) return (
    <Button asChild size="sm" variant="outline" className={style}>
      <a href={post.redirect} target="_blank" rel="noreferrer" title={t("site.reden")}
        aria-label={t("site.reden") + " · " + post.title}>
        <Download />{count}<ExternalLink className="size-3.5" />
      </a>
    </Button>
  );
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size={total != null || post.source ? "sm" : "icon-sm"} variant="outline" aria-label={label} title={label}
          className={style}>
          <Download />{count}
        </Button>
      </DialogTrigger>
      <DialogContent className="grid-cols-1">
        <DialogTitle>{t("post.downloads")}</DialogTitle>
        <DialogDescription className="wrap-anywhere">{post.title}</DialogDescription>
        {post.source ? <ExtraFiles post={post} /> : <Files postId={post.id} />}
      </DialogContent>
    </Dialog>
  );
}
