import { useEffect, useRef, useState } from 'react'
import { Magnet, Orbit, Pause, Play, RotateCcw } from 'lucide-react'
import { createField, initial, maxCount } from './field'
import './particles.css'

export default function Particles({ hidden = false }: { hidden?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const field = useRef<ReturnType<typeof createField> | null>(null)
  const [config, setConfig] = useState(initial)
  const settings = useRef(initial)
  const [fps, setFps] = useState(0)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (error) return
    const fail = () => setError(true)
    const frame = requestAnimationFrame(() => {
      try {
        field.current = createField(canvas.current!, setFps, fail)
        field.current.update(settings.current)
      } catch (e) {
        console.warn('星云渲染器初始化失败', e)
        fail()
      }
    })
    return () => {
      cancelAnimationFrame(frame)
      field.current?.dispose()
      field.current = null
    }
  }, [error])

  useEffect(() => {
    field.current?.update({ ...settings.current, paused: hidden || settings.current.paused })
  }, [hidden])

  function change(patch: Partial<typeof initial>, reset = false) {
    const next = { ...config, ...patch }
    settings.current = next
    setConfig(next)
    field.current?.update(next, reset)
  }

  if (error)
    return (
      <div className="particle-field particle-error" role="alert">
        <p>无法显示星云。请确认浏览器支持 WebGL 2 并开启了图形加速。</p>
        <button
          type="button"
          onClick={() => {
            change(initial)
            setError(false)
          }}
        >
          重新加载
        </button>
      </div>
    )

  return (
    <div className="particle-field">
      <canvas
        ref={canvas}
        aria-label="星云粒子场。按住并拖动可吸引或扰动粒子。"
        onPointerDown={(e) => {
          if (!e.isPrimary || config.paused) return
          e.currentTarget.setPointerCapture(e.pointerId)
          field.current?.point(e.clientX, e.clientY)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) field.current?.point(e.clientX, e.clientY)
        }}
        onPointerUp={() => field.current?.release()}
        onPointerCancel={() => field.current?.release()}
        onLostPointerCapture={() => field.current?.release()}
      />
      <div className="particle-meter">{config.paused ? '已暂停' : (fps || '—') + ' FPS'}</div>
      <div className="particle-buttons">
        <button
          type="button"
          aria-label={config.paused ? '继续播放' : '暂停动画'}
          title={config.paused ? '继续播放' : '暂停动画'}
          onClick={() => change({ paused: !config.paused })}
        >
          {config.paused ? <Play size={17} /> : <Pause size={17} />}
        </button>
        <button type="button" aria-label="重置星云" title="重置星云" onClick={() => change(initial, true)}>
          <RotateCcw size={17} />
        </button>
      </div>
      <div className="particle-bottom">
        <p>
          {config.paused
            ? '继续播放后可拖动星云'
            : '按住拖动，' + (config.attract ? '吸引粒子' : '扰动粒子')}
        </p>
        <div className="particle-controls">
          <div className="particle-modes" role="group" aria-label="交互模式">
            <button type="button" aria-pressed={config.attract} onClick={() => change({ attract: true })}>
              <Magnet size={16} />
              吸引
            </button>
            <button type="button" aria-pressed={!config.attract} onClick={() => change({ attract: false })}>
              <Orbit size={16} />
              扰动
            </button>
          </div>
          <label>
            粒子量 <span>{config.count} 万</span>
            <input
              type="range"
              min={5}
              max={maxCount}
              step={5}
              value={config.count}
              aria-valuetext={config.count + ' 万'}
              onChange={(e) => change({ count: e.currentTarget.valueAsNumber })}
            />
          </label>
          <label>
            速度 <span>{config.speed.toFixed(2)}×</span>
            <input
              type="range"
              min={0.25}
              max={3}
              step={0.25}
              value={config.speed}
              aria-valuetext={config.speed + ' 倍'}
              onChange={(e) => change({ speed: e.currentTarget.valueAsNumber })}
            />
          </label>
        </div>
      </div>
    </div>
  )
}
