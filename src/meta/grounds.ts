import type { SaveData } from '../core/storage.ts'
import { STUDIO_PARTS, equipPart } from '../data/studio.ts'
import { ITEMS } from '../data/items.ts'

export type Grounds = {
  embers: number
  opened: string[]
  station: string
  firstReel: boolean
  ignitionKey: boolean
  deskBell: boolean
  lastTrial: number
  level: number
}

export type Stop = {
  id: string, name: string, x: number, y: number, story: string,
  kind: 'garage' | 'trial' | 'gear' | 'weapon', prize: string, scrap: number, embers: number
}
export const STOPS: Stop[] = [
  { id:'bay', name:'Motor Lodge', kind:'garage', x:275, y:507, prize:'', scrap:0, embers:0,
    story:'Build another bay with parts from the track and finds from the Grounds.' },
  { id:'porch', name:'Inn Porch', kind:'gear', x:708, y:544, prize:'cyber-slasher', scrap:0, embers:0,
    story:'The innkeeper left a welcome gift. Check the trunk under the porch light.' },
  { id:'lantern', name:'Wisp Well', kind:'trial', x:1094, y:474, prize:'', scrap:0, embers:0,
    story:'Catch three sparks in the light. The well fills again after each race.' },
  { id:'junk', name:'Scrap Yard', kind:'weapon', x:1454, y:555, prize:'magnet', scrap:75, embers:1,
    story:'Something beneath the rust keeps pulling at your keys.' },
  { id:'chapel', name:'Bell Tower', kind:'gear', x:1840, y:496, prize:'plague-mask', scrap:100, embers:2,
    story:'The night watch left a mask on the last step. The bell still rings at midnight.' },
  { id:'crypt', name:'Bone Orchard', kind:'weapon', x:2190, y:551, prize:'spikes', scrap:145, embers:3,
    story:'The groundskeeper kept the sharpest iron teeth for the road.' },
  { id:'wheel', name:'Ghost Fair', kind:'gear', x:2570, y:475, prize:'cursed-iridescent', scrap:160, embers:3,
    story:'A tin of paint shimmers in the last gondola. Every angle tells a different story.' },
  { id:'barn', name:'Reaper Mill', kind:'weapon', x:2960, y:542, prize:'scythe', scrap:225, embers:4,
    story:'The blades here used to turn with the wind. Mount them on your doors.' },
  { id:'moon', name:'Moon Shrine', kind:'gear', x:3320, y:485, prize:'inferno', scrap:220, embers:4,
    story:'Capture the fire in the stone circle for your driver portrait.' },
  { id:'spire', name:'Storm Station', kind:'weapon', x:3750, y:546, prize:'thunder', scrap:320, embers:6,
    story:'The last relay on the ridge stores a storm for drivers at the back of the field.' },
]
export const cacheStops=STOPS.filter(s=>s.prize)
export const garagePlans=[
  {name:'Corner bay',races:0,finds:0,cost:0},
  {name:'Paint booth',races:0,finds:1,cost:75},
  {name:'Custom shop',races:2,finds:3,cost:180},
  {name:'Show floor',races:5,finds:5,cost:320},
  {name:'Midnight museum',races:9,finds:8,cost:500},
]
export function readGrounds(raw?: unknown): Grounds {
  const data = raw && typeof raw==='object' ? raw as Partial<Grounds> : {}
  const valid=(n:unknown,max:number)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=max
  return {
    embers: valid(data.embers,999999) ? data.embers! : 0,
    opened: cacheStops.filter(s=>Array.isArray(data.opened)&&data.opened.includes(s.id)).map(s=>s.id),
    station: STOPS.find(s=>s.id===data.station)?.id??'porch',
    firstReel: data.firstReel===true,
    ignitionKey: data.ignitionKey===true,
    deskBell: data.deskBell===true,
    lastTrial: valid(data.lastTrial,1e12) ? data.lastTrial! : -1,
    level: valid(data.level,garagePlans.length) && data.level ? data.level : 1,
  }
}

export function raceEmbers(completed:boolean,skill:boolean,takedowns:number) {
  return completed ? 1+Number(skill)+Number(takedowns>=3) : Number(takedowns>=3)
}
export function trialReady(save:SaveData){
  return save.grounds.lastTrial!==save.records.totalRaces
}
export function claimTrial(save:SaveData,hits:number){
  if(hits!==3||!trialReady(save))return false
  save.grounds.lastTrial=save.records.totalRaces
  save.grounds.embers=Math.min(999999,save.grounds.embers+2)
  return true
}
export function garageNeeds(save:SaveData){
  const next=garagePlans[save.grounds.level]
  if(!next)return []
  const needs:string[]=[]
  const races=next.races-(save.records.finishes??save.records.totalRaces)
  const finds=next.finds-save.grounds.opened.length
  if(races>0)needs.push(races+' more '+(races===1?'finish':'finishes'))
  if(finds>0)needs.push(finds+' more '+(finds===1?'find':'finds'))
  if(next.cost>save.currencies.scrap)needs.push(next.cost-save.currencies.scrap+' more Scrap')
  return needs
}
export function buildBay(save:SaveData){
  const next=garagePlans[save.grounds.level]
  if(!next||garageNeeds(save).length)return false
  save.currencies.scrap-=next.cost
  save.grounds.level++
  return true
}
export function treasure(save:SaveData,stop:Stop){
  const gear=STUDIO_PARTS.find(p=>p.id===stop.prize)
  const weapon=ITEMS.find(i=>i.id===stop.prize)
  const owned=gear ? gear.route==='free'||save.unlocks.studioParts.includes(gear.id) : save.unlocks.items.includes(stop.prize)
  const found=save.grounds.opened.includes(stop.id)
  const active=gear ? save.loadout.studio[gear.slot]===gear.value : save.settings.gridItem===stop.prize
  const affordable=save.currencies.scrap>=stop.scrap && save.grounds.embers>=stop.embers
  return {gear,weapon,name:gear?.name??weapon?.name??'',owned,found,active,affordable}
}
// Purchased loot stays useful as a discovery and costs nothing a second time.
export function unseal(save:SaveData,id:string){
  const stop=cacheStops.find(s=>s.id===id)
  if(!stop)return false
  const {gear,weapon,found,owned,affordable}=treasure(save,stop)
  if(found||(!gear&&!weapon)||(!owned&&!affordable))return false
  if(!owned){
    save.currencies.scrap-=stop.scrap
    save.grounds.embers-=stop.embers
    if(gear)save.unlocks.studioParts.push(gear.id)
    if(weapon)save.unlocks.items.push(weapon.id)
  }
  save.grounds.opened.push(stop.id)
  return true
}
export function fitTreasure(save:SaveData,id:string){
  const stop=cacheStops.find(s=>s.id===id)
  if(!stop)return false
  const {gear,weapon,found,owned}=treasure(save,stop)
  if(!found||!owned)return false
  if(gear)return equipPart(save,gear.id)
  if(!weapon||weapon.id==='thunder')return false
  save.settings.gridItem=weapon.id
  return true
}
