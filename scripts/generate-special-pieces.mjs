import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const out = fileURLToPath(new URL('../public/pieces/special/', import.meta.url));
mkdirSync(out, { recursive: true });
// Shared 100-unit silhouette, outline and pedestal match the ordinary chess set.
const designs = {
  geobukseon: ['joseon', `
    <!-- Two battened sails, behind the armoured deck. -->
    <path d="M43 43V8M68 45V14" fill="none" stroke-width="3"/>
    <path d="M33 11L55 15Q52 25 55 38H30Q34 25 33 11ZM62 17L76 23Q75 32 79 42L61 39Z"/>
    <path d="M34 13L54 17 53 21 34 18ZM63 19L75 24V28L63 24Z" fill="TRIM" stroke="none"/>
    <path d="M33 20L54 23M32 28L53 30M62 26L76 30M62 33L77 36" fill="none" stroke-width="1.6"/>
    <!-- The hull and shell share the full gunwale. -->
    <path d="M12 52Q49 21 89 52Z"/>
    <path d="M28 42L26 32 36 39ZM41 38L42 28 49 37ZM54 37L58 27 62 38ZM68 40L75 31 76 43ZM79 45L86 39 85 49Z" fill="TRIM" stroke-width="2"/>
    <path d="M36 52Q38 44 44 38M66 52Q64 44 57 38M29 46H76" fill="none" stroke-width="1.8"/>
    <path d="M18 53L17 43 10 42 8 38 16 38 10 35 7 31 15 30 19 25 22 28 30 24 26 31 31 34 26 37 29 40 24 43 26 53Z"/>
    <path d="M18 32L20 33" stroke-width="3"/>
    <path d="M12 52H89L84 66 70 80H31L18 66Z"/>
    <path d="M18 66H84L70 80H31Z" fill="ACCENT"/>
    <path d="M27 59h.2M39 59h.2M51 59h.2M63 59h.2M75 59h.2" stroke-width="5.6"/>
    <path d="M35 66L25 76M48 66L38 76M61 66L51 76M74 66L64 76" stroke-width="4.6" fill="none"/>
    <path d="M35 66L25 76M48 66L38 76M61 66L51 76M74 66L64 76" stroke-width="2.1" stroke="TRIM" fill="none"/>`],
  haetae: ['joseon', `
    <!-- Seated guardian with a side-on body and curled mane. -->
    <path d="M32 42Q42 29 59 38C75 39 85 51 84 65Q88 77 76 80H53Q47 78 52 72L59 69Q46 61 34 68Z"/>
    <path d="M58 68C49 56 64 43 75 54C84 64 72 75 63 71L57 71Q51 72 51 80H78C91 79 92 62 84 53Q80 49 81 44Q71 46 77 55" />
    <path d="M64 64C55 58 71 52 71 61Q71 65 67 65M58 79L60 75M65 79L67 75" fill="none" stroke-width="2"/>
    <path d="M26 41Q17 50 21 64L20 71Q12 72 13 80H33L39 60 49 63Q60 57 59 42L50 30Z"/>
    <path d="M36 54Q31 62 32 71Q24 72 25 80H43Q42 66 51 58"/>
    <path d="M18 79L19 76M30 79L31 75M36 79L37 75" fill="none" stroke-width="2"/>
    <path d="M21 51Q36 60 55 42L56 48Q40 65 21 56Z" fill="ACCENT"/>
    <circle cx="33" cy="59" r="4" fill="TRIM"/>
    <!-- Frontal guardian mask, symmetric about x=33. -->
    <path d="M14 24Q7 16 15 11L24 16Q33 10 42 16L51 11Q59 16 52 24Q63 30 55 38Q60 47 48 48Q45 57 33 53Q21 57 18 48Q6 47 11 38Q3 30 14 24Z" fill="ACCENT"/>
    <path d="M16 26Q19 16 33 17Q47 16 50 26L53 36Q53 45 45 46Q42 54 33 54Q24 54 21 46Q13 45 13 36Z"/>
    <path d="M33 19C29 27 17 20 23 14Q27 9 33 15Q39 9 43 14C49 20 37 27 33 19Z" fill="TRIM" stroke-width="2"/>
    <path d="M33 15V19M32 20Q27 23 27 18Q27 16 29 17M34 20Q39 23 39 18Q39 16 37 17" fill="none" stroke-width="2"/>
    <path d="M17 23L29 28C28 36 16 35 17 23Z
             M49 23L37 28C38 36 50 35 49 23Z" fill="#fff" stroke-width="2"/>
    <path d="M30 27H36L37 32C46 34 44 42 33 39C22 42 20 34 29 32Z" fill="OUTLINE" stroke="none"/>
    <path d="M29 36H30M36 36H37" stroke="#fff" stroke-width="2"/>
    <path d="M16 40Q22 49 33 43Q44 49 50 40M29 49H37" fill="none" stroke-width="2.3"/>
    <path d="M18 42Q18 47 15 51Q20 51 23 45ZM48 42Q48 47 51 51Q46 51 43 45Z" fill="#fff" stroke-width="1.7"/>`],
  hwacha: ['joseon', `
    <!-- The arrows, guide rack and rear shafts pivot as one. -->
    <path d="M39 51L53 33 68 51H59L53 44 48 51Z"/>
    <g transform="rotate(22 50 32)">
      <path d="M64 16H80M64 27H80M64 38H80" fill="none" stroke-width="3"/>
      <path d="M39 14L69 10V44L39 48Z"/>
      <path d="M61 11L69 10V44L61 45Z" fill="ACCENT"/>
      <path d="M39 25L61 22M39 36L61 33" fill="none" stroke-width="1.6"/>
      <path d="M34 12H41V50H34Z" fill="TRIM"/>
      <path d="M48 19h.1M55 18h.1M48 30h.1M55 29h.1M48 41h.1M55 40h.1" stroke-width="3.6"/>
      <path d="M15 20H34M15 31H34M15 42H34" stroke-width="3.6" fill="none"/>
      <path d="M6 20L18 16V24ZM6 31L18 27V35ZM6 42L18 38V46Z" fill="TRIM" stroke-width="2"/>
    </g>
    <ellipse cx="70" cy="63" rx="13" ry="15"/>
    <path d="M70 49V77M58 63H82M62 54L78 72M62 72L78 54" fill="none" stroke-width="2"/>
    <circle cx="70" cy="63" r="4" fill="TRIM"/>
    <path d="M15 47H65L90 53V58L65 54H15Z"/>
    <circle cx="41" cy="63" r="18"/>
    <circle cx="41" cy="63" r="14" fill="none" stroke="ACCENT" stroke-width="3"/>
    <path d="M41 49V77M27 63H55M31 53L51 73M31 73L51 53" fill="none"/>
    <circle cx="41" cy="63" r="5" fill="TRIM"/>`],
  sphinx: ['egypt', `<path d="M18 73 Q14 57 30 54 H61 Q75 55 77 72 L86 75 V80 H21Z"/><path d="M58 65 Q48 52 57 40 L79 39 L81 70 H89 V79 H64Z"/><path d="M53 23 Q68 9 82 23 L87 51 L75 55 L59 50 L49 48Z" fill="ACCENT"/><path d="M61 24 H78 V42 Q69 55 61 42Z"/><path d="M61 29 H78 M52 35 L59 37 M51 43 L59 44 M81 32 L85 32 M82 40 H86" fill="none" stroke="TRIM"/><path d="M29 62 Q20 69 30 76 H49 M67 69 V78 M77 70 V78" fill="none"/>`],
  trojan: ['greece', `<path d="M25 71 V46 L17 42 L22 28 L34 26 L39 15 L47 30 L50 44 H74 L79 51 V68 L71 71 V79 H62 V67 H39 V79 H29 V71Z"/><path d="M50 44 H73 L78 52 H47Z" fill="ACCENT"/><path d="M26 44 L40 41 L45 49 M29 52 H76 M28 61 H75 M37 47 V66 M51 51 V65 M65 51 V66" fill="none" stroke="TRIM"/><circle cx="33" cy="79" r="7" fill="ACCENT"/><circle cx="68" cy="79" r="7" fill="ACCENT"/><path d="M33 75 V83 M64 79 H72" fill="none"/>`],
  minotaur: ['greece', `<path d="M23 41 Q8 31 17 15 Q18 29 34 29 M66 29 Q82 29 83 15 Q92 32 77 41" fill="HORN"/><path d="M29 33 Q50 20 71 33 L74 57 L63 67 L68 79 H32 L37 67 L26 56Z"/><path d="M30 37 L20 36 L25 47 L33 46 M70 37 L80 36 L75 47 L67 46" fill="ACCENT"/><path d="M35 57 Q50 48 65 57 L63 66 Q50 73 37 66Z" fill="ACCENT"/><path d="M41 59 L44 61 M56 61 L59 59" fill="none" stroke="NOSTRIL" stroke-width="3.2"/><path d="M45 66 A7 7 0 1 0 55 66" fill="none" stroke="OUTLINE" stroke-width="4.6"/><path d="M45 66 A7 7 0 1 0 55 66" fill="none" stroke="TRIM" stroke-width="2.8"/>`],
  mummy: ['egypt', `<path d="M36 39 Q27 20 39 15 Q52 8 63 20 Q69 30 61 40 L69 51 L68 67 L63 80 H35 L31 64 L32 50Z"/><path d="M35 24 L62 20 M39 40 L61 36 M34 48 L67 54 M33 58 L68 64 M34 70 L65 74 M42 45 L36 78 M59 44 L64 68" fill="none" stroke="ACCENT" stroke-width="4"/><path d="M38 29 Q49 27 61 27 L60 33 Q49 33 39 35Z" fill="OUTLINE" stroke="none"/><path d="M35 50 L60 62 L67 52 M65 45 L40 60 L33 54" fill="none" stroke-width="4"/>`],
  cleopatra: ['egypt', `<path d="M32 79 L40 59 H60 L68 79Z"/><path d="M34 49 L28 48 L31 25 Q50 8 69 25 L72 48 L66 49 L59 42 H41Z" fill="ACCENT"/><path d="M39 29 H61 V44 Q59 54 50 58 Q41 54 39 44Z"/><path d="M32 27 Q50 19 68 27 L67 32 H33Z" fill="TRIM"/><path d="M48 28 V22 Q41 17 46 11 Q50 7 54 11 Q59 17 52 22 V28Z" fill="TRIM"/><path d="M31 34 L37 36 M30 41 L37 43 M63 36 L69 34 M63 43 L70 41" stroke="TRIM" stroke-width="2.5"/><path d="M30 56 L39 51 Q50 62 61 51 L70 56 Q64 72 50 75 Q36 72 30 56Z" fill="ACCENT"/><path d="M36 57 Q50 73 64 57 M42 57 L45 64 M58 57 L55 64" fill="none" stroke="TRIM" stroke-width="3"/><path d="M36 78 H64" stroke="TRIM" stroke-width="3"/>`],
  sparta: ['greece', `<path d="M34 19 Q30 5 49 4 Q66 3 70 20 L61 18 Q50 11 39 20Z" fill="ACCENT"/><path d="M38 15 L37 10 M44 12 L43 6 M50 11 V5 M56 12 L58 6 M62 15 L65 10" fill="none" stroke="TRIM" stroke-width="1.8"/><path d="M43 17 V12 Q50 9 57 13 V18" fill="TRIM"/><path d="M37 53 L29 77 H69 L62 52Z"/><path d="M31 30 Q31 13 50 13 Q69 13 69 30 L68 53 L57 58 L55 39 H45 L43 58 L32 53Z"/><path d="M37 31 Q42 28 47 32 L48 43 H52 L53 32 Q58 28 63 31 L61 37 H56 L59 53 H41 L44 37 H39Z" fill="OUTLINE" stroke="none"/><path d="M47 29 H53 L52 43 H48Z" fill="TRIM" stroke-width="1.4"/><path d="M34 25 Q50 15 66 25" fill="none" stroke="TRIM" stroke-width="2"/><path d="M78 23 V78 M74 25 L78 12 L82 25Z" fill="TRIM"/><ellipse cx="36" cy="64" rx="19" ry="21" fill="ACCENT"/><path d="M26 73 L36 53 L46 73" fill="none" stroke="TRIM" stroke-width="4"/>`],
  gladiator: ['rome', `<path d="M36 53 L27 77 H69 L61 52Z"/><path d="M45 24 L43 9 Q55 6 61 13 L60 26Z" fill="ACCENT"/><path d="M30 31 Q30 17 49 17 Q67 17 68 31 L64 46 H34Z"/><path d="M27 29 Q50 24 72 30 L76 36 Q51 42 24 36Z" fill="TRIM"/><path d="M34 37 Q49 42 65 37 L62 54 Q49 60 36 54Z" fill="ACCENT"/><path d="M40 43 V51 M47 44 V53 M54 44 V53 M61 42 V50 M39 47 H61" fill="none" stroke="TRIM" stroke-width="1.8"/><path d="M71 60 L82 26 L88 21 L89 30 L78 63Z" fill="TRIM"/><path d="M68 58 L83 64 M75 63 L71 75" fill="none" stroke-width="4"/><path d="M19 51 Q32 45 44 52 L43 72 L32 80 L20 72Z" fill="ACCENT"/><path d="M31 52 V74" stroke="TRIM" stroke-width="3"/>`],
  ballista: ['rome', `<path d="M32 75 L43 42 H57 L68 75Z"/><path d="M43 68 V32 H57 V68Z" fill="ACCENT"/><path d="M17 45 Q50 14 83 45 L79 52 Q50 30 21 52Z"/><path d="M19 48 L50 69 L81 48" fill="none" stroke="TRIM" stroke-width="3"/><path d="M50 64 V18 M45 23 L50 12 L55 23" fill="none" stroke="TRIM" stroke-width="4"/><path d="M25 70 H75 V79 H25Z" fill="ACCENT"/><circle cx="31" cy="76" r="9"/><circle cx="69" cy="76" r="9"/><path d="M31 70 V82 M25 76 H37 M69 70 V82 M63 76 H75" stroke="TRIM"/>`],
  praetorian: ['rome', `<path d="M37 55 L28 79 H68 L63 53Z"/><path d="M31 39 L27 49 Q50 58 73 49 L69 39Z" fill="TRIM"/><path d="M32 32 Q30 13 50 13 Q70 13 68 32 L64 44 H36Z"/><path d="M36 30 H64 V48 Q50 57 36 48Z"/><path d="M29 29 Q50 24 71 29 L70 34 Q50 30 30 34Z" fill="TRIM"/><path d="M31 35 L40 37 L42 52 L33 49Z M69 35 L60 37 L58 52 L67 49Z" fill="ACCENT"/><path d="M32 23 Q39 18 46 23 M54 23 Q61 18 68 23" fill="none" stroke="TRIM" stroke-width="2"/><circle cx="34" cy="35" r="2" fill="TRIM"/><circle cx="66" cy="35" r="2" fill="TRIM"/><path d="M80 26 V78 M76 26 L80 12 L84 26Z" fill="TRIM"/><path d="M21 50 Q35 45 49 50 V77 Q35 84 21 77Z" fill="ACCENT"/><path d="M35 51 V77 M25 63 H45 M29 57 L41 71 M41 57 L29 71" stroke="TRIM" stroke-width="2.5"/>`],
};
const palettes = {
  joseon: { w:['#FFFFFF','#C00D45','#F0AD73','#672237'], b:['#C00D45','#FFFFFF','#F0AD73','#421421'] },
  greece: { w:['#F3EFE6','#2F6F7E','#D9B98C','#2F6F7E'], b:['#2F6F7E','#7FB6B0','#D9B98C','#173F4A'] },
  egypt: { w:['#F1E3B0','#1C3F95','#D4AF37','#0E1F4F'], b:['#0E1F4F','#D4AF37','#F1E3B0','#080F25'] },
  rome: { w:['#FBFCEA','#A11111','#C8A758','#79302D'], b:['#A11111','#730F17','#C8A758','#420F15'] },
};
for (const [skill,[civ,drawing]] of Object.entries(designs)) for (const color of ['w','b']) {
  if (process.argv[2] && process.argv[2] !== civ) continue;
  const [main,accent,trim,outline]=palettes[civ][color];
  const body = drawing.replaceAll('ACCENT',accent).replaceAll('TRIM',trim).replaceAll('OUTLINE',outline).replaceAll('NOSTRIL',color === 'w' ? main : outline).replaceAll('HORN',color === 'w' ? trim : accent);
  const origin = {geobukseon: "-1 -2", haetae: "0 0", hwacha: "-2 -3"}[skill] ?? "0 0";
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${origin} 100 100"><g fill="${main}" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${body}<path d="M22 89 V85 Q22 80 29 80 H71 Q78 80 78 85 V89Z"/><path d="M26 85 H74" stroke="${trim}" stroke-width="3"/></g></svg>\n`;
  writeFileSync(`${out}/${color}-${skill}.svg`,svg);
  if (skill === 'mummy') {
    // Wrapped, featureless head above a narrow rib cage; pale bones contrast with both sides.
    const bone = color === 'w' ? '#FFFAE7' : '#DCCB9B';
    const loose = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="${main}" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M42 38 L36 46 L39 63 L42 70 L38 80 H47 L50 70 L53 80 H62 L58 70 L61 63 L64 46 L58 38Z"/>
      <path d="M41 46 Q50 43 59 46 L57 64 L50 69 L43 64Z" fill="${outline}" stroke="none"/>
      <path d="M50 41 V66 M41 46 Q50 51 59 46 M41 53 Q50 58 59 53 M43 60 Q50 64 57 60 M44 69 L42 78 M56 69 L58 78" fill="none" stroke="${bone}" stroke-width="3.4"/>
      <path d="M36 39 Q27 20 39 15 Q52 8 63 20 Q69 30 61 40 L55 44 H43Z"/>
      <path d="M35 24 L62 20 M39 40 L61 36" fill="none" stroke="${accent}" stroke-width="4"/>
      <path d="M38 29 Q49 27 61 27 L60 33 Q49 33 39 35Z" fill="${outline}" stroke="none"/>
      <path d="M36 43 L62 51 L60 57 L35 49Z" fill="${accent}"/>
      <path d="M36 46 Q21 43 26 57 Q32 69 20 75 L25 80 Q41 68 33 57 Q28 50 38 52Z M62 51 Q78 47 73 62 Q69 70 81 76 L76 81 Q62 73 66 62 Q70 55 60 57Z" fill="${color === 'w' ? main : '#BFAF86'}"/>
      <path d="M22 89 V85 Q22 80 29 80 H71 Q78 80 78 85 V89Z"/><path d="M26 85 H74" stroke="${trim}" stroke-width="3"/>
    </g></svg>\n`;
    writeFileSync(`${out}/${color}-mummy-unwrapped.svg`, loose);
  }
  if (skill === 'sparta') {
    const unshielded = svg.replace(/<ellipse cx="36"[^>]*\/>/, '').replace(/<path d="M26 73 L36 53 L46 73"[^>]*\/>/, '');
    writeFileSync(`${out}/${color}-sparta-unshielded.svg`, unshielded);
  }
}
console.log(`Generated ${Object.values(designs).filter(([civ]) => !process.argv[2] || civ === process.argv[2]).length*2} special piece SVGs`);
