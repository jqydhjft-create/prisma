import { useEffect, useRef, useState } from 'react'
import { coverImage, media } from '@/data/media'

type FilmId = 'jet' | 'island'
export function Film({ id, hidden, play = false }: { id: FilmId; hidden?: boolean; play?: boolean }) {
  const player = useRef<HTMLVideoElement>(null)
  const [failed, fail] = useState(false)
  const label = (id === 'jet' ? 'VX-07 喷气式发动机' : '潮汐岛灯塔引航') + '静音演示'
  const href = media('works/' + id + '.mp4')
  useEffect(() => {
    if (hidden) player.current?.pause()
  }, [hidden])
  if (failed)
    return (
      <a className="film-download" href={href} download={id + '.mp4'}>
        下载演示短片
      </a>
    )
  return (
    <video
      className="lab-film"
      ref={player}
      autoPlay={play}
      controls
      muted
      playsInline
      preload={play ? 'auto' : 'none'}
      src={href}
      poster={coverImage(id)}
      aria-label={label}
      onError={() => fail(true)}
    />
  )
}
export function Fallback({ id, hidden, retry }: { id: FilmId; hidden: boolean; retry: () => void }) {
  return (
    <div className="lab-fallback">
      <Film id={id} hidden={hidden} />
      <p>WebGL 2 不可用，可播放演示短片或查看实现说明。</p>
      <button onClick={retry}>重新加载 3D 场景</button>
    </div>
  )
}
