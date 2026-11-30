import QRCode from 'qrcode'

/** Imagen (RGBA) de un QR real con `text`, como la que vería la cámara. */
export function qrImage(text: string, pixelsPerModule = 6) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' })
  const quiet = 4
  const size = (modules.size + quiet * 2) * pixelsPerModule
  const data = new Uint8ClampedArray(size * size * 4).fill(255)

  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (!modules.get(row, col)) continue
      for (let y = (row + quiet) * pixelsPerModule; y < (row + quiet + 1) * pixelsPerModule; y++) {
        for (let x = (col + quiet) * pixelsPerModule; x < (col + quiet + 1) * pixelsPerModule; x++) {
          const i = (y * size + x) * 4
          data[i] = data[i + 1] = data[i + 2] = 0
        }
      }
    }
  }

  return { data, width: size, height: size }
}