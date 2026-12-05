import RollCall from '../components/team/RollCall'
import Stage from '../components/team/Stage'
import { STAGE } from '../components/team/look'

interface TeamPageProps {
  onJoinClick?: () => void
}

/**
 * The one page that leaves the circuit board behind. It is set in the style
 * of the club's own announcement posters, the ones the member photos were cut
 * from: indigo, violet, and roles in huge outlined type.
 */
export default function TeamPage({ onJoinClick }: TeamPageProps) {
  return (
    <div style={{ background: STAGE }}>
      <RollCall />
      <Stage onJoinClick={onJoinClick} />
      {/* Back to the board's black before the footer */}
      <div className="h-40 md:h-56" style={{ background: `linear-gradient(to bottom, ${STAGE}, var(--bg))` }} aria-hidden="true" />
    </div>
  )
}
