import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, Box, Download, Menu, Rotate3D, RotateCcw, X } from 'lucide-react'
import type { createScene } from '@/headset/scene'
import { media } from '@/data/media'

const nav = [
  ['首页', '#home'],
  ['精选作品', '#works'],
  ['技术笔记', '#notes'],
  ['关于我', '#about'],
]

function Navigation() {
  const [open, setOpen] = useState(false)
  return (
    <header
      className="wrap topbar"
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false)
      }}
    >
      <a href="#home" className="brand" onClick={() => setOpen(false)}>
        <img alt="" src={media('mark.svg')} />
        Lvsi
      </a>
      <nav id="nav" aria-label="主导航" className={open ? 'opened' : ''}>
        {nav.map(([label, id]) => (
          <a key={id} href={id} onClick={() => setOpen(false)}>
            {label}
          </a>
        ))}
      </nav>
      <a className="pill get-in-touch" href="#contact" onClick={() => setOpen(false)}>
        联系我 <ArrowUpRight size={18} />
      </a>
      <button
        className="menu"
        aria-controls="nav"
        aria-label={open ? '收起导航' : '展开导航'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </header>
  )
}

function Viewer({ paused }: { paused: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof createScene> | null>(null)
  const [mode, setMode] = useState<'loading' | 'active' | 'still'>('loading')
  const [wire, setWire] = useState(false)
  useEffect(() => {
    const target = canvas.current!
    let disposed = false
    const fail = () => {
      if (!disposed) {
        scene.current?.pause(true)
        setMode('still')
      }
    }
    target.addEventListener('webglcontextlost', fail)
    import('@/headset/scene')
      .then(({ createScene }) => {
        if (disposed) return
        if (!target.getContext('webgl2', { alpha: true, antialias: true })) return fail()
        scene.current = createScene(target)
        setMode('active')
      })
      .catch(fail)
    return () => {
      disposed = true
      target.removeEventListener('webglcontextlost', fail)
      scene.current?.dispose()
      scene.current = null
    }
  }, [])
  useEffect(() => {
    if (mode === 'active') scene.current?.pause(paused)
  }, [mode, paused])
  return (
    <div className="viewer">
      <div className="display-model">
        <canvas
          ref={canvas}
          tabIndex={mode === 'active' ? 0 : -1}
          aria-label="VR 头显模型。拖动或按方向键旋转，按 Home 复位。"
        />
        {mode !== 'active' && <img src={media('headset.webp')} alt="银色 VR 头显的渲染图" />}
      </div>
      {mode === 'active' && (
        <div className="viewer-tools">
          <span>
            <Rotate3D size={18} />
            拖动旋转
          </span>
          <button
            type="button"
            aria-pressed={wire}
            onClick={() => {
              scene.current?.toggleWire(!wire)
              setWire(!wire)
            }}
          >
            <Box size={16} />
            {wire ? '实体模式' : '线框模式'}
          </button>
          <button
            type="button"
            title="视角复位"
            aria-label="头显视角复位"
            onClick={() => scene.current?.reset()}
          >
            <RotateCcw size={16} />
          </button>
        </div>
      )}
    </div>
  )
}

function Stars() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    let seed = 380
    function random() {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let i = 0; i < 1600; i++) {
      const x = random() * 2350,
        y = random() * 1100
      const r = 0.28 + random() ** 6 * 1.48
      const alpha = 0.18 + 0.63 * random()
      ctx.fillStyle = 'rgba(207,224,255,' + alpha + ')'
      if (r > 1.635) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, 7)
        g.addColorStop(0, '#86b8ff66')
        g.addColorStop(1, '#3573ff00')
        ctx.fillStyle = g
        ctx.fillRect(x - 12, y - 12, 24, 24)
        ctx.fillStyle = '#deefff'
      }
      ctx.beginPath()
      ctx.arc(x, y, r, 0, 2 * Math.PI)
      ctx.fill()
    }
    return () => ctx.clearRect(0, 0, canvas.width, canvas.height)
  }, [])
  return <canvas aria-hidden="true" ref={ref} width="2350" height="1100" className="stars" />
}

export function Hero({ paused }: { paused: boolean }) {
  return (
    <section id="home" className="hero">
      <Stars />
      <img className="ridge" src={media('ridge.webp')} alt="" />
      <Navigation />
      <div className="wrap lead">
        <div className="intro">
          <div className="available">
            <i /> OPEN TO WORK
          </div>
          <h1>
            你好，我是 <span>Lvsi</span>
          </h1>
          <h2>虚拟现实与 3D 交互开发</h2>
          <p>
            虚拟现实技术专业在读，关注空间交互与实时渲染。
            <br className="intro-break" />
            正在寻找 VR / XR 开发机会。
          </p>
          <div className="actions">
            <a className="pill primary" href="#works">
              查看作品 <ArrowDown size={18} />
            </a>
            <a className="pill outline" href={media('Lvsi-XR.pdf')} download="Lvsi-XR.pdf">
              <Download size={17} />
              下载简历
            </a>
          </div>
        </div>
        <Viewer paused={paused} />
      </div>
    </section>
  )
}
