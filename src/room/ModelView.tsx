import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { media } from '@/data/media'

const data = {
  aster: ['ASTER 02', '机械臂', '移动指针控制腕部 · 拖动旋转', '握拳', '松开', 0.66],
  jet: ['VX-07', '喷气式发动机', '移动指针偏转喷口 · 拖动旋转', '启动', '停机', 1.28],
  vr: ['VR', '虚拟现实眼镜', '移动指针查看反光 · 拖动旋转', '查看内侧', '查看正面', 1.16],
} as const

export type Model = keyof typeof data
interface Props {
  model: Model
  night: boolean
  close: () => void
}
export function Exhibit({ model, night, close }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const shadow = useRef<HTMLDivElement>(null)
  const controller = useRef<{ set: (active: boolean, exploded: boolean) => void } | null>(null)
  const [rendered, setRendered] = useState(false)
  const [backdrop, setBackdrop] = useState(false)
  const [failed, setFailed] = useState(false)
  const [active, setActive] = useState(false)
  const [exploded, setExploded] = useState(false)
  const [number, name, hint, start, end, aspect] = data[model]
  const src = media('room/' + model + (night ? '-night' : '') + '.webp')
  const ready = rendered && backdrop && !failed
  function toggle() {
    setActive((v) => !v)
    if (model === 'jet') setExploded(false)
  }
  useEffect(() => {
    const node = canvas.current!
    const events = new AbortController()
    const { signal } = events
    const fail = () => {
      if (!signal.aborted) setFailed(true)
      events.abort()
    }
    async function mount() {
      const { mountExhibit } = await import('./exhibit')
      if (signal.aborted) return
      const api = await mountExhibit(
        node,
        shadow.current,
        model,
        night,
        signal,
        () => {
          if (!signal.aborted) setRendered(true)
        },
        fail,
        (hit) => {
          if (!hit) return close()
          setActive((a) => !a)
          if (model === 'jet') setExploded(false)
        },
      )
      if (!signal.aborted) controller.current = api
    }
    node.focus({ preventScroll: true })
    void mount().catch(fail)
    return () => {
      events.abort()
      controller.current = null
    }
  }, [model, night, close])
  useEffect(() => {
    controller.current?.set(active, exploded)
  }, [active, exploded])
  return (
    <section
      className={'exhibit ex-' + model + (ready ? ' ready' : '')}
      role="dialog"
      aria-modal="true"
      aria-label={number + ' ' + name}
    >
      {!ready && <button className="desk-cancel" onClick={close} aria-label="取消预览" />}
      <div className={'ex-stage' + (exploded ? ' split' : '')}>
        <div className="ex-cover" style={{ backgroundImage: 'url("' + src + '")' }} />
        <img
          alt=""
          draggable={false}
          src={src}
          style={{ height: 'max(56.25vw,min(100dvh,' + 100 / aspect + 'vw))' }}
          onLoad={() => setBackdrop(true)}
          onError={() => setFailed(true)}
        />
        {model === 'jet' && <div className="jet-shadow" ref={shadow} aria-hidden />}
        <canvas tabIndex={0} ref={canvas} aria-label={name + '，' + hint} />
      </div>
      <div className="ex-title">
        <button className="desk-back" onClick={close}>
          <ArrowLeft size={17} /> 书桌
        </button>
        <h2>
          {number} <span>{name}</span>
        </h2>
      </div>
      <div className="ex-foot">
        <p role="status">{failed ? '无法开启实时预览，已保留静态画面' : ready ? hint : '正在加载模型…'}</p>
        {(ready || model !== 'aster') && (
          <div className="ex-controls">
            {ready && (
              <>
                <button aria-pressed={active} onClick={toggle}>
                  {active ? end : start}
                </button>
                {model === 'jet' && (
                  <button
                    aria-pressed={exploded}
                    onClick={() => {
                      setActive(false)
                      setExploded(!exploded)
                    }}
                  >
                    {exploded ? '组装' : '拆解'}
                  </button>
                )}
              </>
            )}
            {model !== 'aster' && (
              <a href={model === 'jet' ? '#works/jet' : '#works/lunar'}>
                {model === 'jet' ? '进入试车舱' : '月面探索'}
                <ArrowUpRight size={16} />
              </a>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
