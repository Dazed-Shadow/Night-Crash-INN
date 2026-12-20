import type { CarState } from './types.ts'

const clamp = (v:number, limit:number) => Math.max(-limit, Math.min(v, limit))
const relax = (time:number, dt:number) => 1 - Math.exp(-dt / time)

// Single-track steering in the moving frame of the oval. The road supplies
// the neutral turn. The front axle controls heading relative to that line.
// Tire forces then turn velocity toward the nose, including after contact.
export function steerCar(c:CarState, input:number, braking:boolean, curvature:number, dt:number) {
  const stats=c.mc.stats!
  const speed=c.v, mass=stats.mass
  const grip=Math.max(.62, Math.min(1.2, stats.grip))
  const wheelbase=2.93 * Math.sqrt(mass)
  const desired=Math.atan2(input*stats.steer, Math.max(24,speed))
  const turnIn=braking ? 1.21 : 1
  const response=turnIn/(.095 * Math.sqrt(mass * grip))
  const targetAngle=Math.atan((desired-c.yaw)*response*wheelbase/Math.max(15,speed))
  const limit=.44/(1+speed*.038)
  c.steering+=(clamp(targetAngle,limit)-c.steering)*relax(.045*mass,dt)
  const yawRate=speed/wheelbase*Math.tan(c.steering)
  c.yaw=clamp(c.yaw+yawRate*dt,.39)
  if(speed<4)c.yaw*=Math.exp(-dt*7)

  // Higher speed and releasing the rear axle under braking extend the slide.
  // Cap acceleration to keep contact impulses from being cancelled in one tick.
  const brakingSlip=braking && curvature ? 1.35 : 1
  const slip=speed*Math.sin(c.yaw)-c.vx
  const tireTime=(.065+.036*Math.min(1,speed/85))*mass*grip*brakingSlip
  c.vx+=clamp(slip*relax(tireTime,dt),dt*66/(mass*grip))
  c.tireSlip=slip
}

export function settleSuspension(c:CarState, lateral:number, acceleration:number, curvature:number, dt:number) {
  // The sustained load in a left turn rolls the body toward the outer tires.
  const load=lateral - c.v*c.v*curvature*.48
  const lean=clamp(-load*.0016,.07)
  const pitch=clamp(acceleration*.0012,.032)
  c.roll+=(lean-c.roll)*relax(.105,dt)
  c.pitch+=(pitch-c.pitch)*relax(.09,dt)
}

export function centerWheel(c:CarState) {
  c.steering=c.yaw=c.roll=c.pitch=c.tireSlip=0
}

// A five-speed box. Engine pitch drops at each shift while road speed
// stays continuous. These ratios only drive the tach and audio.
const shifts=[0,.27,.46,.65,.84,1.32]
export function gearAt(ratio:number) {
  let gear=1
  while(gear<5 && ratio>=shifts[gear])gear++
  return gear
}
export function motorRevs(ratio:number) {
  const gear=gearAt(ratio)
  const load=Math.max(0,Math.min(1,(ratio-shifts[gear-1])/(shifts[gear]-shifts[gear-1])))
  return gear===1 ? .86*load : .57+.43*load
}
