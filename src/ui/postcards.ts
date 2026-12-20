// Tiny screen-printed travel posters for the venue strip. All shapes are local.
const palettes = [
  ['#5b62bc','#ff9972','#8d385c'],['#452990','#f65cd8','#562054'],
  ['#147389','#a8ebc1','#18534f'],['#823450','#ffc659','#8d4154'],
  ['#2a68b4','#a2e4ff','#245498'],['#883b4a','#fd9449','#773a3f'],['#1c265e','#6065f4','#34316d'],
]
const palm = '<path d="M0 0Q-5 -20 0 -52 Q-10 -43 -26 -43 Q-21 -53 -6 -55 Q-15 -62 -22 -61 Q-9 -68 0 -57 Q0 -70 13 -74 L5 -57 Q27 -67 32 -56 Q17 -58 8 -54 Q26 -53 25 -36 Q17 -46 3 -52 Q-1 -23 7 0"/>'
const wheel = '<circle r="34" fill="none" stroke="#ffdbb7" stroke-width="2"/>'+Array.from({length:12},(_,i)=>'<g transform="rotate('+i*30+')"><path d="M0 0V34" stroke="#ffbdde"/><circle cy="34" r="3"/></g>').join('')+'<path d="M-14 40L0 -4 14 40H8L0 6 -8 40Z"/>'
const trees = Array.from({length:23},(_,i)=>'<path transform="translate('+i*10+' 90) scale('+(0.4+(i*13%23)/27)+')" d="M0 -50L-10 -22H-7L-15 0H15L7 -22H10Z"/>').join('')
const tower = '<path d="M0 0L7 -47H3V-65L20 -72L37 -65V-47H33L40 0H36L30 -44H10L4 0ZM3 -52H37V-49H3Z"/>'
const city = Array.from({length:16},(_,i)=>'<rect x="'+i*14+'" y="'+(36+i*23%42)+'" width="12" height="62"/>').join('')
const scenes = [
  city+'<g transform="translate(154 83)">'+palm+'</g><g transform="translate(180 86) scale(.68)">'+palm+'</g>',
  city+'<g transform="translate(146 49)">'+wheel+'</g><path d="M55 85L68 31H60V24H69L72 5L75 24H84V31H76L89 85Z"/>',
  trees+'<g transform="translate(129 78) scale(.85)">'+tower+'</g>',
  city+'<path d="M120 86V30H125V20H131L136 2L141 20H147V30H152V86ZM171 85V40L190 22V85Z"/>',
  '<path d="M0 55H200V84H0Z"/>'+Array.from({length:6},(_,i)=>'<path transform="translate(142 '+(14+i*10)+') scale('+(1+i*.12)+' 1)" d="M-21 0H21L16 4H13V10H-13V4H-16Z"/>').join(''),
  '<path d="M0 80V46L30 35V46L60 35V46L90 35V46L120 35V80ZM42 50L44 15H52L53 50ZM68 49L70 23H77L79 49Z"/><g transform="translate(138 80)">'+tower+'</g>',
  [45,148,184].map((x,i)=>'<g transform="translate('+x+' '+(i===1?10:26)+')"><path d="M-2 0H2V76H-2Z"/><path stroke="#ffe9ac" stroke-width="8" stroke-dasharray="5 2" d="M-17 3H18M-17 13H18"/></g>').join('')+'<path d="M0 36Q100 92 200 36V86H0Z"/>',
]
export function postcard(i:number) {
  const [top,sky,mid]=palettes[i]
  return `<svg viewBox="0 0 210 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="pc${i}" x2="0%" y2="100%"><stop stop-color="${top}"/><stop offset=".72" stop-color="${sky}"/></linearGradient></defs>
    <rect width="210" height="100" fill="url(#pc${i})"/><circle cx="99" cy="47" r="29" fill="#ffefb1" opacity="${i===6?.3:.92}"/>
    <path d="M0 58L30 44L50 48L82 62L106 58L170 33L210 49V100H0Z" fill="${mid}" opacity=".75"/>
    <g fill="#121e38">${scenes[i]}</g><path d="M0 72L210 68V100H0Z" fill="#0b1324"/></svg>`
}
