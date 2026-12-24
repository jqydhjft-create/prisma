import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Focus, RotateCcw, Undo2 } from 'lucide-react'
import { createStage, type View } from './stage'
import { tasks } from './lens'
import './assembly.css'

export default function AssemblyLab() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const label = useRef<HTMLButtonElement>(null)
  const controls = useRef<ReturnType<typeof createStage> | null>(null)
  const [state, setState] = useState<View>({ step: 0, message: '' })
  const [error, setError] = useState(false)
  const done = state.step === tasks.length
  const task = tasks[state.step]
  useEffect(() => {
    if (error) return
    const fail = () => setError(true)
    try {
      controls.current = createStage(canvas.current!, label.current!, setState, fail)
    } catch (err) {
      console.warn('镜头装配场景无法初始化', err)
      fail()
    }
    return () => {
      controls.current?.dispose()
      controls.current = null
    }
  }, [error])

  if (error)
    return (
      <div className="assembly-lab assembly-error">
        <p>此场景需要 WebGL 2，请开启浏览器图形加速后重试。</p>
        <button
          type="button"
          onClick={() => {
            setState({ step: 0, message: '' })
            setError(false)
          }}
        >
          重新加载
        </button>
      </div>
    )

  const hints: Record<string, string> = {
    early: '还差一点，将零件拖到蓝色虚线处再松手',
    wrong: '请先安装' + task,
    drag: '沿镜头方向拖到蓝色虚线处',
    snap: '已对齐，松手即可吸附',
  }
  return (
    <div className="assembly-lab">
      <canvas ref={canvas} aria-label="35 毫米摄影镜头分解模型，拖动空白区域可旋转，滚轮缩放。" />
      <div className="assembly-head">
        <div>
          <strong>{done ? '镜头装配完成' : '35 mm 定焦镜头'}</strong>
          <span>
            {state.step} / {tasks.length}
          </span>
        </div>
        <div aria-hidden="true">
          {tasks.map((t, i) => (
            <i key={t} data-on={i < state.step} />
          ))}
        </div>
      </div>
      <button
        type="button"
        className="assembly-pin"
        ref={label}
        onClick={() => controls.current?.next()}
        aria-label={task ? '装入' + task : undefined}
        hidden={done}
      >
        <span />
        {task}
      </button>
      <div className="assembly-view">
        <button
          type="button"
          onClick={() => controls.current?.home()}
          title="视角复位"
          aria-label="视角复位"
        >
          <Focus size={18} />
        </button>
      </div>
      <div className="assembly-tools">
        <p role="status" data-snap={state.message === 'snap'}>
          {hints[state.message] ||
            (done ? '拖动查看成品，或重新分解镜头' : <>点击或拖动{task}装入 · 拖动空白处旋转</>)}
        </p>
        <div>
          <button
            type="button"
            title="重新开始"
            aria-label="重新开始"
            onClick={() => controls.current?.reset()}
          >
            <RotateCcw size={17} />
          </button>
          <button
            type="button"
            title="撤销上一步"
            aria-label="撤销上一步"
            disabled={!state.step}
            onClick={() => controls.current?.previous()}
          >
            <Undo2 size={17} />
          </button>
          <button
            type="button"
            className="assembly-next"
            onClick={() => (done ? controls.current?.reset() : controls.current?.next())}
          >
            {done ? (
              <>
                <Check size={17} />
                重新分解
              </>
            ) : (
              <>
                <ArrowLeft size={17} />
                安装{task}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
