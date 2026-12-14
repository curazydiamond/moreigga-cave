import { useEffect, useRef } from 'react'

interface Star {
  x: number
  y: number
  r: number
  a: number
  speed: number
  phase: number
  hue: number
}

export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let width = 0
    let height = 0
    let stars: Star[] = []
    let frame = 0
    let raf = 0

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(260, Math.floor((width * height) / 9500))
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.15 + 0.2,
        a: Math.random() * 0.55 + 0.15,
        speed: Math.random() * 0.45 + 0.15,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() > 0.84 ? 160 : Math.random() > 0.68 ? 205 : 220,
      }))
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      for (const s of stars) {
        const twinkle = reduce ? s.a : s.a * (0.66 + Math.sin(frame * 0.012 * s.speed + s.phase) * 0.34)
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
        ctx.fillStyle = `hsla(${s.hue}, 90%, ${s.hue === 160 ? 78 : 86}%, ${Math.max(0.05, twinkle)})`
        ctx.fill()
      }
      if (!reduce) {
        frame += 1
        raf = window.requestAnimationFrame(draw)
      }
    }

    resize()
    draw()
    window.addEventListener('resize', resize)
    return () => {
      window.removeEventListener('resize', resize)
      window.cancelAnimationFrame(raf)
    }
  }, [])

  return <canvas ref={ref} className="starfield" aria-hidden="true" />
}
