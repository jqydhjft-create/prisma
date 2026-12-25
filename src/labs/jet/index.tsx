import { useRef, useState, useEffect } from 'react'
import { Axis3d, Box, Boxes, Expand, Focus, Play, Pause, Clapperboard, X, Gauge, Eclipse } from 'lucide-react'
import { Fallback } from '../Film'
import { initial, runJet } from './jet'
import { sections } from './model'
import { views } from './rig'
import './jet.css'

const details = [
  '进气罩由弧形唇口、吸声内衬和 8 块拼接面板组成。',
  '22 片风扇叶沿半径改变扭转角，亮色前缘勾出后掠轮廓。',
  '上下机匣连同线束分离，露出 6 级压气机转子。',
  '环形燃烧室外侧有分组管路、接头和卡箍。',
  '移开隔热罩，查看 3 级涡轮叶盘和轴。',
  '18 片喷口调节片共用一套网格，各自绕铰点转动。',
]
export default function Jet({ hidden = false }: { hidden?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const app = useRef<ReturnType<typeof runJet> | null>(null)
  const [state, setState] = useState(initial)
  const [failed, fail] = useState(false)
  const [ready, loaded] = useState(false)
  const isHidden = useRef(hidden)
  useEffect(() => {
    if (failed) return
    const start = requestAnimationFrame(() => {
      try {
        const runner = runJet(ref.current!, setState, () => fail(true))
        app.current = runner
        runner.suspend(isHidden.current)
        loaded(true)
      } catch (err) {
        console.warn('VX-07', err)
        fail(true)
      }
    })
    return () => {
      cancelAnimationFrame(start)
      app.current?.dispose()
      app.current = null
    }
  }, [failed])
  useEffect(() => {
    isHidden.current = hidden
    app.current?.suspend(hidden)
  }, [hidden])
  const { open, paused, power, wire, show, part } = state
  const options = open ? ['全览', ...sections.map((s) => s.name)] : views
  if (failed)
    return (
      <Fallback
        id="jet"
        hidden={hidden}
        retry={() => {
          loaded(false)
          setState(initial)
          fail(false)
        }}
      />
    )
  return (
    <div className="vx">
      <canvas
        aria-label="VX-07 喷气式发动机。悬停控制矢量喷口，拖动旋转，滚轮缩放，L 切换灯光，E 分解，W 线框，空格暂停，Home 复位。"
        ref={ref}
        tabIndex={0}
      />
      {sections.map(({ name }, i) => (
        <button
          type="button"
          className="vx-label"
          key={name}
          data-module={i + 1}
          hidden
          aria-label={'单独查看' + name}
          onClick={() => app.current?.cameraView(i + 1)}
        >
          <i />
          {name}
        </button>
      ))}
      {ready ? (
        <>
          <div className="vx-top">
            <div className="vx-title">
              <b>VX-07</b>
              <small>
                {open
                  ? '结构分解'
                  : wire
                    ? '线框视图'
                    : part === 4
                      ? '结构剖视'
                      : paused
                        ? '定格'
                        : show
                          ? '自动运镜'
                          : '概念涡扇'}
              </small>
            </div>
            <div className="vx-actions">
              <button type="button" aria-pressed={show} onClick={() => app.current?.tour()}>
                {show ? <X size={16} /> : <Clapperboard size={16} />}
                {show ? '结束演示' : '自动演示'}
              </button>
              <button
                type="button"
                className="vx-light"
                aria-label="电影光效"
                aria-pressed={state.film && !wire}
                disabled={wire}
                title={wire ? '关闭线框后切换光照' : state.film ? '切换到棚拍光照 (L)' : '切换到电影光效 (L)'}
                onClick={() => app.current?.lighting()}
              >
                <Eclipse size={16} />
                <span>{state.film && !wire ? '电影光效' : '棚拍光照'}</span>
              </button>
              <button
                type="button"
                aria-label="线框模式"
                aria-pressed={wire}
                title="线框模式 (W)"
                onClick={() => app.current?.toggleWire()}
              >
                <Boxes size={17} />
                <span>线框</span>
              </button>
              <button
                type="button"
                aria-label="发动机视角复位"
                title="视角复位 (Home)"
                onClick={() => app.current?.home()}
              >
                <Focus size={17} />
              </button>
            </div>
          </div>
          {!open && part === 4 && !wire && (
            <button className="vx-flow" aria-pressed={state.flow} onClick={() => app.current?.toggleFlow()}>
              <i /> 气流示意
            </button>
          )}
          <div className="vx-bottom">
            {open && (
              <p role="status" className={part ? undefined : 'vx-overview'}>
                {part ? details[part - 1] : '选择一个模块，单独查看内部结构'}
              </p>
            )}
            <div className="vx-dock">
              <div className="vx-views" role="group" aria-label={open ? '选择模块' : '选择镜位'}>
                {options.map((name, i) => (
                  <button
                    type="button"
                    key={name}
                    aria-pressed={part === i}
                    onClick={() => app.current?.cameraView(i)}
                  >
                    {name}
                  </button>
                ))}
              </div>
              {!open && (
                <div className="vx-power">
                  <button
                    type="button"
                    title={paused ? '播放 (空格)' : '暂停 (空格)'}
                    aria-label={paused ? '播放转子动画' : '暂停转子动画'}
                    onClick={() => app.current?.pause()}
                  >
                    {paused ? <Play size={17} /> : <Pause size={17} />}
                  </button>
                  <label>
                    <Gauge size={16} />
                    推力
                    <input
                      type="range"
                      value={power}
                      min={0}
                      max={100}
                      onChange={(e) => app.current?.throttle(+e.target.value)}
                      aria-label="演示推力"
                      aria-valuetext={power + '%'}
                    />
                    <output>{power}%</output>
                  </label>
                </div>
              )}
              <button
                type="button"
                className="vx-switch"
                title="切换分解视图 (E)"
                onClick={() => app.current?.separate()}
              >
                {open ? <Box size={16} /> : <Expand size={16} />}
                {open ? '组装' : '分解'}
              </button>
            </div>
            <div className="vx-guide">
              <Axis3d size={13} />
              悬停控制矢量喷口 · 拖动旋转 · 双指或滚轮缩放
            </div>
          </div>
        </>
      ) : (
        <div className="vx-loading">正在构建涡扇发动机…</div>
      )}
    </div>
  )
}
