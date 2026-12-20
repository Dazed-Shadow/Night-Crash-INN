import { FORMS, FORM_COST, FORM_TIME, type FormStyle } from '../data/forms.ts'
import { PATCHES } from '../data/patches.ts'
import './formGuide.css'

export function cupProgress(clears:number){
  const next=FORMS.find(f=>f.cup>clears)
  const count=FORMS.filter(f=>f.cup<=clears).length
  return '<span>Forms · '+count+' / '+FORMS.length+'</span><b>'+(next?'Cup '+next.cup+' unlocks '+next.name:'All forms unlocked')+'</b>'
}
export function formGuide(clears:number){
  const style=(f:FormStyle)=>`<div><b style="color:${f.color}">${f.name}</b>
    <span>${f.perk}</span><em>${f.penalty}</em></div>`
  return `<div class="fc-book">
    <div class="fc-cup">${cupProgress(clears)}</div>
    <p>Steer through one chip in each row. Collect ${FORM_COST} chips, then tap the lit form, press <b>T</b> or click the right stick to transform for ${FORM_TIME} seconds. Keep collecting while you wait. You keep your stats when you transform.</p>
    <p>Your latest four banked chips set the form. Matching both colors earns a bonus for each pair. Held stats break ties, then guide order. Hold at least one of each stat and three in total to trigger the variant. While transformed, chips improve your stats and the bank rests.</p>
    <div class="fc-stats">${PATCHES.map(p=>`<span><b style="color:${p.color}">${p.tag}</b> ${p.name}</span>`).join('')}</div>
    <section><header><small>Pair</small><small>Base</small><small>Variant</small></header>
    ${FORMS.map(f=>`<article class="${clears<f.cup?'fc-locked':''}">
      <div><strong>${f.pair.map(i=>`<b style="color:${PATCHES[i].color}">${PATCHES[i].tag}</b>`).join(' + ')}</strong>
      <small>${clears<f.cup?'Cup '+f.cup:'Open'}</small></div>
      ${style(f)}${style(f.alt)}</article>`).join('')}
    </section>
    <p>Beat the final boss in Cursed Circuit to clear a cup. Each of the first three cups adds one recipe for everyone, including CPU racers. The bank resets at each heat. Pit Road patches count toward your mix.</p>
  </div>`
}
