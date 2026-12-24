import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Hero } from '@/sections/Hero'
import { Works } from '@/sections/Works'
import { ProjectDialog } from '@/sections/ProjectDialog'
import { Notes } from '@/sections/Notes'
import { About } from '@/sections/About'
import { Footer } from '@/sections/Footer'
import { POSTS } from '@/data/posts'
import { labs } from '@/data/projects'

const NoteReader = lazy(() =>
  import('@/sections/NoteReader').then(({ NoteReader }) => ({ default: NoteReader })),
)
const title = 'Lvsi · 虚拟现实与 3D 交互开发'

export default function App() {
  const [hash, setHash] = useState(location.hash)
  const [showAllNotes, setShowAllNotes] = useState(false)
  const origin = useRef<{ hash: string; top: number } | null>(null)
  const post = POSTS.find((item) => '#notes/' + item.slug === hash)
  const lab = labs.find((item) => '#works/' + item.id === hash)

  useEffect(() => {
    // Record in-page entries only. A visitor following a shared link should
    // stay on the site when closing, even if the previous page is external.
    const recordEntry = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return
      const link = event.target instanceof Element && event.target.closest('a[href^="#works/"]')
      if (link) origin.current = { hash: location.hash, top: window.scrollY }
    }
    const update = () => setHash(location.hash)
    document.addEventListener('click', recordEntry)
    window.addEventListener('hashchange', update)
    return () => {
      document.removeEventListener('click', recordEntry)
      window.removeEventListener('hashchange', update)
    }
  }, [])
  useLayoutEffect(() => {
    document.title = post ? post.title + ' · Lvsi' : lab ? lab.title + ' · Lvsi' : title
    if (lab) return
    const from = origin.current
    origin.current = null
    if (from && from.hash === hash) {
      window.scrollTo({ top: from.top, behavior: 'instant' })
    } else if (!post && hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
    }
  }, [hash, post, lab])

  function closeProject() {
    if (origin.current) history.back()
    else {
      history.replaceState(null, '', '#works')
      setHash('#works')
    }
  }
  return (
    <>
      {post ? (
        <Suspense
          fallback={
            <p role="status" className="load-msg">
              正在打开笔记…
            </p>
          }
        >
          <NoteReader
            post={post}
            onBack={() => {
              location.hash = '#notes'
            }}
          />
        </Suspense>
      ) : (
        <>
          <main>
            <Hero paused={!!lab} />
            <Works />
            <Notes expanded={showAllNotes} expand={setShowAllNotes} />
            <About />
          </main>
          <Footer />
        </>
      )}
      {lab && <ProjectDialog key={lab.id} lab={lab} onClose={closeProject} />}
    </>
  )
}
