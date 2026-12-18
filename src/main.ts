import './style.css'
import { registerDebug } from './debug.ts'
import { startTrackView } from './render/trackView.ts'

registerDebug('ready', () => true)

// Temporary debug route; Task 10 replaces it with the real game flow.
if (new URLSearchParams(location.search).get('view') === 'track') {
  startTrackView(document.getElementById('track') as HTMLCanvasElement)
}
