import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Hero } from '@/sections/Hero'
import { Works } from '@/sections/Works'
import { ProjectDialog } from '@/sections/ProjectDialog'
import { Notes } from '@/sections/Notes'
import { About } from '@/sections/About'
import { Footer } from '@/sections/Footer'
import { POSTS } from '@/data/posts'
import { labs } from '@/data/projects'
import { Room } from '@/room/Room'

const NoteReader = lazy(() =>
  import('@/sections/NoteReader').then(({ NoteReader }) => ({ default: NoteReader })),
)
const title = 'Lvsi · 虚拟现实与 3D 交互开发'
const isRoom = (hash: string) => !hash || hash === '#home'

type Entry = { hash: string; top: number; desk: boolean }
function route() {
  return { hash: location.hash, from: history.state?.entry as Entry | undefined }
}

export default function App() {
  const [{ hash, from }, navigate] = useState(route)
  const [showAllNotes, setShowAllNotes] = useState(false)
  const [night, setNight] = useState(false)
  const restore = useRef<Entry | null>(null)
  const post = POSTS.find((item) => '#notes/' + item.slug === hash)
  const lab = labs.find((item) => '#works/' + item.id === hash)

  useEffect(() => {
    // Attach the return address only to links opened in this tab. Shared
    // links keep a local exit even if their previous history entry is external.
    function update() {
      navigate(route())
    }
    function recordEntry(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      )
        return
      const link = event.target.closest<HTMLAnchorElement>('a[href^="#works/"], a[href^="#notes/"]')
      if (!link || link.target || link.hasAttribute('download')) return
      event.preventDefault()
      open(link.hash)
    }
    document.addEventListener('click', recordEntry)
    window.addEventListener('hashchange', update)
    return () => {
      document.removeEventListener('click', recordEntry)
      window.removeEventListener('hashchange', update)
    }
    function open(target: string) {
      const entry = { hash, top: scrollY, desk: isRoom(hash) || !!from?.desk }
      history.pushState({ entry }, '', target)
      update()
    }
  }, [hash, from])

  useLayoutEffect(() => {
    document.title = post ? post.title + ' · Lvsi' : lab ? lab.title + ' · Lvsi' : title
    if (lab || post) return
    const entry = restore.current
    restore.current = null
    if (entry?.hash === hash) window.scrollTo({ top: entry.top, behavior: 'instant' })
    else if (hash === '#archive' || isRoom(hash)) window.scrollTo({ top: 0, behavior: 'instant' })
    else document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
  }, [hash, post, lab])

  function closeProject() {
    if (from) {
      restore.current = from
      history.back()
    } else {
      history.replaceState(null, '', '#works')
      navigate(route())
    }
  }
  function openDeskProject(id: string) {
    history.pushState({ entry: { hash, top: 0, desk: true } }, '', '#works/' + id)
    navigate(route())
  }
  const archive = !isRoom(hash) && !post && (!lab || (from && !from.desk && !from.hash.startsWith('#notes/')))
  return (
    <>
      {isRoom(hash) && <Room night={night} setNight={setNight} launch={openDeskProject} />}
      {post && (
        <Suspense
          fallback={
            <p role="status" className="load-msg">
              正在打开笔记…
            </p>
          }
        >
          <NoteReader
            post={post}
            desk={from?.desk}
            onBack={() => {
              location.hash = from?.desk ? '#home' : '#notes'
            }}
          />
        </Suspense>
      )}
      {archive && (
        <>
          <main id="archive">
            <Hero paused={!!lab} />
            <Works />
            <Notes expanded={showAllNotes} expand={setShowAllNotes} />
            <About />
          </main>
          <Footer />
        </>
      )}
      {lab && <ProjectDialog key={lab.id} lab={lab} immersive={from?.desk} onClose={closeProject} />}
    </>
  )
}
