import { useRef, useState } from "react";
import { FilePond, FileStatus } from "react-filepond";
import { useTranslation } from "react-i18next";
import { useMetaStore } from "../stores/metaStore";
import ForumLabelSelector from "./ForumLabelSelector";
import ForumEditor from "./ForumEditor";

const modifiedSetups = ["Paper", "Spigot", "Purpur", "Folia", "Bukkit", "Fabric", "Forge", "NeoForge", "Quilt", "Other modified"];

const formats = {
  "image/jpeg": /\.jpe?g$/i, "image/png": /\.png$/i, "image/webp": /\.webp$/i,
  "image/gif": /\.gif$/i, "video/mp4": /\.mp4$/i, "video/webm": /\.webm$/i
};

const fileProblem = file => {
  if (!file || !Object.hasOwn(formats, file.type) || !formats[file.type].test(file.name)) return "Choose JPEG, PNG, WebP, GIF, MP4 or WebM files.";
  if (!file.size || file.size > 20 * 1024 * 1024) return "Files must be non-empty and at most 20 MB each.";
  if (file.name.length > 200 || /[\p{Cc}/\\\u202a-\u202e\u2066-\u2069]/u.test(file.name)) return "Invalid attachment name.";
  return "";
};

// Shared form for new questions, new replies, and text edits.
// question enables the title; editing keeps existing attachments and hides new uploads.
// The parent chooses the API endpoint through onSubmit and changes the key to reset the form.
const ForumComposer = ({ onSubmit, labels = [], initial = {}, question = false, editing = false, onCancel }) => {
  // initial is read when the form mounts. Local state keeps typing separate from saved API data.
  // The metadata store already groups individual releases under their major version.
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

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    // Tiptap can produce empty HTML such as <p></p>, so check its text content.
    // Blob measures bytes rather than characters, matching the server/database size limit.
    // These checks give quick feedback; the server still validates and sanitizes the message.
    const text = new DOMParser().parseFromString(body.html, "text/html").body.textContent.trim();
    if (question && (title.trim().length < 3 || title.trim().length > 160 || /\p{Cc}/u.test(title))) {
      setError("Title must be between 3 and 160 characters."); return;
    }
    if (!text.replace(/[\s\u200b-\u200d\ufeff]/g, "")) { setError("Please write a message."); return; }
    if (new Blob([body.html]).size > 32768) { setError("Your message is too long (maximum 32 KB)."); return; }
    // The server recreates the editable JSON from sanitized HTML. Check the editor's
    // copy locally to warn about excessive formatting before sending attachments.
    if (new Blob([JSON.stringify(body.json)]).size > 65536) { setError("Too much formatting in this message."); return; }
    // Read FilePond at submit time. Its current order includes every drag-and-drop reorder.
    const items = pond.current?.getFiles() || [];
    if (items.length > 5 || items.some(item => item.status !== FileStatus.IDLE)) {
      setError("Wait for up to five files to finish loading or remove any failed files."); return;
    }
    const files = items.map(item => item.file);
    const problem = files.map(fileProblem).find(Boolean);
    if (problem) { setError(problem); return; }
    if (selectedLabels.length > 5 || (!editing && selectedLabels.some(id => !labels.some(label => label.id === id)))) {
      setError("Select up to five valid labels."); return;
    }
    if (question && versionId !== "" && !versionAvailable && versionId !== initial.version_id) {
      setError("Choose a version from the Minecraft version list."); return;
    }
    if (question && setup && setup !== "Vanilla" && !modifiedSetups.includes(setup)) {
      setError("Choose a valid game setup."); return;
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
      setError(err.response?.data?.message || err.message || "Unable to save your message.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset disabled={busy} className="space-y-4">
        {question && <label className="form-control block">
          <span className="label mb-1">Question title</span>
          <input className="input w-full" value={title} onChange={event => setTitle(event.target.value)} minLength={3} maxLength={160} required placeholder="What do you need help with?" />
        </label>}
        {question && <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label mb-1">Minecraft version (optional)</span>
            <select className="select w-full bg-base-100 text-base-content" value={versionId}
              onChange={event => setVersionId(event.target.value ? Number(event.target.value) : "")}>
              <option value="">Not specified</option>
              {/* Preserve the current selection if the metadata request is still loading. */}
              {versionId !== "" && !versionAvailable && initial.version_name &&
                <option value={versionId}>{initial.version_name}</option>}
              {versions.map(group => group.versions.length > 0 && (
                <optgroup key={group.id} label={group.name}>
                  {group.versions.map(version => <option key={version.id} value={version.id}>{version.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label mb-1">Game setup (optional)</span>
            <select className="select w-full bg-base-100 text-base-content" value={setup}
              onChange={event => setSetup(event.target.value)}>
              <option value="">Not specified</option>
              <option value="Vanilla">Vanilla</option>
              <optgroup label="Modified">
                {modifiedSetups.map(name => <option key={name} value={name}>{name}</option>)}
              </optgroup>
            </select>
          </label>
        </div>}
        {/* Tiptap owns its editable document. onChange copies its HTML into this form state. */}
        <ForumEditor value={initial.body_json || initial.body_html || ""} onChange={setBody} disabled={busy} />
        {question && !editing && <div>
          <p className="label mb-2">Labels (up to five)</p>
          <ForumLabelSelector labels={labels} selected={selectedLabels} onChange={setSelectedLabels} />
        </div>}
        {!editing && <div>
          <p className="mb-2 text-sm font-medium">Images and videos</p>
          <FilePond ref={pond} name="attachments" className="image-pond"
            imagePreviewHeight={200} allowMultiple allowReorder maxFiles={5}
            allowPaste={false} instantUpload={false} credits={false} disabled={busy}
            acceptedFileTypes={Object.keys(formats)} labelIdle={t("create_post.file_input_placeholder")}
            beforeAddFile={item => {
              const message = fileProblem(item.file);
              setError(message);
              return !message;
            }}
            onwarning={() => setError("Attach up to five files.")}
          />
          <p className="text-xs opacity-70">Drag to reorder up to 5 files · 20 MB each · JPEG, PNG, WebP, GIF, MP4 or WebM</p>
        </div>}
      </fieldset>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy && <span className="loading loading-spinner loading-xs" />}{editing ? "Save changes" : question ? "Post question" : "Post reply"}</button>
        {onCancel && <button type="button" className="btn btn-ghost" disabled={busy} onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
};

export default ForumComposer;
