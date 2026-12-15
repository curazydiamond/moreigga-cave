import nebula from '../assets/nebula.webp'

export function CaveBackground() {
  return (
    <div className="atmosphere" aria-hidden="true">
      <div className="atmosphere-nebula" style={{ backgroundImage: `url(${nebula})` }} />
      <div className="atmosphere-vignette" />
      <div className="atmosphere-grain" />
    </div>
  )
}
