import { defaultSave } from '../src/core/storage.ts'
export async function setupPhantom(p,totalRaces=0,stop='daytona',reducedMotion=false){
  const save=defaultSave()
  save.records.totalRaces=totalRaces
  save.unlocks.chassis.push('phantom-coupe')
  for(const entry of [save.loadout,save.loadout.presets[0]]){
    entry.chassisId='phantom-coupe'
    entry.studio.spoiler='clean-deck'
  }
  save.settings.sound=false
  save.settings.reducedMotion=reducedMotion
  const route=['daytona','vegas','bristol','charlotte','talladega']
  if(stop==='indy'||stop==='darlington')route[3]=stop
  const selection={vegas:1,bristol:6,charlotte:3,talladega:2,indy:4,darlington:5}
  if(Object.hasOwn(selection,stop)){
    save.stop=selection[stop]
    // A fresh browser context resumes a later heat. No live save is read.
    if(totalRaces)save.activeRun={
      trackId:stop,heat:route.indexOf(stop)+1,inPit:false,route,
      driverId:save.loadout.driverId,chassisId:'phantom-coupe',bossId:'count-apex',seed:417,
      hull:1,patches:[0,0,0,0,0,0],perks:[],mods:[],pact:''
    }
  }
  await p.addInitScript(data=>{
    localStorage.race_time_save_v2=JSON.stringify(data)
    const native=crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues=a=>{
      if(a instanceof Uint32Array&&a.length===1){ a[0]=417;return a }
      return native(a)
    }
  },save)
}
