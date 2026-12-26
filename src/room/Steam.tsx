import layout from './layout.json'
import './steam.css'

// Thin folds of light catch the edge of a broader translucent plume. Each
// wisp is rasterized once and lifted independently by the compositor.
export function Steam() {
  const [x, y] = layout.mug
  return (
    <div aria-hidden="true" className="desk-steam" style={{ left: x * 100 + '%', top: y * 100 + '%' }}>
      <svg viewBox="0 0 100 120">
        <path d="M35 117C18 102 55 88 35 71C20 58 32 46 43 36C27 59 42 64 48 74C59 95 24 102 35 117" />
        <path opacity=".45" d="M34 108C27 104 27 94 34 85C49 66 17 63 28 29C22 62 52 70 42 87C37 95 28 102 34 108" />
      </svg>
      <svg viewBox="0 0 100 120">
        <path d="M49 119C68 102 34 93 49 73C66 51 47 39 42 25C55 43 72 49 58 77C47 94 76 99 49 119" />
        <path opacity=".5" d="M49 110C72 86 29 91 36 50C39 88 84 86 49 110" />
      </svg>
      <svg viewBox="0 0 100 120">
        <path d="M61 118C43 91 72 94 60 76C45 53 57 43 73 26C62 46 49 48 69 76C80 92 54 96 61 118" />
      </svg>
    </div>
  )
}
