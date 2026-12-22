// Convert one fixed simulation step to wall time. AI, hazard fuses, steering
// and hit windows all continue to share exactly the same 120 Hz clock.
export function recoveryRate(age:number) {
  const t=Math.max(0,Math.min(1,(age-.30)/.30))
  return .35+.65*t*t*(3-2*t)
}

export function createRecoveryClock(){
  let speed=1
  return {
    reset(){speed=1},
    rate:()=>speed,
    advance(remaining:number,age:number,dt:number){
      // A hit can rescue us early. Ease back even when the spin ends early.
      speed=remaining>0 ? recoveryRate(age) : Math.min(1,speed+dt*8)
    }
  }
}
