import { useEffect } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading1, Heading2, Heading3, Italic, List, ListOrdered, Minus, Redo, TextQuote, Strikethrough, Underline, Undo } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "../ui/button";

const tools = [
  ["bold", <Bold />, "toggleBold"], ["italic", <Italic />, "toggleItalic"],
  ["underline", <Underline />, "toggleUnderline"], ["strike", <Strikethrough />, "toggleStrike"],
  ["heading", <Heading1 />, "toggleHeading", 1], ["heading", <Heading2 />, "toggleHeading", 2],
  ["heading", <Heading3 />, "toggleHeading", 3], ["bulletList", <List />, "toggleBulletList"],
  ["orderedList", <ListOrdered />, "toggleOrderedList"],
  ["blockquote", <TextQuote />, "toggleBlockquote"], ["horizontalRule", <Minus />, "setHorizontalRule"],
  ["undo", <Undo />, "undo"], ["redo", <Redo />, "redo"],
];

export function EditorToolbar({ editor, quotes = false }) {
  const { t } = useTranslation();
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      active: tools.map(([name, , , level]) => editor.isActive(name, level ? { level } : {})),
      undo: editor.can().undo(), redo: editor.can().redo(),
    }),
  });
  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-border p-1.5 text-muted-foreground">
      {tools.map(([name, icon, command, level], i) => {
        if (name === "blockquote" && !quotes) return null;
        const label = t(name === "blockquote" ? "thread.quote" : "compose." + name, { level });
        return (
          <Button key={command + (level ?? "")} type="button" size="icon-sm" variant="ghost"
            aria-label={label} title={label} aria-pressed={state.active[i]} disabled={state[name] === false}
            className="rounded-md aria-pressed:bg-primary/15 aria-pressed:text-highlight"
            onMouseDown={event => event.preventDefault()}
            onClick={() => editor.chain().focus()[command](level ? { level } : undefined).run()}>
            {icon}
          </Button>
        );
      })}
    </div>
  );
}

export function RichTextEditor({ value, onChange, disabled, invalid }) {
  const { t } = useTranslation();
  const editor = useEditor({
    extensions: [StarterKit],
    content: value || "",
    onUpdate: ({ editor }) => onChange(prev => ({
      ...prev, description_html: editor.getHTML(), description_json: editor.getJSON(),
    })),
  });

  useEffect(() => {
    if (editor && value && JSON.stringify(editor.getJSON()) !== JSON.stringify(value)) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);
  useEffect(() => {
    if (!editor) return;
    editor.setOptions({
      editable: !disabled,
      editorProps: {
        attributes: {
          id: "description", role: "textbox", "aria-label": t("gen.description"),
          "aria-invalid": String(!!invalid), "aria-multiline": "true",
        },
      },
    });
  }, [editor, disabled, invalid, t]);
  if (!editor) return null;
  return (
    <div className="mc-ui compose-editor overflow-hidden rounded-lg border border-input bg-background/50 text-foreground focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30 aria-invalid:border-destructive"
      aria-invalid={!!invalid}>
      <EditorToolbar editor={editor} />
      <div className="relative">
        {editor.isEmpty && <span aria-hidden className="pointer-events-none absolute top-3 left-3 text-sm text-muted-foreground">{t("compose.descriptionHint")}</span>}
        <EditorContent editor={editor} className="prose prose-sm max-w-none wrap-anywhere dark:prose-invert" />
      </div>
    </div>
  );
}
