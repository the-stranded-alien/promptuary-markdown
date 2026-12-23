// Fonts and maths styles for exported pages, taken from the app itself, so an exported
// page or website never asks another server for anything.
import { fontFaceRules, readAsDataUrl } from './htmlExport.js'

const KATEX_FONTS = import.meta.glob('/node_modules/katex/dist/fonts/*.woff2', { query: '?url', import: 'default', eager: true })

const getBlob = async url => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Could not read ${url}`)
  return response.blob()
}

/** KaTeX's own stylesheet (woff2 only) and its font files: { css, files: Map(name → Blob) }. */
export async function katexAssets() {
  const { default: source } = await import('katex/dist/katex.min.css?raw')
  const css = source.replace(/,url\([^)]*\.(?:woff|ttf)\) format\("(?:woff|truetype)"\)/g, '')
  const files = new Map()
  await Promise.all(Object.entries(KATEX_FONTS).map(async ([path, url]) => {
    try { files.set(path.split('/').pop(), await getBlob(url)) } catch { /* offline and never used: system fonts stand in */ }
  }))
  return { css, files }
}

/** The same as one block of CSS with the fonts inside, for a single HTML file. */
export async function katexInlineCss() {
  const { css, files } = await katexAssets()
  const urls = new Map(await Promise.all([...files].map(async ([name, blob]) => [name, await readAsDataUrl(blob)])))
  return css.replace(/url\(fonts\/([^)]+)\)/g, (whole, name) => (urls.has(name) ? `url(${urls.get(name)})` : 'local("KaTeX")'))
}

/** @font-face rules and files for some of the app's font families: { css, files: Map(name → Blob) }. */
export async function familyFonts(stacks) {
  const families = [...new Set(stacks.map(stack => (stack || '').split(',')[0].trim().replace(/^['"]|['"]$/g, '')).filter(Boolean))]
  const files = new Map()
  const css = await Promise.all(families.flatMap(family => fontFaceRules(family).map(async (rule, index) => {
    const url = /url\(\s*['"]?([^'")]+?\.woff2|data:font[^'")]+)['"]?\s*\)/.exec(rule.style.getPropertyValue('src'))?.[1]
    if (!url) return ''
    const name = `${family.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${index + 1}.woff2`
    try { files.set(name, await getBlob(new URL(url, rule.parentStyleSheet?.href || location.href))) } catch { return '' }
    const props = ['font-style', 'font-weight', 'unicode-range'].map(key => [key, rule.style.getPropertyValue(key)]).filter(([, value]) => value).map(([key, value]) => `${key}: ${value};`).join(' ')
    return `@font-face { font-family: '${family}'; ${props} font-display: swap; src: url(fonts/${name}) format('woff2'); }`
  })))
  return { css: css.filter(Boolean).join('\n'), files }
}
