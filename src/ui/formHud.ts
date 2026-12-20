import { FORM_COST, FORM_TIME, predictForm, type FormChoice } from '../data/forms.ts'
import { PATCHES } from '../data/patches.ts'
import { active as canDrive } from '../sim/patches.ts'
import type { CarState } from '../sim/types.ts'

const styleOf = (choice: FormChoice) => choice.variant ? choice.def.alt : choice.def

export function createFormHud(root: HTMLElement, button: HTMLElement, phone: boolean) {
  // Keep the button itself in the input layer, including when the bank is empty.
  button.innerHTML = `
    <span class="form-head"><kbd>${phone ? 'Tap' : 'T · R3'}</kbd><span></span>
      <span class="form-variant">Variant</span><time></time>
    </span>
    <span class="form-choice"><span></span><span class="form-pair"></span></span>
    <span class="form-bank"><span></span><span class="form-cells">${'<i></i>'.repeat(FORM_COST)}</span><b></b></span>
    <span class="form-clock"></span>`
  const find = (selector: string) => button.querySelector<HTMLElement>(selector)!
  const action = find('.form-head span'), variant = find('.form-variant'), timer = find('time')
  const name = find('.form-choice span'), pair = find('.form-pair'), clock = find('.form-clock')
  const label = find('.form-bank span'), counter = find('.form-bank b')
  const cells = Array.from(button.querySelectorAll<HTMLElement>('.form-cells i'))

  const callout = document.createElement('div')
  callout.className = 'form-callout'
  callout.setAttribute('role', 'status')
  callout.hidden = true
  callout.innerHTML = '<strong></strong><div><span>Skill</span> <b></b></div><div><span>Penalty</span> <b></b></div>'
  root.append(callout)
  const [skill, penalty] = callout.querySelectorAll('b')
  let calloutUntil = 0

  const strip = root.querySelector<HTMLElement>('.chips')!
  const chips = PATCHES.map(patch => {
    const chip = document.createElement('div')
    chip.style.setProperty('--chip', patch.color)
    chip.innerHTML = `${patch.tag} <b></b><small>${patch.name}</small>`
    strip.append(chip)
    return { chip, value: chip.querySelector('b')!, until: 0 }
  })

  function activate(choice: FormChoice, now: number) {
    const form = styleOf(choice)
    calloutUntil = now + 2.4
    callout.style.setProperty('--form', form.color)
    callout.querySelector('strong')!.textContent = form.name
    skill.textContent = form.perk
    penalty.textContent = form.penalty
  }

  let lastForm: ReturnType<typeof styleOf> | undefined
  let lastBank = -1, lastContents = '', wasActive = false, wasReady = false
  function update(car: CarState, now: number, allowCallout: boolean) {
    const m = car.mc, { active, bank, left } = m.form
    const choice = active ?? predictForm(m.patches, m.loadout.cupClears, m.form.chips)
    const form = styleOf(choice)
    const ready = !active && bank >= FORM_COST && canDrive(car)
    // The oldest chip rolls off a full bank even if the forecast stays the same.
    const contents = m.form.chips.map(i => PATCHES[i].name).join(', ')
    if (lastForm !== form || lastBank !== bank || lastContents !== contents || wasActive !== !!active || wasReady !== ready) {
      lastForm = form
      lastBank = bank
      lastContents = contents
      wasActive = !!active
      wasReady = ready
      const [a, b] = choice.def.pair
      button.style.setProperty('--form', form.color)
      button.classList.toggle('ready', ready)
      button.classList.toggle('transformed', !!active)
      action.textContent = active ? 'Active' : 'Transform'
      variant.hidden = !choice.variant
      name.textContent = form.name
      pair.textContent = PATCHES[a].tag + ' + ' + PATCHES[b].tag
      label.textContent = active ? 'Bank paused' : ready ? 'Ready' : 'Bank'
      counter.textContent = bank + '/' + FORM_COST
      cells.forEach((cell, i) => {
        const patch = PATCHES[m.form.chips[i]]
        cell.classList.toggle('filled', i < bank)
        cell.style.setProperty('--patch', patch?.color ?? '')
      })
      chips.forEach(({ chip }, i) => chip.classList.toggle('paired', i === a || i === b))
      const description = `${form.name}${choice.variant ? ' variant' : ''}, ${PATCHES[a].name} + ${PATCHES[b].name}`
      const hint = `${description}. ${form.perk}. Penalty ${form.penalty}.` +
        (active ? ' Bank paused.' : contents ? ' Oldest first, ' + contents + '.' : '')
      button.title = hint
      button.setAttribute('aria-disabled', String(!ready))
      button.setAttribute('aria-label', `Transform${active ? ' active' : ready ? ' ready' : ''}. ${bank} of ${FORM_COST} banked. ${FORM_TIME} seconds. ${hint}`)
    }
    const time = active ? (Math.ceil(left * 10) / 10).toFixed(1) : String(FORM_TIME)
    if (timer.textContent !== time + 's') {
      timer.textContent = time + 's'
      clock.style.transform = 'scaleX(' + left / FORM_TIME + ')'
    }
    chips.forEach(({ chip, value, until }, i) => {
      const n = m.patches[i]
      if (value.textContent !== String(n)) {
        value.textContent = String(n)
        chip.classList.toggle('lit', n > 0)
      }
      chip.classList.toggle('gained', now < until)
    })
    callout.hidden = !allowCallout || !active || now >= calloutUntil
    return !callout.hidden
  }

  return {
    update, activate,
    gain(i: number, now: number) { chips[i].until = now + .85 },
    reset() {
      calloutUntil = 0
      callout.hidden = true
      chips.forEach(chip => { chip.until = 0 })
    },
  }
}
