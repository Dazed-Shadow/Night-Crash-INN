// Top-bar HUD. Every write is guarded so textContent/style only change when a value changes.
export type HudValues = {
  pos: string // "P12/16"
  lap: string // "LAP 1/10"
  mph: number
  draft: number // 0..1
  slingshot: boolean
  pips: number // filled damage pips, 0..PIPS
  rumble: boolean
}

const PIPS = 5

export function createHud(root: HTMLElement, onPause: () => void) {
  root.replaceChildren()
  root.className = 'hud'
  const mk = (cls: string, text = '') => {
    const el = document.createElement('div')
    el.className = cls
    el.textContent = text
    return el
  }
  const left = mk('hud-left')
  const pos = mk('hud-pos')
  const lap = mk('hud-lap')
  left.append(pos, lap)
  const mid = mk('hud-mid')
  const mph = mk('hud-mph')
  const unit = mk('hud-unit', 'MPH')
  const draftBar = mk('hud-draft')
  const draftFill = mk('hud-draft-fill')
  draftBar.append(draftFill)
  mid.append(mph, unit, draftBar)
  const right = mk('hud-right')
  const pipsEl = mk('hud-pips')
  const pipList: HTMLElement[] = []
  for (let i = 0; i < PIPS; i++) { const p = mk('pip'); pipList.push(p); pipsEl.append(p) }
  const rumble = mk('hud-rumble', 'EDGE')
  const pauseBtn = document.createElement('button')
  pauseBtn.type = 'button'
  pauseBtn.className = 'hud-pause'
  pauseBtn.textContent = 'II'
  pauseBtn.setAttribute('aria-label', 'Pause')
  pauseBtn.addEventListener('click', onPause)
  right.append(pipsEl, rumble, pauseBtn)
  root.append(left, mid, right)

  let pPos = '', pLap = '', pMph = -1, pDraft = -1, pSling: boolean | null = null, pPips = -1, pRumble: boolean | null = null
  return {
    update(v: HudValues) {
      if (v.pos !== pPos) { pPos = v.pos; pos.textContent = v.pos }
      if (v.lap !== pLap) { pLap = v.lap; lap.textContent = v.lap }
      if (v.mph !== pMph) { pMph = v.mph; mph.textContent = String(v.mph) }
      const d = Math.round(v.draft * 100)
      if (d !== pDraft) { pDraft = d; draftFill.style.width = d + '%' }
      if (v.slingshot !== pSling) { pSling = v.slingshot; draftFill.classList.toggle('sling', v.slingshot) }
      if (v.pips !== pPips) { pPips = v.pips; pipList.forEach((p, i) => p.classList.toggle('on', i < v.pips)) }
      if (v.rumble !== pRumble) { pRumble = v.rumble; rumble.classList.toggle('on', v.rumble) }
    },
    show() { root.hidden = false },
    hide() { root.hidden = true },
  }
}
