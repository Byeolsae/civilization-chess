// The outer badge and the two side palettes are supplied by create-civilization-icons.
// Each drawing keeps its own coordinate system so its optical size can be tuned independently.
const motifScale = .85;
// x and y are the center of the visible outline in each source coordinate system.
const badge = (x, y, scale, paths) =>
  `<g transform="translate(32 32) scale(${(scale * motifScale).toFixed(6)}) translate(${-x} ${-y})" fill="var(--main)">${paths.trim().replace(/>\s+</g, "><")}</g>`;
const mirror = (axis, paths) => `${paths}<g transform="translate(${2*axis} 0) scale(-1 1)">${paths}</g>`;

const omega = badge(64, 64.5, .464, `
  <path d="M21 112V96Q30 102 40 104C26 95 19 80 19 62A45 45 0 0 1 109 62C109 80 102 95 88 104Q98 102 107 96V112H71L72 105C89 102 95 86 95 72A31 31 0 0 0 33 72C33 86 39 102 56 105L57 112Z"/>`);

// Separate stems leave the opening at the base of the Roman wreath.
const laurel = badge(128, 129, .267, mirror(128, `
  <path d="M115 210C75 199 47 170 47 129C47 97 70 70 96 56L97 59C76 77 62 100 62 128C62 164 83 192 116 208Z"/>
  <path d="M64 88C53 71 60 55 75 48Q82 68 64 88Z
    M69 93Q84 65 106 68Q103 94 69 93Z
    M50 127Q20 106 43 77Q57 91 47 117Z
    M60 127Q68 99 96 94Q96 124 62 127Z
    M63 174Q17 171 22 130Q39 131 52 161Z
    M71 169Q62 142 82 125Q98 145 71 169Z
    M95 201Q56 225 40 185Q60 175 84 198Z
    M97 201Q77 176 91 152Q118 171 97 201Z"/>`));

const serpent = badge(64, 64.21428, .514, `
  <path d="M27 55C31 63 26 71 29 83C31 93 38 96 47 96C61 96 63 86 61 72C60 62 61 55 64 55C67 55 68 62 67 72C65 86 67 96 81 96C90 96 97 93 99 83C102 71 97 63 101 55L85 52C83 59 90 74 86 81C84 85 77 84 79 74C82 55 77 40 64 40C51 40 46 55 49 74C51 84 44 85 42 81C38 74 45 59 43 52Z"/>
  ${mirror(64, `
    <path d="M17 46L16 36Q16 31 21 33L29 36Q35 31 41 38Q44 41 49 40L48 47L43 56L40 61L16 55L18 47L21 51L32 52L35 49L30 49L25 44Q21 39 19 46Z"/>
    <path fill="var(--base)" d="M30 38Q35 36 38 41Q42 46 48 43Q42 49 36 42Q30 42 30 38Z"/>`)}`);

const horus = badge(61.5, 59.45455, .627, `
  <path d="M19 39C40 39 50 27 72 27Q91 26 104 36V41Q90 31 72 31C50 31 39 43 19 43Z"/>
  <path fill-rule="evenodd" d="M19 49L38 52C48 50 55 38 70 38C85 38 94 50 104 52V58C92 55 86 62 69 62C55 62 46 56 32 56Q24 56 19 59Z
    M44 53Q54 45 63 43A8.6 8.6 0 1 0 78 43Q86 46 95 54Q72 62 44 53Z"/>
  <path d="M84 56Q82 74 86 87L90 71L93 69Q88 66 89 55Z
    M78 59C65 76 48 89 34 88C22 87 22 74 28 73C26 80 36 83 39 77C43 68 32 65 25 71C18 77 22 92 34 92C51 92 71 76 86 58Z"/>`);

const petals = Array.from({length:5}, (_,i)=>`
  <g transform="rotate(${i*72})">
    <path d="M-15 -44C-10 -56 10 -56 15 -44L11 -41Q0 -46 -11 -41Z"/>
    <path transform="rotate(36)" d="M-12 -40Q0 -53 12 -40Q4 -36 0 -30Q-4 -36 -12 -40Z"/>
    <path d="M0 0L-14 -20C-22 -46 22 -46 14 -20Z"/>
  </g>`).join('');
const stamens = Array.from({length:15}, (_,i)=>`
  <g transform="rotate(${i*24})">
    <path d="M-.75 -5L-1.2 -24H1.2L.75 -5Z"/><circle cy="-24" r="2.5"/>
  </g>`).join('');
const plum = badge(0, -3.24, .567, `
  ${petals}<circle r="22.6"/>
  <g fill="var(--base)">${stamens}<circle r="8"/></g><circle r="5.6"/>`);

export const classicEmblems = {greece:omega, rome:laurel, aztec:serpent, egypt:horus, joseon:plum};
