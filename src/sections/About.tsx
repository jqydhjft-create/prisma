import { Download } from 'lucide-react'
import { media } from '@/data/media'

export function About() {
  return (
    <section id="about" className="wrap section about">
      <div>
        <div className="section-head">
          <h2>
            关于我 <small>About Me</small>
          </h2>
        </div>
        <p>
          我是 Lvsi，虚拟现实技术专业的学生。做过团队协作工具和 AI
          创作应用，现在更关心人在三维空间里怎样移动、选取和操作物体。
        </p>
        <p>
          这里的五个原型使用 AI 辅助开发。可以拆开发动机看结构，也可以沿着岛上的路线点亮灯塔。月面探索支持
          WebXR，头显操作有待实机验证。
        </p>
        <a className="pill outline" href={media('Lvsi-XR.pdf')} download="Lvsi-XR.pdf">
          <Download size={16} />
          下载简历
        </a>
      </div>
      <dl id="features">
        <div>
          <dt>三维渲染</dt>
          <dd>Three.js · WebGL · GLSL</dd>
        </div>
        <div>
          <dt>空间交互</dt>
          <dd>WebXR · 射线拾取 · 装配吸附</dd>
        </div>
        <div>
          <dt>三维美术</dt>
          <dd>硬表面建模 · 场景搭建 · Blender 渲染</dd>
        </div>
        <div>
          <dt>前端开发</dt>
          <dd>TypeScript · React · Vue 3</dd>
        </div>
        <div>
          <dt>后端与部署</dt>
          <dd>Python · FastAPI · MySQL · Docker</dd>
        </div>
      </dl>
    </section>
  )
}
