export type ResultRow = { pos: number; number: number; name: string; isPlayer: boolean }

export function showResults(
  root: HTMLElement,
  rows: ResultRow[],
  headline: string,
  h: { onAgain(): void; onSettings(): void },
): () => void {
  root.hidden = false
  root.className = 'screen results'
  root.replaceChildren()
  const panel = document.createElement('div')
  panel.className = 'panel wide'
  const head = document.createElement('div')
  head.className = 'res-head'
  const t = document.createElement('h2')
  t.textContent = headline
  const btns = document.createElement('div')
  btns.className = 'res-btns'
  const mk = (label: string, cls: string, fn: () => void) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'btn ' + cls
    b.textContent = label
    b.addEventListener('click', fn)
    return b
  }
  btns.append(mk('Race again', 'primary', h.onAgain), mk('Settings', '', h.onSettings))
  head.append(t, btns)
  const list = document.createElement('ol')
  list.className = 'res-list'
  for (const r of rows) {
    const li = document.createElement('li')
    li.className = 'res-row' + (r.isPlayer ? ' you' : '')
    const p = document.createElement('b')
    p.textContent = String(r.pos)
    const n = document.createElement('i')
    n.textContent = '#' + r.number
    const nm = document.createElement('span')
    nm.textContent = r.name
    li.append(p, n, nm)
    list.append(li)
  }
  panel.append(head, list)
  root.append(panel)
  return () => { root.hidden = true; root.replaceChildren(); root.className = '' }
}
