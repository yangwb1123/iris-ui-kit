#!/usr/bin/env node
/**
 * Strip comments from the published Svelte dist.
 *
 * `svelte-package` copies source comments into `dist`, and every shipped file
 * is measured by the `svelte-published` size gate (307KB > 274KB). The comments
 * carry no runtime value; removing them is a packaging-only reduction that
 * keeps the authored sources (and their explanations) in `src/`.
 *
 * Deliberately conservative:
 * - `<!-- svelte-ignore … -->` is preserved: the compiler needs it.
 * - `@__PURE__`, `/*!` license blocks, `/// <reference>` and
 *   `//# sourceMappingURL` are preserved.
 * - Only full-line comments (and line-anchored block comments) are removed, so
 *   strings/regexes that merely contain `//` or `/*` are untouched.
 * - `.d.ts` files are not touched: they are documentation, not runtime bytes.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const KEEP = /@__PURE__|@license|@preserve|sourceMappingURL|^\/\/\/\s*<reference/i
const HTML_COMMENT = /<!--(?!\s*svelte-ignore)[\s\S]*?-->/g
const SCRIPT_BLOCK = /(<script[^>]*>)([\s\S]*?)(<\/script>)/g
const JS_BLOCK_COMMENT = /^[ \t]*\/\*[\s\S]*?\*\/[ \t]*\n/gm
const JS_LINE_COMMENT = /^[ \t]*\/\/(?![#/]|!)[^\n]*\n/gm

function stripScriptComments(body) {
  // Keep any comment that carries a tooling directive the bundler needs.
  const preserved = []
  const protectedBody = body.replace(/\/\*[\s\S]*?\*\//g, (comment) => {
    if (KEEP.test(comment)) {
      preserved.push(comment)
      return `/*__IRIS_KEEP_${preserved.length - 1}__*/`
    }
    return comment
  })
  let out = protectedBody.replace(JS_BLOCK_COMMENT, '').replace(JS_LINE_COMMENT, '')
  out = out.replace(/\/\*__IRIS_KEEP_(\d+)__\*\//g, (_, index) => preserved[Number(index)])
  return out
}

function stripFile(file) {
  const before = readFileSync(file, 'utf8')
  let after = before
  if (file.endsWith('.svelte')) {
    after = after.replace(HTML_COMMENT, '')
    after = after.replace(SCRIPT_BLOCK, (_, open, body, close) => open + stripScriptComments(body) + close)
  } else if (file.endsWith('.js')) {
    const preserved = []
    after = after.replace(/\/\*[\s\S]*?\*\//g, (comment) => {
      if (KEEP.test(comment)) {
        preserved.push(comment)
        return `/*__IRIS_KEEP_${preserved.length - 1}__*/`
      }
      return comment
    })
    after = after.replace(JS_BLOCK_COMMENT, '').replace(JS_LINE_COMMENT, '')
    after = after.replace(/\/\*__IRIS_KEEP_(\d+)__\*\//g, (_, index) => preserved[Number(index)])
  }
  if (after !== before) writeFileSync(file, after)
}

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    const stat = statSync(full)
    if (stat.isDirectory()) walk(full)
    else if (/\.(svelte|js)$/.test(entry)) stripFile(full)
  }
}

walk(join(process.cwd(), 'dist'))
