/** Imagen ya preparada: el brillo se calcula una sola vez al cargar. */
export interface Source {
  width: number
  height: number
  luma: Uint8Array
  alpha: Uint8Array
}

export function prepareSource({ data, width, height }: ImageData): Source {
  const luma = new Uint8Array(width * height)
  const alpha = new Uint8Array(width * height)

  for (let i = 0; i < luma.length; i++) {
    const p = i * 4
    // Pesos Rec. 709: el ojo percibe el verde como más brillante que el azul.
    luma[i] = Math.round(
      0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2],
    )
    alpha[i] = data[p + 3]
  }

  return { width, height, luma, alpha }
}

/** Escribe en `out` blanco (brillo >= level) o negro, conservando la transparencia. */
export function applyThreshold(
  { luma, alpha }: Source,
  level: number,
  out: ImageData,
): void {
  // Un entero de 32 bits por píxel (orden ABGR en memoria little-endian).
  const pixels = new Uint32Array(out.data.buffer)

  for (let i = 0; i < luma.length; i++) {
    const rgb = luma[i] >= level ? 0x00ffffff : 0
    pixels[i] = (alpha[i] << 24) | rgb
  }
}
