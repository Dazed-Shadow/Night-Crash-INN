export const BRANCHES = [
  'Engine & Nitro', 'Armor & Wrecking', 'Scavenger & Arsenal', 'Pit Crew & Economy', 'Curse Mastery',
]

function node(branch: number, id: string, name: string, max: number, cost: number, description: string) {
  return { branch: BRANCHES[branch], id, name, max, cost, description }
}

// Costs are for the first rank. Arsenal and Heat Key are permanent Scream purchases.
export const NODES = [
  node(0, 'starter-tank', 'Starter Tank', 3, 120, 'Start at 35 / 70 / 100% Boost. Reach a 2× starting cap.'),
  node(0, 'burnout-injector', 'Burnout Injector', 5, 170, '+3% Burnout thrust and 5% less drain per rank.'),
  node(0, 'apex-coil', 'Apex Coil', 4, 140, 'Charge faster in corners and kick harder on exit.'),
  node(0, 'redline-block', 'Redline Block', 5, 240, '+1.5% top speed and +3% acceleration per rank.'),
  node(0, 'overdrive-valve', 'Overdrive Valve', 2, 400, 'Blast rivals with a shockwave when igniting 4× Burnout.'),

  node(1, 'reinforced-cage', 'Reinforced Cage', 5, 150, '+15% max Hull per rank.'),
  node(1, 'battering-ram', 'Battering Ram', 4, 180, '+12% Shunt force and knockback per rank.'),
  node(1, 'aftertouch-rig', 'Aftertouch Rig', 3, 190, '+0.35 s Aftertouch and +25% wreck steering per rank.'),
  node(1, 'wall-rollers', 'Wall Rollers', 3, 120, '20% less wall drag and damage per rank.'),
  node(1, 'spare-tire', 'Spare Tire', 2, 450, 'Revive once at 35% Hull. Rank 2 adds 18 bolts at the next pit.'),

  node(2, 'patch-magnet', 'Patch Magnet', 4, 125, '+1.5 m patch pickup range per rank.'),
  node(2, 'pinata-smash', 'Piñata Smash', 3, 200, 'Spill one more patch per rank on takedowns.'),
  node(2, 'scrap-collector', 'Scrap Collector', 4, 160, '+5 Scrap per takedown for each rank.'),
  node(2, 'twin-rack', 'Twin Rack', 1, 850, 'Hold two items. Double Rack becomes Overloaded Rack.'),
  node(2, 'arsenal-unlocks', 'Arsenal Unlocks', 4, 60, 'Add a permanent item to every gate pool.'),

  node(3, 'salvage-insurance', 'Salvage Insurance', 5, 140, 'Keep 40 / 55 / 70 / 80 / 90% of the run pot on failure.'),
  node(3, 'pit-rerolls', 'Pit Rerolls', 3, 180, '+1 free Pit Road reroll per Circuit per rank.'),
  node(3, 'starting-bolts', 'Starting Bolts', 4, 140, '+15 Pit Bolts at Circuit start per rank.'),
  node(3, 'crew-speed', 'Crew Speed', 3, 210, 'Save 15% per rank on repairs and patch packs.'),
  node(3, 'night-shift-crew', 'Night Shift Crew', 3, 165, '+30 Scrap per hour away per rank. Up to 8 hours.'),

  node(4, 'crypt-sense', 'Crypt Sense', 3, 200, 'Find more Crypt Crates and spot them on radar.'),
  node(4, 'pact-broker', 'Pact Broker', 2, 300, 'First rank adds a pact choice. Second raises pact payouts 15%.'),
  node(4, 'drafted-start', 'Drafted Start', 3, 260, '+1 random patch per rank at the start of every race.'),
  node(4, 'boss-hunter', 'Boss Hunter', 3, 300, '+15% Shunt and item damage to bosses per rank.'),
  node(4, 'heat-key', 'Heat Key', 1, 100, 'Unlock Blood Moon challenges and bonus payouts forever.'),
]
export type ShopNode = typeof NODES[number]
