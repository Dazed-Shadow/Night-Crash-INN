// Relative draw weights for the front four, midfield and last six cars.
export const ITEMS = [
  { id: 'nitro', name: 'Nitro Skull', description: '+6 m/s launch and 1.5 s ram boost', color: '#ff6a1a', weights: [17, 23, 29], rarity: 1 },
  { id: 'shield', name: 'Wraith Shield', description: 'Block one hit or reflect a Pulse for 3.5 s', color: '#26ffe6', weights: [32, 15, 10], rarity: 1 },
  { id: 'pulse', name: 'Phantom Pulse', description: 'Lock onto a rival 6–40 m ahead or behind in your lane', color: '#bc80ff', weights: [4, 14, 13], rarity: 2 },
  { id: 'oil', name: 'Oil & Blood Slick', description: 'Leave a slick behind you for 18 s', color: '#ff1f4b', weights: [24, 10, 3], rarity: 1 },
  { id: 'bomb', name: 'Pumpkin Bomb', description: 'Launch 22 m ahead or drop a mine 4 m behind with alt fire or brake + fire', color: '#ff951a', weights: [8, 13, 10], rarity: 2 },
  { id: 'hook', name: 'Chain Hook', description: 'Reel toward a rival 1–38 m ahead or slow a chaser 1–24 m behind and cut their boost. Rear reach is 3 m to either side', color: '#c3dffa', weights: [3, 12, 18], rarity: 2 },
  { id: 'magnet', name: 'Magnet Vortex', description: 'Collect loot within 14 m for 5 s', color: '#ffd34f', weights: [7, 7, 7], rarity: 3 },
  { id: 'spikes', name: 'Grave Spikes', description: 'Drop three strips in a trail or a wide row 8 m back. Hits damage hull and cut boost', color: '#8dff2b', weights: [12, 7, 3], rarity: 3 },
  { id: 'scythe', name: 'Reaper Scythe', description: 'Slice through rivals with side blades for 4.5 s', color: '#f7f3e8', weights: [4, 9, 11], rarity: 4 },
  { id: 'thunder', name: 'Midnight Thunder', description: 'Strike the front seven and fill two tanks', color: '#7e83ff', weights: [0, 0, 12], rarity: 5 },
]

export const ITEM_MODES: Record<string, { primary: string; alt?: string }> = {
  nitro: { primary: 'RAM BOOST' },
  shield: { primary: 'RAISE SHIELD' },
  pulse: { primary: 'FIRE AHEAD', alt: 'FIRE BACK' },
  oil: { primary: 'DROP SLICK' },
  bomb: { primary: 'LAUNCH AHEAD', alt: 'DROP MINE' },
  hook: { primary: 'REEL IN', alt: 'SNARE CHASER' },
  magnet: { primary: 'PULL LOOT' },
  spikes: { primary: 'LAY TRAIL', alt: 'LAY WIDE ROW' },
  scythe: { primary: 'DEPLOY BLADES' },
  thunder: { primary: 'STRIKE TOP 7' },
}
