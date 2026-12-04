import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { jsPDF } from 'jspdf'
import { SceneSvg, StickerArt } from '../art/Scene'
import type { Book } from './books'

/* ---------- rasterising ---------- */

function svgToImage(markup: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = (e) => {
      URL.revokeObjectURL(url)
      reject(e)
    }
    img.src = url
  })
}

async function sceneImage(scene: Book['pages'][number]['scene'], i: number) {
  const markup = renderToStaticMarkup(createElement(SceneSvg, { scene, animated: false, xmlns: true, idPrefix: `pdf${i}`, style: { width: 1600, height: 1000 } }))
  return svgToImage(markup.replace('<svg', '<svg width="1600" height="1000"'))
}

async function stickerImage(id: string) {
  const markup = renderToStaticMarkup(
    createElement('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '-5 -5 110 110', width: 600, height: 600 }, createElement(StickerArt, { id, idPrefix: 'pdfst' })),
  )
  return svgToImage(markup)
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const t = line ? line + ' ' + w : w
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line)
      line = w
    } else line = t
  }
  if (line) lines.push(line)
  return lines
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

const FONT = '"Fredoka", "Nunito", sans-serif'

async function ensureFonts() {
  try {
    await Promise.all([document.fonts.load(`600 40px Fredoka`), document.fonts.load(`700 40px Fredoka`)])
  } catch {
    /* fall back to default font */
  }
}

/** Cover drawn on a canvas (portrait, ratio 148×210). */
async function coverCanvas(book: Book, W = 1480, H = 2100) {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, W, H)
  g.addColorStop(0, book.cover.color)
  g.addColorStop(1, shadeHex(book.cover.color, -0.25))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  // pattern
  ctx.fillStyle = 'rgba(255,255,255,0.14)'
  if (book.cover.pattern === 'dots') for (let y = 60; y < H; y += 120) for (let x = 60 + ((y / 120) % 2) * 60; x < W; x += 120) (ctx.beginPath(), ctx.arc(x, y, 14, 0, 7), ctx.fill())
  if (book.cover.pattern === 'stripes') for (let x = -H; x < W; x += 140) (ctx.save(), ctx.translate(x, 0), ctx.rotate(0.5), ctx.fillRect(0, 0, 50, H * 2), ctx.restore())
  if (book.cover.pattern === 'stars')
    for (let i = 0; i < 40; i++) {
      const x = (i * 337) % W
      const y = (i * 521) % H
      ctx.font = `${40 + (i % 3) * 20}px ${FONT}`
      ctx.fillText('★', x, y)
    }
  // frame
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'
  ctx.lineWidth = 10
  roundRect(ctx, 60, 60, W - 120, H - 120, 50)
  ctx.stroke()
  // sticker
  const img = await stickerImage(book.cover.sticker)
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.25)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 20
  ctx.drawImage(img, W / 2 - 450, H * 0.36, 900, 900)
  ctx.restore()
  // title
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.font = `700 150px ${FONT}`
  const lines = wrap(ctx, book.title || 'Min saga', W - 260)
  ctx.shadowColor = 'rgba(0,0,0,0.25)'
  ctx.shadowOffsetY = 8
  lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, W / 2, 330 + i * 170))
  if (book.author) {
    ctx.font = `600 80px ${FONT}`
    ctx.fillText(`av ${book.author}`, W / 2, H - 200)
  }
  return c
}

/** Story page (portrait): picture on top, sentence below. */
async function pageCanvas(book: Book, i: number, W = 1480, H = 2100) {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#fffdf8'
  ctx.fillRect(0, 0, W, H)
  const img = await sceneImage(book.pages[i].scene, i)
  const iw = W - 160
  const ih = iw * 0.625
  ctx.save()
  roundRect(ctx, 80, 110, iw, ih, 50)
  ctx.clip()
  ctx.drawImage(img, 80, 110, iw, ih)
  ctx.restore()
  ctx.fillStyle = '#2b2f4a'
  ctx.font = `600 104px ${FONT}`
  ctx.textAlign = 'center'
  const lines = wrap(ctx, book.pages[i].text || ' ', W - 220)
  lines.forEach((l, k) => ctx.fillText(l, W / 2, 110 + ih + 220 + k * 140))
  ctx.font = `600 54px ${FONT}`
  ctx.fillStyle = '#9aa3c0'
  ctx.fillText(String(i + 1), W / 2, H - 90)
  return c
}

export function shadeHex(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number) => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`
}

/* ---------- documents ---------- */

/** Mini book: A4 landscape, two A5 pages per sheet – cut along the line and staple. */
export async function miniBookPdf(book: Book) {
  await ensureFonts()
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const pages: HTMLCanvasElement[] = [await coverCanvas(book)]
  for (let i = 0; i < book.pages.length; i++) pages.push(await pageCanvas(book, i))
  for (let i = 0; i < pages.length; i += 2) {
    if (i > 0) pdf.addPage()
    ;[pages[i], pages[i + 1]].forEach((cv, k) => {
      if (!cv) return
      pdf.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', k * 148.5 + 6, 6, 136.5, 198)
    })
    pdf.setLineDashPattern([3, 3], 0)
    pdf.setDrawColor(170)
    pdf.line(148.5, 4, 148.5, 206)
    pdf.setFontSize(8)
    pdf.setTextColor(150)
    pdf.text('klipp här', 150, 208)
  }
  return pdf
}

/** A4 sheet with pictures + sentences to cut out and glue into the writing book. */
export async function pasteSheetPdf(book: Book) {
  await ensureFonts()
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const n = book.pages.length
  const cols = n > 3 ? 2 : 1
  const rows = Math.ceil(n / cols)
  const margin = 12
  const headH = 18
  const cellW = (210 - margin * 2 - (cols - 1) * 6) / cols
  const cellH = (297 - margin * 2 - headH - (rows - 1) * 6) / rows

  // header drawn with canvas for Swedish font
  const hc = document.createElement('canvas')
  hc.width = 1860
  hc.height = 150
  const hx = hc.getContext('2d')!
  hx.fillStyle = '#2b2f4a'
  hx.font = `700 90px ${FONT}`
  hx.fillText(book.title || 'Min saga', 0, 100)
  pdf.addImage(hc.toDataURL('image/png'), 'PNG', margin, margin - 2, 186, 15)

  for (let i = 0; i < n; i++) {
    const col = i % cols
    const row = Math.floor(i / cols)
    const x = margin + col * (cellW + 6)
    const y = margin + headH + row * (cellH + 6)
    // cell canvas
    const pxW = Math.round(cellW * 12)
    const pxH = Math.round(cellH * 12)
    const c = document.createElement('canvas')
    c.width = pxW
    c.height = pxH
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, pxW, pxH)
    const img = await sceneImage(book.pages[i].scene, i)
    const imgH = Math.min(pxH * 0.62, (pxW - 40) * 0.625)
    const imgW = imgH / 0.625
    ctx.save()
    roundRect(ctx, (pxW - imgW) / 2, 20, imgW, imgH, 24)
    ctx.clip()
    ctx.drawImage(img, (pxW - imgW) / 2, 20, imgW, imgH)
    ctx.restore()
    ctx.fillStyle = '#2b2f4a'
    const fs = Math.round(pxW / 22)
    ctx.font = `600 ${fs}px ${FONT}`
    ctx.textAlign = 'center'
    const lines = wrap(ctx, book.pages[i].text || '', pxW - 60)
    lines.slice(0, 3).forEach((l, k) => ctx.fillText(l, pxW / 2, 20 + imgH + fs * 1.4 + k * fs * 1.25))
    pdf.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', x, y, cellW, cellH)
    pdf.setLineDashPattern([2, 2], 0)
    pdf.setDrawColor(160)
    pdf.roundedRect(x, y, cellW, cellH, 3, 3)
  }
  return pdf
}

type DownloadsApi = { save: (r: { filename: string; data: Blob }) => Promise<unknown> }
type ClaudeHost = { use?: (name: string) => Promise<unknown> }

/** Inside the claude.ai artifact viewer, files must go through the `downloads` capability. */
async function hostDownloads(): Promise<DownloadsApi | null> {
  const c = (window as unknown as { claude?: ClaudeHost }).claude
  if (!c?.use) return null
  try {
    return (await c.use('downloads')) as DownloadsApi | null
  } catch {
    return null
  }
}

export const inArtifactViewer = () => !!(window as unknown as { claude?: ClaudeHost }).claude?.use

export async function downloadPdf(pdf: jsPDF, name: string) {
  const filename = `${(name || 'min-saga').replace(/[^\wåäöÅÄÖ -]/g, '').trim() || 'min-saga'}.pdf`
  const dl = await hostDownloads()
  if (dl) {
    try {
      await dl.save({ filename, data: pdf.output('blob') })
    } catch {
      /* viewer declined or saving unavailable – nothing to do */
    }
    return
  }
  pdf.save(filename)
}

export async function printPdf(pdf: jsPDF, name = 'storyblocks-utskrift') {
  // The artifact viewer blocks printing and pop-ups: offer the PDF to save and print instead.
  if (inArtifactViewer()) return downloadPdf(pdf, name)
  pdf.autoPrint()
  const url = pdf.output('bloburl')
  const w = window.open(url, '_blank')
  if (!w) pdf.save(`${name}.pdf`)
}

/** Save any file: through the artifact viewer when there is one, otherwise a normal download. */
export async function saveBlob(filename: string, blob: Blob) {
  const dl = await hostDownloads()
  if (dl) {
    try {
      await dl.save({ filename, data: blob })
    } catch {
      /* declined */
    }
    return
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
