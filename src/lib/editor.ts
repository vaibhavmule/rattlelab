import { HighlightStyle, StreamLanguage, syntaxHighlighting } from "@codemirror/language";
import { rust } from "@codemirror/lang-rust";
import { EditorView } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";

type State = { inBlock: boolean };

const anttKeywords = new Set([
  "from",
  "use",
  "as",
  "pub",
  "abbrev",
  "data",
  "where",
  "mod",
  "record",
  "unfolding",
  "instance",
  "let",
  "in",
  "elim",
  "if",
  "then",
  "else",
  "with",
  "Type",
  "impossible",
  "absurd",
]);

const anttLanguage = StreamLanguage.define<State>({
  startState: () => ({ inBlock: false }),
  token(stream, state) {
    if (state.inBlock) {
      if (stream.skipTo("*/")) {
        stream.match("*/");
        state.inBlock = false;
      } else {
        stream.skipToEnd();
      }
      return "comment";
    }
    if (stream.eatSpace()) return null;
    if (stream.match("--")) {
      stream.skipToEnd();
      return "comment";
    }
    if (stream.match("{-")) {
      state.inBlock = true;
      return "comment";
    }
    if (stream.match("{-")) return "comment";
    if (stream.peek() === '"') {
      stream.next();
      let escaped = false;
      while (!stream.eol()) {
        const c = stream.next();
        if (escaped) {
          escaped = false;
        } else if (c === "\\") {
          escaped = true;
        } else if (c === '"') {
          break;
        }
      }
      return "string";
    }
    if (stream.match(/^[0-9][0-9_]*/)) return "number";
    if (stream.match(/^[A-Za-z_][A-Za-z0-9_'-]*/)) {
      const word = stream.current();
      if (anttKeywords.has(word)) return "keyword";
      if (/^[A-Z]/.test(word)) return "typeName";
      if (stream.peek() === ":") return "variableName.definition";
      return "variableName";
    }
    // Unicode mathematical operators and punctuation
    if (stream.match(/^[≡≢→←↔⊎×λ≤≥¬⊥⊤∷++∙·%^/+*-]/)) return "operator";
    stream.next();
    return "punctuation";
  },
});

const highlight = HighlightStyle.define([
  { tag: t.keyword, color: "var(--tok-keyword)", fontWeight: "500" },
  { tag: [t.name, t.deleted, t.character, t.propertyName, t.macroName], color: "var(--ink)" },
  { tag: [t.function(t.variableName), t.labelName], color: "var(--tok-fn)" },
  { tag: [t.color, t.constant(t.name), t.standard(t.name)], color: "var(--tok-number)" },
  { tag: [t.definition(t.name), t.separator], color: "var(--ink)" },
  { tag: [t.typeName, t.className, t.changed, t.annotation, t.modifier, t.self, t.namespace], color: "var(--tok-type)" },
  { tag: [t.operator, t.operatorKeyword, t.url, t.escape, t.regexp, t.link, t.special(t.string)], color: "var(--tok-op)" },
  { tag: [t.meta, t.comment], color: "var(--tok-comment)", fontStyle: "italic" },
  { tag: t.strong, fontWeight: "bold" },
  { tag: t.emphasis, fontStyle: "italic" },
  { tag: t.strikethrough, textDecoration: "line-through" },
  { tag: t.link, color: "var(--tok-string)", textDecoration: "underline" },
  { tag: t.heading, fontWeight: "bold" },
  { tag: [t.atom, t.bool, t.special(t.variableName)], color: "var(--tok-number)" },
  { tag: [t.processingInstruction, t.string, t.inserted], color: "var(--tok-string)" },
  { tag: t.invalid, color: "var(--red)" },
]);

export const editorTheme = EditorView.theme({
  "&": {
    backgroundColor: "transparent",
    color: "var(--ink)",
    height: "100%",
  },
  ".cm-content": {
    caretColor: "var(--accent)",
  },
  "&.cm-focused .cm-cursor": {
    borderLeftColor: "var(--accent)",
  },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": {
    backgroundColor: "color-mix(in srgb, var(--accent) 20%, transparent)",
  },
  ".cm-activeLine": {
    backgroundColor: "color-mix(in srgb, var(--ink) 3%, transparent)",
  },
  ".cm-gutters": {
    backgroundColor: "transparent",
    color: "var(--faint)",
    border: "none",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "transparent",
    color: "var(--ink-2)",
  },
  ".cm-scroller": {
    fontFamily: "var(--font-mono)",
  },
});

export function languageFor(kind: "rt" | "spec" | "proof") {
  return kind === "rt" ? [rust()] : [anttLanguage];
}

export function editorExtensions(kind: "rt" | "spec" | "proof") {
  return [languageFor(kind), syntaxHighlighting(highlight), editorTheme, EditorView.lineWrapping];
}
