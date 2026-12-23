import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { applyThreshold, prepareSource, type Source } from './threshold'

interface Loaded {
  name: string
  source: Source
  output: ImageData
}

async function loadImage(file: File): Promise<Loaded> {
  const bitmap = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Canvas no disponible')
    ctx.drawImage(bitmap, 0, 0)

    const original = ctx.getImageData(0, 0, canvas.width, canvas.height)
    return {
      name: file.name.replace(/\.[^.]+$/, ''),
      source: prepareSource(original),
      output: new ImageData(canvas.width, canvas.height),
    }
  } finally {
    bitmap.close()
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latestLoad = useRef(0)
  const [image, setImage] = useState<Loaded | null>(null)
  const [level, setLevel] = useState(128)
  const [error, setError] = useState('')

  const render = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || !image) return
    // Cambiar width/height borra el canvas, así que solo se hace si difiere.
    if (canvas.width !== image.source.width) canvas.width = image.source.width
    if (canvas.height !== image.source.height) canvas.height = image.source.height
    applyThreshold(image.source, level, image.output)
    canvas.getContext('2d')?.putImageData(image.output, 0, 0)
  }, [image, level])

  // Como máximo un redibujado por fotograma mientras se mueve el slider.
  useEffect(() => {
    const frame = requestAnimationFrame(render)
    return () => cancelAnimationFrame(frame)
  }, [render])

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = '' // permite volver a elegir el mismo archivo
    if (!file) return

    const id = ++latestLoad.current
    setError('')
    try {
      const loaded = await loadImage(file)
      if (id === latestLoad.current) setImage(loaded)
    } catch {
      if (id === latestLoad.current) {
        setError('No se pudo abrir: formato no válido o imagen demasiado grande.')
      }
    }
  }

  function handleExport() {
    if (!image) return
    render() // garantiza que el canvas refleja el valor actual del slider
    canvasRef.current?.toBlob((blob) => {
      if (!blob) {
        setError('No se pudo generar el PNG.')
        return
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${image.name}-threshold-${level}.png`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }

  return (
    <main className="app">
      <header>
        <h1>Distort</h1>
        <span>Unidad de umbral / 01</span>
      </header>

      <section className="stage">
        {image ? (
          <canvas ref={canvasRef} aria-label="Vista previa" />
        ) : (
          <p>Sin señal — carga una imagen</p>
        )}
      </section>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <footer>
        <label className="button">
          Cargar imagen
          <input type="file" accept="image/*" onChange={handleFile} />
        </label>

        <div className="control">
          <label htmlFor="level">Threshold</label>
          <input
            id="level"
            type="range"
            min={0}
            max={255}
            value={level}
            disabled={!image}
            onChange={(e) => setLevel(Number(e.target.value))}
          />
          <output htmlFor="level">{String(level).padStart(3, '0')}</output>
        </div>

        <button className="button" onClick={handleExport} disabled={!image}>
          Exportar PNG
        </button>

        <p className="meta">
          {image
            ? `${image.name} · ${image.source.width}×${image.source.height} px`
            : '—'}
        </p>
      </footer>
    </main>
  )
}
