import nebula from '../assets/nebula.webp'
import servers from '../assets/servers.webp'
import { Starfield } from './Starfield'

export function CaveBackground() {
  return (
    <div className="atmosphere" aria-hidden="true">
      <div
        className="atmosphere-nebula"
        style={{ backgroundImage: `url(${nebula})` }}
      />
      <div
        className="atmosphere-servers"
        style={{ backgroundImage: `url(${servers})` }}
      />
      <div className="atmosphere-grid" />
      <Starfield />
      <div className="atmosphere-vignette" />
      <div className="atmosphere-grain" />
    </div>
  )
}
