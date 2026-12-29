import { useRef, useState } from "react";
import { Send } from "lucide-react";
import FilePondPluginImagePreview from "filepond-plugin-image-preview";
import { FilePond, FileStatus, registerPlugin } from "react-filepond";
import { useTranslation } from "react-i18next";
import { useMetaStore } from "../stores/metaStore";
import { cn } from "@/lib/utils";
import { QuestionFields } from "./forums/QuestionFields";
import { UnsavedChanges } from "./UnsavedChanges";
import { Field } from "./compose/Fields";
import ForumEditor from "./ForumEditor";
import { Button } from "./ui/button";
import { ChoiceMenu } from "./ui/choice-menu";
import { Input } from "./ui/input";
import { Spinner } from "./ui/spinner";
import "./forum-pond.css";

registerPlugin(FilePondPluginImagePreview);

const modifiedSetups = ["Paper", "Spigot", "Purpur", "Folia", "Bukkit", "Fabric", "Forge", "NeoForge", "Quilt", "Other modified"];

const formats = {
  "image/jpeg": /\.jpe?g$/i, "image/png": /\.png$/i, "image/webp": /\.webp$/i,
  "image/gif": /\.gif$/i, "video/mp4": /\.mp4$/i, "video/webm": /\.webm$/i
};

const fileProblem = file => {
  if (!file || !Object.hasOwn(formats, file.type) || !formats[file.type].test(file.name)) return "compose.invalidFile";
  if (!file.size || file.size > 20 * 1024 * 1024) return "thread.attachmentHint";
  if (file.name.length > 200 || /[\p{Cc}/\\\u202a-\u202e\u2066-\u2069]/u.test(file.name)) return "compose.invalidFile";
  return "";
};

// Shared form for new questions, new replies, and text edits.
// question enables the title; editing keeps existing attachments and hides new uploads.
// The parent chooses the API endpoint through onSubmit and changes the key to reset the form.
const ForumComposer = ({ onSubmit, labels = [], initial = {}, question = false, editing = false, onCancel }) => {
  // initial is read when the form mounts. Local state keeps typing separate from saved API data.
  // The metadata store already groups individual releases under their major version.
  const creating = question && !editing;
  const { versions } = useMetaStore();
  const [versionId, setVersionId] = useState(initial.version_id ?? "");
  const [setup, setSetup] = useState(initial.game_setup || "");
  const versionAvailable = versions.some(group => group.versions.some(version => version.id === versionId));
  const [title, setTitle] = useState(initial.title || "");
  const [body, setBody] = useState({ html: initial.body_html || "", json: initial.body_json });
  const [selectedLabels, setSelectedLabels] = useState(initial.labels?.map(label => label.id) || []);
  const pond = useRef(null);
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState({});
  const [fileCount, setFileCount] = useState(0);
  const [fileError, setFileError] = useState("");
  const dirty = !!(title || body.empty === false || setup || versionId || selectedLabels.length || fileCount);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setError("");
    setFileError("");
    const problemAt = (field, key) => {
      if (!creating) return setError(t(key));
      setInvalid({ [field]: key });
      const control = event.currentTarget.querySelector(field === "title" ? "#question-title" : "[role=textbox]");
      control?.scrollIntoView({ block: "center" });
      control?.focus({ preventScroll: true });
    };
    // Tiptap can produce empty HTML such as <p></p>, so check its text content.
    // Blob measures bytes rather than characters, matching the server/database size limit.
    // These checks give quick feedback; the server still validates and sanitizes the message.
    const text = new DOMParser().parseFromString(body.html, "text/html").body.textContent.trim();
    if (question && (title.trim().length < 3 || title.trim().length > 160 || /\p{Cc}/u.test(title))) {
      return problemAt("title", "thread.titleLength");
    }
    if (!text.replace(/[\s\u200b-\u200d\ufeff]/g, "")) { return problemAt("message", "thread.required"); }
    if (new Blob([body.html]).size > 32768) { return problemAt("message", "thread.tooLong"); }
    // The server recreates the editable JSON from sanitized HTML. Check the editor's
    // copy locally to warn about excessive formatting before sending attachments.
    if (new Blob([JSON.stringify(body.json)]).size > 65536) { return problemAt("message", "thread.tooLong"); }
    setInvalid({});
    // Read FilePond at submit time. Its current order includes every drag-and-drop reorder.
    const items = pond.current?.getFiles() || [];
    if (items.length > 5 || items.some(item => item.status !== FileStatus.IDLE)) {
      setError(t("thread.wait")); return;
    }
    const files = items.map(item => item.file);
    const problem = files.map(fileProblem).find(Boolean);
    if (problem) { setError(t(problem)); return; }
    if (selectedLabels.length > 5 || (!editing && selectedLabels.some(id => !labels.some(label => label.id === id)))) {
      setError(t("thread.pickLabels")); return;
    }
    if (question && versionId !== "" && !versionAvailable && versionId !== initial.version_id) {
      setError(t("thread.versionError")); return;
    }
    if (question && setup && setup !== "Vanilla" && !modifiedSetups.includes(setup)) {
      setError(t("thread.setupError")); return;
    }
    setBusy(true);
    try {
      // FormData lets text fields and binary files travel in one multipart request.
      // Arrays need JSON encoding; each file is appended under the same attachments field.
      const data = new FormData();
      if (question) {
        data.append("title", title.trim());
        if (versionId !== "") data.append("version_id", versionId);
        if (setup) data.append("game_setup", setup);
      }
      data.append("body_html", body.html);
      if (question) data.append("labels", JSON.stringify(selectedLabels));
      files.forEach(file => data.append("attachments", file));
      // Creation handlers use the multipart argument; edit handlers use the plain object.
      // Await the parent so busy/error state covers the entire save operation.
      await onSubmit(data, {
        title: title.trim(), body_html: body.html,
        version_id: versionId || null, game_setup: setup || null
      });
    } catch (err) {
      setError(err.response?.data?.message || err.message || t("browser.saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  const empty = { value: "", label: t("thread.unspecified") };
  const titleField = question && (
    <Field name="question-title" label={t("gen.title")} required={creating} error={invalid.title}
      counter={creating && title.length + "/160"}>
      <Input id="question-title" value={title} minLength={3} maxLength={160} required
        onChange={event => {
          setTitle(event.target.value);
          if (invalid.title) setInvalid({});
        }}
        aria-invalid={!!invalid.title} placeholder={t("thread.titleHint")} className="h-10" />
    </Field>
  );
  const settings = question && (
    <div className={cn("grid gap-4 text-sm font-medium", !creating && "sm:grid-cols-2")}>
      <div className="min-w-0 space-y-2">
        <p>{t("thread.version")}</p>
        <ChoiceMenu label={t("thread.version")} className="h-10 w-full justify-between font-normal" align="start"
          value={String(versionId)} onChange={id => setVersionId(id ? Number(id) : "")}
          options={[empty, ...(!versionAvailable && versionId !== "" ? [{ value: String(versionId), label: initial.version_name }] : []),
            ...versions.flatMap(group => group.versions.map(v => ({ value: String(v.id), label: v.name, group: group.name })))]} />
      </div>
      <div className="min-w-0 space-y-2">
        <p>{t("thread.setup")}</p>
        <ChoiceMenu label={t("thread.setup")} className="h-10 w-full justify-between font-normal" align="start"
          value={setup} onChange={setSetup}
          options={[empty, ...["Vanilla", ...modifiedSetups].map(value => ({ value, label: value }))]} />
      </div>
    </div>
  );
  const message = (
    <ForumEditor value={initial.body_json || initial.body_html || ""} disabled={busy}
      creating={creating} empty={body.empty ?? true} error={invalid.message}
      onChange={next => {
        setBody(next);
        if (invalid.message) setInvalid({});
      }} />
  );
  const media = !editing && (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-sm font-medium">
        {t("thread.media")}
        {creating && <span className="text-xs font-normal text-muted-foreground tabular-nums">{fileCount}/5</span>}
      </div>
      <FilePond ref={pond} name="attachments" className="forum-pond"
        imagePreviewHeight={140} allowMultiple allowReorder maxFiles={5}
        allowPaste={false} instantUpload={false} credits={false} disabled={busy}
        acceptedFileTypes={Object.keys(formats)} labelIdle={t("compose.drop")}
        onupdatefiles={items => setFileCount(items.length)}
        beforeAddFile={item => {
          const message = fileProblem(item.file);
          setFileError(message);
          return !message;
        }}
        onwarning={() => setFileError("compose.tooMany")}
      />
      {fileError && <p role="alert" className="text-sm text-destructive">{t(fileError)}</p>}
      <p className="text-xs leading-relaxed text-muted-foreground">{t("thread.attachmentHint")}</p>
    </div>
  );

  return (
    <form onSubmit={submit} noValidate={creating} aria-busy={busy} className="mc-ui min-w-0 space-y-4 text-foreground">
      {creating && <UnsavedChanges dirty={dirty} pending={busy} hint="forum.discard" />}
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        {creating ? <QuestionFields title={titleField} message={message} settings={settings} media={media}
          labels={labels} selected={selectedLabels} onSelect={setSelectedLabels} busy={busy} />
          : <>{titleField}{settings}{message}{media}</>}
      </fieldset>
      {error && <p className="text-sm wrap-anywhere text-destructive" role="alert">{error}</p>}
      <div className={cn("flex flex-wrap items-center justify-end gap-2", creating && "pt-2")}>
        {onCancel && <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>{t("browser.cancel")}</Button>}
        <Button type="submit" disabled={busy} className="h-10">
          {busy ? <Spinner aria-label={t("browser.loading")} /> : !editing && <Send />}
          {t(editing ? "profile.save_changes" : question ? "thread.postQuestion" : "thread.submit")}
        </Button>
      </div>
    </form>
  );
};

export default ForumComposer;
