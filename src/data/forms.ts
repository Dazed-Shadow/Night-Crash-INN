export const FORM_COST = 4
export const FORM_TIME = 10

export type FormStyle = { name:string; color:string; perk:string; penalty:string }
export type FormDef = FormStyle & { id:string; pair:[number,number]; cup:number; alt:FormStyle }
export type FormChoice = { def:FormDef; variant:boolean }
export type FormState = {
  bank:number; active:FormChoice|null; left:number; uses:number; down:boolean; wait:number
  visits:number[]; chips:number[]; last:string
}

// The first four recipes cover all six patch types. Later recipes add
// options between categories without increasing base vehicle performance.
export const FORMS: FormDef[] = [
  { id:'comet', name:'Comet', color:'#ff5d37', pair:[0,3], cup:0,
    perk:'+16% speed', penalty:'Loose turns',
    alt:{name:'Supernova',color:'#ffcf33',perk:'Free boost burn',penalty:'+35% damage'} },
  { id:'bastion', name:'Bastion', color:'#ffab28', pair:[1,4], cup:0,
    perk:'Half damage', penalty:'−8% speed',
    alt:{name:'Juggernaut',color:'#f83d41',perk:'Double shunt',penalty:'Slow steering'} },
  { id:'specter', name:'Specter', color:'#25efef', pair:[2,0], cup:0,
    perk:'Rail grip', penalty:'Half shunt',
    alt:{name:'Mirage',color:'#54aaff',perk:'Trap immunity',penalty:'Half boost thrust'} },
  { id:'oracle', name:'Oracle', color:'#b990ff', pair:[5,2], cup:0,
    perk:'+9 m loot reach', penalty:'−8% speed',
    alt:{name:'Hex',color:'#ff66bd',perk:'+45% item power',penalty:'+30% damage'} },
  { id:'tempest', name:'Tempest', color:'#54aaff', pair:[3,1], cup:1,
    perk:'Double charge', penalty:'Half draft pull',
    alt:{name:'Thunderhead',color:'#d2ff28',perk:'Rapid shunts',penalty:'Double boost drain'} },
  { id:'warden', name:'Warden', color:'#92ff62', pair:[4,5], cup:2,
    perk:'Repair 3% / s', penalty:'Half boost fill',
    alt:{name:'Revenant',color:'#20ffbc',perk:'Shield on shift',penalty:'−12% speed'} },
  { id:'eclipse', name:'Eclipse', color:'#ff399e', pair:[0,1], cup:3,
    perk:'Long power draft', penalty:'+35% wall damage',
    alt:{name:'Totality',color:'#fff083',perk:'+21% speed',penalty:'Double damage'} },
]

export function newForm():FormState {
  return {bank:0,active:null,left:0,uses:0,down:false,wait:0,visits:[],chips:[],last:''}
}

// Four recent chips steer the recipe even when every permanent stack
// has hit its cap. Held stats break ties, then the order in the guide.
export function predictForm(patches:number[],cupClears=0,chips?:number[]):FormChoice {
  let def=FORMS[0], best=-1, bestHeld=-1, variant=false
  for(const f of FORMS){
    if(f.cup>cupClears)continue
    const a=patches[f.pair[0]]??0, b=patches[f.pair[1]]??0
    const held=a+b+Math.min(a,b)
    let x=0,y=0
    if(chips)for(const i of chips){
      if(i===f.pair[0])x++
      if(i===f.pair[1])y++
    }
    const score=x+y+Math.min(x,y)
    if(score<best||score===best&&held<=bestHeld)continue
    def=f;best=score;bestHeld=held;variant=a>0&&b>0&&a+b>=3
  }
  return {def,variant}
}
