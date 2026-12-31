import { ArrowLeft, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMetaStore } from "@/stores/metaStore";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../ui/dialog";
import { PostDescription, PostOutput, PostVersions } from "../PostComponents";
import { Classification } from "./Classification";
import { Designers, Permissions, Videos } from "./Extras";
import { DraftImage } from "./DraftImage";
import { DownloadsPanel, ImagePanel } from "./Uploads";

function Preview({ draft }) {
  const { t } = useTranslation();
  const groups = useMetaStore(state => state.versions);
  const versions = groups.flatMap(group => group.versions.filter(v => draft.versions.includes(v.id)));
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" aria-label={t("compose.preview")}>
          <Eye /><span className="max-[420px]:sr-only">{t("compose.preview")}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="gap-5 sm:max-w-2xl" aria-describedby={undefined}>
        <DialogTitle className="pr-7 text-2xl tracking-tight wrap-anywhere">{draft.title.trim() || t("gen.post_title")}</DialogTitle>
        {!!draft.images.length && <div className="flex min-w-0 snap-x snap-mandatory gap-2 overflow-x-auto rounded-xl">
          {draft.images.map((file, i) => <DraftImage key={i} file={file} className="aspect-video w-full shrink-0 snap-center bg-background object-contain" />)}
        </div>}
        <PostOutput output={draft.output} />
        <PostVersions versions={versions} />
        <PostDescription translation={draft} />
      </DialogContent>
    </Dialog>
  );
}

export default function PostLayout({
  title, postId, dashboard = "/dashboard", fields, isPending, submit, translationOnly, children, footer,
}) {
  const { t } = useTranslation();
  const { draft } = fields;
  return (
    <div className="mc-ui min-h-[calc(100dvh-4rem)] bg-background text-foreground">
      <title>{title + " · MCodex"}</title>
      <form onSubmit={submit} noValidate aria-busy={isPending}
        className={`page-width pt-6 pb-16 sm:pt-9 ${translationOnly ? "max-w-[820px]" : "max-w-[1180px]"}`}>
        <Link to={dashboard} className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-highlight">
          <ArrowLeft className="size-4" />{t(dashboard.startsWith("/staff") ? "staff.title" : "gen.dashboard")}
        </Link>
        <div className="mt-4 mb-6 flex items-center justify-between gap-3 sm:mb-8">
          <div className="min-w-0">
            <h1 className="text-3xl leading-tight font-bold tracking-[-0.04em] text-balance sm:text-[40px]">
              <span className="relative pr-[0.28em] after:absolute after:right-0 after:bottom-[0.28em] after:size-[0.17em] after:bg-primary">{title}</span>
            </h1>
            {postId && <p className="mt-1 text-sm text-muted-foreground wrap-anywhere">{t("gen.post_id")} · {postId}</p>}
          </div>
          {draft.lang !== undefined && <Preview draft={draft} />}
        </div>
        <fieldset disabled={isPending} className="min-w-0">
          <div className={`grid grid-cols-1 items-start gap-5 lg:gap-6 ${translationOnly ? "" : "lg:grid-cols-[minmax(0,1fr)_minmax(340px,33%)]"}`}>
            <div className="contents lg:grid lg:min-w-0 lg:grid-cols-1 lg:gap-6">
              {children}
              {!translationOnly && <>
                <div className="max-lg:order-2"><DownloadsPanel {...fields} /></div>
                <div className="max-lg:order-4"><Videos {...fields} /></div>
              </>}
            </div>
            {!translationOnly && <div className="contents lg:grid lg:min-w-0 lg:grid-cols-1 lg:gap-6">
              <div className="max-lg:order-1"><ImagePanel {...fields} /></div>
              <div className="max-lg:order-3"><Classification {...fields} /></div>
              <div className="max-lg:order-5"><Designers {...fields} /></div>
              <div className="max-lg:order-6"><Permissions {...fields} /></div>
            </div>}
          </div>
        </fieldset>
        {footer}
      </form>
    </div>
  );
}
