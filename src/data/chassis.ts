const base = {
  top: 1, accel: 1, steer: 1, mass: 1, shunt: 1, hull: 1, draft: 1, charge: 1, grip: 1,
  fill: 1, drain: 1, cap: 1, apron: 1, width: 2, offroad: false,
}

export const CHASSIS = [
  { ...base, id: 'classic-stock', name: 'Classic Stock', description: 'Balanced handling, power and durability', cost: 0 },
  { ...base, id: 'hearse-bruiser', name: 'Hearse Bruiser', description: '+35% mass and shunt, +40% hull, −5% steering', cost: 150,
    mass: 1.35, shunt: 1.35, hull: 1.4, steer: 0.95 },
  { ...base, id: 'phantom-coupe', name: 'Phantom Coupe', description: '+12% draft, +5% speed, −20% hull and lighter frame', cost: 200,
    top: 1.05, draft: 1.12, hull: 0.8, mass: 0.85 },
  { ...base, id: 'rat-rod', name: 'Short-Track Rat-Rod', description: '+30% charge and corner grip, −4% straight speed', cost: 250,
    top: 0.96, grip: 0.7, charge: 1.3 },
  { ...base, id: 'cursed-interceptor', name: 'Cursed Interceptor', description: '+30% boost fill, 2× tank, faster drain', cost: 350,
    cap: 2, fill: 1.3, drain: 1.2 },
  { ...base, id: 'grave-rig', name: 'Grave-Rig Monster', description: 'Shrugs off apron drag, oil and spikes. Wider, slower launch', cost: 2,
    width: 2.45, accel: 0.85, apron: 0, offroad: true },
]
