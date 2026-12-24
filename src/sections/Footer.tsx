import { ArrowUp, ArrowUpRight, Github, Mail } from 'lucide-react'
import { email, profile, source } from '@/data/projects'

export function Footer() {
  return (
    <footer id="contact">
      <div className="wrap">
        <div className="section-head">
          <h2>
            联系我 <small>Contact</small>
          </h2>
        </div>
        <div className="contact-links">
          <a href={'mailto:' + email}>
            <Mail size={25} />
            {email} <ArrowUpRight />
          </a>
          <a className="pill outline" target="_blank" rel="noopener noreferrer" href={profile}>
            <Github size={17} />
            GitHub
            <ArrowUpRight size={16} />
          </a>
        </div>
        <div className="copyright">
          <span>© {new Date().getFullYear()} Lvsi</span>
          <a target="_blank" rel="noopener noreferrer" href={source}>
            本站源码
          </a>
          <a href="#home">
            回到顶部 <ArrowUp size={15} />
          </a>
        </div>
      </div>
    </footer>
  )
}
