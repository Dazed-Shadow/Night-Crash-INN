// Countdown row (3 · 2 · 1 · GREEN) and the 3-line control card shown during the countdown.
const TOUCH_LINES = ['Hold left or right side to steer', 'Brake: bottom-left button', 'Hold your lane in the turns']
const KEY_LINES = ['← → or A D to steer', '↓ or Space to brake', 'C changes camera']
const STEPS = ['3', '2', '1', 'GREEN']

export function createControlCard(root: HTMLElement, touch: boolean) {
  root.replaceChildren()
  root.className = 'countdown'
  const row = document.createElement('div')
  row.className = 'count-row'
  const spans = STEPS.map((s) => {
    const el = document.createElement('span')
    el.textContent = s
    return el
  })
  row.append(...spans)
  const card = document.createElement('div')
  card.className = 'control-card'
  card.id = 'control-card'
  for (const line of touch ? TOUCH_LINES : KEY_LINES) {
    const p = document.createElement('p')
    p.textContent = line
    card.append(p)
  }
  root.append(row, card)
  let active = -2
  let cardShown = true
  return {
    // idx 0..3 highlights that step; -1 hides the whole row
    setStep(idx: number) {
      if (idx === active) return
      active = idx
      row.hidden = idx < 0
      spans.forEach((el, i) => el.classList.toggle('on', i === idx))
      row.classList.toggle('go', idx === 3)
    },
    setCard(visible: boolean) {
      if (visible === cardShown) return
      cardShown = visible
      card.hidden = !visible
    },
    show() { root.hidden = false },
    hide() { root.hidden = true },
  }
}
