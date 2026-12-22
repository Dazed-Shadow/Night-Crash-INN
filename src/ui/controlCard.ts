export function createControlCard(root:HTMLElement,touch:boolean){
 root.className='countdown'
 root.innerHTML='<div class="count-row"></div><div id="control-card"><strong></strong><span></span></div>'
 const [row,card]=root.children
 let active=-1
 return {
   start(name:string,goal:string){
     active=-1
     card.firstElementChild!.textContent=name+' · '+goal
     card.lastElementChild!.textContent=touch?'Hold a side to steer · Tap ← Shunt or Shunt → · Hold Brake to charge':'A / D steer   ·   Q shunt   ·   Space charge   ·   Shift boost   ·   E item'
     root.hidden=false
     card.removeAttribute('hidden')
     this.step(0)
   },
   step(i:number){
     if(active===i)return
     active=i
     row.textContent=['3','2','1','GO!'][i]??''
     if(i===3)card.setAttribute('hidden','')
     if(i===4)root.hidden=true
   },
   hide(){root.hidden=true}
 }
}
