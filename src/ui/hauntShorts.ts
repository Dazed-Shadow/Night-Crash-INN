// Original silent shorts for the Inn. Each frame is a function of the
// projector clock, including the falling rain, swinging key and light cues.
const repeat=(n:number,draw:(i:number)=>string)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const ramp=(t:number,from:number,duration:number)=>Math.max(0,Math.min(1,(t-from)/duration))
const fade=(node:Element,value:number)=>node.setAttribute('opacity',String(value))
const move=(node:Element,transform:string)=>node.setAttribute('transform',transform)
function draw(host:HTMLElement,alt:string,art:string){
  host.innerHTML=`<svg viewBox="0 0 1000 500" role="img" aria-label="${alt}" font-family="Barlow Condensed" font-weight="800">
    <defs>
      <pattern id="grain" width="5" height="5" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="1.15" fill="#09091c" opacity=".35"/>
      </pattern>
      <radialGradient id="halo"><stop stop-color="#fffbce"/><stop offset=".26" stop-color="#ffce61" stop-opacity=".75"/><stop offset="1" stop-color="#ff6631" stop-opacity="0"/></radialGradient>
      <linearGradient id="gold"><stop stop-color="#5c281e"/><stop offset=".16" stop-color="#d27827"/><stop offset=".33" stop-color="#ffedab"/><stop offset=".56" stop-color="#e49030"/><stop offset=".84" stop-color="#7a3620"/><stop offset="1" stop-color="#ffcd69"/></linearGradient>
      <linearGradient id="light" x2="0" y2="1"><stop stop-color="#ffefab" stop-opacity=".85"/><stop offset="1" stop-color="#ffc565" stop-opacity="0"/></linearGradient>
    </defs>
    ${art}
    <path d="M0 0H1000V500H0Z" fill="url(#grain)"/>
  </svg>`
  return (name:string)=>host.querySelector('[data-'+name+']')!
}

export function makeGarage(host:HTMLElement){
  const get=draw(host,'Last One Out. Key 13 turns. Headlights wake up in three empty bays and race onto Pit Road.',`
    <defs>
      <linearGradient id="floor" x2="0" y2="1"><stop stop-color="#b83227"/><stop offset="1" stop-color="#281328"/></linearGradient>
      <pattern id="tape" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M0 0H20L40 40H20Z" fill="#f9aa52"/></pattern>
    </defs>
    <rect width="1000" height="500" fill="#091022"/>
    <path fill="#273548" d="M0 0H1000V124H0Z"/>
    ${repeat(10,i=>`<path d="M${i*125-75} 0L${i*90+70} 140" stroke="#111124" stroke-width="15"/>`)}
    <path stroke="#cd4231" stroke-width="10" d="M0 94H1000M0 113H1000"/>
    <path fill="#971320" stroke="#101121" stroke-width="8" d="M210 10H790L750 119H173Z"/>
    <text transform="translate(481 94) skewX(-10)" font-size="95" fill="#ffe0a1" text-anchor="middle">LAST ONE OUT</text>
    <path d="M0 136H1000V359H0Z" fill="#344358"/>
    <path d="M0 345H1000V500H0Z" fill="url(#floor)"/>
    ${repeat(7,i=>`<path stroke="#ff8354" opacity=".42" d="M${140+i*122} 345L${i*235-200} 500"/>`)}
    <path d="M0 389H1000M0 470H1000" stroke="#341327" stroke-width="5"/>
    ${repeat(3,i=>`<g transform="translate(${45+i*320} 0)">
      <path d="M0 341V181H270V341Z" fill="#080e1b" stroke="#161123" stroke-width="10"/>
      <path d="M0 235V180H270V232L217 196H50Z" fill="#283247"/>
      <path d="M61 207H209" stroke="#baf4ee" stroke-width="8"/>
      <path d="M-15 347V282H0V347ZM270 282H285V347H270Z" fill="url(#tape)"/>
      <path d="M99 124H173V184H99Z" stroke="#0b0e1e" stroke-width="5" fill="${i===2?'#d83324':'#182032'}"/>
      <text x="136" y="169" font-size="50" fill="#ffdfa1" text-anchor="middle">${11+i}</text>
      <path d="M12 341L-56 500M252 341L307 500" stroke="#fd9059" stroke-width="7"/>
      <g data-bay${i}>
        ${repeat(2,j=>`<g transform="translate(${67+j*136} 291)">
          <path fill="url(#light)" d="M-17 0L-124 209H91L18 0Z"/>
          <circle r="73" fill="url(#halo)"/>
          <path d="M-61 1H61M0 -23V23" stroke="#ffe9a7" stroke-width="2"/>
          <rect x="-23" y="-9" width="46" height="18" rx="8" fill="#ffffea"/>
        </g>`)}
      </g>
    </g>`)}
    <g data-ignition>
      <circle cx="130" cy="96" r="89" fill="#090f1b" stroke="#647a8a" stroke-width="7"/>
      <circle cx="130" cy="96" r="60" fill="#152239" stroke="#fac370" stroke-dasharray="3 13" stroke-width="9"/>
      <g data-key>
        <path fill="#e0dacf" stroke="#04111e" stroke-width="5" d="M118 70H141V160H118Z"/>
        <path fill="#c92f22" stroke="#ffce77" stroke-width="5" d="M92 126H168L183 163L162 202H98L77 163Z"/>
        <text x="130" y="184" font-style="italic" font-size="57" text-anchor="middle" fill="#fff1c6">13</text>
      </g>
    </g>
    <g data-pit>
      <path d="M274 382H665V359L748 412L665 466V442H274Z" fill="#edb353" stroke="#11121f" stroke-width="7"/>
      <text x="467" y="427" text-anchor="middle" font-size="47" letter-spacing="8" fill="#291524">PIT ROAD</text>
    </g>
    <ellipse data-flare cx="815" cy="290" rx="440" ry="345" fill="url(#halo)"/>
    <rect data-black width="1000" height="500" fill="#080c17"/>`)
  const key=get('key'),bays=[get('bay0'),get('bay1'),get('bay2')],pit=get('pit'),flare=get('flare'),black=get('black')
  return (t:number)=>{
    const twist=ramp(t,.45,.65)-.25*ramp(t,1.1,.38)-.75*ramp(t,7,.6)
    move(key,'rotate('+(-12+80*twist)+' 130 96)')
    bays.forEach((bay,i)=>{
      const start=1.3+i*1.13,drive=i===2?ramp(t,4.55,1.65)**2:0
      fade(bay,ramp(t,start,.2)*(1-ramp(t,i===2?6.08:5.2,.31)))
      move(bay,`translate(135 ${291+drive*140}) scale(${1+drive*2}) translate(-135 -291)`)
    })
    fade(flare,ramp(t,5,.9)*(1-ramp(t,5.9,.44))*.8)
    fade(pit,ramp(t,3.85,.45))
    move(pit,'translate('+(ramp(t,5.5,1.3)**2*800)+' 0)')
    fade(black,Math.max(1-ramp(t,0,.4),ramp(t,6.92,.98)))
  }
}

export function makeNightDesk(host:HTMLElement){
  const get=draw(host,'Room for Two. A bell rings at the empty desk. The key to room 13 swings and a window lights up in the tower.',`
    <defs>
      <linearGradient id="squall" x2="0" y2="1"><stop stop-color="#081a2c"/><stop offset=".64" stop-color="#167684"/><stop offset="1" stop-color="#85b7aa"/></linearGradient>
    </defs>
    <rect width="1000" height="500" fill="url(#squall)"/>
    <circle cx="726" cy="162" r="150" fill="#abcdb8"/>
    <path fill="#175561" d="M416 123L642 79L859 98L660 111ZM664 181L1000 125V173Z"/>
    <path fill="#0c2032" d="M0 238L159 179L362 231L503 200L531 211L691 169L1000 219V425H0Z"/>
    <path fill="#0c1726" d="M0 352L347 258L538 284L780 218L1000 244V436H0Z"/>
    ${repeat(16,i=>`<path transform="translate(${32+i*69} ${327-(i*37)%84})" fill="#071526" d="M-48 21L-16 -34H-32L-9 -69H-21L0 -132L21 -69H9L32 -34H16L48 21Z"/>`)}
    <g stroke="#071122" stroke-width="7" stroke-linejoin="round">
      <path fill="#183441" d="M568 259V151L675 82L791 158L828 126L916 167V274Z"/>
      <path fill="#091624" d="M537 173L656 60L762 112L795 111L914 153L870 170L652 99Z"/>
      <path fill="#225362" d="M709 246V125H824V246Z"/>
      <path fill="#0a1425" d="M682 129L766 12L848 129Z"/>
      <path fill="#040d1a" d="M601 163H636V204H601ZM671 162H698V204H671ZM851 175H881V210H851Z"/>
      <path d="M732 147H798V213H732Z" fill="#061422"/>
      <g data-window>
        <circle cx="765" cy="181" r="130" stroke="none" fill="url(#halo)"/>
        <path d="M732 147H798V213H732Z" fill="#ffd475"/>
        <path d="M765 146V216M730 177H800" stroke-width="5"/>
      </g>
      <path d="M420 329L996 292V394H420Z" fill="#245661"/>
      <path d="M397 302L999 259V289L392 328Z" fill="#e8c57a"/>
      ${repeat(5,i=>`<path transform="translate(${489+101*i} ${328-6*i})" d="M0 76V0H49V76" fill="#4c2028"/>`)}
      <path d="M401 282L424 232L455 282" fill="#a12b26"/>
    </g>
    <g data-rain stroke="#beefe6" opacity=".45" stroke-width="1.8">
      ${repeat(146,i=>`<path d="M${(i*71)%1110} ${(i*53)%500-120}l-7 26"/>`)}
    </g>
    <path fill="#160f19" d="M0 0H44V500H0ZM955 0H1000V500H955ZM451 0H476V500H451Z"/>
    <path fill="#0c1523" stroke="#886342" stroke-width="6" d="M7 9H457V176H7Z"/>
    <g font-style="italic" fill="#ffd785" text-anchor="middle">
      <text x="221" y="58" font-size="35" letter-spacing="8">NIGHT INN</text>
      <text x="227" y="136" font-size="66">ROOM FOR TWO</text>
    </g>
    <path d="M0 382H1000V500H0Z" fill="#602d27"/>
    <path d="M0 391H1000M0 479H1000" stroke="#be6839" stroke-width="10"/>
    <ellipse cx="351" cy="450" rx="278" ry="25" fill="#341c24"/>
    <g data-bell stroke="#171224" stroke-width="8">
      <path d="M146 402Q145 437 178 442H480Q526 430 511 400Z" fill="#331420"/>
      <ellipse cx="328" cy="402" rx="184" ry="31" fill="url(#gold)"/>
      <path data-plunger d="M314 298V235H281Q275 207 325 207Q381 207 375 235H342V298Z" fill="url(#gold)"/>
      <path d="M167 378C204 363 167 275 323 259C470 262 458 347 490 378Q334 419 167 378Z" fill="url(#gold)"/>
      <path d="M216 345Q247 273 311 285" fill="none" stroke="#fff0a1" stroke-width="12"/>
    </g>
    <g data-ring stroke="#ffe79b" stroke-width="8" fill="none">
      <path d="M240 212Q224 236 245 254M210 197Q182 237 212 272M403 212Q425 236 406 254M434 197Q463 237 437 272"/>
    </g>
    <g data-tag stroke="#171224" stroke-width="6">
      <path d="M560 10V91" stroke="#c68b54" stroke-width="10"/>
      <circle cx="560" cy="113" r="37" stroke="#e5bd82" fill="none"/>
      <path fill="#ad3224" d="M560 136L628 228L560 326L492 228Z"/>
      <path fill="none" stroke="#f0a85b" stroke-width="3" d="M560 156L612 228L560 306L508 228Z"/>
      <text font-size="72" text-anchor="middle" fill="#fcdb8a" stroke="none" x="560" y="251">13</text>
    </g>
    <rect data-black width="1000" height="500" fill="#050c16"/>`)
  const bell=get('bell'),ring=get('ring'),tag=get('tag'),light=get('window'),rain=get('rain'),black=get('black'),plunger=get('plunger')
  return (t:number)=>{
    const elapsed=Math.max(0,t-1.4)
    const hit=Math.sin(Math.PI*ramp(t,1.16,.35))
    move(plunger,'translate(0 '+(hit*23)+')')
    move(bell,'rotate('+(Math.sin(elapsed*48)*4*Math.exp(-elapsed*3))+' 326 402)')
    fade(ring,ramp(t,1.35,.12)*(1-ramp(t,1.67,.88)))
    move(tag,'rotate('+(Math.sin(elapsed*5)*-28*Math.exp(-elapsed*.46))+' 560 10)')
    move(rain,`translate(${-(t*27%26)} ${t*100%95})`)
    fade(light,ramp(t,3.05,.46)*(1-ramp(t,6.66,.5)))
    fade(black,Math.max(1-ramp(t,0,.45),ramp(t,7,.97)))
  }
}
