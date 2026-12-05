import { useRef, useState } from 'react'
import { FilePlus, Globe, Loader2, X } from '../icons'
import PickerDropdown from './PickerDropdown'
import { useDialogKeys } from '../useDialogKeys'

const pageTitle = (url, header) => {
  const fallback = (() => { try { return new URL(url).hostname.replace(/^www\./, '') } catch { return 'Clipped page' } })()
  return String(header || fallback).replace(/\s+/g, ' ').trim().slice(0, 160) || fallback
}
const fileSlug = title => `${title.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 70) || 'web-clip'}.md`

export default function WebClipperDialog({ folders = [], onSave, onClose }) {
  const closeRef = useRef(null)
  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [fileName, setFileName] = useState('')
  const [folder, setFolder] = useState('')
  const [markdown, setMarkdown] = useState('')
  const [canonicalUrl, setCanonicalUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useDialogKeys(onClose, { focus: () => closeRef.current?.focus(), canClose: () => !busy })

  const clip = async () => {
    let parsed
    try { parsed = new URL(url.trim()) } catch { setError('Enter a complete web address, such as https://example.com/article.'); return }
    if (!['http:', 'https:'].includes(parsed.protocol)) { setError('Only http and https page addresses can be clipped.'); return }
    setBusy(true); setError('')
    try {
      const response = await fetch(parsed.href, { headers: { Accept: 'text/html, text/markdown, text/plain;q=0.8' } })
      if (!response.ok) throw new Error(`The page returned HTTP ${response.status}.`)
      const type = response.headers.get('content-type') || ''
      const declaredSize = Number(response.headers.get('content-length'))
      if (declaredSize > 5_000_000) throw new Error('This page is larger than the 5 MB clipping limit.')
      const source = await response.text()
      if (source.length > 5_000_000) throw new Error('This page is larger than the 5 MB clipping limit.')
      const htmlLike = /<!doctype\s+html|<html\b|<head\b|<body\b|<article\b|<main\b/i.test(source)
      const markdownFile = /(?:text\/markdown|text\/x-markdown)/i.test(type)
        || (/text\/plain/i.test(type) && !htmlLike)
        || (/\.(md|markdown|txt)(?:$|\?)/i.test(parsed.href) && !htmlLike)
      let result
      if (markdownFile && !/\s*<(?:!doctype\s+html|html\b)/i.test(source)) {
        let pathTitle = parsed.pathname.split('/').filter(Boolean).pop() || ''
        try { pathTitle = decodeURIComponent(pathTitle) } catch { /* keep the encoded path segment */ }
        const extractedTitle = pageTitle(parsed.href, pathTitle.replace(/\.(md|markdown|txt)$/i, '').replace(/[-_]+/g, ' '))
        result = { title: extractedTitle, canonicalUrl: parsed.href, description: '', markdown: source.trim() }
      } else {
        const { extractWebPage } = await import('../htmlToMarkdown')
        result = extractWebPage(source, parsed.href)
      }
      const articleTitle = pageTitle(parsed.href, result.title)
      const frontMatter = /^(---\s*\n[\s\S]*?\n---\s*)(?:\n|$)/.exec(result.markdown)?.[0] || ''
      let body = result.markdown.slice(frontMatter.length).trim()
      body = body.replace(/^#\s+([^\n]+)\n+/, (heading, text) => text.trim().toLocaleLowerCase() === articleTitle.toLocaleLowerCase() ? '' : heading).trim()
      const sourceLine = `> Source: [${result.canonicalUrl}](<${result.canonicalUrl}>)`
      const description = result.description ? `> ${result.description.replace(/\s+/g, ' ').trim()}\n\n` : ''
      const header = `# ${articleTitle}\n\n${sourceLine}\n\n${description}`
      const content = `${frontMatter ? `${frontMatter.trimEnd()}\n\n` : ''}${header}${body ? `${body}\n` : ''}`
      setTitle(articleTitle)
      setFileName(fileSlug(articleTitle))
      setCanonicalUrl(result.canonicalUrl)
      setMarkdown(content)
    } catch (caught) {
      const message = caught?.name === 'TypeError' ? 'The browser could not read this page. It may block cross-origin requests (CORS); try the page’s canonical link or copy and paste its content into Promptuary Markdown.' : caught?.message || 'Could not clip this page.'
      setError(message)
    } finally { setBusy(false) }
  }

  const save = () => {
    const base = fileName.trim().split(/[\\/]/).pop().replace(/[:*?"<>|]+/g, '-').replace(/^\.+$/, '') || fileSlug(title)
    const name = /\.(md|markdown|txt)$/i.test(base) ? base : `${base}.md`
    onSave({ name: folder ? `${folder}/${name}` : name, content: markdown, title, sourceUrl: canonicalUrl })
  }

  return <div className="pdf-dialog-backdrop anim-fade-in no-print" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose() }}>
    <section className="pdf-dialog web-clipper-dialog anim-pop-in" role="dialog" aria-modal="true" aria-labelledby="web-clipper-title">
      <header className="pdf-dialog-header"><div><h2 id="web-clipper-title" className="flex items-center gap-2"><Globe size={16} style={{ color: 'var(--accent)' }} />Web clipper</h2><p>Fetch a public page and save its readable content as Markdown, with its source and image links.</p></div><button ref={closeRef} type="button" className="btn-icon" onClick={onClose} disabled={busy} aria-label="Close web clipper"><X size={15} /></button></header>
      <div className="pdf-dialog-body web-clipper-body">
        <div className="web-clipper-fetch"><label><span>Page URL</span><input type="url" value={url} onChange={event => setUrl(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') clip() }} placeholder="https://example.com/article" aria-label="Page URL" disabled={busy} /></label><button type="button" className="pdf-dialog-primary" onClick={clip} disabled={busy || !url.trim()}>{busy ? <Loader2 size={13} className="animate-spin" /> : <Globe size={13} />}{busy ? 'Clipping…' : markdown ? 'Fetch again' : 'Clip page'}</button></div>
        {error && <p className="ai-error" role="alert">{error}</p>}
        {markdown && <>
          <div className="web-clipper-fields"><label><span>Page title</span><input value={title} onChange={event => setTitle(event.target.value)} aria-label="Page title" /></label><label><span>File name</span><input value={fileName} onChange={event => setFileName(event.target.value)} aria-label="Clip file name" /></label><label><span>Save in folder</span><PickerDropdown label="Clip folder" value={folder} onChange={setFolder} options={[{ value: '', label: 'Top level' }, ...folders.map(item => ({ value: item, label: item }))]} className="ai-summary-picker" /></label></div>
          <label className="web-clipper-preview"><span>Markdown preview · edit before saving</span><textarea value={markdown} onChange={event => setMarkdown(event.target.value)} aria-label="Clipped Markdown" spellCheck={false} /></label>
          <p className="web-clipper-source">Source: <a href={canonicalUrl} target="_blank" rel="noreferrer">{canonicalUrl}</a> · images remain as Markdown links to their original page assets.</p>
        </>}
      </div>
      <footer className="pdf-dialog-footer"><button type="button" className="reader-chip" onClick={onClose} disabled={busy}>Cancel</button><span style={{ flex: 1 }} />{markdown && <button type="button" className="pdf-dialog-primary" onClick={save} disabled={!markdown.trim() || !fileName.trim()}><FilePlus size={13} />Save to workspace</button>}</footer>
    </section>
  </div>
}
