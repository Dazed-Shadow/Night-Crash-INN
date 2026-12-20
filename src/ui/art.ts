// Cut-paper symbols, lettering and mode posters. All line work is drawn locally.
const paths:Record<string,string>={
 gear:'M10 2h4l1 3 3 1 3-.5 2 4-2.5 2v2l2 2-2 4-3-1-2.5 1-1 3h-4l-1-3-3-1-3 1-2-4 2-2v-2l-2-2 2-4 3 1 3-1z M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
 sound:'M2 12v1M7 6v13M12 2v20M17 8v9M22 5v14',
 scrap:'M1 12 7 2h10l6 10-6 10H7z M16 12a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
 skull:'M5 16C0 15 0 3 12 3s12 12 7 13l-2 1v4H7v-4Z M5 10l5 2-1 2H6zM19 10l-5 2 1 2h3z M10 19v2m4-2v2',
 trophy:'M6 3h12v5c0 6-3 8-6 8s-6-2-6-8z M12 16v5m-5 0h10M6 6H2c0 5 1 7 6 7m10-7h4c0 5-1 7-6 7',
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 garage:'M2 22V8l10-6 10 6v14M6 21V10h12v11M6 13h12M6 17h12',
 tool:'M20 11c3-2 2-6 2-6l-5 4-3-3 4-4s-8-1-8 6l.1 2L2 18l4 4 8-9s4 0 6-2Z',
 heat:'M17 4a7 7 0 1 0 3 13A10 10 0 1 1 17 4Z',
 book:'M12 6q-4-4-10-2v15q6-2 10 2 4-4 10-2V4q-6-2-10 2v15',
 camera:'M2 7H7L9 4h6l2 3h5v13H2zM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
 pause:'M8 5v14M16 5v14',play:'M6 3v18l15-9z',
 helmet:'M2 13A10 10 0 1 1 22 13v5l-5 3H7l-5-3z M2 11h20l-4 5H6z',
 car:'M2 19V12l3-2 2-5h10l2 5 3 2v7h-4v-2H6v2zM5 10h14M5 14h3m8 0h3',
 flash:'M14 2 3 14h7l-1 8 12-13h-8z',
 finish:'M4 22 7 3q3-2 7 0t8 0L20 14q-3 2-7 0t-8 0M13 3l-2 10',
 swap:'M2 8h18l-4-4M22 16H4l4 4',
}
export function icon(key:string){
 return `<svg class="ico i-${key}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${key==='pause'?4:2}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`
}
export function brand(){
 return `<svg class="brand" viewBox="0 0 262 40" role="img" aria-label="Night Crash Inn">
 <g transform="translate(10,3)skewX(-17)" fill="#ff6335">
 <path d="M0 0h10v10H0zm20 0h10v10H20zM10 10h10v10H10zm20 0h10v10H30zM0 20h10v10H0zm20 0h10v10H20z"/>
 </g><text x="51" y="31" font-family="Barlow Condensed" font-style="italic" font-weight="800" font-size="35" textLength="204" lengthAdjust="spacingAndGlyphs" fill="#fff6de">NIGHT CRASH <tspan fill="#26ffe6">INN</tspan></text></svg>`
}
// Original hand-lettered racing title. Coordinates span a 64 × 90 grid.
const letters:Record<string,string>={
 A:'M0 90L17 0H49L66 90H43L41 74H24L22 90ZM27 55H38L33 19Z',
 I:'M0 0H23V90H0Z',
 S:'M1 13L14 0H52L64 12V28H42V21L39 18H27L23 22V31L55 41L64 51V77L51 90H13L0 78V61H23V69L26 72H38L42 68V58L10 48L1 38Z',
 N:'M0 90V0H21L43 45V0H64V90H44L21 48V90Z',
 G:'M0 16L15 0H53L65 12V29H42V22L38 18H27L23 22V68L27 72H39L43 68V54H32V37H65V79L53 90H13L0 77Z',
 H:'M0 0H23V34H41V0H64V90H41V54H23V90H0Z',
 T:'M0 0H65V20H44V90H21V20H0Z',
 C:'M0 15L14 0H53L64 12V33H41V22L37 18H27L23 22V68L27 72H37L41 68V56H64V78L52 90H13L0 77Z',
 R:'M0 0H54L65 12V42L54 52 67 90H42L32 57H23V90H0ZM23 19V38H39L43 34V23L39 19Z',
}
function word(name:string,id:string,transform:string){
 let x=0
 const glyphs=[...name].map(c=>{const h=`<path transform="translate(${x},0)" d="${letters[c]}"/>`; x+=(c==='I'?23:c==='M'?68:65)+5;return h}).join('')
 return `<g transform="${transform}"><defs><g id="${id}" fill-rule="evenodd">${glyphs}</g></defs>
 <use href="#${id}" stroke="#130b24" stroke-width="12" transform="translate(0 8)"/><use href="#${id}" stroke="#130b24" stroke-width="10"/>
 <use href="#${id}" fill="#8f1542" transform="translate(0 6)"/>
 <use href="#${id}" fill="url(#${id}Ink)" stroke="${id==='mid'?'#fffced':'#ffb542'}" stroke-width="1.3"/></g>`
}
export function title(){
 return `<svg class="mc-logo" viewBox="0 0 520 250" role="img" aria-label="Night Crash Inn">
 <defs><linearGradient id="midInk" x2="0" y2="1"><stop stop-color="#fffef5"/><stop offset=".55" stop-color="#fff2d7"/><stop offset="1" stop-color="#f2a5b6"/></linearGradient>
 <linearGradient id="ccInk" x2="0" y2="1"><stop stop-color="#ffcd43"/><stop offset=".45" stop-color="#ff7623"/><stop offset="1" stop-color="#ff2342"/></linearGradient>
 </defs>
 <g transform="translate(0,35)rotate(-4)">
 <path fill="#ff3359" d="M10 24L320 9v16zm-3 32 290-8v12zM-8 126l320-20v12zM-4 145l290-13v7z"/>
 ${word('NIGHT','mid','translate(64 4) skewX(-12) scale(1.12 1)')}
 ${word('CRASH','cc','translate(44 104) skewX(-12) scale(.91 1.05)')}
 <path d="M23 214L476 202 229 222 290 212Z" fill="#ff3850"/>
 <g transform="translate(368 105) skewX(-10)">
 <path d="M0 13 65-11l67 24v81H0Z" fill="#112039" stroke="#10091e" stroke-width="18"/>
 <path d="M0 13 65-11l67 24v81H0Z" fill="none" stroke="#27f7de" stroke-width="6"/>
 <g transform="translate(12 21)scale(.658 .68)" fill="#bcfff4">
 <path d="${letters.I}"/><path transform="translate(29)" d="${letters.N}"/><path transform="translate(100)" d="${letters.N}"/>
 </g>
 <path d="M11 83h109" stroke="#ffcb76" stroke-width="4" stroke-dasharray="4 9"/>
 </g>
 <path fill="#ffda85" stroke="#1c0e2f" stroke-width="4" d="M456 7a39 39 0 1 0 33 63 43 43 0 0 1-33-63Z"/>
 <path fill="#fff6cb" d="M485 7l4 16 14 4-14 4-4 17-4-17-15-4 15-4Z"/>
 </g></svg>`
}
const bones=`<path fill="#140b26" stroke="#ffcc7b" stroke-width="2" d="M38 46Q52-6 124 11L152 20 175 51 176 98 154 107 145 134 133 126 125 150 115 137 100 156 92 144 78 157 69 148 55 158 44 140 24 139 26 106 11 103 14 82 34 67Z"/>
 <path fill="#fff1c2" d="M42 48Q50 13 97 11L130 16 108 24 145 21 160 37 149 34 168 54 170 83 149 56 135 58 137 31 126 40 120 29 80 27 115 33 108 54 95 60 61 58 44 72 20 87 42 81 29 108 51 109 45 98 77 95 77 82 101 82 120 71 136 100 120 117 70 127 63 143 54 133 44 135 41 124 32 128 35 113 70 114 76 106 92 104 103 109 116 102 97 113 60 118 55 124 118 119 142 95 146 75 159 88 141 121 125 117 121 128 113 123 102 141 96 131 80 147 73 132 124 116 138 99 128 65 108 84 80 86 79 99 64 102 61 93 41 93 60 70 93 67 111 59 104 48 91 56 68 52 58 61 42 62Z"/>
 <path fill="#ff7134" d="M53 70l46-1-27 17-13-1zm-17 9-17 9 1 9zM43 94l5-7 6 13-15 5zM150 48l20 31-9 5zm-5 46-8 27-9-7z"/>
 <path fill="#fff" d="M59 72l26 0-20 7zm-31 15-6 6 1-5z"/>
 <path fill="#260f32" d="m66 17 7 15-13 1 15 16-5-13 12-1-9-20zm52 65-15 16-6-2zM50 114l2 9 5-9zm14 0-1 6 5-7z"/>`
export function poster(reaper=false){
 const art=reaper?`<path fill="#10132b" stroke="#52ffed" stroke-width="2" d="M206 192 138 131 189 157 146 104 195 129 154 66 132 29 94 10 52 25 8 75 32 135-14 185Z"/>
 <path fill="#14616f" d="M20 75 59 27 102 16 128 33 162 96 128 65 138 92 110 52 67 35zM31 101l15 26 74 27-87 1 39-7-47-13 14-1z"/>
 <path fill="#6df7da" d="M20 71l45-47 42-5-45 14zm96-34 25 36-24-16 12 21zM50 132l21-8 36 17 33-5-20 13z"/>
 <path fill="#baffec" d="M40 75 72 53 111 73 104 97 86 99 75 120 60 111 54 118 40 110 43 101 31 92Z"/>
 <path fill="#061624" d="M37 78l12-4-7 16-7-1zm20 2 35-3-9 15-16 3zm-6 9-7 11 11-1zM47 106l3 8 3-8 4 9 3-9 2 9 6-12 1 12-6 8-20-8z"/>
 <path fill="#23ffe6" d="M62 82l24-2-16 8zM38 81l7-3-5 8z"/>
 <path stroke="#081326" stroke-width="15" d="M175 32 77 199"/><path stroke="#6bc9cc" stroke-width="5" d="M175 32 77 199"/>
 <path fill="#bffff6" stroke="#061624" stroke-width="4" d="M158 37Q68-22-38 119 32-15 166 18L194 43 205 102 184 59 152 55Z"/>`:
 `<path fill="#ffe26a" d="M26 121Q4 40 137-8L99 22 232-7 146 40 214 24 155 72 224 60 148 115 180 112 94 147Z"/><path fill="#ff6d1e" d="M53 45 113 17 96 39 206 4 135 55 195 36 157 70 202 71 114 116Z"/><g transform="translate(0 10) rotate(-8 90 80)">${bones}</g>`
 return `<svg aria-hidden="true" class="poster" viewBox="-40 0 255 180" preserveAspectRatio="xMaxYMid slice"><g fill="currentColor" opacity=".35">${Array.from({length:20},(_,i)=>`<path d="M${i%4*25-85} ${i*10}l250 -16v${2+i%4}z"/>`).join('')}</g>${art}</svg>`
}
