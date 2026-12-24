// What a SentenceZ note can hold. One list, used by the page and by the file import, so an imported file can only become
// what the page itself could have made (outside pictures, scripts and unsafe links are dropped by these, not by the import).
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
// Checklists ship inside the list package StarterKit already pulls in (not a direct dependency: the lockfile resolves it through StarterKit).
import { TaskItem, TaskList } from "@tiptap/extension-list";
import Highlight from "@tiptap/extension-highlight";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { NoteImage } from "./noteImageExt.js";
import { NoteStyle } from "./noteFormatExt.js";
import { allowedUri } from "./noteInsert.js";

export const noteExtensions = () => [
  StarterKit.configure({ link: { openOnClick: false, autolink: true, isAllowedUri: (url) => allowedUri(url), HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" } } }),
  Highlight, Table.configure({ resizable: false }), TableRow, TableHeader, TableCell,
  NoteImage.configure({ inline: false, allowBase64: false }), NoteStyle, TaskList, TaskItem.configure({ nested: true }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
];
