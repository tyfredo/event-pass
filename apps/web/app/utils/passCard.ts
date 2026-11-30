import QRCode from 'qrcode'
import type { Pass } from '~/types/pass'
import { formatEventDate } from '~/utils/pass'

/*
  Dibuja el pase como imagen para la Holo Card: el frente lleva los datos del evento
  (con el brillo holográfico encima) y el reverso el QR limpio, para que se pueda escanear.
  Proporción de carta (63 × 88), igual que la Holo Card.
*/
const W = 630
const H = 880
const FONT = 'Geist, ui-sans-serif, system-ui, sans-serif'
const MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace'

const createCanvas = () => {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  return { canvas, ctx: canvas.getContext('2d')! }
}

/** Parte un texto en líneas que caben en `maxWidth` (máximo `maxLines`, con "…" al final). */
const wrap = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) => {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= maxWidth) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = word
    if (lines.length === maxLines) break
  }
  if (line && lines.length < maxLines) lines.push(line)
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    let last = lines[maxLines - 1]!
    while (last && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1)
    lines[maxLines - 1] = `${last.trimEnd()}…`
  }
  return lines
}

const label = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number) => {
  ctx.font = `700 19px ${FONT}`
  ctx.fillStyle = 'rgba(199, 210, 254, 0.85)'
  ctx.fillText(text.toUpperCase(), x, y)
}

const value = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number) => {
  ctx.font = `600 27px ${FONT}`
  ctx.fillStyle = '#ffffff'
  const [first] = wrap(ctx, text, maxWidth, 1)
  ctx.fillText(first ?? '', x, y)
}

export async function drawPassFront(pass: Pass): Promise<string> {
  await document.fonts?.ready
  const { canvas, ctx } = createCanvas()
  const pad = 52

  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#1e1b4b')
  bg.addColorStop(0.55, '#3730a3')
  bg.addColorStop(1, '#6366f1')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  const glow = ctx.createRadialGradient(W * 0.85, 60, 10, W * 0.85, 60, 420)
  glow.addColorStop(0, 'rgba(167, 139, 250, 0.55)')
  glow.addColorStop(1, 'rgba(167, 139, 250, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  ctx.textBaseline = 'alphabetic'
  ctx.font = `800 30px ${FONT}`
  ctx.fillStyle = '#ffffff'
  ctx.fillText('EventPass', pad, 92)

  const active = pass.status === 'active'
  const chip = active ? 'ACTIVA' : 'CANCELADA'
  ctx.font = `800 18px ${FONT}`
  const chipW = ctx.measureText(chip).width + 36
  ctx.fillStyle = active ? 'rgba(52, 211, 153, 0.22)' : 'rgba(248, 113, 113, 0.25)'
  ctx.beginPath()
  ctx.roundRect(W - pad - chipW, 62, chipW, 42, 21)
  ctx.fill()
  ctx.fillStyle = active ? '#a7f3d0' : '#fecaca'
  ctx.fillText(chip, W - pad - chipW + 18, 90)

  label(ctx, 'Pase de acceso', pad, 196)
  ctx.font = `800 50px ${FONT}`
  ctx.fillStyle = '#ffffff'
  const titleLines = wrap(ctx, pass.eventTitle, W - pad * 2, 3)
  titleLines.forEach((line, i) => ctx.fillText(line, pad, 254 + i * 58))

  let y = 254 + titleLines.length * 58 + 40
  const rows: Array<[string, string]> = [
    ['Fecha', formatEventDate(pass.eventStartsAt)],
    ['Lugar', pass.eventLocation || 'Por definir'],
    ['Asistente', pass.attendeeName || 'Asistente'],
  ]
  for (const [name, text] of rows) {
    label(ctx, name, pad, y)
    const pretty = text.charAt(0).toUpperCase() + text.slice(1)
    value(ctx, pretty, pad, y + 36, W - pad * 2)
    y += 86
  }

  ctx.setLineDash([10, 10])
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(pad, H - 190)
  ctx.lineTo(W - pad, H - 190)
  ctx.stroke()
  ctx.setLineDash([])

  label(ctx, 'Folio', pad, H - 122)
  ctx.font = `800 44px ${MONO}`
  ctx.fillStyle = '#ffffff'
  ctx.fillText(pass.folio, pad, H - 70)

  return canvas.toDataURL('image/png')
}

export async function drawPassBack(pass: Pass, qrValue: string): Promise<string> {
  await document.fonts?.ready
  const { canvas, ctx } = createCanvas()

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)

  ctx.textAlign = 'center'
  ctx.font = `800 26px ${FONT}`
  ctx.fillStyle = '#4f46e5'
  ctx.fillText('EventPass', W / 2, 96)
  ctx.font = `600 22px ${FONT}`
  ctx.fillStyle = '#475569'
  const [title] = wrap(ctx, pass.eventTitle, W - 120, 1)
  ctx.fillText(title ?? '', W / 2, 136)

  // QR dibujado módulo por módulo, con su zona de silencio, para que se lea bien.
  const { modules } = QRCode.create(qrValue, { errorCorrectionLevel: 'M' })
  const count = modules.size + 8
  const size = 470
  const cell = size / count
  const x0 = (W - size) / 2
  const y0 = 190
  ctx.fillStyle = '#0f172a'
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (modules.get(row, col)) {
        ctx.fillRect(x0 + (col + 4) * cell, y0 + (row + 4) * cell, Math.ceil(cell), Math.ceil(cell))
      }
    }
  }

  ctx.font = `600 20px ${FONT}`
  ctx.fillStyle = '#64748b'
  ctx.fillText('FOLIO', W / 2, 720)
  ctx.font = `800 42px ${MONO}`
  ctx.fillStyle = '#4f46e5'
  ctx.fillText(pass.folio, W / 2, 772)
  ctx.font = `600 20px ${FONT}`
  ctx.fillStyle = '#94a3b8'
  ctx.fillText('Muéstralo en la entrada · toca para voltear', W / 2, 830)

  return canvas.toDataURL('image/png')
}
