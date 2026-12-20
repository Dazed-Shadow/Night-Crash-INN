function pact(id: string, name: string, tag: string, description: string, payout = 1) {
  return { id, name, tag, description, payout }
}

export const PACTS = [
  pact('glass-chassis', 'Glass Chassis', '1.80× payout', 'First wreck breaks the deal and costs 25% Hull.', 1.8),
  pact('blood-draft', 'Blood Draft', '1.45× payout', '+25% draft and slingshot speed. No Shields at gates.', 1.45),
  pact('no-mercy', 'No Mercy', '2× KO rewards', 'Double takedown Scrap and Boost. Each hit creates a Nemesis.'),
  pact('dead-mans-throttle', 'Dead Man’s Throttle', '1.50× payout', 'Brake-Charge fills twice as fast. No hard braking.', 1.5),
  pact('cursed-cargo', 'Cursed Cargo', '+1 part / +2 patches', 'Start with extra gear. Wrecks spill twice as many patches.'),
  pact('blackout-night', 'Blackout Night', '1.60× payout', '+1 perk choice at each stop. Deep fog on every lap.', 1.6),
  pact('bounty-crown', 'Bounty Crown', '1.40× payout', 'Start on pole. The pack pursues you 5% harder.', 1.4),
  pact('steady-engine', 'Steady Engine', 'Safe', '+15% Scrap and Screams with no downside.', 1.15),
]

export const perkChoiceCount = (id: string) => id === 'blackout-night' ? 4 : 3

export function pactOffers(mods: string[]) {
  if (!mods.includes('no-mercy-grid')) return PACTS
  return PACTS.map(p => p.id === 'bounty-crown'
    ? { ...p, description: 'No Mercy Grid forces P16. The pack pursues you 5% harder.' }
    : p)
}
