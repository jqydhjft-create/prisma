import { useState } from 'react'
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Download, Mail, X } from 'lucide-react'
import { POSTS } from '@/data/posts'
import { media } from '@/data/media'
import { email, profile } from '@/data/projects'

interface Props {
  kind: 'note' | 'books' | 'journal'
  close: () => void
}
export function Paper({ kind, close }: Props) {
  const [page, turn] = useState(0)
  const about = kind === 'note'
  const book = kind === 'books'
  const posts = POSTS.filter((post) => (book ? !post.lab : !!post.lab))
  const current = posts[page]
  const title = about ? '关于我' : book ? '技术笔记' : '制作手账'
  return (
    <div
      className="desk-scrim reading"
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section
        className={'paper ' + kind}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={(e) => {
          if (about) return
          if (e.key === 'ArrowRight') turn((page + 1) % posts.length)
          if (e.key === 'ArrowLeft') turn((page + posts.length - 1) % posts.length)
        }}
      >
        <header>
          <span>{title}</span>
          <button aria-label="返回书桌" autoFocus onClick={close}>
            <X size={20} />
          </button>
        </header>
        {about ? (
          <>
            <h2>你好，我是 Lvsi。</h2>
            <p>我学的是虚拟现实技术，喜欢研究人在三维空间里怎样移动、选取和操作物体。</p>
            <p>桌上放着我做过的交互原型。你可以拆开发动机，也可以点开电脑，去岛上点亮灯塔。</p>
            <footer>
              <a href={'mailto:' + email}>
                <Mail size={16} />
                {email}
              </a>
              <a href={profile} target="_blank" rel="noreferrer">
                GitHub
                <ArrowUpRight size={15} />
              </a>
              <a download="Lvsi-XR.pdf" href={media('Lvsi-XR.pdf')}>
                <Download size={15} /> 简历
              </a>
            </footer>
          </>
        ) : (
          <>
            <div className="paper-leaf" key={page} aria-live="polite">
              <small>
                {current.category} / {current.date}
              </small>
              <h2>{current.title}</h2>
              <p>{current.excerpt}</p>
              <a href={'#notes/' + current.slug}>
                阅读全文 <ArrowRight size={16} />
              </a>
            </div>
            <footer>
              <button aria-label="上一页" onClick={() => turn((page + posts.length - 1) % posts.length)}>
                <ChevronLeft size={20} />
              </button>
              <span>
                {page + 1} / {posts.length}
              </span>
              <button aria-label="下一页" onClick={() => turn((page + 1) % posts.length)}>
                <ChevronRight size={20} />
              </button>
            </footer>
          </>
        )}
      </section>
    </div>
  )
}
