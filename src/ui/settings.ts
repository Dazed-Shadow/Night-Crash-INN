import type { Settings } from '../core/storage.ts'

let open = false
export const settingsOpen = () => open

// Settings layer sits above whatever screen opened it; Back just removes it.
export function showSettings(
  get: () => Settings,
  set: (patch: Partial<Settings>) => void,
  requestTilt: () => Promise<boolean>,
  onClose: () => void,
  radio?:()=>void,
): void {
  if (open) return
  open = true
  const root = document.createElement('div')
  const previous = document.activeElement
  const behind = Array.from(document.querySelectorAll<HTMLElement>('#card:not([hidden]), #screen:not([hidden])'))
  for (const layer of behind) layer.inert = true
  root.className = 'screen settings'
  root.id = 'settings-card'
  const panel = document.createElement('div')
  panel.className = 'panel'
  const title = document.createElement('h2')
  title.textContent = 'Settings'
  panel.append(title)
  const refreshers: (() => void)[] = []

  const row = (label: string, options: { text: string; active: () => boolean; pick: () => void }[]) => {
    const r = document.createElement('div')
    r.className = 'set-row'
    const l = document.createElement('span')
    l.textContent = label
    r.append(l)
    const bs = options.map((o) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'btn seg'
      b.textContent = o.text
      b.addEventListener('click', () => { o.pick(); refresh() })
      r.append(b)
      return { b, o }
    })
    refreshers.push(() => bs.forEach(({ b, o }) => b.classList.toggle('on', o.active())))
    panel.append(r)
  }
  const refresh = () => refreshers.forEach((f) => f())

  row('Auto-throttle', [
    { text: 'On', active: () => get().autoThrottle, pick: () => set({ autoThrottle: true }) },
    { text: 'Off', active: () => !get().autoThrottle, pick: () => set({ autoThrottle: false }) },
  ])
  row('Steering', [
    { text: document.body.classList.contains('desktop') ? 'Keys / mouse' : 'Touch', active: () => get().steerMode === 'touch', pick: () => set({ steerMode: 'touch' }) },
    {
      text: 'Tilt',
      active: () => get().steerMode === 'tilt',
      // requestTilt must run inside this tap (iOS permission); on fallback input flips the mode back and toasts.
      pick: () => { set({ steerMode: 'tilt' }); void requestTilt().then(refresh) },
    },
  ])
  row('Camera', [
    { text: 'Chase', active: () => get().camera === 'chase', pick: () => set({ camera: 'chase' }) },
    { text: 'Hood', active: () => get().camera === 'hood', pick: () => set({ camera: 'hood' }) },
  ])
  for(const [label,key] of [['Auto-boost','autoBoost'],['Reduce motion','reducedMotion']] as const)row(label,[
    {text:'On',active:()=>get()[key],pick:()=>set({[key]:true})},
    {text:'Off',active:()=>!get()[key],pick:()=>set({[key]:false})},
  ])
  row('Sound', [
    { text: 'On', active: () => get().sound, pick: () => set({ sound: true }) },
    { text: 'Off', active: () => !get().sound, pick: () => set({ sound: false }) },
  ])

  const close = () => {
    open = false
    window.removeEventListener('keydown', onKey, true)
    root.remove()
    for (const layer of behind) layer.inert = false
    if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
    onClose()
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'Escape') { e.stopPropagation(); close() }
  }
  window.addEventListener('keydown', onKey, true)
  const back = document.createElement('button')
  back.type = 'button'
  back.className = 'btn primary'
  back.textContent = 'Back'
  back.addEventListener('click', close)
  const music=document.createElement('button')
  music.className='btn'
  music.textContent='After Hours Radio'
  if(radio){
    music.onclick=()=>{close();radio()}
    panel.append(music)
  }
  panel.append(back)
  root.append(panel)
  document.body.append(root)
  back.focus({ preventScroll: true })
  refresh()
}
