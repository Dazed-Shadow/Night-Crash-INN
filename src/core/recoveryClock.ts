// Convert one fixed simulation step to wall time. AI, hazard fuses, steering
// and hit windows all continue to share exactly the same 120 Hz clock.
export function recoveryRate(age:number) {
  const t=Math.max(0,Math.min(1,(age-.30)/.30))
  return .35+.65*t*t*(3-2*t)
}

export function createRecoveryClock(){
  let speed=1, target=-1, elapsed=0
  function reset(){speed=1;target=-1;elapsed=0}
  return {
    reset,
    target:()=>target,
    focus:()=>target<0?0:Math.min(1,elapsed/.09,Math.max(0,(.4-elapsed)/.14)),
    rate:()=>speed,
    advance(remaining:number,age:number,dt:number,hit=-1){
      // The rescue has already returned control. Only a confirmed local
      // Aftertouch keeps the camera and the whole race in slow motion.
      if(remaining>0)target=-1
      else if(hit>=0){target=hit;elapsed=0}
      else if(target>=0)elapsed+=dt
      if(target>=0){
        if(elapsed>=.4)reset()
        else speed=recoveryRate(.3+Math.max(0,elapsed-.25)*2)
        return
      }
      speed=remaining>0 ? recoveryRate(age) : Math.min(1,speed+dt*8)
    }
  }
}
