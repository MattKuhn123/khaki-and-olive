// Writes lab changes into the game's data files, the way a person would by hand: only the
// values that changed are rewritten, and every comment and line around them stays put.
//
// A lab's "Send to game" button sends a patch: { lab, edits: [{ file, path, value, wrap? }] }.
//   file:  a data file, e.g. 'src/data/stats.ts' (only src/data and src/missions are allowed)
//   path:  the exported object first, then keys down to the value, e.g. ['STATS', 'powers', 'arty', 'delay'];
//          numbers index into lists, e.g. ['SOUNDS', 'rifle', 'layers', 0, 'freq']
//   value: the new value (plain JSON). null removes the key (or the list item).
//          A list position one past the end adds the value as a new last item.
//   wrap:  write the value as a call, e.g. 'kit' writes kit({ ... }) for a new soldier's kit
// A key that isn't in the file yet is added at the end of its object.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inflateRawSync } from 'node:zlib'
import ts from 'typescript'
import { PACKED, type Edit } from '../src/ui/lab-send'

export type { Edit }
/** `from`: the git id of each file as the lab had it (left out by labs built before 2026-12-22). */
export interface Patch { lab: string; edits: Edit[]; from?: Record<string, string> }
/** What one edit did, for the pull request's description. */
export interface Change { file: string; path: string; was: string | null; now: string | null }

const FILE_OK = /^src\/(data|missions|packs\/[a-z][a-z0-9]{1,19})\/[\w-]+\.ts$/
const IDENT = /^[A-Za-z_$][\w$]*$/

/** Pull the patch out of an issue body: a packed block (big sends), the ```json block, or failing
 *  that the outermost { ... }. A packed send may also be pasted bare, without its fence. */
export function readPatch(body: string): Patch {
  const text = unpack(body) ?? patchText(body)
  let p: Patch
  try { p = JSON.parse(text) } catch (e) { throw new Error(copied(body) ?? `The changes aren't readable JSON (${(e as Error).message}).`) }
  if (!p || typeof p.lab !== 'string' || !Array.isArray(p.edits)) throw new Error(copied(body) ?? 'The changes need a lab name and a list of edits.')
  for (const e of p.edits) {
    if (typeof e.file !== 'string' || !FILE_OK.test(e.file)) throw new Error(`Labs may only change files in src/data, src/missions or a pack's folder, not ${e.file}.`)
    if (!Array.isArray(e.path) || e.path.length < 2 || !e.path.every(k => typeof k === 'string' || Number.isInteger(k))) throw new Error(`Bad path ${JSON.stringify(e.path)}.`)
    if (!IDENT.test(String(e.path[0]))) throw new Error(`Bad object name ${e.path[0]}.`)
    if (e.wrap !== undefined && !IDENT.test(e.wrap)) throw new Error(`Bad wrap ${e.wrap}.`)
  }
  if (p.from !== undefined && (typeof p.from !== 'object' || !p.from || !Object.values(p.from).every(v => /^[0-9a-f]{8,40}$/.test(String(v))))) throw new Error('Bad file versions.')
  return p
}

function patchText(body: string): string {
  const fenced = /```(?:json)?\s*\n([\s\S]*?)\n```/.exec(body)
  return fenced ? fenced[1] : body.slice(body.indexOf('{'), body.lastIndexOf('}') + 1)
}
/** The JSON inside a packed block, or undefined when the body has none. */
function unpack(body: string): string | undefined {
  const fenced = new RegExp('```' + PACKED + '\\s*\\n([\\s\\S]*?)\\n?```').exec(body)
  // bare paste: a run of only link-safe letters (and line breaks), long enough not to be prose
  const bare = fenced ? undefined : /(?:^|\n)\s*([A-Za-z0-9_-]{60,}(?:\s*\n\s*[A-Za-z0-9_-]+)*)\s*(?:\n|$)/.exec(body)
  const b64 = (fenced ?? bare)?.[1].replace(/\s+/g, '')
  if (!b64) return undefined
  try { return inflateRawSync(Buffer.from(b64, 'base64url')).toString('utf8') }
  catch (_) { if (fenced) throw new Error("The packed changes are damaged (cut short or changed). Go back to the lab and press Send to game again."); return undefined }
}
/** A plain sentence when the body holds a lab's Copy settings text instead of its Send to game changes. */
function copied(body: string): string | undefined {
  if (/changed sections|Briefing folders|Paste it to Claude|^\s*[\w ]+ lab[^\n]*:\s*\n/im.test(body))
    return "This is the lab's Copy settings text, a readable list for a developer, not the Send to game changes. Go back to the lab and press Send to game again (don't press Copy settings in between). More in the README under Troubleshooting."
  return undefined
}

// ---------------- writing values as code ----------------
const quote = (s: string) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'"
const keyText = (k: string) => IDENT.test(k) ? k : quote(k)
/** A JSON value as TypeScript in the files' own style: single quotes, bare keys, one line when it fits. */
export function code(v: unknown, indent = '', room = 100): string {
  if (v === null || typeof v !== 'object') return typeof v === 'string' ? quote(v) : JSON.stringify(v)
  const inner = indent + '  '
  if (Array.isArray(v)) {
    const one = '[' + v.map(x => code(x, inner, Infinity)).join(', ') + ']'
    if (one.length <= room || !v.length) return one
    return '[\n' + v.map(x => inner + code(x, inner, room - 2)).join(',\n') + ',\n' + indent + ']'
  }
  const ents = Object.entries(v as Record<string, unknown>)
  if (!ents.length) return '{}'
  const one = '{ ' + ents.map(([k, x]) => `${keyText(k)}: ${code(x, inner, Infinity)}`).join(', ') + ' }'
  if (one.length <= room) return one
  return '{\n' + ents.map(([k, x]) => `${inner}${keyText(k)}: ${code(x, inner, room - 2)}`).join(',\n') + ',\n' + indent + '}'
}

// ---------------- finding a value in the file ----------------
/** Look through `as X`, `satisfies X`, brackets and a wrapping call like kit({ ... }) to the literal inside. */
function literal(n: ts.Expression): ts.Expression {
  for (;;) {
    if (ts.isAsExpression(n) || ts.isSatisfiesExpression(n) || ts.isParenthesizedExpression(n) || ts.isTypeAssertionExpression(n)) n = n.expression
    else if (ts.isCallExpression(n) && n.arguments.length === 1 && ts.isObjectLiteralExpression(n.arguments[0])) n = n.arguments[0]
    else return n
  }
}
const nameOf = (p: ts.ObjectLiteralElementLike) =>
  p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name) || ts.isNumericLiteral(p.name)) ? p.name.text : undefined
function root(sf: ts.SourceFile, name: string): ts.Expression {
  for (const st of sf.statements) if (ts.isVariableStatement(st)) for (const d of st.declarationList.declarations)
    if (ts.isIdentifier(d.name) && d.name.text === name && d.initializer) return d.initializer
  throw new Error(`${sf.fileName} has no ${name}.`)
}
const lineIndent = (text: string, pos: number) => /^[ \t]*/.exec(text.slice(text.lastIndexOf('\n', pos - 1) + 1))![0]

/** Apply one edit to a file's text. Returns the new text and what changed. */
export function applyEdit(text: string, e: Edit): { text: string; change: Change } {
  const sf = ts.createSourceFile(e.file, text, ts.ScriptTarget.Latest, true)
  const show = e.path.join('.')
  const write = (v: unknown, indent: string) => { const c = code(v, indent); return e.wrap ? `${e.wrap}(${c})` : c }
  let node = root(sf, String(e.path[0]))
  for (let i = 1; i < e.path.length; i++) {
    const key = e.path[i], last = i === e.path.length - 1
    const lit = literal(node)
    if (ts.isArrayLiteralExpression(lit) && typeof key === 'number') {
      const el = lit.elements[key]
      // one past the end of the list: add the value as a new last item
      if (!el && last && key === lit.elements.length && e.value !== null) return { text: appendItem(text, lit, sf, (ind: string) => write(e.value, ind)), change: { file: e.file, path: show, was: null, now: write(e.value, '') } }
      if (!el) throw new Error(`${show}: the list has no item ${key}.`)
      if (last) {
        if (e.value === null) return { text: removeItem(text, lit, key, sf), change: { file: e.file, path: show, was: el.getText(sf), now: null } }
        const now = write(e.value, lineIndent(text, el.getStart(sf)))
        return { text: text.slice(0, el.getStart(sf)) + now + text.slice(el.getEnd()), change: { file: e.file, path: show, was: el.getText(sf), now } }
      }
      node = el; continue
    }
    if (!ts.isObjectLiteralExpression(lit)) throw new Error(`${show}: ${e.path.slice(0, i).join('.')} isn't an object in ${e.file}.`)
    const prop = lit.properties.find(p => nameOf(p) === String(key))
    if (prop && !ts.isPropertyAssignment(prop)) throw new Error(`${show}: ${key} is worked out in code, so a lab can't set it.`)
    if (prop && !last) { node = (prop as ts.PropertyAssignment).initializer; continue }
    if (prop) {
      const p = prop as ts.PropertyAssignment
      // keep a cast such as `{} as Record<string, UnitIcon>`: only the value inside it is swapped
      let target: ts.Expression = p.initializer
      while (ts.isAsExpression(target) || ts.isSatisfiesExpression(target) || ts.isParenthesizedExpression(target)) target = target.expression
      const was = target.getText(sf)
      if (e.value === null) return { text: removeProp(text, p, sf), change: { file: e.file, path: show, was, now: null } }
      const now = write(e.value, lineIndent(text, p.getStart(sf)))
      return { text: text.slice(0, target.getStart(sf)) + now + text.slice(target.getEnd()), change: { file: e.file, path: show, was, now } }
    }
    // not in the file yet: add it, with any keys still to come nested inside
    if (e.value === null) return { text, change: { file: e.file, path: show, was: null, now: null } }
    const rest = e.path.slice(i + 1)
    let v: unknown = e.value
    for (let j = rest.length - 1; j >= 0; j--) v = { [rest[j]]: v }
    if (rest.length && e.wrap) throw new Error(`${show}: can't add a wrapped value under a missing key.`)
    const added = addProp(text, lit, sf, String(key), (ind: string) => rest.length ? code(v, ind) : write(e.value, ind))
    return { text: added, change: { file: e.file, path: show, was: null, now: rest.length ? code(v) : write(e.value, '') } }
  }
  throw new Error(`${show}: nothing to change.`)
}

/** Apply one lab's edits to a file. When the lab was open on an older version of it (`old`), they go into that
 *  version and the result is merged with today's: list positions in the edits only mean something there, so
 *  sending twice from one open tab never takes a second rock out. Where both changed the same lines the lab wins. */
export function applyEdits(now: string, edits: Edit[], old?: string): { text: string; changes: Change[] } {
  let text = old ?? now
  const changes = edits.map(e => { const r = applyEdit(text, e); text = r.text; return r.change })
  return { text: old === undefined || old === now ? text : merge(now, old, text), changes }
}
function merge(now: string, old: string, lab: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'lab-')), f = (n: string, t: string) => { const p = join(dir, n); writeFileSync(p, t); return p }
  try { return execFileSync('git', ['merge-file', '-p', '--theirs', f('now', now), f('old', old), f('lab', lab)], { encoding: 'utf8', maxBuffer: 1e8 }) }
  finally { rmSync(dir, { recursive: true, force: true }) }
}

function addProp(text: string, obj: ts.ObjectLiteralExpression, sf: ts.SourceFile, key: string, val: (indent: string) => string): string {
  const props = obj.properties
  if (!props.length) {
    // {} becomes { key: value }
    return text.slice(0, obj.getStart(sf)) + `{ ${keyText(key)}: ${val('')} }` + text.slice(obj.getEnd())
  }
  const lastP = props[props.length - 1]
  const close = obj.getEnd() - 1
  const between = text.slice(lastP.getEnd(), close)
  const multiline = text.slice(obj.getStart(sf), close).includes('\n')
  if (!multiline) {
    // one-line object: { a: 1, b: 2 } -> { a: 1, b: 2, key: value }
    return text.slice(0, lastP.getEnd()) + `, ${keyText(key)}: ${val('')}` + text.slice(lastP.getEnd())
  }
  const ind = lineIndent(text, lastP.getStart(sf))
  const comma = between.indexOf(',')
  // after the last item's comma (and any comment on its line); the file's trailing-comma habit is kept
  if (comma >= 0) {
    const nl = text.indexOf('\n', lastP.getEnd() + comma)
    const at = nl >= 0 && nl < close ? nl : lastP.getEnd() + comma + 1
    return text.slice(0, at) + `\n${ind}${keyText(key)}: ${val(ind)},` + text.slice(at)
  }
  return text.slice(0, lastP.getEnd()) + `,\n${ind}${keyText(key)}: ${val(ind)}` + text.slice(lastP.getEnd())
}

/** Add an item at the end of a list, in the list's own layout (one line, or one item a line). */
function appendItem(text: string, arr: ts.ArrayLiteralExpression, sf: ts.SourceFile, val: (indent: string) => string): string {
  const els = arr.elements, close = arr.getEnd() - 1
  if (!els.length) return text.slice(0, arr.getStart(sf)) + `[${val('')}]` + text.slice(arr.getEnd())
  const lastE = els[els.length - 1]
  if (!text.slice(arr.getStart(sf), close).includes('\n')) return text.slice(0, lastE.getEnd()) + `, ${val('')}` + text.slice(lastE.getEnd())
  const ind = lineIndent(text, lastE.getStart(sf)), comma = text.slice(lastE.getEnd(), close).indexOf(',')
  if (comma >= 0) {
    const nl = text.indexOf('\n', lastE.getEnd() + comma)
    const at = nl >= 0 && nl < close ? nl : lastE.getEnd() + comma + 1
    return text.slice(0, at) + `\n${ind}${val(ind)},` + text.slice(at)
  }
  return text.slice(0, lastE.getEnd()) + `,\n${ind}${val(ind)}` + text.slice(lastE.getEnd())
}

/** Take item i out of a list, with its comma (and its whole line, when it had one to itself). */
function removeItem(text: string, arr: ts.ArrayLiteralExpression, i: number, sf: ts.SourceFile): string {
  const el = arr.elements[i]
  let start = el.getStart(sf), end = el.getEnd()
  const after = text.slice(end)
  if (/^\s*,/.test(after)) end += after.indexOf(',') + 1
  else if (i > 0) start = arr.elements[i - 1].getEnd() // the last item: take the comma before it
  const lineStart = text.lastIndexOf('\n', start - 1) + 1, lineEnd = text.indexOf('\n', end)
  if (!text.slice(lineStart, start).trim() && lineEnd >= 0 && !text.slice(end, lineEnd).trim()) { start = lineStart; end = lineEnd + 1 }
  else while (text[end] === ' ') end++
  return text.slice(0, start) + text.slice(end)
}

function removeProp(text: string, p: ts.PropertyAssignment, sf: ts.SourceFile): string {
  let start = p.getStart(sf), end = p.getEnd()
  if (text[end] === ',') end++
  else if (text.slice(end).trimStart().startsWith('}') && text.slice(0, start).trimEnd().endsWith(',')) {
    // the last item on a one-line object: take the comma before it, so no stray comma is left
    return text.slice(0, text.slice(0, start).trimEnd().length - 1) + text.slice(end)
  }
  const lineStart = text.lastIndexOf('\n', start - 1) + 1
  const lineEnd = text.indexOf('\n', end)
  if (!text.slice(lineStart, start).trim() && !text.slice(end, lineEnd).trim()) { start = lineStart; end = lineEnd + 1 }
  else while (text[end] === ' ') end++
  return text.slice(0, start) + text.slice(end)
}
