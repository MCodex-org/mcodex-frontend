import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useTranslation } from "react-i18next";
import { EditorToolbar } from "./compose/Editor";

const allowedLink = href => {
  if (!href || href.length > 2048 || /[\s\\]/.test(href)) return false;
  try {
    const url = new URL(href);
    return ["https:", "http:", "mailto:"].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
};

// Match the forum HTML allowlist while sharing the post editor's formatting controls.
const extensions = [StarterKit.configure({
  heading: { levels: [1, 2, 3] },
  codeBlock: false,
  code: false,
  link: { autolink: true, linkOnPaste: true, openOnClick: false, defaultProtocol: "https", isAllowedUri: allowedLink },
})];

export default function ForumEditor({ value, onChange, disabled, creating, empty, error }) {
  const { t } = useTranslation();
  const sync = ({ editor }) => onChange({ html: editor.getHTML(), json: editor.getJSON(), empty: editor.isEmpty });
  const editor = useEditor({
    // The create callback syncs the draft into its parent, so wait for React to mount it.
    immediatelyRender: false,
    extensions, content: value, onCreate: sync, onUpdate: sync,
  });
  useEffect(() => {
    editor?.setOptions({
      editable: !disabled,
      editorProps: { attributes: {
        role: "textbox", "aria-label": t("thread.message"), "aria-multiline": "true",
        "aria-invalid": String(!!error), "aria-required": "true",
      } },
    });
  }, [editor, disabled, error, t]);
  if (!editor) return null;

  return (
    <div className="space-y-2">
      {creating && <p className="text-sm font-medium">{t("thread.message")} <span className="text-highlight">*</span></p>}
      <div aria-invalid={!!error} className="forum-editor overflow-hidden rounded-xl border border-input bg-background/50 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30 aria-invalid:border-destructive">
        <EditorToolbar editor={editor} quotes />
        <div className="relative">
          {creating && empty && <span aria-hidden className="pointer-events-none absolute inset-x-3 top-3 text-sm leading-relaxed text-muted-foreground">{t("forum.messageHint")}</span>}
          <EditorContent editor={editor} className="prose prose-sm max-w-none wrap-anywhere dark:prose-invert" />
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{t(error)}</p>}
      <p className="text-xs leading-relaxed text-muted-foreground">{t("thread.linkHint")}</p>
    </div>
  );
}
