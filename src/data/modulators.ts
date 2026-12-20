const both = ['brawl', 'circuit']
const circuit = ['circuit']
export const MODS = [
  { id: 'feral-pack', name: 'Feral Pack', description: 'Rivals run 4% faster and shunt twice as often', heat: 1, modes: both },
  { id: 'blood-moon-fog', name: 'Blood Moon Fog', description: 'Thick fog and blazing headlights', heat: 1, modes: both },
  { id: 'explosive-walls', name: 'Explosive Walls', description: 'Outer wall impacts cost 12% hull', heat: 2, modes: both },
  { id: 'short-fuse', name: 'Short Fuse', description: '25% less warning for Pulses and Bombs', heat: 1, modes: both },
  { id: 'cursed-draft', name: 'Cursed Draft', description: 'Side drafting drains boost', heat: 1, modes: both },
  { id: 'glass-pack', name: 'Glass Pack', description: 'All shunts hit 50% harder', heat: 1, modes: both },
  { id: 'no-mercy-grid', name: 'No Mercy Grid', description: 'Start in last place', heat: 1, modes: both },
  { id: 'rival-swarm', name: 'Rival Swarm', description: 'Two bosses in every heat', heat: 2, modes: circuit },
  { id: 'iron-pit', name: 'Iron Pit', description: 'Double Pit Road repair prices', heat: 1, modes: circuit },
  { id: 'midnight-overtime', name: 'Midnight Overtime', description: 'Add a Showdown lap to each heat', heat: 1, modes: circuit },
]

export const AI = {
  minPace: 0.96, maxPace: 1, heatPace: 0.025, bloodPace: 0.015, feralPace: 0.04,
  catchupGap: 80, catchup: 0.03, bounty: 0.05, fury: 0.05,
  feralShunts: 2, shuntCooldown: 3.8, heatSkill: 0.12, bloodSkill: 0.06, itemDelay: 0.65,
}

export function bloodHeat(mods: string[], mode: string): number {
  return MODS.reduce((n, mod) => n + (mod.modes.includes(mode) && mods.includes(mod.id) ? mod.heat : 0), 0)
}
