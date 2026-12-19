// A mission's briefing text as HTML: its story lines as paragraphs, and lines that start with "- " as the objective bullets.
const esc = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function briefHtml(t: string): string {
  let out = '', list = false
  for (const raw of t.split('\n')) {
    const ln = raw.trim()
    if (!ln) continue
    if (ln.startsWith('- ')) { if (!list) { out += '<ul>'; list = true } out += `<li>${esc(ln.slice(2))}</li>` }
    else { if (list) { out += '</ul>'; list = false } out += `<p>${esc(ln)}</p>` }
  }
  return list ? out + '</ul>' : out
}
