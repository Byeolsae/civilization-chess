import './arenaCollapse.css';

// The warning fissures follow the seams of the four falling slabs.
const seams = 'M36 0L45 23L39 35L53 49L34 58L23 49L0 58M53 49L70 36L80 41L100 26M53 49L61 70L50 81L54 100';

export default function ArenaRim({falling}:{falling:boolean}) {
  return <span aria-hidden="true" className={falling?'arena-rim breaking':'arena-rim warning'}>
    {falling && <span className="rim-rocks"><i/><i/><i/><i/></span>}
    <svg viewBox="0 0 100 100" fill="none" strokeLinejoin="bevel">
      <path d={seams} stroke="#662714" strokeWidth="5"/>
      <path d={seams} stroke="#ffca72" strokeWidth="2"/>
    </svg>
    {falling && <span className="rim-debris"><i/><i/><i/></span>}
  </span>;
}
