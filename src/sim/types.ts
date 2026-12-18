export type InputState = {
  steer: number // -1 down ... +1 up
  throttle: number // 0..1
  brake: boolean
}

// `sponsor` is the invented word painted on the body; `label` is the name HUD and results show.
export type CarLook = { number: number; primary: string; secondary: string; sponsor: string; label: string }

export type CarState = {
  id: number
  s: number
  x: number
  v: number
  vx: number
  lap: number
  draft: number
  draftBonus: number
  slingshot: number
  draftLeader: number // id of the car drafted last tick, or -1
  spin: number
  damage: number
  onWall: boolean
  onApron: boolean
  edgeWarn: boolean
  look: CarLook
}

export type SimEvent = {
  kind: 'nearMiss' | 'sideswipe' | 'crash' | 'bumpDraft' | 'slingshot' | 'wall'
  a: number
  b?: number
}
