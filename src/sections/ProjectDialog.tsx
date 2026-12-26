import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { BookOpen, Check, Gamepad2, Github, Link2, Expand, Minimize, PlayCircle, X } from 'lucide-react'
import { Film } from '@/labs/Film'
import { labSource, shareTarget, type Lab } from '@/data/projects'
import { coverImage } from '@/data/media'

const scenes = {
  jet: lazy(() => import('@/labs/jet')),
  island: lazy(() => import('@/labs/island')),
  lunar: lazy(() => import('@/labs/lunar')),
  assembly: lazy(() => import('@/labs/assembly')),
  particles: lazy(() => import('@/labs/particles')),
}

class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <div className="load-msg">
        加载失败，请检查网络或图形加速设置。<button onClick={() => location.reload()}>刷新重试</button>
      </div>
    ) : (
      this.props.children
    )
  }
}

function Gallery({ lab }: { lab: Lab }) {
  const [page, setPage] = useState(0)
  const [film, showFilm] = useState(false)
  if (!('gallery' in lab)) return <img src={coverImage(lab.id)} alt={lab.title + '实际运行截图'} />
  const [cover, caption] = lab.gallery[page]
  return (
    <figure className="lab-gallery">
      {film ? (
        <Film id={lab.id} play />
      ) : (
        <a
          href={coverImage(cover)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={'打开大图，' + caption}
        >
          <img src={coverImage(cover)} alt={caption} />
          <Expand size={18} />
        </a>
      )}
      <figcaption aria-live="polite">{film ? 'WebGL 实拍 · 静音演示' : caption}</figcaption>
      <div role="group" aria-label="选择作品图片">
        {lab.gallery.map(([id, name], i) => (
          <button
            key={id}
            title={name}
            aria-label={name}
            aria-pressed={!film && page === i}
            onClick={() => {
              showFilm(false)
              setPage(i)
            }}
          >
            <img src={coverImage(id)} alt="" />
          </button>
        ))}
      </div>
      <button className="lab-play" aria-pressed={film} onClick={() => showFilm(!film)}>
        <PlayCircle size={17} />
        {film ? '返回图片' : '播放演示短片 · ' + (lab.id === 'jet' ? 23 : 24) + ' 秒'}
      </button>
    </figure>
  )
}

export function ProjectDialog({
  lab,
  onClose,
  immersive = false,
}: {
  lab: Lab
  immersive?: boolean
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [info, showInfo] = useState(false)
  const [expanded, setExpanded] = useState(immersive)
  const [copied, copy] = useState(false)
  const [manual, setManual] = useState(false)
  const Scene = scenes[lab.id]
  const target = shareTarget(lab, location)
  const linkLabel = target === location.href ? '复制项目链接' : '复制 GitHub 项目链接'
  useEffect(() => {
    const dlg = dialog.current!
    const old = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dlg.showModal()
    dlg.querySelector('h2')?.focus({ preventScroll: true })
    return () => {
      dlg.close()
      document.body.style.overflow = old
    }
  }, [])
  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => copy(false), 1750)
    return () => clearTimeout(id)
  }, [copied])
  async function share() {
    try {
      await navigator.clipboard.writeText(target)
      setManual(false)
      copy(true)
    } catch {
      setManual(true)
    }
  }
  return (
    <dialog
      aria-labelledby="lab-title"
      ref={dialog}
      className={'lab-dialog' + (expanded ? ' large' : '')}
      onCancel={(event) => {
        event.preventDefault()
        if (expanded && !immersive) setExpanded(false)
        else onClose()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) onClose()
      }}
    >
      <div className="lab-shell">
        <div className="lab-header">
          <h2 id="lab-title" tabIndex={-1}>
            {lab.title}
          </h2>
          <button onClick={() => showInfo(!info)}>
            {info ? <Gamepad2 size={17} /> : <BookOpen size={16} />}
            {info ? '返回体验' : '实现说明'}
          </button>
          <button
            title={copied ? '已复制' : linkLabel}
            onClick={share}
            aria-label={copied ? '链接已复制' : linkLabel}
          >
            {copied ? <Check size={18} /> : <Link2 size={18} />}
          </button>
          <button
            title={expanded ? '缩小' : '放大'}
            aria-label={expanded ? '缩小' : '放大'}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <Minimize size={18} /> : <Expand size={18} />}
          </button>
          <button aria-label="关闭作品" title="关闭作品" onClick={onClose}>
            <X size={21} />
          </button>
        </div>
        {manual && (
          <input
            className="lab-link"
            aria-label="项目链接，可手动复制"
            readOnly
            value={target}
            onFocus={(e) => e.target.select()}
          />
        )}
        <div className="lab-content">
          <div className="scene-layer" inert={info} style={{ visibility: info ? 'hidden' : 'visible' }}>
            <Boundary>
              <Suspense fallback={<p className="load-msg">正在加载 3D 场景…</p>}>
                <Scene hidden={info} />
              </Suspense>
            </Boundary>
          </div>
          {info && (
            <article className="lab-info">
              <Gallery lab={lab} />
              <div className="lab-copy">
                <span>{lab.tags.join(' · ')} / AI 辅助开发原型</span>
                <h3>交互设计</h3>
                <p>{lab.problem}</p>
                <h3>技术实现</h3>
                <p>{lab.technique}</p>
                <h3>如何操作</h3>
                <p>{lab.controls}</p>
                <h3>试一试</h3>
                <p>{lab.check}</p>
                <div className="lab-links">
                  {'note' in lab && (
                    <a className="pill outline lab-note" href={'#notes/' + lab.note}>
                      <BookOpen size={16} />
                      阅读制作笔记
                    </a>
                  )}
                  <a
                    className="pill outline lab-source"
                    href={labSource(lab.id)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Github size={16} />
                    查看源码
                  </a>
                </div>
              </div>
            </article>
          )}
        </div>
      </div>
    </dialog>
  )
}
