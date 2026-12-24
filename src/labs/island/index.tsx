import { useEffect, useRef, useState, type PointerEvent } from 'react'
import {
  Check,
  Droplet,
  Focus,
  Map,
  Moon,
  RotateCcw,
  Sun,
  Wind,
  TowerControl,
  Footprints,
  LockKeyhole,
  Gamepad2,
  MousePointerClick,
  Move,
} from 'lucide-react'
import { Fallback } from '../Film'
import { explore, start } from './island'
import { stations } from './route'
import './island.css'

const icons = { oil: Droplet, mill: Wind, tower: TowerControl }
export default function Island({ hidden = false }: { hidden?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const app = useRef<ReturnType<typeof explore> | null>(null)
  const [status, setStatus] = useState(start)
  const [error, setError] = useState(false)
  const [ready, setReady] = useState(false)
  const isHidden = useRef(hidden)
  useEffect(() => {
    if (error) return
    const fail = () => setError(true)
    const id = requestAnimationFrame(() => {
      try {
        const instance = explore(canvas.current!, setStatus, fail)
        app.current = instance
        instance.suspend(isHidden.current)
        setReady(true)
      } catch (e) {
        console.warn('Island', e)
        fail()
      }
    })
    return () => {
      cancelAnimationFrame(id)
      app.current?.dispose()
      app.current = null
    }
  }, [error])
  useEffect(() => {
    isHidden.current = hidden
    app.current?.suspend(hidden)
  }, [hidden])
  const done = status.visited.length
  const useAction = stations.find((s) => s.key === status.nearby)
  function steer(e: PointerEvent<HTMLDivElement>) {
    const target = e.currentTarget
    if (e.type === 'pointerdown') {
      if (e.button !== 0) return
      canvas.current?.focus({ preventScroll: true })
      target.setPointerCapture(e.pointerId)
    }
    let x = 0,
      y = 0
    if (e.type !== 'lostpointercapture') {
      if (!target.hasPointerCapture(e.pointerId)) return
      const r = target.getBoundingClientRect()
      x = (e.clientX - r.x - r.width / 2) / (r.width * 0.312)
      y = (e.clientY - r.y - r.height / 2) / (r.height * 0.312)
      const d = Math.hypot(x, y)
      if (d < 0.135) x = y = 0
      else if (d > 1) {
        x /= d
        y /= d
      }
    }
    target.style.setProperty('--stick-x', x * 28 + '%')
    target.style.setProperty('--stick-y', y * 28 + '%')
    app.current?.steer(x, y)
  }
  if (error)
    return (
      <Fallback
        id="island"
        hidden={hidden}
        retry={() => {
          setReady(false)
          setStatus(start)
          setError(false)
        }}
      />
    )
  return (
    <div className="isle">
      <canvas
        tabIndex={0}
        ref={canvas}
        aria-label="潮汐岛。拖动旋转，滚轮缩放。按 1 去渔村，2 去风车，3 去灯塔。手动模式用 WASD 行走，E 互动。"
      />
      {stations.map(({ key, name }, i) => (
        <button
          className="isle-spot"
          aria-label={'前往' + name}
          data-waypoint={key}
          disabled={status.moving}
          key={key}
          data-done={status.visited.includes(key)}
          onClick={() => app.current?.walk(key)}
        >
          {status.visited.includes(key) ? (
            <Check size={14} />
          ) : key === 'tower' && done < 2 ? (
            <LockKeyhole size={14} />
          ) : (
            i + 1
          )}
        </button>
      ))}
      {ready ? (
        <>
          <div className="isle-top">
            <div className="isle-goal">
              {status.plan ? '关卡灰盒' : '灯塔引航'}
              <span>{done} / 3</span>
            </div>
            <div className="isle-actions">
              <button
                title="切换手动行走和自动寻路"
                aria-label={status.manual ? '自动寻路' : '手动行走'}
                aria-pressed={status.manual}
                disabled={status.moving}
                onClick={() => app.current?.manual()}
              >
                {status.manual ? <MousePointerClick size={16} /> : <Gamepad2 size={16} />}
                {status.manual ? '寻路' : '手动'}
              </button>
              <button aria-pressed={status.plan} onClick={() => app.current?.setPlan(!status.plan)}>
                <Map size={17} />
                {status.plan ? '实景' : '灰盒'}
              </button>
              <button
                title="跟随角色"
                aria-label="跟随角色"
                aria-pressed={status.follow}
                onClick={() => app.current?.follow()}
              >
                <Footprints size={17} />
              </button>
              <button
                title="切换昼夜"
                aria-label="切换昼夜"
                aria-pressed={status.night}
                disabled={status.plan}
                onClick={() => app.current?.night()}
              >
                {status.night ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <button title="视角复位" aria-label="小岛视角复位" onClick={() => app.current?.home()}>
                <Focus size={17} />
              </button>
              <button title="重新出发" aria-label="重新出发" onClick={() => app.current?.reset()}>
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
          {status.plan && (
            <div className="isle-key">
              <i />
              步道
              <i />
              台阶<strong>{status.visited.includes('mill') ? '吊桥已接通' : '吊桥未接通'}</strong>
            </div>
          )}
          {status.manual ? (
            <div className="isle-explore">
              <div
                className="isle-stick"
                onPointerDown={steer}
                onPointerMove={steer}
                onLostPointerCapture={steer}
                aria-hidden
              >
                <span>
                  <Move size={17} />
                </span>
              </div>
              <div className="isle-help">
                <p role="status">{status.hint}</p>
                <small>摇杆或 WASD 行走 · E 互动</small>
              </div>
              <button className="isle-use" disabled={!useAction} onClick={() => app.current?.interact()}>
                {useAction?.goal ?? '互动'}
              </button>
            </div>
          ) : (
            <div className="isle-bottom">
              <div role="status">{status.hint}</div>
              <div className="isle-route">
                {stations.map(({ key, goal }, i) => {
                  const Icon = icons[key]
                  return (
                    <button
                      key={key}
                      disabled={status.moving}
                      onClick={() => app.current?.walk(key)}
                      aria-label={goal}
                      data-done={status.visited.includes(key)}
                      data-locked={key === 'tower' && done < 2}
                    >
                      {status.visited.includes(key) ? <Check size={16} /> : <Icon size={16} />}
                      <span>{goal}</span>
                      <kbd>{i + 1}</kbd>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="isle-wait">正在搭建潮汐岛…</div>
      )}
    </div>
  )
}
