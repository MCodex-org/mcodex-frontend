import { useState } from "react";
import { ChevronDown, Ellipsis, Globe, Link2, Pencil, Plus, Trash2 } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { useDeletePost, usePostVisibility } from "@/hooks/usePosts";
import { cn } from "@/lib/utils";
import { PostImage } from "./posts/PostImage";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "./ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Spinner } from "./ui/spinner";

export function Status({ value }) {
  const { t } = useTranslation();
  const label = value === 1 ? "gen.approved" : value === -1 ? "browser.rejected" : "browser.pending";
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
      value === 1 ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
        : value === -1 ? "bg-rose-500/10 text-rose-700 dark:text-rose-400"
        : "bg-amber-500/10 text-amber-800 dark:text-amber-400")}>
      <span className="size-1.5 shrink-0 rounded-full bg-current" />{t(label)}
    </span>
  );
}

function VisibilityMenu({ post }) {
  const { t } = useTranslation();
  const { mutate, isPending } = usePostVisibility(post.id);
  const options = [
    { value: "public", icon: <Globe />, label: t("dashboard.public"), hint: t("dashboard.publicHint") },
    { value: "unlisted", icon: <Link2 />, label: t("browser.unlisted"), hint: t("dashboard.unlistedHint") },
  ];
  const current = post.unlisted ? options[1] : options[0];

  function change(value) {
    if (value === current.value || isPending) return;
    mutate(value === "unlisted", {
      onSuccess: () => toast.success(t("dashboard.visibilitySaved")),
      onError: () => toast.error(t("dashboard.visibilityFailed")),
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={isPending} aria-busy={isPending}
          aria-label={`${t("dashboard.visibility")} · ${current.label} · ${post.title || post.id}`}
          className="max-w-full gap-1.5 text-xs font-medium has-[>svg]:px-2 lg:w-full [&>svg]:text-muted-foreground">
          {isPending ? <Spinner aria-label={t("browser.loading")} /> : current.icon}
          <span className="truncate">{current.label}</span>
          <ChevronDown className="ml-auto size-3.5 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="w-72 max-w-[calc(100vw-2rem)]">
        <DropdownMenuRadioGroup value={current.value} onValueChange={change} aria-label={t("dashboard.visibility")}>
          {options.map(({ value, icon, label, hint }) => (
            <DropdownMenuRadioItem key={value} value={value} className="py-2.5">
              <span>
                <span className="flex items-center gap-2 font-medium">{icon}{label}</span>
                <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{hint}</span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PostMenu({ post, onDelete, search }) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("browser.actions") + " · " + (post.title || post.id)}>
          <Ellipsis className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuItem asChild>
          <Link to={`/editpost/${post.id}`} state={{ dashboardSearch: search }}><Pencil />{t("dashboard.edit_post")}</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={`/addtranslation/${post.id}`}><Plus />{t("dashboard.add_new_translation")}</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(post)}>
          <Trash2 />{t("dashboard.delete_post")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DeleteDialog({ post, onClose, onDeleted }) {
  const { t } = useTranslation();
  const { mutate, isPending, isError } = useDeletePost();

  function confirm() {
    mutate(post.id, { onSuccess: () => {
      toast.success(t("browser.deleted"));
      onClose();
      onDeleted();
    } });
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !isPending) onClose(); }}>
      <DialogContent showCloseButton={!isPending} className="grid-cols-1">
        <DialogTitle>{t("dashboard.delete_post")}</DialogTitle>
        <DialogDescription className="wrap-anywhere">
          {t("dashboard.delete_confirmation", { title: post.title || post.id })}
        </DialogDescription>
        {isError && <p role="alert" className="text-sm text-destructive">{t("browser.deleteFailed")}</p>}
        <DialogFooter>
          <Button variant="outline" disabled={isPending} onClick={onClose}>{t("browser.cancel")}</Button>
          <Button className="bg-red-600 text-white hover:bg-red-700" disabled={isPending} onClick={confirm}>
            {isPending ? <Spinner aria-label={t("browser.loading")} /> : <Trash2 />}{t("dashboard.delete_post")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const columns = "lg:grid-cols-[minmax(0,1fr)_minmax(7rem,14%)_11rem_minmax(8rem,17%)_5.25rem]";

export function DashboardPosts({ posts, onDeleted }) {
  const { t, i18n } = useTranslation();
  const { search } = useLocation();
  const [deleting, setDeleting] = useState(null);
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className={cn("hidden gap-x-5 bg-muted/50 px-5 py-3 text-sm font-medium text-muted-foreground lg:grid", columns)}>
        <span>{t("gen.title")}</span>
        <span>{t("gen.status")}</span>
        <span>{t("dashboard.visibility")}</span>
        <span>{t("gen.translations")}</span>
        <span className="text-right">{t("browser.actions")}</span>
      </div>
      <ul className="divide-y divide-border lg:border-t lg:border-border">
        {posts.map(post => (
          <li key={post.id} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-3 p-4 transition-colors hover:bg-muted/30 md:gap-x-5 md:px-5", columns)}>
            <Link to={`/posts/${post.id}`} state={{ dashboardSearch: search }} className="flex min-w-0 items-center gap-3 hover:text-highlight sm:gap-4">
              <div className="relative grid aspect-video w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted lg:w-28">
                <PostImage key={post.thumbnail} file={post.thumbnail} />
              </div>
              <div className="min-w-0">
                <h3 className="line-clamp-2 text-sm font-semibold tracking-tight wrap-anywhere lg:text-base" title={post.title || post.id}>{post.title || post.id}</h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:text-[13px]">
                  {post.created_at && (
                    <time dateTime={post.created_at}>{new Date(post.created_at).toLocaleDateString(i18n.resolvedLanguage, { dateStyle: "medium" })}</time>
                  )}
                </div>
              </div>
            </Link>
            <div className="col-span-full flex flex-wrap items-center justify-between gap-3 sm:justify-start lg:contents">
              <div><Status value={post.approval_status} /></div>
              <VisibilityMenu post={post} />
              <div className="flex flex-wrap items-center gap-1.5 max-sm:w-full sm:max-lg:ml-auto">
                <span className="mr-auto text-xs text-muted-foreground sm:hidden">{t("gen.translations")}</span>
                {post.available_translations.length ? post.available_translations.map(tr => (
                  <Link key={tr} to={`/editpost/${post.id}?lang=${tr}`} state={{ dashboardSearch: search }}
                    title={t("dashboard.edit_translation", { tr: tr.toUpperCase() })}
                    className="rounded-md border border-border bg-muted/60 px-2 py-1 text-xs font-medium uppercase hover:border-primary hover:text-highlight">
                    {tr}
                  </Link>
                )) : <span className="text-xs text-muted-foreground">{t("gen.no_translations")}</span>}
              </div>
            </div>
            <div className="flex items-center justify-end gap-1 max-lg:col-start-2 max-lg:row-start-1">
              <Button variant="outline" size="icon" className="hidden md:inline-flex" asChild>
                <Link to={`/editpost/${post.id}`} state={{ dashboardSearch: search }} title={t("dashboard.edit_post")} aria-label={t("dashboard.edit_post") + " · " + (post.title || post.id)}>
                  <Pencil />
                </Link>
              </Button>
              <PostMenu search={search} post={post} onDelete={setDeleting} />
            </div>
          </li>
        ))}
      </ul>
      {deleting && <DeleteDialog post={deleting} onClose={() => setDeleting(null)} onDeleted={onDeleted} />}
    </div>
  );
}
