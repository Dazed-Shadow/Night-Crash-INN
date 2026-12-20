export type Personality = 'brawler' | 'drafter' | 'scavenger' | 'assassin'

export const DRIVERS = [
  { id: 'jason-vance', name: 'Camp Vance', number: 13, primary: '#f7f3e8', secondary: '#ff1f4b',
    passive: 'Relentless Shunt · +20% knockback and a longer Wall Slam window', cost: 0, requirement: 'Starter', soul: 'Hockey-Mask Mega Slam' },
  { id: 'carrie-clutch', name: 'Carrie Clutch', number: 52, primary: '#ff1f4b', secondary: '#ffcf70',
    passive: 'Final Girl · Free Shield and +10% speed on the final lap', cost: 0, requirement: 'Starter', soul: 'Final-Lap Turbo Shield' },
  { id: 'jack-lantern', name: "Jack O'Apex", number: 31, primary: '#ff6a1a', secondary: '#8dff2b',
    passive: 'Trick or Treat · Each gate gives a patch and +20% rare item odds', cost: 150, requirement: 'Finish 3 Brawls', soul: 'Pumpkin Cluster Bombs' },
  { id: 'count-apex', name: 'Count Apex', number: 66, primary: '#891d60', secondary: '#ff415b',
    passive: 'Night Siphon · Steal speed in draft and heal 10% on takedowns', cost: 250, requirement: '15 takedowns', soul: 'Vampire Hull Siphon' },
  { id: 'stitch-rev', name: 'Stitch Rev', number: 99, primary: '#8dff2b', secondary: '#593998',
    passive: 'Overcharged · Charge 25% faster and zap rivals on Tier 2', cost: 300, requirement: '25 turn boosts', soul: 'Lightning Corner Charge' },
  { id: 'sawtooth-bubba', name: 'Sawtooth Bubba', number: 77, primary: '#ffae27', secondary: '#7d3121',
    passive: 'Scrapyard King · +30% Scrap and damaging side grinds', cost: 350, requirement: 'Clear a Cursed Circuit', soul: 'Chainsaw Side-Grind' },
  { id: 'pit-grim', name: 'Pit Grim', number: 0, primary: '#55348e', secondary: '#e8f9ff',
    passive: 'Soul Harvest · Spill 2 extra patches and +50% Aftertouch time', cost: 500, requirement: '5 Aftertouch KOs', soul: 'Soul Patch Piñata' },
  { id: 'baron-phantom', name: 'Baron Phantom', number: 44, primary: '#26ffe6', secondary: '#204b88',
    passive: 'Phase Shift · Ignore wrecks and traps for 2.5 s on 4× ignition', cost: 0, requirement: 'Clear Blood Moon Heat 3', soul: 'Spectral Wreck Phase' },
]

export type Rival = {
  name: string; short: string; number: number; sponsor: string; primary: string; secondary: string; personality: Personality
}
function rival(name: string, number: number, sponsor: string, primary: string, secondary: string, personality: Personality): Rival {
  return { name, short: name.toUpperCase(), number, sponsor, primary, secondary, personality }
}

export const RIVALS = [
  rival('Morticia Gear', 6, 'NIGHTSHADE', '#7145d2', '#26ffe6', 'assassin'),
  rival('Krueger Drift', 23, 'DREAM GAS', '#ff1f4b', '#8dff2b', 'brawler'),
  rival('Dr. Jekyll Torque', 41, 'SERUM', '#8dff2b', '#2e4787', 'scavenger'),
  rival('Bride of Burnout', 88, 'VOLT', '#f7f3e8', '#8827cd', 'drafter'),
  rival('Wolfman Draft', 19, 'HOWL', '#2c5592', '#ffd65b', 'drafter'),
  rival('Mummy Wrap', 4, 'GAUZE', '#fedda1', '#d24117', 'scavenger'),
  rival('Blob Banger', 55, 'SLIME', '#ff4da1', '#affc5a', 'brawler'),
  rival('Hex Wheeler', 17, 'COVEN', '#8e37ee', '#ffae27', 'assassin'),
  rival('Axle Bones', 83, 'MARROW', '#ff6a1a', '#272236', 'brawler'),
  rival('Leech Lane', 32, 'SUCKER', '#28e0aa', '#762677', 'drafter'),
  rival('Ruby Rattle', 8, 'RATTLE', '#aa1c40', '#ffbc87', 'scavenger'),
  rival('Gasket Ghoul', 91, 'BOOOST', '#32abef', '#e0f4ff', 'drafter'),
  rival('Claw Hammer', 45, 'TALON', '#ffe536', '#a11a50', 'brawler'),
  rival('Fang Fender', 71, 'VENOM', '#1eb980', '#fac252', 'assassin'),
  rival('Rust Raven', 28, 'CARRION', '#cb450e', '#6ce9fc', 'scavenger'),
]
