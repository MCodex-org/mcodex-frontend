import { useState } from "react";
import { Send } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/authStore";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { initialPost, postErrors, postFormData, translationData } from "@/lib/createPost";
import { useCreatePost, useCreatePostTranslation } from "@/hooks/usePosts";
import { Button } from "./ui/button";
import { Spinner } from "./ui/spinner";
import { TranslationFields } from "./compose/Fields";
import PostLayout from "./compose/PostLayout";

export default function CreatePost({ postId }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const translationOnly = !!postId;
  const { state } = useLocation();
  const moderator = useAuthStore(store => store.profile?.access?.posts);
  const dashboard = translationOnly && state?.staffSearch !== undefined ? "/staff" + state.staffSearch : "/dashboard";
  const title = t(translationOnly ? "dashboard.add_new_translation" : "compose.create");
  const [draft, setDraft] = useState(() => initialPost(translationOnly ? "" : i18n.resolvedLanguage));
  const [submitted, setSubmitted] = useState(false);
  const create = useCreatePost();
  const translate = useCreatePostTranslation();
  const { mutate, isPending, error } = translationOnly ? translate : create;
  const errors = submitted ? postErrors(draft, translationOnly) : {};
  const change = (key, value) => setDraft(prev => ({ ...prev, [key]: value }));
  const fields = { draft, change, errors, canGenerate: !translationOnly };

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
    const payload = translationOnly ? { postId, translationData: translationData(draft) } : postFormData(draft);
    mutate(payload, {
      onSuccess: () => {
        toast.success(t(translationOnly ? "create_post.translation_success" : "create_post.success_message"));
        navigate(dashboard, { replace: true });
      },
    });
  }

  const footer = (
    <>
      {error && <p role="alert" className="mt-6 text-sm text-destructive">{error.response?.data?.message ||
        t(translationOnly ? "create_post.translation_failed" : "create_post.error_message")}</p>}
      <div className="mt-6 flex flex-col justify-between gap-4 border-t border-border pt-6 sm:flex-row sm:items-center">
        <p className="text-sm text-muted-foreground">{!postId ? t("compose.review") : !moderator && t("staff.resubmit")}</p>
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? <Spinner aria-label={t("browser.loading")} /> : <Send />}
          {t(translationOnly ? "dashboard.add_new_translation" : "compose.submit")}
        </Button>
      </div>
    </>
  );
  return (
    <PostLayout {...{ dashboard, title, postId, fields, isPending, submit, translationOnly, footer }}>
      <TranslationFields {...fields} setDraft={setDraft} pending={isPending} />
    </PostLayout>
  );
}
