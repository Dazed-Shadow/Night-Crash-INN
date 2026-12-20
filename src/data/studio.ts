import type { SaveData } from '../core/storage.ts'
import { TRACKS } from './tracks.ts'

export type StudioLoadout = Record<string,string>
export type StudioPart = {
  id:string
  name:string
  slot:string
  value:string
  route:'free'|'scrap'|'screams'|'milestone'|'crypt'
  cost:number
  goal?:{label:string; ready:(save:SaveData)=>boolean}
}
export type StudioSection = {slot:string; label:string; tab:'Car'|'Driver'; parts:StudioPart[]}

const goals = {
  pileup:{label:'Trigger a 3-car Big One',ready:s=>s.records.biggestBigOne>=3},
  bristol:{label:'Win Bristol Blood Bowl',ready:s=>s.records.trackBests.bristol?.bestPos===1},
  souls:{label:'Land 5 Aftertouch KOs',ready:s=>s.records.aftertouchKOs>=5},
  heat:{label:'Clear Blood Moon Heat 5',ready:s=>s.unlocks.heatMaxCleared>=5},
  newcomer:{label:'Finish 3 races',ready:s=>(s.records.finishes??s.records.totalRaces)>=3},
  hunter:{label:'Score 15 takedowns',ready:s=>s.records.totalTakedowns>=15},
  veteran:{label:'Finish 25 races',ready:s=>(s.records.finishes??s.records.totalRaces)>=25},
  boss:{label:'Clear a Cursed Circuit',ready:s=>s.records.circuitsCleared>=1},
  drift:{label:'Earn 25 turn boosts',ready:s=>s.records.turnBoosts>=25},
  daytona:{label:'Win Daytona Deadlight',ready:s=>s.records.trackBests.daytona?.bestPos===1},
  tour:{label:'Earn a star at all 7 tracks',ready:s=>TRACKS.every(t=>s.records.trackBests[t.id]?.stars>0)},
  brawler:{label:'Finish 5 Brawls',ready:s=>s.records.brawls>=5},
} satisfies Record<string,NonNullable<StudioPart['goal']>>

const milestones=Object.values(goals)
const featured:Record<string,StudioPart['goal']>={
  'rock-on':goals.hunter,'fist-pump':goals.newcomer,'graveyard':goals.pileup,
  'haunted-gold':{label:'Earn a Spectral Star',ready:s=>s.currencies.spectralStars>0},
  'chainsaw-plow':goals.pileup,'blood-splatter':goals.bristol,'reaper-hood':goals.souls,'spectral-chrome':goals.heat,
}
const palette=[
  ['Torch Red','#ff2810'],['Hot Orange','#ff950e'],['Bone','#fff8dc'],['Ink','#101023'],
  ['Crimson','#ff143f'],['Ectoplasm','#26ffe6'],['Toxic Lime','#8dff2b'],['Ultraviolet','#9b53ff'],
  ['Bubblegum','#ff4c9b'],['Cobalt','#1665ff'],['Turquoise','#00ada4'],['Chrome','#adc4dd'],
  ['Plum','#52246f'],['Vermilion','#d22639'],['Frost','#b2fcff'],['Gold','#ffdd31'],
  ['Moss','#7d9640'],['Rose Quartz','#ff9caf'],['Flint','#535976'],['Plasma','#ed41ff'],
]

export const STUDIO_SECTIONS:StudioSection[]=[]
const defaults:StudioLoadout={number:'13',sponsor:'DEAD HEAT'}
// Each column specifies a route: free, scrap, screams, milestone or crypt.
// Palette values are hex for the race renderer. Ownership IDs include the paint channel.
function section(tab:'Car'|'Driver',slot:string,label:string,names:string,routes:string,start=0){
  const colors=!names
  const options=colors?palette.map(([name])=>name+' '+label):names.split('|')
  const parts=options.map((name,i):StudioPart=>{
    const id=name.toLowerCase().replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')
    const route=({f:'free',s:'scrap',r:'screams',m:'milestone',c:'crypt'} as const)[routes[i] as 'f'|'s'|'r'|'m'|'c']
    const goal=route==='milestone'?featured[id]??milestones[(STUDIO_SECTIONS.length*5+i)%milestones.length]:undefined
    const cost=route==='scrap'?(colors?45:90)+i%4*25:route==='screams'?(colors?15:35)+i%3*10:0
    return {id,name,slot,value:colors?palette[i][1]:id,route,cost,goal}
  })
  defaults[slot]=parts[start].value
  STUDIO_SECTIONS.push({tab,slot,label,parts})
}
function paint(tab:'Car'|'Driver',slot:string,label:string,start:number){
  section(tab,slot,label,'','ffffffffssrmsmcsmrmc',start)
}
section('Car','pattern','Livery','Classic Diagonal|Hellfire Flames|Blood Splatter|Checkered Skulls|Cobweb Lace|Hazard Stripes|Ecto-Drip|Gothic Pinstripe|Lightning Cracks|Claw Rip|Bone Ribs|Zombie Camo|Drive-In Marquee|Two-Tone Vintage|Ghost Fade|Starburst','ffmsrffsmfscmfmc')
paint('Car','primary','Body paint',0)
paint('Car','secondary','Racing stripe',1)
paint('Car','accent','Accent',2)
section('Car','font','Number & sponsor','Stock Block|Slasher Drip|Gothic Serif|Neon Italic','fsrf')
section('Car','finish','Finish','Gloss Lacquer|Matte Primer|Metallic Flake|Spectral Chrome|Neon Edge-Glow|Cursed Iridescent|Haunted Gold','ffsmrcm')
section('Car','nose','Nose & ram','Stock Splitter|Spiked Bullbar|Coffin Ram|Fang Grille|Chainsaw Plow|Twin Rally Fog-Bar|Retro Chrome Bumper|Skull Battering Ram|Split Canards|Welded Steel Bar','fsrfmffcms')
section('Car','hood','Hood','Stock Louvers|Towering Supercharger Blower|Glowing Skull Ornament|Twin Exhaust Stacks|Coffin-Lid Scoop|Cracked Ecto Core|Caged V8 Intake|Flame Vent|Ghost Lantern|Shovel Scoop','fsrffcmfms')
section('Car','spoiler','Rear spoiler','NASCAR Blade|Bat-Wing Foil|Coffin-Box Wing|Twin Rear Fins|Drag Parachute Pack|Bone Rib Spoiler|Short-Track Ducktail|Chainsaw Bar|Glowing Neon Strip|Clean Deck','ffssmcfmrf')
section('Car','rims','Rims','Center-Lock Stock|Sawblade Rims|Cobweb Spokes|Deep-Dish Chrome|Skull Hubcaps|Neon Rim Rings|Steelies|Star Mags|Turbine Discs|Cemetery Cross','fmsscrfffm')
section('Car','tires','Tire walls','Classic|Whitewall|Redline|Neon-Tread','ffsm')
section('Car','glow','Underglow','Off|Blood Crimson|Ecto Cyan|Pumpkin Orange|Toxic Lime|Midnight Violet|Bone White|Fire Flicker|Police/Caution Flash|Spectral Rainbow','ffffssrmcm',3)
section('Car','exhaust','Exhaust','Classic Blue|Hellfire Orange|Ecto Green|Soul Purple|Lightning Arcs|Ash & Embers|Neon Crimson|White-Hot Afterburner','fffsrsmc',1)
section('Driver','mask','Helmet & mask',"Hockey Mask|Cracked Skull|Jack-o'-Lantern|Vampire Cowl|Stitched Monster|Retro Open-Face|Welded Cage|Plague Mask|Demon Shell|Mummy Wrap|Drive-In Clown|Scarecrow Burlap|Reaper Hood|Cyber-Slasher",'ffmsmfscsffrmc')
section('Driver','crest','Headgear','None|Axe Fin|Bat Wings|Twin Demon Horns|Chainsaw Crest|Spiked Halo|Witch Hat Brim|Stag Antlers|Chrome Neck Bolts|Ghost Flame Plume|Cleaver Wedge|Shark Fin','fffsrmscfmsf',1)
section('Driver','visor','Visor & eyes','Classic Tint|Glowing Slits|Hollow Skull Sockets|X-Scarred Eyes|Slit Cat Pupils|Pumpkin Triangles|Stitched Visor|Cracked Neon|Cyclops Laser|Vampire Red|Ecto Void|Goggles','fffsfrsmcmfs',1)
section('Driver','suit','Racing suit','Classic Fire-Suit|Leather Slasher Jacket|Ribcage Skeleton Suit|Tattered Vampire Cape|Welded Pit-Boss Vest|Striped Jumpsuit|Mummy Bandages|Tuxedo Blazer|Neon Racing Harness|Rusted Armor|Haunted Letterman|Ghoul Hoodie','ffscmffrmmss')
section('Driver','gloves','Gloves & wheel','Stock Suede|Skeleton Bone Gloves|Spiked Leather|Neon Grip Tape|Chain-Link Wheel|Wooden Classic Wheel|Chrome Skull Wheel|Tape-Wrapped Short-Track','ffsrmscf')
paint('Driver','suitColor','Suit paint',3)
paint('Driver','suitTrim','Suit trim',4)
paint('Driver','helmetColor','Helmet paint',2)
paint('Driver','visorGlow','Eye glow',4)
section('Driver','pose','HUD pose','Wheel|Salute|Rock On|Fist Pump|Shush|Point','ffmmrs')
section('Driver','backdrop','HUD background','Checkers|Sunset|Graveyard|Speed Lines|Lightning|Inferno','ffmsrc')

export const STUDIO_PARTS=STUDIO_SECTIONS.flatMap(s=>s.parts)
const byId=new Map(STUDIO_PARTS.map(part=>[part.id,part]))
export function defaultStudio():StudioLoadout {return {...defaults}}
export function grantEncoreFinishes(save:SaveData):void{
  if(!save.currencies.spectralStars)return
  const owned=save.unlocks.studioParts
  for(const id of ['spectral-chrome','haunted-gold'])if(!owned.includes(id))owned.push(id)
}
export function ownsPart(save:SaveData,p:StudioPart):boolean{
  return p.route==='free'||save.unlocks.studioParts.includes(p.id)
}
export function claimableParts(save:SaveData):StudioPart[]{
  return STUDIO_PARTS.filter(p=>p.goal?.ready(save)&&!ownsPart(save,p))
}
export function carNumber(raw:string):string{
  return /^\d{1,2}$/.test(raw)?raw.padStart(2,'0'):defaults.number
}
export function sponsorTag(raw:string):string{
  return typeof raw==='string'?Array.from(raw.replace(/[\u0000-\u001f\u007f]/g,'').trim()).slice(0,12).join(''):defaults.sponsor
}

// Preview is a separate draft. Reject unknown keys and roll back only its locked
// slots to their last committed value, including when loading an imported preset.
export function ownedStudio(save:SaveData,draft:StudioLoadout,previous:StudioLoadout=save.loadout.studio):StudioLoadout{
  const out=defaultStudio()
  for(const {slot,parts} of STUDIO_SECTIONS){
    const selected=parts.find(p=>p.value===draft[slot]&&ownsPart(save,p))
      ??parts.find(p=>p.value===previous[slot]&&ownsPart(save,p))
    if(selected)out[slot]=selected.value
  }
  out.number=carNumber(draft.number??previous.number)
  out.sponsor=sponsorTag(draft.sponsor??previous.sponsor)
  return out
}
export function equipPart(save:SaveData,id:string,buyOrClaim=false):boolean{
  const p=byId.get(id)
  if(!p)return false
  if(!ownsPart(save,p)){
    if(!buyOrClaim)return false
    if(p.route==='milestone'){
      if(!p.goal?.ready(save))return false
      if(!save.unlocks.claimedMilestones.includes(id))save.unlocks.claimedMilestones.push(id)
    }else if(p.route==='scrap'||p.route==='screams'){
      if(!(save.currencies[p.route]>=p.cost))return false
      save.currencies[p.route]-=p.cost
    }else return false
    save.unlocks.studioParts.push(id)
  }
  save.loadout.studio[p.slot]=p.value
  // Equipping a Studio part replaces just the corresponding custom layer.
  const layer=save.garage?.[save.loadout.activePreset]
  if(layer){
    if(p.slot==='pattern')delete layer.graphic
    if(p.slot==='primary'||p.slot==='secondary'||p.slot==='accent')delete layer[p.slot]
  }
  return true
}
export function grantCrypt(save:SaveData,count:number):string{
  const pool=STUDIO_PARTS.filter(p=>p.route==='crypt'&&!ownsPart(save,p))
  let name=''
  // Deterministic without consuming race RNG. Never waste a crate on a duplicate.
  const offset=save.records.totalRaces*17+save.records.totalTakedowns*7+save.unlocks.studioParts.length
  for(let i=0;i<Math.floor(count)&&pool.length;i++){
    const [part]=pool.splice((offset+i*13)%pool.length,1)
    save.unlocks.studioParts.push(part.id)
    name ||= part.name
  }
  return name
}

function validIndex(index:number){return Number.isInteger(index)&&index>=0&&index<6}
export function renamePreset(save:SaveData,index:number,name:string):boolean{
  const preset=save.loadout.presets[index]
  if(!validIndex(index)||!preset||!name.trim())return false
  preset.name=name.trim().slice(0,24)
  return true
}
export function savePreset(save:SaveData,index:number):boolean{
  if(!validIndex(index))return false
  const l=save.loadout
  const name=l.presets[index]?.name || 'Preset '+(index+1)
  l.presets[index]={name,driverId:l.driverId,chassisId:l.chassisId,studio:ownedStudio(save,l.studio)}
  l.activePreset=index
  return true
}
export function loadPreset(save:SaveData,index:number):boolean{
  const l=save.loadout
  const p=l.presets[index]
  if(!validIndex(index)||!p||!save.unlocks.drivers.includes(p.driverId)||!save.unlocks.chassis.includes(p.chassisId))return false
  l.studio=ownedStudio(save,p.studio,defaults)
  l.driverId=p.driverId
  l.chassisId=p.chassisId
  l.activePreset=index
  return true
}
