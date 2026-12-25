import { useState } from 'react'
import { ArrowUpRight, ChevronDown, Github, BookOpen, Box, Glasses, Orbit, Fan, Sailboat } from 'lucide-react'
import { archive, labs } from '@/data/projects'
import { coverImage, media } from '@/data/media'

const filters = ['全部', '三维美术', '空间交互', '实时渲染', '应用开发']
const icons = { jet: Fan, island: Sailboat, lunar: Glasses, assembly: Box, particles: Orbit }

export function Works() {
  const [filter, select] = useState(filters[0])
  const [expanded, expand] = useState(false)
  const all = filter === filters[0]
  return (
    <section className="wrap section works" id="works">
      <div className="section-head">
        <h2>
          精选作品 <small>Selected Works</small>
        </h2>
        <div className="filters" role="group" aria-label="作品分类">
          {filters.map((item) => (
            <button
              key={item}
              aria-pressed={item === filter}
              onClick={() => {
                select(item)
                expand(false)
              }}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <div className="projects">
        {labs
          .filter((lab) => all || lab.category === filter)
          .map((lab) => {
            const Icon = icons[lab.id]
            return (
              <a key={lab.id} className="project" data-category={lab.category} href={'#works/' + lab.id}>
                <div className="shot">
                  <img alt="" src={coverImage(lab.id)} />
                  <span>
                    <Icon size={16} />
                    {lab.label}
                  </span>
                </div>
                <div className="description">
                  <h3>
                    {lab.title}
                    <ArrowUpRight size={22} />
                  </h3>
                  <p>{lab.description}</p>
                  {'gallery' in lab && (
                    <ul className="art-skills">
                      {lab.tags.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  )}
                  <span className="enter">
                    进入体验 <ArrowUpRight size={15} />
                  </span>
                </div>
              </a>
            )
          })}
      </div>
      {(expanded || filter === '应用开发') && (
        <div className="archive">
          {archive.map((item) => {
            const external = item.href.startsWith('https')
            return (
              <a
                key={item.title}
                href={item.href}
                target={external ? '_blank' : undefined}
                rel="noopener noreferrer"
              >
                <img loading="lazy" src={media('works/project-' + item.image + '.png')} alt="" />
                <div>
                  <h3>
                    {item.title}
                    <small>{item.subtitle}</small>
                  </h3>
                  <p>{item.text}</p>
                  <span>{item.tags}</span>
                </div>
                <span>
                  {external ? <Github size={16} /> : <BookOpen size={16} />}
                  {external ? '源码' : '复盘'}
                  <ArrowUpRight size={14} />
                </span>
              </a>
            )
          })}
        </div>
      )}
      {all && (
        <button className="pill more" aria-expanded={expanded} onClick={() => expand(!expanded)}>
          {expanded ? '收起应用项目' : '更多应用项目'}
          <ChevronDown size={16} />
        </button>
      )}
    </section>
  )
}
