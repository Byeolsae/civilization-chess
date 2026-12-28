export const charmHeartPath = 'M0 19C-9 12 -23 3 -21 -9C-19 -21 -6 -21 0 -12C6 -21 19 -21 21 -9C23 3 9 12 0 19Z';

export function CharmHeart(){
  return <g>
    <path d={charmHeartPath} fill="#b41b55" stroke="#ffdd89" strokeWidth="3"/>
    <path fill="#ff679c" d="M0 13L-14 -7 -8 -13 0 -7 8 -13 14 -7Z"/>
    <path fill="#fff3cd" d="M-10 -17L-8 -11 -3 -9 -8 -7 -10 -1 -12 -7 -18 -9 -12 -11Z"/>
  </g>;
}
