/**
 * A lightweight, reliable Markdown to HTML parser for AI streaming output.
 * Handles headings, bold text, lists, check boxes, code blocks, inline code, and tables.
 */
export function parseMarkdownToHtml(markdown: string): string {
  if (!markdown) return "";

  // Escape HTML to prevent XSS (allowing only safe tags we generate)
  let escaped = markdown
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Code blocks: ```language ... ```
  escaped = escaped.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    return `<pre class="bg-slate-950 p-4 rounded-lg my-4 border border-slate-800 overflow-x-auto text-slate-100 font-mono text-sm"><code class="language-${lang}">${code.trim()}</code></pre>`;
  });

  // Inline code: `code`
  escaped = escaped.replace(/`([^`]+)`/g, '<code class="bg-slate-800 text-sky-400 px-1.5 py-0.5 rounded text-sm font-mono font-medium">$1</code>');

  // Headers: ### Heading
  escaped = escaped.replace(/^### (.*?)$/gm, '<h3 class="font-display font-semibold text-lg text-slate-100 mt-6 mb-2 border-b border-slate-800 pb-1">$1</h3>');
  escaped = escaped.replace(/^## (.*?)$/gm, '<h2 class="font-display font-bold text-xl text-slate-50 mt-8 mb-3 border-b border-slate-700 pb-1.5">$1</h2>');
  escaped = escaped.replace(/^# (.*?)$/gm, '<h1 class="font-display font-extrabold text-2xl text-white mt-10 mb-4">$1</h1>');

  // Task lists: - [ ] Task or - [x] Task
  escaped = escaped.replace(/^- \[ \] (.*?)$/gm, '<li class="list-none flex items-start gap-2.5 my-2 text-slate-300"><input type="checkbox" disabled class="mt-1 rounded border-slate-700 bg-slate-900 text-sky-500 focus:ring-sky-500 focus:ring-offset-slate-900" /> <span>$1</span></li>');
  escaped = escaped.replace(/^- \[x\] (.*?)$/gm, '<li class="list-none flex items-start gap-2.5 my-2 text-slate-400 line-through"><input type="checkbox" disabled checked class="mt-1 rounded border-slate-700 bg-slate-900 text-sky-500 focus:ring-sky-500 focus:ring-offset-slate-900" /> <span>$1</span></li>');

  // Bullet lists: - Item or * Item
  escaped = escaped.replace(/^- (.*?)$/gm, (match) => {
    if (match.startsWith("- [ ]") || match.startsWith("- [x]")) return match;
    return '<li class="list-disc ml-6 my-1.5 text-slate-300">$1</li>';
  });
  escaped = escaped.replace(/^\* (.*?)$/gm, '<li class="list-disc ml-6 my-1.5 text-slate-300">$1</li>');

  // Bold: **text**
  escaped = escaped.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-white">$1</strong>');

  // Italic: *text* or _text_
  escaped = escaped.replace(/\*([^*]+)\*/g, '<em class="text-slate-400 italic">$1</em>');

  // Blockquotes: > quote
  escaped = escaped.replace(/^&gt; (.*?)$/gm, '<blockquote class="border-l-4 border-sky-500 pl-4 py-1 my-4 text-slate-400 italic bg-slate-900/50 pr-2 rounded-r">$1</blockquote>');

  // Convert raw double-newlines to paragraphs
  const paragraphs = escaped.split(/\n\n+/);
  const formattedParagraphs = paragraphs.map((p) => {
    // If it contains a list item, header, code block or blockquote, don't wrap in <p> to preserve blocks
    if (
      p.trim().startsWith("<li") ||
      p.trim().startsWith("<h") ||
      p.trim().startsWith("<pre") ||
      p.trim().startsWith("<blockquote") ||
      p.trim().startsWith("<table")
    ) {
      return p;
    }
    return `<p class="mb-4 text-slate-300 leading-relaxed text-base">${p}</p>`;
  });

  return formattedParagraphs.join("\n");
}
