// Pause card, rotate card and toast. showPause is idempotent: it can never stack two cards.
export function createOverlays(cardRoot: HTMLElement, noticeRoot: HTMLElement) {
  const rotate = document.createElement('div')
  rotate.id = 'rotate-card'
  rotate.className = 'rotate-card'
  rotate.hidden = true
  const rp = document.createElement('p')
  rp.textContent = 'Turn your phone sideways to race'
  rotate.append(rp)
  document.body.append(rotate)

  let pauseShown = false
  let toastTimer = 0

  const btn = (label: string, cls: string, fn: () => void) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'btn ' + cls
    b.textContent = label
    b.addEventListener('click', fn)
    return b
  }

  return {
    get pauseVisible() { return pauseShown },
    get rotateVisible() { return !rotate.hidden },
    showPause(h: { onResume(): void; onSettings(): void; onRestart(): void; onTour(): void; onRadio?():void }) {
      if (pauseShown) return
      pauseShown = true
      cardRoot.hidden = false
      cardRoot.className = 'screen pause'
      cardRoot.replaceChildren()
      const panel = document.createElement('div')
      panel.className = 'panel'
      const t = document.createElement('h2')
      t.textContent = 'Paused'
      panel.append(t, btn('Resume', 'primary', h.onResume), btn('Settings', '', h.onSettings), btn('Restart', '', h.onRestart))
      if(h.onRadio)panel.append(btn('After Hours', '', h.onRadio))
      panel.append(btn('Main menu', '', h.onTour))
      cardRoot.append(panel)
      panel.querySelector('button')?.focus({ preventScroll: true })
    },
    hidePause() {
      if (!pauseShown) return
      pauseShown = false
      cardRoot.hidden = true
      cardRoot.replaceChildren()
    },
    showRotate() { rotate.hidden = false },
    hideRotate() { rotate.hidden = true },
    toast(msg: string) {
      noticeRoot.textContent = msg
      noticeRoot.classList.add('on')
      clearTimeout(toastTimer)
      toastTimer = window.setTimeout(() => noticeRoot.classList.remove('on'), 3500)
    },
  }
}
