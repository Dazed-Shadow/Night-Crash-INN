import { writeSave, type SaveData } from '../core/storage.ts'
import { BRANCHES, NODES, type ShopNode } from '../data/chopshop.ts'
import { DRIVERS } from '../data/drivers.ts'
import { bloodHeat, MODS } from '../data/modulators.ts'
import { PATCHES } from '../data/patches.ts'
import { PACTS, pactOffers } from '../data/pacts.ts'
import { PERKS, type PitCard } from '../data/perks.ts'
import { TRACKS } from '../data/tracks.ts'
import { buyUpgrade, encore, encoreProgress, upgradeInfo } from '../meta/economy.ts'
import { choosePact, CUTOFFS, draftPerk, leavePit, serviceCar, serviceCost, type Service } from '../meta/run.ts'
import { icon } from './art.ts'
import './meta.css'

type Page = 'pit' | 'shop' | 'heat'
type Callbacks = { back: () => void, start: () => void, toast: (s: string) => void }
type PitTab = 'pact' | 'perk' | 'service'

const num = (n: number) => Number(n).toLocaleString('en-US')
const meter = (value: number, max: number) =>
  `<span class="mm-meter" aria-hidden="true">${Array.from({ length: max }, (_, i) => i < value ? '<i class="lit"></i>' : '<i></i>').join('')}</span>`

export function showMeta(root: HTMLElement, save: SaveData, page: Page, mode: 'brawl' | 'circuit', callbacks: Callbacks): () => void {
  root.hidden = false
  root.className = 'mc-meta mm-' + page
  let branch = 0, confirmEncore = false
  const nextTab = (): PitTab => save.activeRun?.pactChoices.length ? 'pact' : save.activeRun?.perkChoices.length ? 'perk' : 'service'
  let tab = nextTab()
  const actions = new Map<string, () => void>()
  const back = () => {
    if (confirmEncore) { confirmEncore = false; draw() }
    else callbacks.back()
  }
  function button(id: string, body: string, action: () => void, style = '', disabled = false, selected?: boolean) {
    actions.set(id, action)
    const state = selected === undefined ? '' : ` aria-pressed="${selected}"`
    const label = id === 'back' ? ' aria-label="Back"' : ''
    return `<button type="button" class="${style}" data-mm="${id}"${label}${state}${disabled ? ' disabled' : ''}>${body}</button>`
  }

  function header(title: string) {
    const c = save.currencies
    return `<header class="mm-heading">
      ${button('back', icon('back'), back, 'mm-back')}<h2>${title}</h2>
      <div class="mm-bank">
        <span>${icon('scrap')}${num(c.scrap)} <small>Scrap</small></span>
        <span>${icon('skull')}${num(c.screams)} <small>Screams</small></span>
        <span>${icon('trophy')}${num(c.trophies)} <small>Trophies</small></span>
      </div></header>`
  }

  function upgrade(n: ShopNode) {
    const { rank, cost, currency, nextItem, canBuy } = upgradeInfo(save, n)
    const maxed = rank === n.max
    const name = nextItem?.name ?? n.name
    const details = nextItem ? 'Arsenal · ' + nextItem.description : n.description
    const price = maxed ? 'Max' : icon(currency === 'scrap' ? 'scrap' : 'skull') + num(cost)
    return button(n.id, `
      <span class="mm-copy"><strong>${name}</strong><span>${details}</span></span>
      <span class="mm-rank">${num(rank)} / ${n.max}${meter(rank, n.max)}</span>
      <b class="mm-price">${price}${maxed ? '' : `<small>${currency}</small>`}</b>`, () => {
      if (buyUpgrade(save, n.id)) {
        callbacks.toast(name + (currency === 'screams' ? ' unlocked' : ' · Rank ' + (rank + 1)))
        draw()
      }
    }, 'mm-upgrade ' + (maxed ? 'mm-max' : currency === 'screams' ? 'mm-rare' : ''), !canBuy)
  }

  function prestige() {
    const { earned, goal, ready } = encoreProgress(save)
    const stars = save.currencies.spectralStars
    const confirm = button('confirm', 'Confirm Encore', () => {
      if (encore(save)) {
        confirmEncore = false
        callbacks.toast('Spectral Star earned · +25% rewards')
        draw()
      }
    }, 'mm-warn')
    const start = button('encore', ready ? 'Start Encore' : `${num(earned)} / ${num(goal)} trophies`, () => {
      confirmEncore = true
      draw()
    }, 'mm-go', !ready)
    return `<div class="mm-prestige">
      <b class="mm-label">★ ${num(stars)} spectral stars</b>
      <h3>Midnight Encore</h3>
      <p>Each star adds 25% Scrap and Screams, plus one starting patch. Unlock Spectral Chrome and Haunted Gold.</p>
      <p>Spend all ${num(save.currencies.scrap)} Scrap and reset your stat ranks. Keep all unlocks, Screams, trophies and records.</p>
      <div>${confirmEncore ? button('cancel', 'Cancel', back) + confirm : start}</div></div>`
  }

  function shop() {
    const tabs = [...BRANCHES, 'Midnight Encore'].map((name, i) => button('branch-' + i,
      `<small>${i === 5 ? '★' : '0' + (i + 1)}</small>${name}`, () => {
        branch = i
        confirmEncore = false
        draw(true)
      }, '', false, branch === i)).join('')
    const rows = NODES.filter(n => n.branch === BRANCHES[branch])
    return `<section class="mm-deck">${header('Chop Shop')}
      <div class="mm-tree"><nav aria-label="Chop Shop branches">${tabs}</nav>
      <div class="mm-scroll mm-upgrades">${rows.length ? rows.map(upgrade).join('') : prestige()}</div>
      </div></section>`
  }

  function heat() {
    const mods = MODS.filter(m => m.modes.includes(mode))
    const owned = save.unlocks.heatKeyOwned
    const level = owned ? bloodHeat(save.heat, mode) : 0
    const max = mods.reduce((total, m) => total + m.heat, 0)
    const key = NODES.find(n => n.id === 'heat-key')!
    const description = mode === 'circuit' ? 'Cursed Circuit' : 'Midnight Brawl'
    const toggles = mods.map(m => {
      const on = owned && save.heat.includes(m.id)
      return button(m.id, `<b>${on ? '✓' : '+' + m.heat}</b>
        <span class="mm-copy"><strong>${m.name}${on ? ' · +' + m.heat : ''}</strong><span>${m.description}</span></span>`,
      () => {
        save.heat = on ? save.heat.filter(id => id !== m.id) : [...save.heat, m.id]
        writeSave(save)
        draw()
      }, 'mm-mod', !owned, on)
    }).join('')
    const tool = owned ? button('clear', 'Clear', () => {
      save.heat = save.heat.filter(id => !mods.some(m => m.id === id))
      writeSave(save)
      draw()
    }, '', level === 0) : button('heat-key', `Heat Key · ${key.cost} Screams`, () => {
      if (buyUpgrade(save, key.id)) { callbacks.toast('Blood Moon unlocked'); draw() }
    }, 'mm-go', !upgradeInfo(save, key).canBuy)
    return `<section class="mm-deck">${header('Blood Moon')}
      <div class="mm-heat-bar">
        <div><small class="mm-label">${description}</small><strong>Heat ${level} / ${max}</strong></div>
        <div class="mm-level">${meter(level, max)}
          <span>+${level * 20}% Scrap and Screams</span></div>
        <span class="mm-best">Best · ${num(save.unlocks.heatMaxCleared)}</span>
      </div>
      <div class="mm-scroll mm-mods">${toggles}</div>
      <footer class="mm-footer">
        <span>${!owned ? 'Unlock all challenges with the permanent Heat Key.' :
          save.activeRun ? 'Changes apply to new races. Your Circuit keeps its rules.' : 'Win at a new high to earn a Midnight Trophy.'}</span>
        ${tool}${button('done', 'Done ' + icon('next'), back, owned ? 'mm-go' : '')}
      </footer></section>`
  }

  function pit() {
    const run = save.activeRun
    if (!run?.inPit) return `<section class="mm-deck">${header('Pit Road')}<p>Finish a Circuit heat to visit Pit Road.</p></section>`
    const track = TRACKS.find(t => t.id === run.trackId)
    const boss = DRIVERS.find(d => d.id === run.bossId)
    const goal = run.heat === 5 ? 'Beat ' + boss?.name : 'Finish Top ' + CUTOFFS[run.heat - 1]
    const hull = Math.round(run.hull * 100)
    const patches = PATCHES.map((p, i) =>
      `<span style="--mm-chip:${p.color}">${p.tag} <b>${num(run.patches[i])}</b></span>`).join('')
    const side = `<aside class="mm-side">
      <div>${button('back', icon('back'), back, 'mm-back')}<h2>Pit Road</h2></div>
      <div class="mm-next"><small class="mm-label">Heat ${num(run.heat)} / 5 · ${goal}</small>
        <h3>${track?.venue ?? 'Midnight Feature'}</h3>
        <div class="mm-chips">${patches}</div></div>
      </aside>`

    function service(id: Service, label: string, hint: string, disabled = false) {
      const cost = serviceCost(save, id)
      const price = cost ? icon('tool') + cost : 'Free ×' + num(save.activeRun!.rerolls)
      return button(id, `<span class="mm-copy"><strong>${label}</strong><span>${hint}</span></span><b>${price}</b>`,
        () => {
          if (serviceCar(save, id)) {
            if (id === 'reroll') tab = 'perk'
            draw()
          }
        }, 'mm-service', disabled || cost > save.activeRun!.bolts)
    }

    function cards(pool: PitCard[], ids: string[], isPact: boolean) {
      return ids.map(id => {
        const card = pool.find(c => c.id === id)
        if (!card) return ''
        const keep = isPact && id === run!.pact
        const symbols: Record<string, string> = { Wrecker: 'skull', Ghost: 'heat', Apex: 'flash', Trickster: 'swap' }
        return button(card.id, `${icon(symbols[card.tag] ?? 'helmet')}<span class="mm-tag">${card.tag}</span><strong>${keep ? 'Keep ' : ''}${card.name}</strong>
          <span>${card.description}</span>`, () => {
          if (isPact ? choosePact(save, id) : draftPerk(save, id)) {
            tab = nextTab()
            draw(true)
          }
        }, 'mm-choice mm-' + (isPact ? (id === 'steady-engine' ? 'safe' : 'risk') : card.tag.toLowerCase()))
      }).join('')
    }

    const pacts = [...run.pactChoices]
    if (pacts.length && run.pact && !pacts.includes(run.pact)) pacts.push(run.pact)
    const reroll = service('reroll', 'Reroll', 'New perk choices', !run.perkChoices.length)
    const perks = run.perks.map(id => PERKS.find(p => p.id === id)?.name)
    const pact = PACTS.find(p => p.id === run.pact)
    const complete = nextTab() === 'service'
    const tabs: [PitTab, string, boolean][] = [
      ['pact', 'Pit Pact', !!run.pactChoices.length], ['perk', 'Run Perk', !!run.perkChoices.length], ['service', 'Service Bay', true],
    ]
    const nav = tabs.map(([key, label, available]) =>
      button('tab-' + key, label + (!available ? ' ✓' : ''), () => { tab = key; draw(true) }, '', !available, tab === key)).join('')
    const services = service('quick', 'Quick Patch', '+40% Hull', run.hull >= 1)
      + service('overhaul', 'Full Overhaul', 'Restore all Hull', run.hull >= 1)
      + service('pack', 'Patch Pack', '+2 random patches', run.patches.reduce((a, b) => a + b, 0) > 70)
    const choices = tab === 'pact' ? cards(pactOffers(run.mods), pacts, true) : tab === 'perk' ?
      cards(PERKS, run.perkChoices, false) : services
    const build = [pact?.name, ...perks].filter(Boolean).join(' / ')
    const start = button('continue', complete ? 'Start Heat ' + num(run.heat) + icon('next') :
      nextTab() === 'perk' ? 'Pick a perk' : 'Pick a pact', () => {
      if (complete) {
        if (leavePit(save)) callbacks.start()
      } else {
        tab = nextTab()
        draw(true)
      }
    }, 'mm-go', !complete && tab === nextTab())
    return `${side}<section class="mm-deck">
      <header class="mm-status">
        <strong class="${hull < 35 ? 'mm-danger' : ''}">${icon('car')} ${hull}% Hull</strong>
        ${meter(Math.ceil(hull / 10), 10)}
        <strong>${icon('tool')} ${num(run.bolts)} Pit Bolts</strong>
      </header>
      <nav aria-label="Pit Road">${nav}</nav>
      <div class="mm-scroll mm-choices mm-${tab}-grid">${choices}
        ${tab === 'service' && build ? `<span class="mm-build">${build}</span>` : ''}
      </div>
      <footer class="mm-footer">
        ${tab === 'perk' ? reroll : tab === 'pact' ? '<span>Choose one pact for the run.</span>' :
          `<span>${run.spare ? 'Spare Tire ready' : run.mods.includes('iron-pit') ? 'Iron Pit · 2× repairs' : 'Unused bolts add to salvage.'}</span>`}
        ${start}
      </footer>
    </section>`
  }

  function draw(reset = false) {
    const scroll = reset ? 0 : root.querySelector('.mm-scroll')?.scrollTop ?? 0
    const focused = document.activeElement
    const focusId = focused instanceof HTMLButtonElement && root.contains(focused) ? focused.dataset.mm : ''
    actions.clear()
    // Labels come from the local registries. Saved strings are used only for lookups.
    root.innerHTML = page === 'shop' ? shop() : page === 'heat' ? heat() : pit()
    const scroller = root.querySelector('.mm-scroll')
    if (scroller) scroller.scrollTop = scroll
    for (const b of root.querySelectorAll<HTMLButtonElement>('[data-mm]')) {
      const id = b.dataset.mm!
      b.onclick = actions.get(id)!
      if (id === focusId) b.focus({ preventScroll: true })
    }
  }

  const keydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.repeat || root.inert || root.hidden || document.querySelector('#settings-card')) return
    event.preventDefault()
    back()
  }
  draw()
  window.addEventListener('keydown', keydown)
  return () => {
    window.removeEventListener('keydown', keydown)
    root.replaceChildren()
    root.hidden = true
    root.className = ''
  }
}
