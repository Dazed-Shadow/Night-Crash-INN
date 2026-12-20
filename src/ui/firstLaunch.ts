// First-launch screen: one text field and one button. Enter or a tap starts the race.
export function showFirstLaunch(root: HTMLElement, onStart: (name: string) => void): () => void {
  root.hidden = false
  root.className = 'screen first-launch'
  root.replaceChildren()
  const form = document.createElement('form')
  form.className = 'panel'
  const title = document.createElement('h1')
  title.textContent = 'Night Crash Inn'
  const input = document.createElement('input')
  input.type = 'text'
  input.maxLength = 16
  input.placeholder = 'Driver name'
  input.autocomplete = 'off'
  input.setAttribute('aria-label', 'Driver name')
  const go = document.createElement('button')
  go.type = 'submit'
  go.className = 'btn primary'
  go.textContent = 'Start your engines'
  form.append(title, input, go)
  root.append(form)
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const name = input.value.trim().slice(0, 16) || 'Driver'
    onStart(name)
  })
  // On a phone the keyboard would cover the screen, so only auto-focus with a fine pointer.
  if (!matchMedia('(pointer: coarse)').matches) input.focus()
  return () => { root.hidden = true; root.replaceChildren(); root.className = '' }
}
