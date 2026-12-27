import { createElement, useEffect, useRef, useState } from "react";
import { Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold, Italic, Underline, Strikethrough, Heading1, Heading2, Heading3,
  List, ListOrdered, TextQuote, MoveHorizontal, Undo, Redo
} from "lucide-react";

const allowedLink = href => {
  if (!href || href.length > 2048 || /[\s\\]/.test(href)) return false;
  try {
    const url = new URL(href);
    return ["https:", "http:", "mailto:"].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
};

const tools = [
  ["Bold", Bold, "toggleBold", "bold"],
  ["Italic", Italic, "toggleItalic", "italic"],
  ["Underline", Underline, "toggleUnderline", "underline"],
  ["Strikethrough", Strikethrough, "toggleStrike", "strike"],
  ["Heading 1", Heading1, "toggleHeading", "heading", 1],
  ["Heading 2", Heading2, "toggleHeading", "heading", 2],
  ["Heading 3", Heading3, "toggleHeading", "heading", 3],
  ["Bullet list", List, "toggleBulletList", "bulletList"],
  ["Numbered list", ListOrdered, "toggleOrderedList", "orderedList"],
  ["Quote", TextQuote, "toggleBlockquote", "blockquote"],
  ["Horizontal rule", MoveHorizontal, "setHorizontalRule"],
  ["Undo", Undo, "undo"],
  ["Redo", Redo, "redo"]
];

const ForumEditor = ({ value, onChange, disabled }) => {
  const element = useRef(null);
  const editor = useRef(null);
  // Read the initial document once so React renders never reset the cursor.
  const initial = useRef(value);
  const [active, setActive] = useState({});

  useEffect(() => {
    const updateToolbar = ({ editor: current }) => {
      const state = {};
      for (const [name, , , mark, level] of tools) {
        if (mark) state[name] = current.isActive(mark, level ? { level } : {});
      }
      state.undo = current.can().undo();
      state.redo = current.can().redo();
      setActive(state);
    };

    const instance = new Editor({
      element: element.current,
      extensions: [StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: false,
        code: false,
        link: {
          autolink: true, linkOnPaste: true, openOnClick: false, defaultProtocol: "https",
          isAllowedUri: allowedLink
        }
      })],
      content: initial.current,
      editorProps: { attributes: { role: "textbox", "aria-label": "Message", "aria-multiline": "true" } },
      // Send the document on creation too, so a title-only edit upgrades legacy HTML.
      onCreate: event => { onChange({ html: event.editor.getHTML(), json: event.editor.getJSON() }); updateToolbar(event); },
      onUpdate: event => onChange({ html: event.editor.getHTML(), json: event.editor.getJSON() }),
      onTransaction: updateToolbar
    });
    editor.current = instance;
    return () => { instance.destroy(); editor.current = null; };
  }, [onChange]);

  useEffect(() => {
    editor.current?.setEditable(!disabled, false);
  }, [disabled]);

  return (
    <div className="forum-editor rounded-box border border-base-content/20 p-3">
      <div className="flex flex-wrap gap-1 mb-3" role="toolbar" aria-label="Message formatting">
        {tools.map(([name, Icon, command, mark, level]) => (
          <button type="button" key={name} title={name} aria-label={name}
            aria-pressed={mark ? Boolean(active[name]) : undefined}
            className={`btn btn-sm btn-square ${active[name] ? "btn-primary" : "btn-soft"} ${command === "undo" ? "ms-auto" : ""}`}
            disabled={disabled || active[command] === false}
            onMouseDown={event => event.preventDefault()}
            onClick={() => {
              const chain = editor.current.chain().focus();
              if (level) chain.toggleHeading({ level }).run();
              else chain[command]().run();
            }}>
            {createElement(Icon, { size: 17 })}
          </button>
        ))}
      </div>
      <div ref={element} className="prose prose-sm max-w-none wrap-break-word" />
      <p className="mt-3 text-xs opacity-70">Paste a link or select text and paste a URL. YouTube and direct HTTPS MP4/WebM links show a player after posting.</p>
    </div>
  );
};

export default ForumEditor;
