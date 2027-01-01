import { useState } from "react";
import { Send, UserRoundPen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/authStore";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { initialPost, postErrors, postFormData, translationData } from "@/lib/createPost";
import { useCreatePost, useCreatePostTranslation } from "@/hooks/usePosts";
import { Button } from "./ui/button";
import { DesignerIdentity, DesignerSearch } from "./DesignerSearch";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Spinner } from "./ui/spinner";
import { TranslationFields } from "./compose/Fields";
import PostLayout from "./compose/PostLayout";

export default function CreatePost({ postId }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const translationOnly = !!postId;
  const { state } = useLocation();
  const profile = useAuthStore(store => store.profile);
  const moderator = profile.access?.posts;
  const [picker, setPicker] = useState(false);
  const [selected, setSelected] = useState(() => moderator && !translationOnly ? state?.postAs : null);
  const delegated = selected && selected.id !== profile.id;
  const dashboard = state?.staffSearch !== undefined ? "/staff" + state.staffSearch : "/dashboard";
  const title = t(translationOnly ? "dashboard.add_new_translation" : "compose.create");
  const [draft, setDraft] = useState(() => initialPost(translationOnly ? "" : i18n.resolvedLanguage));
  const [submitted, setSubmitted] = useState(false);
  const create = useCreatePost();
  const translate = useCreatePostTranslation();
  const { mutate, isPending, error } = translationOnly ? translate : create;
  const errors = submitted ? postErrors(draft, translationOnly) : {};
  const change = (key, value) => setDraft(prev => ({ ...prev, [key]: value }));
  const fields = { draft, change, errors, owner: selected ?? profile };

  function submit(event) {
    event.preventDefault();
    if (isPending) return;
    const form = event.currentTarget;
    setSubmitted(true);
    const [first] = Object.keys(postErrors(draft, translationOnly));
    if (first) {
      const field = form.querySelector(`[data-field="${first}"]`);
      field?.scrollIntoView({ block: "center" });
      const control = field?.querySelector("[contenteditable]") ?? field?.querySelector("input:not(.hidden), button:not([disabled])");
      control?.focus({ preventScroll: true });
      return;
    }
    const payload = translationOnly ? { postId, translationData: translationData(draft) } : postFormData(draft, delegated ? selected.id : undefined);
    mutate(payload, {
      onSuccess: () => {
        toast.success(t(translationOnly ? "create_post.translation_success" : "create_post.success_message"));
        navigate(delegated ? "/staff?tab=posts&status=pending" : dashboard, { replace: true });
      },
    });
  }

  const footer = (
    <>
      {error && <p role="alert" className="mt-6 text-sm text-destructive">{error.response?.data?.message ||
        t(translationOnly ? "create_post.translation_failed" : "create_post.error_message")}</p>}
      <div className="mt-6 flex flex-col justify-between gap-4 border-t border-border pt-6 sm:flex-row sm:items-center">
        <div className="text-sm text-muted-foreground">
          {delegated && <p className="font-semibold wrap-anywhere text-highlight">{t("staff.postingAs", { username: selected.username })}</p>}
          {!postId ? t(delegated ? "staff.review" : "compose.review") : !moderator && t("staff.resubmit")}
        </div>
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? <Spinner aria-label={t("browser.loading")} /> : <Send />}
          {t(translationOnly ? "dashboard.add_new_translation" : "compose.submit")}
        </Button>
      </div>
    </>
  );
  return (
    <PostLayout {...{ dashboard, title, postId, fields, isPending, submit, translationOnly, footer }}>
      {moderator && !translationOnly && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4">
          <DesignerIdentity profile={fields.owner} />
          <div className="ml-auto flex flex-wrap gap-2">
            {delegated && <Button type="button" size="sm" variant="ghost" onClick={() => setSelected(null)}>
              {t("profile.reset")}
            </Button>}
            <Dialog open={picker} onOpenChange={setPicker}>
              <DialogTrigger asChild>
                <Button type="button" size="sm" variant="outline"><UserRoundPen />{t("staff.postAs")}</Button>
              </DialogTrigger>
              <DialogContent aria-describedby={undefined} className="grid-cols-1">
                <DialogTitle>{t("staff.postAs")}</DialogTitle>
                <DesignerSearch select={person => { setSelected(person); setPicker(false); }} />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      )}
      <TranslationFields {...fields} setDraft={setDraft} pending={isPending} />
    </PostLayout>
  );
}
