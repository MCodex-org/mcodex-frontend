import { useTranslation } from "react-i18next";
import { FileText, Languages } from "lucide-react";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { ChoiceMenu } from "../ui/choice-menu";
import { RichTextEditor } from "./Editor";

const languages = [
  { value: "en", label: "English" }, { value: "zh", label: "简体中文" },
  { value: "tr", label: "Türkçe" }, { value: "lt", label: "Lietuvių" },
];

export function Panel({ children, title, icon, action, required }) {
  return (
    <section className="min-w-0 space-y-5 rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight [&_svg]:size-5 [&_svg]:text-highlight">
          {icon}<span>{title}{required && <span className="text-highlight"> *</span>}</span>
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Field({ name, label, required, error, children, counter }) {
  const { t } = useTranslation();
  return (
    <div data-field={name} className="min-w-0 scroll-mt-24 space-y-2">
      {label && (
        <div className="flex items-center justify-between gap-2 text-sm font-medium">
          <label htmlFor={name}>{label}{required && <span className="text-highlight"> *</span>}</label>
          {counter && <span className="text-xs font-normal text-muted-foreground tabular-nums">{counter}</span>}
        </div>
      )}
      {children}
      {error && <p role="alert" className="text-sm text-destructive">{t(error)}</p>}
    </div>
  );
}

export function TranslationFields({ draft, setDraft, change, errors, pending, languageTabs }) {
  const { t } = useTranslation();
  return (
    <Panel title={t("browser.details")} icon={<FileText />} action={
      !languageTabs && <Field name="lang" error={errors.lang}>
        <ChoiceMenu label={t("create_post.select_language")} options={languages} icon={<Languages />}
          placeholder={t("create_post.select_language")} value={draft.lang} onChange={value => change("lang", value)} />
      </Field>
    }>
      {languageTabs}
      <Field name="title" label={t("gen.title")} required error={errors.title} counter={draft.title.length + "/64"}>
        <Input id="title" required maxLength={64} placeholder={t("compose.titleHint")} value={draft.title}
          aria-invalid={!!errors.title} onChange={e => change("title", e.target.value)} className="h-11 rounded-lg" />
      </Field>
      <Field name="description" label={t("gen.description")} required error={errors.description}>
        <RichTextEditor value={draft.description_json} onChange={setDraft} disabled={pending} invalid={errors.description} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        {["output", "credits"].map(key => (
          <Field key={key} name={key} label={t("gen." + key)} counter={draft[key].length + "/512"}>
            <Textarea id={key} maxLength={512} value={draft[key]} onChange={e => change(key, e.target.value)}
              placeholder={t("compose." + key + "Hint")} />
          </Field>
        ))}
      </div>
    </Panel>
  );
}
