/**
 * App version shown in Settings → About, and release notes shown in Settings → Versions.
 * Bump the minor number with every deployment (every push to main): 1.3 → 1.4 → …
 * and add a RELEASES entry at the top: only meaningful changes (at most 4 points, fewer is
 * fine; skip small fixes), newest first, keeping every version. `show` (optional) is a command-palette
 * id for the “Show me” button in the What's new card. See Guidelines.md.
 */
export const APP_VERSION = '4.8'

export const RELEASES = [
  {
    version: '4.8',
    date: '2026-12-23',
    notes: ['A link to Markdown now shows a picture when you share it.'],
  },
  {
    version: '4.7',
    date: '2026-12-23',
    notes: [
      'Markdown has its own logo and app icon, and the browser tab says just “Markdown”.',
      'Exported websites and HTML files carry their own fonts and maths styles, so they look right offline and ask no other server for anything.',
      'The “updated, please reload” message no longer appears when you’re only offline.',
      'On a phone, Settings, Help and full screen are in the More menu at the top. They used to be off the edge of the screen.',
    ],
  },
  {
    version: '4.6',
    date: '2026-12-05',
    notes: [
      'The app is now Promptuary Markdown, at markdown.promptuary.in, part of the Promptuary family of private tools, with the Promptuary logo and app icon.',
      'A calmer look: the Promptuary colours, flat buttons, round icon hovers and quieter backgrounds in Light, Dark and High contrast.',
      'Fonts are bundled with the app, so nothing is loaded from Google Fonts. HTML exports still embed the reading font.',
    ],
  },
  {
    version: '4.5',
    date: '2026-12-02',
    notes: [
      'Clip public web pages into Markdown from Upload options, the empty workspace or the command palette. Review and edit the result, choose a folder and filename, and keep the title, canonical source link and page images.',
    ],
  },
  {
    version: '4.4',
    date: '2026-12-02',
    notes: [
      'AI workflows chain editable outline, draft, revise and review steps; save reusable workflows in workspace settings and sync them with workspace data.',
      'Run summaries, title ideas and metadata suggestions across selected documents, review each result, and save results to searchable Daily Notes with source links.',
      'Ask questions about up to three selected documents, with source references and links, and see on-device model readiness and input limits in AI settings.',
    ],
  },
  {
    version: '4.3',
    date: '2026-12-02',
    notes: [
      'AI prompts can use selected workspace context, including document title, selected text, headings and front matter, with controls for what each prompt receives.',
      'Review AI document edits as a diff, keep or skip individual changes, and preserve the original with an undoable snapshot.',
      'Reuse recent AI prompts and favorites, and run on-device AI actions on selected text while leaving surrounding Markdown intact.',
    ],
  },
  {
    version: '4.2',
    date: '2026-12-02',
    notes: [
      'Added an AI prompt library in Settings → AI prompts. Edit the built-in writing, editing, summary and review prompts, or create reusable prompts for each action.',
      'Prompts are stored with workspace data and included in backups; they sync when workspace-data sync is enabled. Choose them when writing, editing, summarizing or reviewing.',
    ],
  },
  {
    version: '4.1',
    date: '2026-12-02',
    notes: [
      'Watch a Markdown file from the Files tray; changes from other apps appear automatically every 5 seconds.',
      'Refresh a linked file on demand from the editor toolbar or command palette, with conflict handling when both versions changed.',
      'Linked files stay protected in View Files and require confirmation before editing; remove a link from the workspace while keeping the original file on disk.',
    ],
  },
  {
    version: '4.0',
    date: '2026-11-28',
    notes: [
      'Create general purpose Markdown documents with AI, or revise the open document in place with a saved original version.',
      'Set length, tone, audience, and document type for AI writing; choose a folder and filename for new documents.',
      'Customize AI summaries with dropdowns for style, length, focus, and format, plus an optional prompt.',
    ],
  },
  {
    version: '3.9',
    date: '2026-11-28',
    notes: [
      'Project dashboards collect documents, tasks, deadlines, links and document health checks in one place.',
      'Workspace sync now carries projects, Daily Notes, comments, highlights, templates, bookmarks and folder structure, with a setting to opt out.',
      'Improved dashboard layouts, Workspace settings alignment, and narrow-screen toolbar scrolling and tooltips.',
    ],
  },
  {
    version: '3.8',
    date: '2026-11-28',
    notes: [
      'Added Daily Notes for quick thoughts and tasks, with search, date navigation, and the option to keep notes central or add them to a document.',
      'Added comments and review tools for selected text, including colored highlights, filtering, resolving, and deletion.',
      'Workspace and Storage settings explain how to use device-linked drive folders for local sync.',
      'View modes now have smoother transitions, a more balanced selector, and drag-to-switch support.',
    ],
  },
  {
    version: '3.7',
    date: '2026-11-28',
    notes: [
      'Smart split uses headings when present and groups heading-free documents at complete Markdown block boundaries, keeping lists, tables, code blocks and speaker notes intact.',
      'Choose Smart split, headings, content blocks, word count or one slide in the presentation toolbar or Settings → Presentation.',
    ],
  },
  {
    version: '3.6',
    date: '2026-11-27',
    notes: [
      'Added a workspace agenda for document due dates and in-app reminders alongside task due dates.',
      'Custom templates now support editable front matter, starter content, and a default folder.',
      'Added workspace link checks for broken links, missing image attachments, and orphaned documents.',
      'Recovery settings now control snapshots and show recoverable versions and changes not saved to disk.',
    ],
  },
  {
    version: '3.5',
    date: '2026-11-27',
    notes: [
      'File and Library reordering now updates more smoothly while dragging.',
      'Closed-file controls moved into the Files header options menu, with larger icons and labels.',
      'Pet settings show advanced controls inline, and every coat has a matching colored cat icon.',
    ],
  },
  {
    version: '3.4',
    date: '2026-11-27',
    notes: [
      'Fixed drag-and-drop reordering in the Files panel and Library, including card and table layouts.',
      'View options now use the shared icon dropdowns for themes and fonts, with the display icon in the header.',
      'Pet settings now scroll with a trackpad and use the same readable spacing as other settings; closed-file actions are icon buttons below the list.',
      'Fixed font loading and several workspace, file-order and Library edge cases.',
    ],
  },
  {
    version: '3.3',
    date: '2026-11-27',
    notes: [
      'Delete all closed files now asks for confirmation with the count and file names, and you can hide or show closed files in the Files panel.',
      'Library now supports Folder view (default when folders exist) and Files view, with folder navigation.',
      'Drag and drop to reorder files and folders in both the Files panel and Library, synced across both.',
      'Fixed wide table overflow in split, preview, and mobile view modes.',
    ],
  },
  {
    version: '3.2',
    date: '2026-11-27',
    notes: [
      'Added 6 more reading fonts and changed Reading font to a dropdown in View options and Aa settings.',
      'Updated the View options icon and header action order.',
      'Matched the New File button in the tab bar to the circular icon style and removed the bottom hint from the Files panel.',
    ],
  },
  {
    version: '3.1',
    date: '2026-11-27',
    notes: [
      'Folder sync now includes closed files, removes deleted files, and syncs on every save (⌘/Ctrl+S).',
      'Workspace sync status icon in the header now shows when no folder is connected (with an option to disable it).',
      'Pet settings moved into Settings → Pet, and Theme moved into View options.',
    ],
  },
  {
    version: '3.0',
    show: 'table-editor',
    date: '2026-11-27',
    notes: [
      'A much better table editor: column and row menus, duplicate, clear and delete rows or columns, swap rows and columns, and delete the whole table.',
      'Bold, italic, code and links inside table cells, a size stepper, undo / redo, and ⌘/Ctrl+Enter to save.',
      'Hover labels in the table editor no longer get cut off.',
    ],
  },
  {
    version: '2.9',
    show: 'tour',
    date: '2026-11-27',
    notes: [
      'A one-minute tour for new users, from the welcome card, the start screen, Help or the command palette.',
      'After each update, a “What’s new” card shows what changed, with “Show me” buttons.',
      'A few one-time tips point out features you haven’t found yet (turn them off in Settings → Features).',
    ],
  },
  {
    version: '2.8',
    show: 'doc-style',
    date: '2026-11-27',
    notes: [
      'Document styles: Classic, Modern, Academic, Notebook and Minimal (Aa → Document style), used the same way in the preview, PDF, Word, HTML, slides and websites.',
      'PDF and Word downloads can add a cover page and a page header.',
      'Settings → Versions now lists every version, and Help covers every feature.',
    ],
  },
  {
    version: '2.7',
    show: 'images',
    date: '2026-11-27',
    notes: [
      'Images as attachments: pasted images no longer bloat documents; they are kept separately and documents hold a short reference.',
      'Images panel: see every image and where it is used; describe, rename, replace, rotate, compress or delete it, and move embedded images out of older documents.',
      'Exports, backups, published websites and folder sync include your images.',
    ],
  },
  {
    version: '2.6',
    show: 'library',
    date: '2026-11-27',
    notes: [
      'Library: every document as cards or a table, with search, filters by folder, tag and status, saved views, and moving, tagging, exporting or deleting several at once.',
      'Properties: edit front matter (title, tags, status, dates and more) as simple fields.',
    ],
  },
  {
    version: '2.5',
    show: 'preview-edit',
    date: '2026-11-27',
    notes: [
      'Edit in preview: click any paragraph, heading or list item in the preview and change it right there, with a formatting bar and “/” for new blocks.',
      'In the installed app, the title bar now follows your theme.',
    ],
  },
  {
    version: '2.4',
    show: 'ai-review',
    date: '2026-11-27',
    notes: [
      'Review writing (AI): the on-device model points out hard-to-follow sentences, passive voice, wordy phrases, repetition and tone, with rewrites you can apply in one undoable step.',
    ],
  },
  {
    version: '2.3',
    show: 'publish-site',
    date: '2026-11-27',
    notes: [
      'Publish as a website: turn your documents (or one folder) into a small website with a sidebar, search, and links between pages, ready for GitHub Pages, Netlify or any web host.',
      'Download the Promptuary Markdown app from the Download menu or Settings → App, which also shows whether it is installed and its version.',
      'Diagrams draw at the right size when your system asks for reduced motion.',
    ],
  },
  {
    version: '2.2',
    show: 'graph',
    date: '2026-11-27',
    notes: [
      'Graph view: see how your documents link to each other, open them, and find ones without links.',
    ],
  },
  {
    version: '2.1',
    show: 'tasks',
    date: '2026-11-27',
    notes: [
      'Tasks: every task from all your documents in one panel, with due dates, tags and priorities.',
      'Tick tasks straight in the preview.',
    ],
  },
  {
    version: '2.0',
    date: '2026-11-27',
    notes: [
      'Paste from Word, Google Docs, Confluence or the web as clean Markdown; open Word and HTML files.',
      'Wiki links: type [[ to link documents, with “Linked from” in the Contents bar.',
      'Visual table editor: edit tables in a grid — add, move, align and sort rows and columns.',
      'Reorganise documents from the Contents bar: drag sections, promote, demote or move them to another file.',
    ],
  },
  {
    version: '1.9',
    date: '2026-11-26',
    notes: [
      'Download a presentation as a landscape PDF or a PowerPoint file (with speaker notes).',
      'Pin up to 5 files; the file pinned last comes first.',
    ],
  },
  {
    version: '1.8',
    date: '2026-11-26',
    notes: [
      'Sub-folders, up to three levels deep.',
      'Rename files from the Files panel; renaming never changes the file’s folder or extension.',
    ],
  },
  {
    version: '1.7',
    date: '2026-11-26',
    notes: [
      'Copy or export pages for Confluence (storage format XHTML).',
      'Delete whole folders, with a confirmation and Undo.',
      'New “Markdown Guide” template showing every supported Markdown feature.',
    ],
  },
  {
    version: '1.6',
    date: '2026-11-26',
    notes: [
      'Create and rename folders from Promptuary Markdown’s own dialog; new folders start empty.',
    ],
  },
  {
    version: '1.5',
    date: '2026-11-26',
    notes: [
      'Presentation: slide contents panel, laser pointer and pen (fading or permanent ink).',
      'New Settings → Presentation: slide breaks, auto-advance, default text size and theme, pen and laser.',
    ],
  },
  {
    version: '1.3',
    date: '2026-11-26',
    notes: [
      'Present from any heading, or present only your bookmarked sections.',
      'Marble theme, and a default theme setting.',
    ],
  },
]
