import { defaultSave } from '../src/core/storage.ts'
export async function setupPhantom(p,totalRaces=0,stop='daytona'){
  const save=defaultSave()
  save.records.totalRaces=totalRaces
  save.unlocks.chassis.push('phantom-coupe')
  for(const entry of [save.loadout,save.loadout.presets[0]]){
    entry.chassisId='phantom-coupe'
    entry.studio.spoiler='clean-deck'
  }
  save.settings.sound=false
  if(stop==='vegas'){
    save.stop=1
    // A fresh browser context resumes heat two. No live save is read.
    if(totalRaces)save.activeRun={
      trackId:'vegas',heat:2,inPit:false,route:['daytona','vegas','bristol','charlotte','talladega'],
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
