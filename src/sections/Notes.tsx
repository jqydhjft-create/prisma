import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { POSTS } from '@/data/posts'

export function Notes({ expanded, expand }: { expanded: boolean; expand: (next: boolean) => void }) {
  return (
    <section className="wrap section rows" id="notes">
      <div className="section-head">
        <h2>
          技术笔记 <small>Field Notes</small>
        </h2>
        <button className="toggle" onClick={() => expand(!expanded)} aria-expanded={expanded}>
          {expanded ? '收起' : '全部 ' + POSTS.length + ' 篇'}
          <ChevronDown size={16} />
        </button>
      </div>
      {POSTS.slice(0, expanded ? POSTS.length : 3).map((post) => (
        <a key={post.slug} href={'#notes/' + post.slug}>
          <span>{post.category}</span>
          <h3>{post.title}</h3>
          <small>{post.readTime}</small>
          <ArrowUpRight size={20} />
        </a>
      ))}
    </section>
  )
}
