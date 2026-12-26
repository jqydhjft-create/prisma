import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { ArrowUpRight, Menu, Mouse, Scan, X } from 'lucide-react'
import { media } from '@/data/media'
import { Exhibit } from './ModelView'
import { Paper } from './Paper'
import layout from './layout.json'
import './room.css'

// Coordinates are relative to the uncropped 4:3 camera, including the hit areas.
// Separate the wall from the desk so targets follow their own depth plane.
// Blender exports the mesh silhouette separately from each physical base.
function hitArea([x, y, width, height]: number[], padX: number, padY: number) {
  return [x, y, width + 2 * padX, height + 2 * padY] as const
}
const objects = {
  island: ['潮汐岛 · 灯塔引航', 0.486, 0.455, 0.139, 0.131],
  aster: ['ASTER 02 机械臂', ...hitArea(layout.items.aster, 0.012, 0.004)],
  jet: ['VX-07 喷气式发动机', ...hitArea(layout.items.jet, 0.006, 0.008)],
  vr: ['VR 眼镜 · 月面探索', 0.726, 0.421, 0.111, 0.102],
  journal: ['手账 · 制作笔记', 0.303, 0.594, 0.175, 0.059],
  books: ['藏书 · 技术笔记', 0.224, 0.539, 0.157, 0.064],
  note: ['便利贴 · 关于我', 0.409, 0.267, 0.052, 0.113],
  particles: ['银河 · 星云粒子场', 0.318, 0.278, 0.089, 0.132],
  assembly: [
    '相机 · 镜头装配训练',
    layout.assembly[0],
    layout.assembly[1],
    layout.assembly[2],
    layout.assembly[3],
  ],
  lamp: ['台灯 · 切到夜晚', 0.583, 0.211, 0.091, 0.118],
} as const
type Key = keyof typeof objects
const keys = Object.keys(objects) as Key[]
const wall: Key[] = ['note', 'assembly', 'particles']
const also = [
  ['lamp', 0.626, 0.496, 0.087, 0.05],
  ['island', 0.519, 0.535, 0.125, 0.041],
  ['jet', ...hitArea(layout.items.jetBase, 0.002, 0.003)],
  ['aster', ...hitArea(layout.items.asterBase, 0.002, 0.003)],
  ['vr', 0.724, 0.492, 0.067, 0.055],
] as const
const limited = !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))
const viewport = () => ({ w: innerWidth, h: innerHeight })
const [jetLeft, jetTop, jetWidth, jetHeight] = layout.jetCrop

// Project the four video corners onto the actual LCD vertices exported by Blender.
function lcd(w: number, h: number) {
  const [d, c, b, a] = layout.display.map(([x, y]) => [x * w, y * h])
  const u = b[0] - c[0],
    v = d[0] - c[0],
    s = b[1] - c[1],
    t = d[1] - c[1]
  const dx = a[0] - b[0] + c[0] - d[0],
    dy = a[1] - b[1] + c[1] - d[1]
  const p = (dx * t - v * dy) / (u * t - s * v),
    q = (u * dy - dx * s) / (u * t - s * v)
  return (
    'matrix3d(' +
    [
      (b[0] * (1 + p) - a[0]) / 384,
      (b[1] * (1 + p) - a[1]) / 384,
      0,
      p / 384,
      (d[0] * (1 + q) - a[0]) / 216,
      (d[1] * (1 + q) - a[1]) / 216,
      0,
      q / 216,
      0,
      0,
      1,
      0,
      a[0],
      a[1],
      0,
      1,
    ].join(',') +
    ')'
  )
}

function Display({ w, h, paused }: { w: number; h: number; paused: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = ref.current!
    function play() {
      if (paused || reduce.matches || document.hidden) video.pause()
      else void video.play().catch(() => {}) // The baked image stays visible if playback is blocked.
    }
    play()
    document.addEventListener('visibilitychange', play)
    reduce.addEventListener('change', play)
    return () => {
      video.pause()
      document.removeEventListener('visibilitychange', play)
      reduce.removeEventListener('change', play)
    }
  }, [paused])
  return (
    <video
      ref={ref}
      className="desk-screen"
      aria-hidden
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      style={{ transform: lcd(w, h) }}
      onPlaying={(e) => e.currentTarget.classList.add('playing')}
      src={media('room/island.mp4')}
    />
  )
}

interface Props {
  night: boolean
  setNight: (on: boolean) => void
  launch: (id: string) => void
}
export function Room({ night, setNight, launch }: Props) {
  const [{ w, h }, resize] = useState(viewport)
  const [pan, setPan] = useState<number | null>(null)
  const [menu, setMenu] = useState(false)
  const [hints, setHints] = useState(false)
  const [focus, setFocus] = useState<Key | null>(null)
  const [seen, setSeen] = useState(false)
  const [hover, setHover] = useState<Key | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)
  const world = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const drag = useRef<{ x: number; y: number; start: number; moved: boolean } | null>(null)
  const prior = useRef<HTMLElement | null>(null)
  const [single] = useState(() => limited || reduce.matches)
  const parallax = !single && w >= 720
  const sky = night ? 'night' : 'day'
  const file = (layer: string) => media('room/' + sky + layer + '.webp')
  // Keep the camera shelf and open journal in the same frame, including ultrawide screens.
  const viewWidth = Math.min(w, h * 2.02)
  const width = Math.ceil(Math.max(viewWidth, (h * 4) / 3) + (parallax ? 24 : 0))
  const height = width * 0.75
  const margin = parallax ? 11 : 0
  const initialPan = w / width >= 0.32 ? Math.min(0.489, 0.244 + w / (2 * width)) : 0.489
  const x = clamp((pan ?? initialPan) * width, viewWidth / 2 + margin, width - viewWidth / 2 - margin)
  const headroom = (layout.assembly[1] - layout.assembly[3] / 2) * height
  const cropTop = clamp(
    headroom - Math.max(14, h * 0.026),
    margin * 0.75,
    Math.max(margin * 0.75, height - h - margin * 0.75),
  )
  const y = h / 2 + cropTop
  const current = focus && objects[focus]
  // Include the gap and the entire illuminated base while easing into the close-up.
  const targetX = focus === 'assembly' ? layout.lens[0] : current?.[1]
  const targetY =
    focus === 'assembly' ? layout.lens[1] : focus === 'jet' ? layout.items.jet[1] + 0.018 : current?.[2]
  const factor =
    focus === 'assembly'
      ? Math.min(w / (0.084 * width), h / (0.091 * height))
      : focus === 'island'
        ? Math.min(w / (0.134 * width), h / (0.12 * height))
        : focus === 'aster'
          ? Math.min(w / (0.104 * width), h / (0.241 * height))
          : Math.min(w / (0.167 * width), h / (0.19 * height))
  const zoom = focus
    ? Math.max(1, Math.min(factor, focus === 'island' ? 7.6 : focus === 'assembly' ? 6 : 4))
    : 1
  const cx = targetX !== undefined ? clamp(targetX * width, w / (2 * zoom), width - w / (2 * zoom)) : x
  const cy = targetY !== undefined ? clamp(targetY * height, h / (2 * zoom), height - h / (2 * zoom)) : y
  const close = useCallback(() => {
    setMenu(false)
    setFocus(null)
    setHints(false)
    setHover(null)
    requestAnimationFrame(() => prior.current?.focus({ preventScroll: true }))
  }, [])
  useEffect(() => {
    const onResize = () => resize(viewport())
    function keyboard(e: KeyboardEvent) {
      if (e.key === 'Escape') close()
      if (e.key.toLowerCase() === 'h' && !focus && !menu && !e.ctrlKey && !e.metaKey) setHints((v) => !v)
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('keydown', keyboard)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('keydown', keyboard)
    }
  }, [focus, menu, close])

  useEffect(() => {
    if (focus !== 'island' && focus !== 'assembly' && focus !== 'particles') return
    const timer = setTimeout(() => launch(focus), reduce.matches ? 0 : 690)
    return () => clearTimeout(timer)
  }, [focus, launch])

  async function light() {
    if (pending) return
    setError(false)
    setPending(true)
    const next = night ? 'day' : 'night'
    try {
      await Promise.all(
        (single ? [''] : ['-room', '-desk', '-jet']).map((part) => {
          const img = new Image()
          img.src = media('room/' + next + part + '.webp')
          return img.decode()
        }),
      )
      setNight(!night)
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }
  function select(id: Key) {
    prior.current = menu ? toggle.current : (document.activeElement as HTMLElement)
    setMenu(false)
    setSeen(true)
    setHover(null)
    if (id === 'lamp') void light()
    else setFocus(id)
  }
  function move(e: PointerEvent) {
    const state = drag.current
    if (state && e.buttons && width - w > 55) {
      const delta = e.clientX - state.x
      if (Math.hypot(delta, e.clientY - state.y) > 7) state.moved = true
      if (state.moved) {
        setPan(clamp((state.start - delta) / width, w / (2 * width), 1 - w / (2 * width)))
        setSeen(true)
      }
      return
    }
    if (e.pointerType === 'mouse' && parallax && !focus && !reduce.matches) {
      world.current?.style.setProperty('--mx', (1 - (e.clientX * 2) / w).toFixed(3))
      world.current?.style.setProperty('--my', (1 - (e.clientY * 2) / h).toFixed(3))
    }
  }
  const label = (id: Key) => (id === 'lamp' && night ? '台灯 · 切到白天' : objects[id][0])
  function spot(id: Key, box: readonly number[], extra = false) {
    const [u, v, bw, bh] = box
    return (
      <button
        key={id + (extra ? '-extra' : '')}
        data-item={id}
        className="desk-hit"
        aria-label={label(id)}
        aria-hidden={extra}
        tabIndex={extra ? -1 : 0}
        style={{ left: u * 100 + '%', top: v * 100 + '%', width: bw * 100 + '%', height: bh * 100 + '%' }}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') setHover(id)
        }}
        onPointerLeave={() => setHover(null)}
        onFocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) setPan(u)
        }}
        // A browser may suppress the compatibility click immediately after a swipe.
        // Give native clicks priority and avoid sending one into a newly opened view.
        onPointerUp={(e) => {
          if (e.pointerType !== 'touch' || !e.isPrimary || !drag.current || drag.current.moved) return
          if (Math.hypot(e.clientX - drag.current.x, e.clientY - drag.current.y) > 7) return
          const tap = drag.current
          window.setTimeout(() => {
            if (world.current && tap === drag.current && !tap.moved) {
              drag.current = null
              select(id)
            }
          }, 100)
        }}
        onClick={() => select(id)}
      >
        {!extra && (
          <span
            className={'desk-pin' + (hover === id ? ' over' : '')}
            style={
              id === 'assembly'
                ? {
                    position: 'absolute',
                    left: 50 + (100 * (layout.lens[0] - u)) / bw + '%',
                    top: 50 + (100 * (layout.lens[1] - v)) / bh + '%',
                    margin: '-8.5px',
                  }
                : undefined
            }
          >
            <span>
              {label(id)}
              {id === 'particles' && <small>摄影 · ESO</small>}
            </span>
          </span>
        )}
      </button>
    )
  }
  function hits(back: boolean) {
    return (
      <>
        {keys
          .filter((id) => wall.includes(id) === back)
          .map((id) => spot(id, objects[id].slice(1) as number[]))}
        {also.filter(([id]) => wall.includes(id) === back).map(([id, ...box]) => spot(id, box, true))}
      </>
    )
  }
  return (
    <main
      className={'desk' + (focus ? ' zoomed' : '') + (hints ? ' hints' : '') + (night ? ' night' : '')}
      style={{ '--hover-period': layout.hover.seconds + 's' } as CSSProperties}
      aria-label="Lvsi 的交互书桌"
    >
      <div
        className="desk-view"
        inert={!!focus || menu}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return
          drag.current = { x: e.clientX, y: e.clientY, start: x, moved: false }
          if (width - w > 55) (e.target as Element).setPointerCapture(e.pointerId)
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
        onClickCapture={(e) => {
          if (drag.current?.moved && e.detail) e.stopPropagation()
          drag.current = null
        }}
        onPointerMove={move}
        onPointerLeave={() => {
          world.current?.style.removeProperty('--mx')
          world.current?.style.removeProperty('--my')
        }}
      >
        {width < w && (
          <div
            className="desk-wings"
            style={{
              backgroundImage: (single ? [''] : ['-desk', '-room'])
                .map((suffix) => 'url("' + file(suffix) + '")')
                .join(','),
            }}
          />
        )}
        <div
          className="desk-world"
          ref={world}
          style={{
            width,
            height,
            transform:
              'translate(' + (w / 2 - zoom * cx) + 'px,' + (h / 2 - zoom * cy) + 'px) scale(' + zoom + ')',
          }}
        >
          <div className="desk-depth back">
            <img alt="" fetchPriority="high" draggable={false} src={file(single ? '' : '-room')} />
            {hits(true)}
          </div>
          <div className="desk-depth front">
            {!single && <img alt="" fetchPriority="high" draggable={false} src={file('-desk')} />}
            {!single && (
              <img
                className="desk-jet"
                alt=""
                draggable={false}
                src={file('-jet')}
                style={{
                  left: jetLeft + '%',
                  top: jetTop + '%',
                  width: jetWidth + '%',
                  height: jetHeight + '%',
                  '--lift': height * layout.hover.screenLift + 'px',
                } as CSSProperties}
              />
            )}
            {!limited && <Display w={width} h={height} paused={!!focus || menu} />}
            {hits(false)}
          </div>
        </div>
      </div>
      {pending && (
        <div className="desk-status" role="status">
          正在切换光线…
        </div>
      )}
      {error && (
        <div className="desk-status" role="alert">
          光线切换失败，请重试
        </div>
      )}
      {!focus && (
        <>
          <h1 className="desk-sign" lang="en">
            Lvsi
          </h1>
          <div className="desk-tools">
            <button
              aria-label="标出可互动的物件"
              title="标出可互动的物件 (H)"
              aria-pressed={hints}
              onClick={() => {
                setHints(!hints)
                setMenu(false)
                setSeen(true)
              }}
            >
              <Scan size={19} />
            </button>
            <button
              ref={toggle}
              aria-label={menu ? '收起目录' : '书桌目录'}
              aria-expanded={menu}
              onClick={() => {
                prior.current = toggle.current
                setMenu(!menu)
                setSeen(true)
              }}
            >
              {menu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
          {!menu && !seen && (
            <div className="desk-tip">
              <Mouse size={15} />
              {width - w > 55 ? '左右拖动，点选物件' : '点击物件探索'}
            </div>
          )}
          {menu && (
            <div className="desk-scrim" onClick={close}>
              <nav className="desk-nav" aria-label="书桌目录" onClick={(e) => e.stopPropagation()}>
                {keys.map((id) => (
                  <button key={id} onClick={() => select(id)}>
                    {label(id)}
                  </button>
                ))}
                <a href="#archive">
                  浏览完整作品集 <ArrowUpRight size={15} />
                </a>
                <small className="desk-credit">
                  银河摄影{' '}
                  <a
                    href="https://www.eso.org/public/images/santerne-3_6-milkyway/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    ESO
                  </a>{' '}
                  ·{' '}
                  <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
                    CC BY 4.0
                  </a>{' '}
                  · 裁切调色
                </small>
              </nav>
            </div>
          )}
        </>
      )}
      {focus && (focus === 'journal' || focus === 'note' || focus === 'books') && (
        <Paper kind={focus} close={close} />
      )}
      {focus && (focus === 'aster' || focus === 'jet' || focus === 'vr') && (
        <Exhibit model={focus} night={night} close={close} />
      )}
      {focus && (focus === 'island' || focus === 'assembly' || focus === 'particles') && (
        <button className="desk-cancel" aria-label="取消进入" onClick={close} />
      )}
    </main>
  )
}
