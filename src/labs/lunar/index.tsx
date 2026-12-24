import { useEffect, useRef, useState } from 'react'
import { Check, MapPin, RotateCcw, Glasses } from 'lucide-react'
import { explore, sites, type Status } from './experience'
import './lunar.css'

export default function LunarTraverse() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const app = useRef<ReturnType<typeof explore> | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const element = canvas.current
        if (!element?.getContext('webgl2', { antialias: true })) {
          setError(true)
          return
        }
        app.current = explore(element, setStatus)
      } catch (error) {
        console.error(error)
        setError(true)
      }
    })
    return () => {
      cancelAnimationFrame(frame)
      app.current?.dispose()
      app.current = null
    }
  }, [])

  const count = status?.seen.length ?? 0
  return (
    <div className="lunar-view">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="月面基地。拖动或使用方向键环顾，按数字键 1 至 3 传送，按 0 回到着陆区。"
      />
      {error || !status ? (
        <p role="status" className="lunar-loading">
          {error ? '无法加载月面场景，请使用支持 WebGL 2 的浏览器并开启硬件加速。' : '正在生成月面地形…'}
        </p>
      ) : (
        <>
          <div className="lunar-top">
            <div className="lunar-info" role="status">
              <MapPin size={15} />
              {sites[status.site].title}
              <span>
                {count === 3 ? '探索完成' : '已探索'} {count}/3
              </span>
            </div>
            <div className="lunar-buttons">
              {status.xr !== 'unavailable' && (
                <button
                  type="button"
                  disabled={status.xr === 'waiting'}
                  onClick={() => app.current?.toggleXR()}
                >
                  <Glasses size={17} />
                  {status.xr === 'active' ? '退出 VR' : status.xr === 'waiting' ? '连接中' : '进入 VR'}
                </button>
              )}
              <button
                type="button"
                title="重置探索"
                aria-label="重置探索"
                onClick={() => app.current?.visit(0, true)}
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
          <div className="lunar-bottom">
            <p>
              {status.warning ||
                (count === 3 ? '三个站点均已到达，可随时返回着陆区' : '拖动环顾，点击编号传送至各站点')}
            </p>
            <div className="lunar-nav" role="group" aria-label="选择传送位置">
              {sites.map((site, i) => (
                <button
                  type="button"
                  key={i}
                  aria-pressed={i === status.site}
                  onClick={() => app.current?.visit(i)}
                >
                  {i > 0 && <span>{status.seen.includes(i) ? <Check size={13} /> : i}</span>}
                  {site.title}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
