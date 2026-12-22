import { icon } from './art.ts'
import './welcome.css'
import './keepsakes.css'

// The local study can carry a family addressee. No profile or save lookup.
export const dedication='For '+(document.querySelector<HTMLMetaElement>('meta[name="inn-dedication"]')?.content||'Dad')

// Frame the 2:3 painting in the middle of the supplied widescreen canvas.
export function mountCocoon(root:HTMLElement){
  const art=document.querySelector<HTMLMetaElement>('meta[name="inn-cocoon"]')?.content
  if(!art)return
  const caption=document.querySelector<HTMLMetaElement>('meta[name="inn-caption"]')?.content||'Cocoon'
  const pin=document.createElement('button')
  pin.className='cocoon'
  pin.setAttribute('aria-label','View Cocoon · '+caption)
  pin.innerHTML='<img alt=""><span></span>'
  pin.querySelector('span')!.textContent=caption
  pin.querySelector('img')!.src=art
  pin.onclick=()=>{
    const portrait=document.createElement('dialog')
    portrait.className='portrait-view'
    portrait.setAttribute('aria-label','Cocoon')
    portrait.innerHTML=`<figure><img alt="Cocoon, a figure in golden light beneath a starry sky">
      <figcaption></figcaption></figure><button>${icon('back')} Back</button>`
    portrait.querySelector('figcaption')!.textContent=caption
    portrait.querySelector('img')!.src=art
    portrait.querySelector('button')!.onclick=()=>portrait.close()
    portrait.onclick=e=>{if(e.target===portrait)portrait.close()}
    portrait.onclose=()=>portrait.remove()
    root.append(portrait)
    portrait.showModal()
  }
  root.append(pin)
}

export function showWelcome(root:HTMLElement,enter:()=>void,rev:()=>void){
  root.hidden=false
  root.className='welcome'
  root.innerHTML=`<div class="welcome-sky">
    <div class="welcome-art">
      <i class="window-light"></i><i class="tail-light"></i>
      <button data-rev aria-label="Rev car 13" title="Rev car 13"><i></i><i></i><span>Rev #13</span></button>
    </div>
  </div>
  <section class="letter" aria-labelledby="letter-heading">
    <header>
      <span class="letter-flags" aria-hidden="true"></span>
      <b>Night Crash Inn</b>
      <span class="letter-flags" aria-hidden="true"></span>
    </header>
    <div class="addressee"></div>
    <article>
      <h1 id="letter-heading">Dear Dad,</h1>
      <p>I wanted race day and movie night to share the same address. So I built us a little inn right beside the track.</p>
      <p>There’s a scary movie playing inside, and I saved you the spot next to me on the starting grid.</p>
      <p class="sign-off">I love you, Dad.</p>
      <button data-fold aria-label="Fold letter" title="Fold letter"><span>13</span></button>
    </article>
    <button data-welcome-go>Start your engines ${icon('next')}</button>
  </section>
  <button class="envelope" aria-label="Open letter" hidden><b></b><span>Open letter</span></button>
  <aside class="remembrance" aria-label="In remembrance">
    <strong>Engines rev. Memories ride with us.</strong>
    <span>Rest in peace, Kyle Busch</span>
  </aside>`
  root.querySelector('.addressee')!.textContent=dedication
  const go=root.querySelector<HTMLButtonElement>('[data-welcome-go]')!
  const letter=root.querySelector<HTMLElement>('.letter')!
  const fold=root.querySelector<HTMLButtonElement>('[data-fold]')!
  const envelope=root.querySelector<HTMLButtonElement>('.envelope')!
  envelope.querySelector('b')!.textContent=dedication
  fold.onclick=()=>{
    letter.inert=true
    letter.classList.add('folded')
    envelope.hidden=false
    envelope.focus({preventScroll:true})
  }
  envelope.onclick=()=>{
    envelope.hidden=true
    letter.inert=false
    letter.classList.remove('folded')
    go.focus({preventScroll:true})
  }
  const lights=root.querySelector<HTMLButtonElement>('[data-rev]')!
  lights.onclick=()=>{
    rev()
    lights.classList.remove('revving')
    void lights.offsetWidth
    lights.classList.add('revving')
  }
  lights.onanimationend=e=>{if(e.animationName==='ignition')lights.classList.remove('revving')}
  mountCocoon(root)
  go.onclick=enter
  go.focus({preventScroll:true})
}
