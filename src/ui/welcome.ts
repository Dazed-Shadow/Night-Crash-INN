import { icon } from './art.ts'
import './welcome.css'

// The local study can carry a family addressee. No profile or save lookup.
export const dedication='For '+(document.querySelector<HTMLMetaElement>('meta[name="inn-dedication"]')?.content||'Dad')

export function showWelcome(root:HTMLElement,enter:()=>void){
  root.hidden=false
  root.className='welcome'
  root.innerHTML=`<section class="letter" aria-labelledby="letter-heading">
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
    </article>
    <button data-welcome-go>Start your engines ${icon('next')}</button>
  </section>
  <aside class="remembrance" aria-label="In remembrance">
    <strong>Engines rev. Memories ride with us.</strong>
    <span>Rest in peace, Kyle Busch</span>
  </aside>`
  root.querySelector('.addressee')!.textContent=dedication
  const go=root.querySelector<HTMLButtonElement>('[data-welcome-go]')!
  go.onclick=enter
  go.focus({preventScroll:true})
}
