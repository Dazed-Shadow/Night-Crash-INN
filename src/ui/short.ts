// Eight-second silent short. Everything is sampled from one clock so the player
// can stop the projector and scrub backwards, including during the jump.
export function makeShort(host:HTMLElement){
  const ink='#10162a',paper='#ffe6ac'
  const repeat=(n:number,part:(i:number)=>string)=>Array.from({length:n},(_,i)=>part(i)).join('')
  const wheel=`<circle r="48" fill="${ink}" stroke="#060b19" stroke-width="6"/>
    <circle r="39" fill="none" stroke="#bd4932" stroke-width="3"/>
    <circle r="29" fill="#6b92a2" stroke="${paper}" stroke-width="4"/>
    ${repeat(6,i=>`<path transform="rotate(${i*60})" d="M-4 -23H5L3 -10H-3Z" fill="${ink}"/>`)}
    <circle r="9" fill="#ffc65c" stroke="${ink}" stroke-width="4"/>`
  host.innerHTML=`<svg viewBox="0 0 1000 500" role="img" aria-label="The Last Slip. Car 13 leaps over a banana peel on a moonlit speedway.">
    <defs>
      <linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#102044"/><stop offset=".42" stop-color="#ae4643"/><stop offset=".64" stop-color="#ff9d49"/></linearGradient>
      <pattern id="road" width="250" height="90" patternUnits="userSpaceOnUse"><path fill="#ffcc77" d="M0 12H146L136 21H-10Z"/><path fill="#496078" d="M155 55h94L125 61H61Z"/></pattern>
      <pattern id="halftone" width="5" height="5" patternUnits="userSpaceOnUse"><circle r="1.2" cx="2" cy="2" fill="#100b21" opacity=".33"/></pattern>
    </defs>
    <path fill="url(#dusk)" d="M0 0H1000V500H0Z"/>
    ${repeat(48,i=>`<circle cx="${(137*i)%1000}" cy="${(53*i)%213}" r="${i%3?1:2}" fill="${paper}"/>`)}
    <circle cx="797" cy="148" r="116" fill="#ffb652"/>
    <circle cx="797" cy="148" r="101" fill="#ffcf76"/>
    <g fill="${ink}">
      <path d="M675 236L720 208V164L706 170L742 116L771 154L785 147V105L773 112L804 45L839 113L824 105V131L850 154L874 99L905 164L893 159V220L955 252H674Z"/>
      <path d="M625 104Q645 100 651 109Q654 98 673 93Q661 105 655 119Q640 107 625 104ZM883 54q18 0 23 7q5-11 24-11l-23 21Z"/>
      <path d="M735 171H746V191H735ZM794 111H802V128H794ZM810 111H818V128H810ZM860 165H868V183H860ZM879 165H887V183H879Z" fill="#ff8539"/>
      <path d="M0 226L115 214L310 241L492 227L573 238L781 199L1000 245V326H0Z"/>
      <g data-trees>${repeat(18,i=>`<path transform="translate(${i*92} 265) scale(1 ${.4+(i*17%8)/11})" d="M-45 0L-20 -38L-31 -32L-11 -69L-21 -63L0 -128L21 -63L11 -69L31 -32L20 -38L45 0Z"/>`)}</g>
    </g>
    <path fill="#3d5970" d="M0 268H1000V500H0Z"/>
    <path fill="${ink}" d="M0 314H1000V500H0Z"/>
    <path stroke="#ffb155" stroke-width="7" d="M0 271H1000M0 493H1000"/>
    <path stroke="#abc4c8" stroke-width="4" d="M0 292H1000M0 333H1000"/>
    <path data-road fill="url(#road)" d="M0 356H1290V486H0Z"/>
    <g transform="translate(56 56) rotate(-5)" font-family="Barlow Condensed" font-weight="800" font-style="italic" fill="${paper}">
      <text font-size="28" letter-spacing="6">NIGHT CRASH INN</text>
      <text y="92" x="-8" font-size="110" fill="#a12723" stroke="${ink}" stroke-width="12" paint-order="stroke">THE LAST SLIP</text>
      <text y="85" x="-10" font-size="110">THE LAST SLIP</text>
    </g>
    <ellipse data-shadow cy="429" rx="227" ry="15" fill="#040817"/>
    <g data-smoke fill="#ffe0ac">${repeat(10,()=>'<circle/>')}</g>
    <g data-coupe stroke-linejoin="round" stroke="${ink}" stroke-width="7">
      <path fill="#bb2b21" d="M-199 -18L-213 -69L-151 -70L-70 -128L49 -128L118 -78L194 -60L224 -28L211 3L-190 3Z"/>
      <path fill="#f55322" d="M-202 -65L-152 -73L-74 -131L50 -131L119 -80L200 -58L210 -42L-196 -42Z"/>
      <path fill="${ink}" stroke="${paper}" stroke-width="4" d="M-127 -75L-68 -119H45L99 -75Z"/>
      <path stroke="#4e7281" d="M-88 -80L-66 -111M-50 -75L-44 -116M28 -111L68 -82"/>
      <path fill="#ffd369" stroke="none" d="M-196 -57L51 -57L130 -38L187 -36L54 -24L-190 -41Z"/>
      <path fill="#ffebba" stroke="none" d="M-207 -66L-68 -82L78 -67L-135 -62ZM133 -75L196 -59L105 -68Z"/>
      <path fill="#f94a29" d="M-185 -65L-207 -91H-242L-228 -78H-214L-211 -64Z"/>
      <path fill="#ffedae" stroke-width="4" d="M174 -58L201 -54L215 -37L185 -39Z"/>
      <path fill="#77909e" stroke-width="4" d="M174 -14H227V2H173ZM-218 -12H-176V5H-218Z"/>
      <text x="-55" y="-5" font-family="Barlow Condensed" font-weight="800" font-style="italic" font-size="85" fill="${paper}" stroke-width="10" paint-order="stroke">13</text>
      <g transform="translate(-132 0)"><g data-wheel>${wheel}</g></g>
      <g transform="translate(124 0)"><g data-wheel>${wheel}</g></g>
    </g>
    <g data-peel stroke="${ink}" stroke-width="5" stroke-linejoin="round">
      <path fill="#fff55a" d="M-65 -22Q-38 -6 -22 -17L-8 -39L-7 -60H4L7 -39Q29 -6 66 -29Q60 1 11 -5Q-3 15 -23 7L-12 -7Q-50 8 -65 -22Z"/>
      <path d="M-9 -26L-14 -14L-36 -10M5 -33L10 -17L35 -13" stroke="#de871c" fill="none" stroke-width="4"/>
    </g>
    <g data-punch transform="translate(500 381) rotate(-4)">
      <path d="M-365 -65H393L356 47H-402Z" fill="#ad2823" stroke="${ink}" stroke-width="10"/>
      <text fill="${paper}" font-family="Barlow Condensed" font-weight="800" font-style="italic" font-size="78" text-anchor="middle" y="17">“I SAID TO PEEL OUT.”</text>
    </g>
    <path fill="url(#halftone)" d="M0 0H1000V500H0Z"/>
  </svg>`
  const part=(name:string)=>host.querySelector<SVGElement>('[data-'+name+']')!
  const trees=part('trees'),road=part('road'),car=part('coupe'),peel=part('peel'),punch=part('punch'),shadow=part('shadow')
  const wheels=host.querySelectorAll('[data-wheel]'),smoke=[...part('smoke').children]
  const clamp=(x:number)=>Math.min(1,Math.max(0,x))
  const move=(el:Element,x:number,y=0,angle=0)=>el.setAttribute('transform',`translate(${x} ${y}) rotate(${angle})`)
  return (t:number)=>{
    const distance=t*500
    move(trees,-distance*.092%552)
    move(road,-distance%250)
    const x=360-650*Math.pow(1-clamp(t/1.6),2)+90*t/3+520*Math.pow(Math.max(0,t-4),2)
    const hop=clamp((t-2.6)/1.35)
    const rise=4*hop*(1-hop)
    move(car,x,375-141*rise+Math.sin(t*14)*2,-18*Math.sin(hop*2*Math.PI))
    shadow.setAttribute('cx',String(x))
    shadow.setAttribute('opacity',String(.94-rise*.55))
    wheels.forEach(w=>move(w,0,0,distance*180/(48*Math.PI)))
    const kick=clamp((t-2.6)/2.3)
    move(peel,562+Math.max(0,2.6-t)*410+366*kick,421-255*4*kick*(1-kick),kick*720)
    smoke.forEach((p,i)=>{
      const age=(t*1.55+i*.1)%1
      p.setAttribute('cx',String(x-152-age*232))
      p.setAttribute('cy',String(395-age*age*(i%2?100:61)))
      p.setAttribute('r',String(9+age*32))
      p.setAttribute('opacity',String(.5*(1-age)*(1-rise)))
    })
    punch.setAttribute('opacity',String(Math.min(clamp((t-5.15)*4),clamp((7.85-t)*3))))
  }
}
