import './radio.css'
import { writeSave, type SaveData } from '../core/storage.ts'
import type { createAudio } from '../audio/audio.ts'

const sleeve = `<svg class="ah-cover" viewBox="0 0 100 96" aria-hidden="true">
  <defs><linearGradient id="ah-sunset" x2="0" y2="1"><stop stop-color="#ffb13d"/><stop offset="1" stop-color="#ff1f4b"/></linearGradient></defs>
  <path fill="#2d1748" d="M0 0h100v96H0z"/>
  <circle fill="url(#ah-sunset)" cx="50" cy="44" r="34"/>
  <path stroke="#2d1748" stroke-width="3" d="M0 48h100M0 54h100M0 60h100"/>
  <path fill="#0b0a1f" d="M0 23l30 32 14 5h12l14-4 30-28v68H0zM25 16l15 3 3-3 4 3 12-4-6 8-10 5-7-6zM59 30l7 1 2-1 2 1 9-3-5 5-6 3z"/>
  <path fill="#26ffe6" d="M0 93l46-33-24 20L0 96zm100 0L54 60l24 20 22 16z"/>
  <path fill="#f7f3e8" d="M49 64h2v3h-2zm0 7h2l1 6h-4zm-2 13h6l2 12H45z"/>
</svg>`

export function showRadio(root: HTMLElement, save: SaveData, audio: ReturnType<typeof createAudio>, onClose: () => void) {
  const radio = audio.radio
  const settings = save.settings
  const previous = document.activeElement
  const deck = document.createElement('section')
  deck.className = 'ah-radio'
  deck.setAttribute('role', 'dialog')
  deck.setAttribute('aria-modal', 'true')
  deck.setAttribute('aria-label', 'After Hours Radio')
  deck.innerHTML = `
    <div class="ah-body">
      <header>
        <h2>After <em>Hours</em></h2>
        <span class="ah-stripe"></span>
        <button type="button" class="ah-sound"></button>
        <button type="button" class="ah-back">Back</button>
      </header>
      <div class="ah-main">
        <div class="ah-track">
          ${sleeve}
          <div class="ah-info" aria-live="polite">
            <div class="ah-source"></div>
            <h3></h3>
            <div class="ah-artist"></div>
            <div class="ah-caption"></div>
          </div>
        </div>
        <div class="ah-transport">
          <button type="button" class="ah-prev" aria-label="Previous track"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h3v16H4zm16 0L8 12l12 8z"/></svg></button>
          <button type="button" class="ah-play"></button>
          <button type="button" class="ah-next" aria-label="Next track"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 4h3v16h-3zM4 4l12 8-12 8z"/></svg></button>
        </div>
        <div class="ah-cues" role="group" aria-label="Slice cues"></div>
        <div class="ah-modes" role="group" aria-label="Playback mode">
          <button type="button" data-mode="default">Game Default</button>
          <button type="button" data-mode="playlist">Custom Playlist</button>
          <button type="button" data-mode="hybrid">Hybrid</button>
        </div>
        <div class="ah-mix">
          <label>Music <output></output><input type="range" min="0" max="100" aria-label="Music volume"></label>
          <label>SFX <output></output><input type="range" min="0" max="100" aria-label="SFX volume"></label>
        </div>
      </div>
      <div class="ah-library">
        <div class="ah-tabs">
          <button type="button" class="ah-all">Library</button>
          <button type="button" class="ah-queue"></button>
        </div>
        <div class="ah-list" role="group" aria-label="Track list"></div>
        <div class="ah-message" role="status"></div>
        <div class="ah-sources"><button type="button" class="ah-import">Import Folder</button></div>
        <input type="file" hidden multiple webkitdirectory>
      </div>
    </div>`
  root.append(deck)
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => deck.querySelector<T>(selector)!
  const play = get('button.ah-play')
  const folder = get<HTMLInputElement>('input[type=file]')
  const importButton = get<HTMLButtonElement>('.ah-import')
  const mixAll = document.createElement('button')
  mixAll.type='button'
  mixAll.className='ah-mix-all'
  mixAll.textContent='Play Treblo'
  const status = get('.ah-message')
  const list = get('.ah-list')
  let queueOnly = false
  let notice = ''
  function persist() {
    if (!writeSave(save)) {
      notice = 'Save unavailable. Changes last this session.'
      status.textContent = notice
    }
  }
  function listen() {
    audio.unlock()
    if (!settings.sound) {
      settings.sound = true
      audio.setEnabled(true)
      persist()
    }
    radio.play()
  }

  function listTracks() {
    const all = radio.library
    const songs = queueOnly ? radio.queue.map(id => all.find(t => t.id === id) ??
      { id, title: id, artist: 'Missing recording', file: '', slot: '' }) : all
    const before = list.scrollTop
    list.replaceChildren()
    if (!songs.length) {
      const hint = document.createElement('p')
      hint.textContent = 'Use + in Library to add songs in play order.'
      list.append(hint)
    }
    for (const song of songs) {
      const row = document.createElement('div')
      const pick = document.createElement('button')
      const toggle = document.createElement('button')
      const name = document.createElement('span')
      const credit = document.createElement('small')
      const index = radio.queue.indexOf(song.id)
      row.className = 'ah-song'
      pick.type = toggle.type = 'button'
      pick.dataset.song = song.id
      name.textContent = song.title
      pick.disabled = !song.slot
      credit.textContent = song.file || pick.disabled ? song.artist : song.slot.replace('track_', '').replace('_', ' ') + ' · Synth'
      pick.append(name, credit)
      pick.title = song.title + ' · ' + song.artist
      pick.onclick = () => { radio.select(song.id); listen() }
      toggle.dataset.toggle = song.id
      toggle.setAttribute('aria-label', index < 0 ? 'Add ' + song.title + ' to queue' : 'Remove ' + song.title + ' from queue')
      toggle.textContent = index < 0 ? '+' : queueOnly ? '−' : '✓'
      toggle.setAttribute('aria-pressed', String(index >= 0))
      toggle.onclick = () => {
        const ids = index < 0 ? [...radio.queue, song.id] : radio.queue.filter(id => id !== song.id)
        save.radioQueue = ids
        notice = ''
        radio.setQueue(ids)
        persist()
      }
      row.append(pick, toggle)
      list.append(row)
    }
    list.scrollTop = before
  }

  let lastLibrary: typeof radio.library | undefined, lastQueue: string[] | undefined
  function refresh() {
    if(radio.library.some(t=>t.id.startsWith('treblo-'))&&!mixAll.isConnected)importButton.before(mixAll)
    if (lastLibrary !== radio.library || lastQueue !== radio.queue) {
      const old = document.activeElement
      const i = Array.from(list.querySelectorAll('button')).indexOf(old as HTMLButtonElement)
      listTracks()
      lastLibrary = radio.library
      lastQueue = radio.queue
      if (i >= 0) {
        const buttons = list.querySelectorAll('button')
        const target = buttons[Math.min(i, buttons.length - 1)] ?? get('.ah-all')
        target.focus({ preventScroll: true })
      }
    }
    for (const b of list.querySelectorAll<HTMLButtonElement>('[data-song]')) {
      b.setAttribute('aria-current', String(b.dataset.song === radio.selectedId))
    }
    const track = radio.current
    get('h3').textContent = track.title
    get('.ah-artist').textContent = track.artist
    get('.ah-source').textContent = radio.source + '  /  ' + Math.round(track.bpm) + ' BPM'
    get('.ah-caption').textContent = 'Cue ' + radio.slice.index + ' · ' + radio.slice.label + ' · Energy ' + radio.slice.energy
    play.textContent = settings.sound && radio.playing ? 'Pause' : 'Play'
    get('.ah-sound').textContent = settings.sound ? 'Sound on' : 'Sound off'
    get('.ah-sound').setAttribute('aria-pressed', String(settings.sound))
    deck.dataset.live = String(settings.sound && radio.playing)
    get('.ah-queue').textContent = 'Queue · ' + radio.queue.length
    get('.ah-all').setAttribute('aria-pressed', String(!queueOnly))
    get('.ah-queue').setAttribute('aria-pressed', String(queueOnly))
    for (const button of deck.querySelectorAll<HTMLButtonElement>('[data-mode]')) {
      button.setAttribute('aria-pressed', String(radio.mode === button.dataset.mode))
    }
    for (const button of deck.querySelectorAll<HTMLButtonElement>('[data-cue]')) {
      const cue = track.slices.find(s => s.index === Number(button.dataset.cue))
      button.disabled = !cue
      button.setAttribute('aria-pressed', String(cue === radio.slice))
      button.title = 'Cue ' + button.dataset.cue + ' · ' + (cue?.label ?? 'Unavailable')
      button.setAttribute('aria-label', button.title)
      button.dataset.energy = String(cue?.energy ?? 0)
    }
    status.textContent = notice || (radio.mode !== 'default' && !radio.queue.length ? 'Queue empty. Add songs with +.' :
      radio.mode === 'hybrid' ? 'Scene themes alternate with your queue.' :
      radio.mode === 'playlist' ? 'Your queue plays in order.' : 'Music follows the race.')
  }
  function tab(queued: boolean) {
    queueOnly = queued
    lastQueue = undefined
    list.scrollTop = 0
    notice = ''
    refresh()
  }
  get('.ah-all').onclick = () => tab(false)
  get('.ah-queue').onclick = () => tab(true)
  play.onclick = () => {
    if (settings.sound && radio.playing) radio.pause()
    else listen()
  }
  get('.ah-sound').onclick = () => {
    settings.sound = !settings.sound
    audio.unlock()
    audio.setEnabled(settings.sound)
    persist()
    refresh()
  }
  get('.ah-prev').onclick = () => { radio.prev(); listen() }
  get('.ah-next').onclick = () => { radio.next(); listen() }
  for (let i = 1; i <= 7; i++) {
    const b = document.createElement('button')
    b.type = 'button'
    b.dataset.cue = String(i)
    b.textContent = String(i).padStart(2, '0')
    b.onclick = () => { radio.cue(i); listen() }
    get('.ah-cues').append(b)
  }
  for (const b of deck.querySelectorAll<HTMLButtonElement>('[data-mode]')) {
    b.onclick = () => {
      settings.radioMode = b.dataset.mode as typeof settings.radioMode
      notice = ''
      radio.setMode(settings.radioMode)
      persist()
    }
  }
  const levels = ['musicVolume', 'sfxVolume'] as const
  deck.querySelectorAll<HTMLInputElement>('[type=range]').forEach((slider, i) => {
    const output = slider.previousElementSibling!
    slider.value = String(Math.round(settings[levels[i]] * 100))
    output.textContent = slider.value + '%'
    slider.oninput = () => {
      output.textContent = slider.value + '%'
      settings[levels[i]] = slider.valueAsNumber / 100
      audio.setMix(settings.sfxVolume, settings.musicVolume)
    }
    slider.onchange = persist
  })
  importButton.onclick = () => folder.click()
  mixAll.onclick = () => {
    const songs=radio.library.filter(t=>t.id.startsWith('treblo-')&&t.id!=='treblo-reward-earned-sfx')
    if(!songs.length)return
    save.radioQueue=[...new Set([...songs.map(s=>s.id),...radio.queue])]
    tab(true)
    notice='Treblo · '+songs.length+' songs. Previous picks follow.'
    radio.setQueue(save.radioQueue)
    settings.radioMode='playlist'
    radio.setMode('playlist')
    listen()
    persist()
  }
  folder.onchange = async () => {
    if (!folder.files?.length) return
    importButton.disabled = true
    status.textContent = 'Saving to this device…'
    try {
      const count = await radio.importFolder([...folder.files])
      tab(false)
      notice = 'Imported ' + count + (count === 1 ? ' track.' : ' tracks.')
    } catch (error) {
      notice = error instanceof Error ? error.message : 'Could not import this folder.'
    } finally {
      folder.value = ''
      importButton.disabled = false
      status.textContent = notice
    }
  }

  const unsubscribe = radio.subscribe(refresh)
  function close() {
    unsubscribe()
    deck.remove()
    onClose()
    if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
  }
  deck.onkeydown = event => {
    event.stopPropagation()
    if (event.key === 'Escape') { event.preventDefault(); close() }
    if (event.key !== 'Tab') return
    const buttons = deck.querySelectorAll<HTMLElement>('button:enabled,input:not([hidden])')
    const first = buttons[0], last = buttons[buttons.length - 1]
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
  }
  get('.ah-back').onclick = close
  audio.unlock()
  refresh()
  get('.ah-back').focus({ preventScroll: true })
}
