import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, Languages, Plus, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";
import { languages } from "@/i18n/resources";
import { useAuthStore } from "@/stores/authStore";
import { useUpdatePost } from "@/hooks/usePosts";
import { editDraft, editErrors, editFormData, postChanges, preferredLanguage } from "@/lib/editPost";
import { Button } from "./ui/button";
import { Spinner } from "./ui/spinner";
import { UnsavedChanges } from "./UnsavedChanges";
import { Panel, TranslationFields } from "./compose/Fields";
import PostLayout from "./compose/PostLayout";

function LanguagesBar({ id, dashboard, translations, edits = [], active, select, invalid }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("gen.translations")}>
        {!active && <span className="text-sm text-muted-foreground">{t("gen.no_translations")}</span>}
        {Object.keys(translations).map(lang => (
          <Button key={lang} type="button" size="sm" variant="ghost"
            aria-pressed={active === lang} aria-invalid={!!invalid[lang]}
            className="border border-transparent text-muted-foreground aria-pressed:border-primary/30 aria-pressed:bg-primary/10 aria-pressed:text-highlight"
            onClick={() => select(lang)}>
            {languages[lang] ?? lang}
            {edits.some(item => item.lang === lang) && <span className="size-1.5 rounded-full bg-primary" title={t("compose.unsaved")} />}
          </Button>
        ))}
        <Button asChild size="sm" variant="outline" className="sm:ml-auto">
          <Link to={`/addtranslation/${id}`} state={dashboard.startsWith("/staff") ? { staffSearch: dashboard.slice(6) } : undefined}><Plus />{t("dashboard.add_new_translation")}</Link>
        </Button>
      </div>
      {active && <p className="text-xs leading-relaxed text-muted-foreground">{t("compose.scope")}</p>}
    </div>
  );
}

export default function EditPost({ post, requested, dashboard, files, openGenerator }) {
  const { t, i18n } = useTranslation();
  const moderator = useAuthStore(state => state.profile?.access?.posts);
  const [original, setOriginal] = useState(() => editDraft(post));
  const [shared, setShared] = useState(original.shared);
  const [translations, setTranslations] = useState(original.translations);
  const [active, setActive] = useState(() => preferredLanguage(translations, requested, i18n.resolvedLanguage));
  const [submitted, setSubmitted] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const { mutate, isPending, error, reset } = useUpdatePost(post.id);
  const changes = postChanges(original, shared, translations);
  const dirty = Object.keys(changes).length > 0;
  const invalid = submitted ? editErrors(changes, shared) : { languages: {}, errors: {} };
  const draft = { ...shared, ...translations[active] };
  const conflict = error?.response?.status === 409;

  useEffect(() => {
    if (files) document.querySelector('[data-field="images"]')?.scrollIntoView({ block: "center" });
  }, [files]);

  function updateTranslation(update) {
    setTranslations(prev => ({ ...prev, [active]: update(prev[active]) }));
  }

  function change(key, value) {
    if (Object.hasOwn(shared, key)) setShared(prev => ({ ...prev, [key]: value }));
    else updateTranslation(prev => ({ ...prev, [key]: value }));
  }

  function restore(source) {
    setShared(source.shared);
    setTranslations(source.translations);
    setSubmitted(false);
    setResetKey(key => key + 1);
    reset();
  }

  function submit(event) {
    event.preventDefault();
    if (isPending || !dirty) return;
    setSubmitted(true);
    const { languages, errors } = editErrors(changes, shared);
    const [lang] = Object.keys(languages);
    const [first] = Object.keys(languages[lang] ?? errors);
    if (first) {
      const form = event.currentTarget;
      if (lang) setActive(lang);
      requestAnimationFrame(() => {
        const field = form.querySelector(`[data-field="${first}"]`);
        field?.scrollIntoView({ block: "center" });
        const control = field?.querySelector("[contenteditable]") ?? field?.querySelector("input:not(.hidden), button:not([disabled])");
        control?.focus({ preventScroll: true });
      });
      return;
    }
    mutate(editFormData(original.revision, changes, shared), {
      onSuccess: saved => {
        const next = editDraft(saved);
        setOriginal(next);
        restore(next);
        toast.success(t("edit_post.success_message"));
      },
    });
  }

  const languageTabs = <LanguagesBar dashboard={dashboard} id={post.id} translations={translations} edits={changes.translations}
    active={active} select={setActive} invalid={invalid.languages} />;
  const fields = { draft, change, owner: post.owner, openGenerator, errors: { ...invalid.errors, ...invalid.languages[active] } };
  const footer = (
    <div data-sticky-actions={dirty || undefined} className={`mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-border bg-background py-4 ${dirty ? "sticky bottom-0 z-20" : ""}`}>
      {!moderator && post.approval_status !== 0 && <p className="w-full text-sm text-muted-foreground">{t("staff.resubmit")}</p>}
      {error && <p role="alert" className="w-full text-sm text-destructive">
        {conflict ? t("compose.conflict") : error.response?.data?.message || t("edit_post.error_message")}
      </p>}
      {dirty && <span role="status" className="mr-auto flex items-center gap-2 text-sm text-muted-foreground max-sm:hidden">
        <span className="size-2 rounded-full bg-primary" />{t("compose.unsaved")}
      </span>}
      <Button type="button" variant="ghost" disabled={!dirty || isPending} onClick={() => restore(original)}>
        <RotateCcw />{t("profile.reset")}
      </Button>
      <Button type="submit" disabled={!dirty || isPending || conflict}>
        {isPending ? <Spinner aria-label={t("browser.loading")} /> : <Check />}{t("profile.save_changes")}
      </Button>
    </div>
  );

  return (
    <>
      <UnsavedChanges dirty={dirty} pending={isPending} hint="compose.discardHint" />
      <PostLayout title={t("dashboard.edit_post")} dashboard={dashboard} fields={fields}
        submit={submit} isPending={isPending} footer={footer}>
        {active ? (
          <TranslationFields key={active + resetKey} {...fields} setDraft={updateTranslation}
            pending={isPending} languageTabs={languageTabs} />
        ) : (
          <Panel icon={<Languages />} title={t("gen.translations")}>{languageTabs}</Panel>
        )}
      </PostLayout>
    </>
  );
}
