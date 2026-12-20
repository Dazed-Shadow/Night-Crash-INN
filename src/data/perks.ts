export { PACTS } from './pacts.ts'

export type PitCard = { id: string, name: string, description: string, tag: string }

function card(id: string, name: string, tag: string, description: string): PitCard {
  return { id, name, tag, description }
}

export const PERKS: PitCard[] = [
  card('spiked-bumpers', 'Spiked Bumpers', 'Wrecker', '+30% Shunt force.'),
  card('vampiric-wreck', 'Vampiric Wreck', 'Wrecker', 'Takedowns repair 15% Hull.'),
  card('chain-reaction', 'Chain Reaction', 'Wrecker', 'The Big One triggers a free Nitro Skull.'),
  card('aftertouch-ace', 'Aftertouch Ace', 'Wrecker', 'Aftertouch KOs grant +2× Boost.'),
  card('pinball-chaos', 'Pinball Chaos', 'Wrecker', 'Wall bounces retain 85% speed.'),
  card('quick-hands', 'Quick Hands', 'Wrecker', '20% shorter Shunt cooldown.'),

  card('slipstream-demon', 'Slipstream Demon', 'Ghost', '+40% draft fill.'),
  card('slingshot-nova', 'Slingshot Nova', 'Ghost', 'Slingshots spill a rival’s patch.'),
  card('wall-whisperer', 'Wall Whisperer', 'Ghost', 'Skim the wall for Boost on any track.'),
  card('ghost-engine', 'Ghost Engine', 'Ghost', 'Three clean passes grant a Wraith Shield.'),
  card('phantom-draft', 'Phantom Draft', 'Ghost', 'Double draft range to 40 m.'),
  card('fast-lane', 'Fast Lane', 'Ghost', '+3% top speed.'),

  card('double-rack', 'Double Rack', 'Trickster', 'Carry two items at once.'),
  card('overloaded-rack', 'Overloaded Rack', 'Trickster', '+20% item power and blast radius.'),
  card('loaded-dice', 'Loaded Dice', 'Trickster', 'Gates roll twice and keep the rarer item.'),
  card('bumper-trap', 'Bumper Trap', 'Trickster', 'Taking damage drops an Oil Slick.'),
  card('scavenger-magnet', 'Scavenger Magnet', 'Trickster', '+8 m patch pickup range.'),
  card('overclocked-crate', 'Overclocked Crate', 'Trickster', 'Using an item grants +15% Burnout.'),
  card('thick-skin', 'Thick Skin', 'Trickster', 'Take 10% less damage.'),

  card('hair-trigger-charge', 'Hair-Trigger Charge', 'Apex', '25% shorter charge time.'),
  card('arc-lightning', 'Arc Lightning', 'Apex', 'Tier 2 releases fire a Phantom Pulse.'),
  card('burnout-overdrive', 'Burnout Overdrive', 'Apex', '4× Burnout lasts 40% longer.'),
  card('tire-shredder', 'Tire Shredder', 'Apex', 'Ignore traps for 1.5 s after release.'),
  card('redline-greed', 'Redline Greed', 'Apex', '+8% top speed. Take 15% more damage.'),
  card('full-tank', 'Full Tank', 'Apex', '+25% starting tank.'),
]

// The two rack cards occupy a single slot in the draft pool.
export function resolveRack(id: string, twinRack: boolean): string {
  if (id !== 'double-rack' && id !== 'overloaded-rack') return id
  return twinRack ? 'overloaded-rack' : 'double-rack'
}
