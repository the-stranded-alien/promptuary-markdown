// Helpers for the standalone HTML export: embed the reading font as data URLs
// so the file renders the same offline, plus shared print-ready CSS.

export const readAsDataUrl = blob => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result)
  reader.onerror = () => reject(reader.error)
  reader.readAsDataURL(blob)
})

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))])
}

/** Self-hosted @font-face rules (src/fonts.js) for one family, read from the page's own stylesheets. */
export function fontFaceRules(family) {
  const rules = []
  const visit = list => {
    for (const rule of Array.from(list || [])) {
      if (rule.type === CSSRule.FONT_FACE_RULE) {
        const name = rule.style.getPropertyValue('font-family').trim().replace(/^['"]|['"]$/g, '')
        if (name === family) rules.push(rule)
      } else if (rule.cssRules) visit(rule.cssRules)
    }
  }
  for (const sheet of Array.from(document.styleSheets)) {
    try { visit(sheet.cssRules) } catch { /* a cross-origin sheet can't be read */ }
  }
  return rules
}

/**
 * Returns @font-face rules (Latin and Latin Extended) for the first family in
 * `familyStack`, with the font files inlined as data URLs. The fonts are bundled
 * with the app, so this never calls a font service. Resolves to '' when the font
 * isn't one of the app's fonts.
 */
export async function embeddedFontCss(familyStack) {
  const family = (familyStack || '').split(',')[0].trim().replace(/^['"]|['"]$/g, '')
  if (!family) return ''
  try {
    const rules = fontFaceRules(family)
    if (!rules.length) return ''
    const inlined = await withTimeout(Promise.all(rules.map(async rule => {
      const src = rule.style.getPropertyValue('src')
      const url = /url\(\s*['"]?([^'")]+?\.woff2)['"]?\s*\)/.exec(src)?.[1]
      if (!url) return ''
      const blob = await fetch(new URL(url, rule.parentStyleSheet?.href || location.href)).then(response => response.blob())
      const props = ['font-style', 'font-weight', 'font-display', 'unicode-range']
        .map(name => [name, rule.style.getPropertyValue(name)])
        .filter(([, value]) => value)
        .map(([name, value]) => `${name}: ${value};`)
        .join(' ')
      return `@font-face { font-family: '${family}'; ${props} src: url(${await readAsDataUrl(blob)}) format('woff2'); }`
    })), 15000)
    return inlined.filter(Boolean).join('\n')
  } catch {
    return ''
  }
}

export const EXPORT_EXTRA_CSS = `
  .md-figure { display: flex; flex-direction: column; align-items: center; gap: 6px; margin: 1.4rem 0; }
  .md-figcaption { font-size: .85em; font-style: italic; opacity: .75; text-align: center; }
  .callout { margin: 1.4rem 0; padding: .8rem 1rem; border-left: 4px solid var(--callout, #0969da); border-radius: 4px 10px 10px 4px; background: color-mix(in srgb, var(--callout, #0969da) 8%, transparent); }
  .callout-title { display: flex; align-items: center; gap: .45rem; font-weight: 650; color: var(--callout, #0969da); margin-bottom: .3rem; }
  .callout-body > :first-child { margin-top: 0; } .callout-body > :last-child { margin-bottom: 0; }
  .callout-note { --callout: #0969da; } .callout-tip { --callout: #1a7f37; } .callout-important { --callout: #8250df; }
  .callout-warning { --callout: #b7791f; } .callout-caution { --callout: #cf222e; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  @page { margin: 18mm; }
  @media print {
    body { background: #fff !important; padding: 0 !important; }
    .page { box-shadow: none !important; border: none !important; padding: 0 !important; max-width: none !important; background: #fff !important; }
    a { color: inherit; }
    h1, h2, h3, h4 { break-after: avoid; }
    pre, table, img, blockquote, .callout, .md-figure { break-inside: avoid; }
  }
`
