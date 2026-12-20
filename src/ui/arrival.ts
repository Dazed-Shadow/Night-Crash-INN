import { title } from './art.ts'
import './arrival.css'

// Draw at UI resolution so the logo stays sharp through a track rebuild.
function nightRoad(){
  const pines=Array.from({length:55},(_,i)=>{
    const h=35+(i*53%91)+Math.max(0,Math.abs(i-27)-12)*6
    return '<use href="#arr-pine" transform="translate('+(i*31-30)+' 506) scale('+(h/120)+')"/>'
  }).join('')
  const stars=Array.from({length:102},(_,i)=>
    '<circle cx="'+(i*581%1600)+'" cy="'+(i*343%400)+'" r="'+(i%6?.9:2)+'"/>').join('')
  return `<svg class="arr-sky" viewBox="0 0 1600 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="arr-night" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#080621"/><stop offset=".45" stop-color="#642568"/>
        <stop offset=".71" stop-color="#ff7766"/><stop offset="1" stop-color="#160823"/>
      </linearGradient>
      <linearGradient id="arr-moon" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffeeb1"/><stop offset="1" stop-color="#ed6387"/></linearGradient>
      <path id="arr-pine" d="M0 -120L-21 -70H-13L-32 -36H-19L-42 0H42L20 -36H32L13 -70H21Z"/>
      <path id="arr-bat" d="M-39 -12Q-12 -13 -5 0L-4 -7L0 -4L5 -7L6 0Q16 -12 38 -12Q22 -6 24 4Q10 0 0 15Q-9 1 -22 4Q-21 -5 -39 -12"/>
    </defs>
    <path fill="url(#arr-night)" d="M0 0H1600V720H0Z"/>
    <g fill="#ffe9b7">${stars}</g>
    <circle cx="1180" cy="267" r="140" fill="#ffadc8" opacity=".12"/>
    <circle cx="1180" cy="267" r="127" fill="url(#arr-moon)"/>
    <path fill="#982a64" opacity=".44" d="M988 288H1440L1020 291ZM1017 310H1360L1170 315ZM1022 343H1488L1010 350ZM1040 370H1390L1070 384Z"/>
    <g fill="#150d30"><use href="#arr-bat" x="1196" y="222"/><use href="#arr-bat" transform="translate(1262,184) scale(.6)"/><use href="#arr-bat" transform="translate(1066,257) scale(.5)"/></g>
    <path fill="#742960" d="M0 360L110 240 220 323 373 252 560 417 704 342 910 460 1236 288 1333 344 1600 212V530H0Z"/>
    <path fill="#381944" d="M0 418L154 324 336 403 524 342 813 489 1200 376 1305 409 1600 272V530H0Z"/>
    <g fill="#160e2a">${pines}</g>
    <path fill="#10091f" d="M0 496H1600V720H0Z"/>
    <path fill="#30163c" d="M0 693L658 495H942L1600 693V720H0Z"/>
    <path fill="#0d0921" d="M0 720L685 495H915L1600 720Z"/>
    <path fill="#ff415f" d="M0 678L656 495H675L0 708Z"/>
    <path fill="#26fff1" d="M1600 678L944 495H925L1600 708Z"/>
    <path stroke="#eca4df" opacity=".44" stroke-width="6" stroke-dasharray="28 30" d="M730 499L296 720M870 499L1304 720"/>
  </svg>`
}

export function showArrival(destination:string,mode:string){
  const panel=document.createElement('div')
  panel.className='arrival'
  panel.setAttribute('role','status')
  panel.innerHTML=nightRoad()+`<div class="arr-title">${title()}<p>Artwork coming soon</p></div>
    <footer><small></small><b></b><div><i></i></div></footer>`
  panel.querySelector('small')!.textContent=mode
  panel.querySelector('b')!.textContent=destination
  document.body.append(panel)
  const start=performance.now()
  return (now:number)=>{
    if(now-start<2220)return false
    panel.classList.add('arr-leave')
    window.setTimeout(()=>panel.remove(),280)
    return true
  }
}
