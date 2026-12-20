// Artwork is laid out on a 224-unit square. Only literal, reusable outlines go
// into this cache. All movement happens on the context's transform stack.
const outlines = new Map<string, Path2D>()
const ink = '#0c071c', steel = '#91a1c7', ice = '#e8ffff', pink = '#ff397c', mint = '#5bffef'
const tau = Math.PI * 2

function mix(a:string,b:string,t:number) {
  const x = parseInt(a.slice(1),16), y = parseInt(b.slice(1),16)
  const channel = (shift:number) => Math.round(((x>>shift)&255)*(1-t)+((y>>shift)&255)*t)
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`
}

export function drawPortrait(canvas:HTMLCanvasElement, studio:Record<string,string>, time:number,
  mood:'idle'|'hit'|'boost'|'win', turn=0):void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const c = ctx
  const {pose='wheel',backdrop='checkers',mask='hockey-mask',crest='axe-fin',visor='glowing-slits',
    suit='classic-fire-suit',gloves='stock-suede',helmetColor:paint='#fff8dc',suitColor:cloth='#101023',
    suitTrim:trim='#ff143f',visorGlow:light='#ff143f'} = studio
  const shade = mix(paint,'#2a164b',.47), deep = mix(paint,'#180c38',.77)
  const shine = mix(paint,ice,.66), seam = mix(cloth,'#8176b7',.45)
  const trimDark = mix(trim,'#260c35',.55), trimLight = mix(trim,ice,.45)
  const hit = mood==='hit', boost = mood==='boost', win = mood==='win'
  const sin = Math.sin, beat = time*tau, sway = sin(beat*.56), rev = sin(beat*1.23)
  const bob = hit ? 4*sin(beat*3.7) : boost ? 3+2*sin(beat*3.1) : win ? -5*Math.abs(sway) : 2.4*sway
  const gesture = pose==='salute'||pose==='point'||pose==='rock-on'||pose==='fist-pump'
  const accent = Math.pow((1+sin(beat*.84))*.5,3)
  const blink = 1-.95*Math.max(0,1-Math.abs((time+.94)%3.4-1.7)/.13)
  type Paint = string|CanvasGradient

  function path(d:string) {
    let shape = outlines.get(d)
    if (!shape) { shape = new Path2D(d); outlines.set(d,shape) }
    return shape
  }
  function p(d:string,fill:Paint,width=0,stroke:Paint=ink) {
    const shape = path(d)
    c.fillStyle=fill
    c.fill(shape)
    if (width) { c.lineWidth=width; c.strokeStyle=stroke; c.stroke(shape) }
  }
  function line(d:string,color:Paint,width:number) {
    c.strokeStyle=color; c.lineWidth=width; c.stroke(path(d))
  }
  function oval(x:number,y:number,rx:number,ry:number,color:Paint,width=0,stroke:Paint=ink) {
    c.beginPath(); c.ellipse(x,y,rx,ry,0,0,tau)
    c.fillStyle=color; c.fill()
    if (width) { c.lineWidth=width; c.strokeStyle=stroke; c.stroke() }
  }
  function layer(x:number,y:number,angle:number,draw:()=>void,sx=1,sy=1) {
    c.save()
    c.translate(x,y); c.rotate(angle); c.scale(sx,sy)
    draw()
    c.restore()
  }
  // Paired shapes are drawn on the left, then reflected about the centreline.
  function pair(draw:()=>void) { draw(); layer(224,0,0,draw,-1) }
  function sky(a:string,b:string,d:string) {
    const g=c.createLinearGradient(0,0,0,224)
    g.addColorStop(0,a); g.addColorStop(.55,b); g.addColorStop(1,d)
    c.fillStyle=g; c.fillRect(0,0,224,224)
  }
  function spark(x:number,y:number,size:number,color=ice) {
    layer(x,y,.2,()=>p('M0 -13 L2 -2 9 0 2 2 0 13 -2 2 -9 0 -2 -2Z',color),size,size)
  }

  function scene() {
    switch (backdrop) {
      case 'sunset':
        sky('#441069','#ff4178','#ffb342')
        oval(63,70,57,57,'#ffea7c')
        for (let j=0;j<6;j++) {
          c.fillStyle='#ff5f65'
          c.fillRect(3,47+j*12,120,2+j)
        }
        p('M0 124 L27 79 54 112 112 69 160 104 191 63 201 76 224 40 V224 H0Z','#681465')
        p('M0 140 L26 91 16 125 84 143 169 140 195 93 195 124 224 88 V224 H0Z','#2c103f')
        for (let j=0;j<5;j++) {
          c.fillStyle='#ff488e'; c.fillRect(0,140+((j+time*.65)%5)**2*4,224,2)
        }
        break
      case 'graveyard':
        sky('#1b0c42','#704ac6','#5cffe9')
        oval(183,43,34,34,'#e4ffbf')
        p('M0 0 H14 L20 35 28 43 39 17 35 39 62 29 28 54 21 48 9 93 0 108Z',ink)
        for (let i=0;i<3;i++) {
          layer(177+i*18,29+13*(i%2)+sway*3,-.32,()=>{
            p('M-13 -5 Q-4 -6 0 0 Q5 -6 14 -5 Q9 -3 8 3 Q3 1 0 7 Q-3 1 -8 3 Q-8 -3 -13 -5',ink)
          },.75,.65+.31*sin(beat*2+i))
        }
        pair(()=>{
          layer(22,98,-.26,()=>p('M-5 -31 H5 V-19 H18 V-10 H5 V47 H-5 V-10 H-18 V-19 H-5Z',ink))
          p('M0 125 Q22 115 67 144 V224 H0Z',ink)
        })
        break
      case 'speed-lines':
        sky('#151352','#3247dd','#fc1ea3')
        for (let i=0;i<25;i++) {
          layer(112,117,i*2.4,()=>{
            const start=27+(i*67+time*130)%90
            layer(start,0,0,()=>p('M0 0 L140 -9 140 5Z',i%3 ? '#55fff8' : ice))
          })
        }
        break
      case 'lightning':
        sky('#141044','#6a21d4','#de5afa')
        pair(()=>{
          const bolt='M57 -8 L19 47 38 40 6 93 28 79 5 152 M24 66 L11 59 0 70'
          layer(7*rev,0,.04*sway,()=>{
            line(bolt,'#997aff',14); line(bolt,mint,7); line(bolt,ice,3.5)
          })
        })
        break
      case 'inferno':
        sky('#2c082b','#db0f34','#ffa300')
        for (let i=0;i<7;i++) {
          layer(i*39-6,200,.08*sin(beat+i),()=>{
            p('M-35 15 Q-10 -37 -32 -103 Q-13 -94 -6 -60 C10 -92 -22 -126 13 -183 C4 -115 46 -111 21 -66 L39 -101 37 15Z','#ff6313')
            p('M-23 17 Q-31 -48 -10 -79 C-12 -35 22 -73 8 -124 Q47 -78 22 -47 L35 10Z','#ffe32e')
          },1,.91+.15*sin(beat*1.25+i*2))
        }
        break
      default: {
        sky('#421581','#dd156d','#ff823e')
        layer(112,110,-.29,()=>{
          const flag='M0 0 Q18 -9 36 0 V36 Q18 27 0 36Z'
          const wave='M0 0 Q18 9 36 0 V36 Q18 45 0 36Z'
          for (let i=-6;i<=5;i++) for (let j=-5;j<=4;j++) {
            if ((i+j)%2===0) layer(i*36+(time*15)%72,j*36,0,()=>p(i%2?wave:flag,'#180c3de0'))
          }
          p('M-170 -76 L170 -133 V-105 L-170 -65Z M-170 -59 L170 -98 -170 -53Z','#ff74ba56')
        })
      }
    }
    if (boost || hit || win) {
      for (let i=0;i<18;i++) {
        layer(112,114,i*2.4+.08*rev,()=>{
          if (win) spark(98+20*sin(beat+i),0,1+.25*rev,i%2?ice:'#ffdc43')
          else p('M72 0 L162 -9 162 6Z',i%2 ? '#ffffffcc' : hit ? '#ff214e' : mint)
        })
      }
    }
  }

  function crown() {
    switch (crest) {
      case 'axe-fin':
        p('M63 48 L40 16 Q77 -1 119 8 L150 36 97 26 83 42Z','#ff2446',5)
        p('M43 17 Q75 1 117 9 L124 14 Q85 9 55 33Z',ice)
        p('M68 41 L96 15 90 40Z',ink)
        oval(106,20,4,4,steel,2)
        break
      case 'shark-fin':
        p('M64 41 L49 7 Q120 9 148 45Z',paint,5)
        p('M81 42 L58 12 111 39Z',trim)
        break
      case 'cleaver-wedge':
        p('M59 42 L33 26 94 5 141 13 148 38Z',steel,5)
        p('M38 26 L95 7 138 13 125 19 95 17Z',ice)
        oval(64,26,5,5,ink)
        line('M128 14 L139 37',trim,7)
        break
      case 'ghost-flame-plume':
        layer(109,48,sway*.1,()=>{
          p('M-35 7 Q-58 -5 -86 -1 Q-75 -20 -46 -17 Q-61 -34 -77 -28 Q-49 -51 -12 -29 L-26 -43 Q32 -36 44 1Z',light,4)
          p('M-14 0 Q-17 -19 -45 -31 Q8 -24 17 -6 L8 -24 31 -4Z',ice)
        })
        break
      case 'chainsaw-crest':
      case 'spiked-halo':
        for (let i=-4;i<=4;i++) layer(112,87,i*.245,()=>{
          if (crest==='spiked-halo') p('M-10 -49 L0 -84 11 -47Z',i%2?light:ice,4)
          else p('M-14 -46 L-18 -76 4 -72 15 -47Z',i%2?trim:steel,4)
        })
        break
    }
    pair(()=>{
      switch (crest) {
        case 'bat-wings':
          p('M62 51 Q48 25 7 14 Q28 48 15 72 Q33 65 41 98 L69 76Z',trim,5)
          p('M54 56 L18 25 35 56 23 55 49 81Z',trimDark,3)
          line('M16 19 L44 35',ice,3)
          break
        case 'twin-demon-horns':
          p('M81 47 Q26 36 34 5 Q4 54 56 77Z',ice,5)
          p('M29 25 Q36 52 65 54 L53 72 Q28 55 29 25',steel)
          line('M35 56 L47 46 M45 66 L57 51',ink,3)
          break
        case 'stag-antlers': {
          const branch='M66 61 L32 37 32 10 M34 37 L14 32 8 17 M45 45 L52 17'
          line(branch,ink,14); line(branch,ice,7)
          break
        }
        case 'chrome-neck-bolts':
          p('M52 103 H25 V121 H52Z',steel,4)
          p('M19 94 H32 V130 H19 L14 124 V100Z',light,4)
          line('M19 102 H28',ice,4)
          break
      }
    })
  }

  const hockey=mask==='hockey-mask', skull=mask==='cracked-skull', pumpkin=mask==='jack-o-lantern'
  const reaper=mask==='reaper-hood', clown=mask==='drive-in-clown', vamp=mask==='vampire-cowl'
  const demon=mask==='demon-shell', monster=mask==='stitched-monster', cyber=mask==='cyber-slasher'
  function helmet() {
    crown()
    if (pumpkin) p('M96 43 L95 14 130 7 124 21 114 23 122 38Z','#9ae937',4)
    pair(()=>{
      if (clown) {
        for(let i=0;i<3;i++) oval(45-i*3,48+i*24,21,19,trim,5)
      }
      if (vamp || demon) p('M77 55 L42 19 45 83Z',paint,5)
      if (mask==='retro-open-face') {
        p('M68 113 L12 130 32 137 3 166 69 137Z','#ff2247',4)
        p('M54 66 L16 51 23 66 17 67 32 86 58 88Z',ice,4)
      }
      oval(45,96,18,26,trim,6)
      oval(44,96,10,17,ink)
      line('M36 91 L36 101',mint,3)
    })
    const shell=monster ? 'M44 98 V55 L55 30 160 27 180 42 179 102 159 146 133 160 H91 L62 145Z'
      : reaper ? 'M31 157 L42 65 Q48 29 86 15 L112 23 Q178 26 187 79 L197 158 159 145 112 165 58 144Z'
      : pumpkin ? 'M45 122 Q21 80 50 54 Q65 24 91 30 Q112 20 130 30 Q161 24 173 53 Q204 86 178 123 Q163 155 135 157 Q113 172 90 157 Q60 157 45 122Z'
      : 'M43 96 Q39 58 64 40 Q82 25 112 25 Q181 26 181 91 L174 123 149 151 127 161 H96 L73 151 50 124Z'
    // Two offset rim lights keep dark paint readable over the backdrop.
    line(shell,ink,12)
    line(shell,mint,8)
    p(shell,shade,4)
    c.save(); c.clip(path(shell))
    p('M35 22 H154 Q187 107 123 156 L77 144 40 106Z',paint)
    p('M53 76 Q75 19 142 37 L121 40 Q87 39 68 65Z',shine)
    p('M37 44 L56 55 48 92 67 136 44 126Z',pink)
    p('M130 27 Q180 45 167 103 L146 134 178 117 190 32Z',deep)
    p('M148 34 Q180 54 175 97 L168 107 Q175 60 148 34',mint)
    pair(()=>{
      if (pumpkin) {
        p('M107 27 Q71 49 97 158 Q55 49 107 27 M81 27 Q33 57 69 143 Q21 68 81 27',deep)
      } else if (hockey) {
        p('M72 20 L88 23 80 52 71 58Z','#ff153a')
        oval(100,45,4,4,ink); oval(83,62,3.6,3.6,ink)
      } else if (!reaper && !monster) {
        p('M65 23 L90 21 99 63 88 69Z',trim)
        p('M57 30 L64 28 84 64 79 65Z',ink)
      }
    })
    if (monster) {
      p('M36 28 L187 20 182 48 159 41 156 53 139 42 124 53 104 41 96 49 47 42Z',ink)
      line('M73 57 L140 60 M86 51 L81 64 M105 52 L101 65 M126 52 L122 65',ink,3)
    }
    if (mask==='mummy-wrap'||mask==='scarecrow-burlap') {
      p('M23 28 L198 55 186 75 21 43Z M31 119 L191 136 168 152 17 135Z',mask==='mummy-wrap'?'#eddbb3':'#b47b4e',3)
    }
    if (hockey) p('M87 56 L112 61 137 56 112 77Z','#ff153a',2)
    if (reaper) p('M45 112 Q50 63 112 43 Q186 67 175 122 L148 162 112 179 67 152Z',ink,6,deep)
    if (skull || hockey || visor==='cracked-neon') {
      p('M144 26 L121 47 137 45 128 60 148 72 136 58 149 39 133 41 155 26Z',visor==='cracked-neon'?light:ink)
    }
    c.restore()
    if (crest==='witch-hat-brim') {
      p('M48 49 L101 6 149 15 123 20 168 46Z','#521a80',5)
      p('M63 42 L76 30 142 29 160 41Z',trim,3)
      p('M14 56 Q64 33 125 38 L206 48 Q134 58 14 56Z',deep,5)
    }
    face()
  }

  function face() {
    const color=visor==='vampire-red'?'#ff193f':visor==='ecto-void'?mint:light
    const open=hockey||skull||pumpkin||reaper
    if (!open) {
      p('M48 73 Q112 59 176 73 L169 110 137 118 112 108 87 118 55 110Z',cyber?'#166887':'#282042',6)
      line('M52 75 Q112 63 172 75',color,3)
      p('M58 77 L78 73 61 104Z M71 106 L89 73 98 73 81 108Z','#887caf')
      if (cyber) line('M66 102 H162 M69 109 H155',mint,3)
    }
    const cyclops=visor==='cyclops-laser'&&!hit&&!win
    pair(()=>{
      const socket=skull ? 'M60 78 L71 67 104 83 101 104 74 116 57 103Z'
        : 'M56 74 Q74 68 105 87 Q109 107 87 108 Q58 109 56 74Z'
      p(socket,ink,4)
      if (visor==='goggles'||mask==='plague-mask') {
        oval(83,91,24,22,ink,5,steel)
        line('M64 88 Q68 73 84 72',ice,3)
      }
      if (!cyclops) layer(83,92,0,()=>{
        const eye=hit||visor==='x-scarred-eyes'?'M-14 -11 L12 8 M-11 10 L10 -9'
          : win?'M-13 3 Q0 -16 13 3'
          : visor==='pumpkin-triangles'?'M-14 7 L-8 -13 13 6Z'
          : visor==='hollow-skull-sockets'?'M-6 -1 Q0 -9 6 0 Q2 8 -6 -1Z'
          : visor==='classic-tint'||visor==='slit-cat-pupils'||visor==='goggles'?'M-15 -9 Q4 -12 14 3 Q1 17 -14 2Z'
          : boost?'M-20 -13 L16 3 Q-4 15 -20 -13Z'
          : 'M-16 -8 L14 2 Q-4 12 -16 -8Z'
        const crossed=hit||win||visor==='x-scarred-eyes'
        c.save(); c.globalAlpha=.32; line(eye,color,12); c.restore()
        if (crossed) { line(eye,color,8); line(eye,ice,2) }
        else {
          p(eye,color,3,color)
          if (visor==='slit-cat-pupils') oval(0,-1,3,10,ink)
          else if (visor!=='hollow-skull-sockets') line('M-8 -2 L4 2',ice,2.7)
          if (visor==='goggles') oval(-7,-5,4,3,ice)
        }
      },1,hit||win?1:blink*(boost?.74:1))
      if (visor==='stitched-visor') line('M55 83 L62 96 M59 78 L66 91',steel,3)
      if (boost) p('M82 94 L19 62 50 85 28 84Z',color)
    })
    if (cyclops) {
      line('M62 92 H162',ink,22)
      line('M63 92 H161',color,14*blink); line('M68 92 H156',ice,4*blink)
    }
    if (hockey) {
      pair(()=>{
        p('M53 106 L86 120 76 125Z','#ff153a',1.8)
        p('M65 126 L88 133 95 154 77 143Z',shade)
        oval(85,134,4,4,ink)
        oval(102,117,4.7,4.7,ink); oval(102,132,4.7,4.7,ink); oval(103,146,4,4,ink)
      })
      p('M111 90 L106 111 118 112Z',shine)
    } else if (mask==='plague-mask') {
      p('M112 95 L137 118 127 143 98 173 89 121Z',paint,5)
      p('M112 100 L134 119 125 142 100 167 116 129Z',deep)
      line('M97 126 L100 151',steel,4)
      oval(124,122,4,5,ink)
    } else if (skull || reaper) {
      p('M101 123 L112 104 123 123 112 119Z',skull?ink:steel)
      pair(()=>{
        p('M57 108 L82 117 90 128 80 141 80 127Z',ink)
        for (let i=0;i<3;i++) layer(106-11*i,137-i*2,-.08*i,()=>{
          p('M-5 -10 H5 L4 9 -4 13Z',skull?shine:steel,3)
        })
      })
    } else if (mask==='welded-cage'||cyber||mask==='retro-open-face') {
      p('M65 115 L112 125 159 115 140 143 112 151 84 143Z',ink,3)
      pair(()=>{
        for(let i=0;i<3;i++) lineSegment(104-i*12,136-i*3,cyber?light:steel)
      })
    } else if (monster||mask==='scarecrow-burlap'||mask==='mummy-wrap') {
      line('M74 117 Q112 145 150 116 M83 115 L79 129 M97 121 L93 138 M115 122 L110 140 M131 120 L127 136 M144 115 L140 130',ink,4)
    } else {
      p('M64 111 L91 124 112 120 133 124 160 111 Q114 184 64 111Z',ink,3,clown?'#ff153a':ink)
      pair(()=>{
        p('M76 119 L96 125 92 139Z M98 125 L111 123 105 134Z M97 143 L101 135 108 147Z',pumpkin?light:ice)
        if (vamp||demon) p('M80 119 L100 125 97 154Z',vamp?'#ff2149':ice,2)
        if (clown) p('M65 72 L73 48 86 73Z M70 106 L86 109 75 124Z',trim)
      })
      if (clown) { oval(112,111,15,14,'#ff1747',4); oval(107,106,5,4,ice) }
    }
    spark(61,61,1+.25*rev)
  }

  function lineSegment(x:number,y:number,color:string) {
    layer(x,y,-.2,()=>line('M0 -9 V7',color,5))
  }

  function shoulders() {
    const armor=suit==='rusted-armor'||suit==='welded-pit-boss-vest'
    const tux=suit==='tuxedo-blazer', jacket=suit==='leather-slasher-jacket'
    if(suit==='tattered-vampire-cape') pair(()=>p('M61 184 L4 105 89 139Z','#ed124b',5))
    p('M-9 231 L4 177 Q11 151 62 142 L79 120 H145 L162 142 Q213 151 220 177 L233 231Z',cloth,8)
    if(suit==='ghoul-hoodie') oval(112,146,71,30,trim,5)
    if(tux) p('M80 144 H144 L112 212Z',ice,4)
    pair(()=>{
      const panel=armor?(suit==='rusted-armor'?'#c4552f':steel):jacket?seam:trim
      p('M1 196 L8 166 29 147 62 139 76 162 46 172 26 210Z',panel,5)
      p('M11 169 L31 150 57 144 52 150 28 158Z',ice)
      p('M1 217 L22 172 55 157 78 210Z',suit==='haunted-letterman'?trim:cloth,4)
      if(armor) {
        p('M4 190 L18 160 54 145 61 168Z',panel,4)
        oval(26,167,4,4,ice,2)
      }
      if (suit==='striped-jumpsuit'||suit==='ribcage-skeleton-suit'||suit==='mummy-bandages') {
        for(let i=0;i<4;i++) layer(0,i*15,0,()=>{
          line('M18 164 L54 177 99 165',suit==='striped-jumpsuit'?trim:ice,8)
        })
      }
      if (jacket||tux) p('M52 138 L101 161 103 209 62 169 70 167Z',seam,4)
      else {
        const belt=suit==='neon-racing-harness'?light:trim
        line('M58 143 L91 220',ink,23); line('M58 143 L91 220',belt,14)
        line('M51 145 L79 203',trimLight,3)
      }
    })
    if(tux) p('M95 157 L129 177 V157 L95 177Z',trim,3)
  }

  const bone=gloves==='skeleton-bone-gloves', spikes=gloves==='spiked-leather'
  const glove=bone?ice:gloves==='neon-grip-tape'?light:trim
  const leather=bone?steel:trimDark
  function wheel() {
    const rim='M17 236 C38 151 186 151 207 236'
    const chain=gloves==='chain-link-wheel', tape=gloves==='tape-wrapped-short-track'
    const wood=gloves==='wooden-classic-wheel', neon=gloves==='neon-grip-tape'
    p('M40 201 L112 218 184 201 162 228 H62Z',steel,6)
    line(rim,ink,24)
    line(rim,wood?'#cb682e':chain?steel:neon?light:'#373451',14)
    line('M24 212 Q53 167 113 169 Q169 168 198 212',wood?'#ffb96a':ice,3)
    if (chain||tape) {
      c.save(); c.setLineDash(chain?[8,10]:[13,9])
      line(rim,chain?ink:ice,chain?6:14)
      c.restore()
    }
    p('M104 164 H120 V183 H104Z',trim,3)
    if (gloves==='chrome-skull-wheel') {
      oval(112,219,21,19,steel,5)
      pair(()=>oval(104,216,6,5,ink))
    }
  }

  // Each gesture is anchored at the palm. Folded fingers overlap
  // the rim while extended fingers have separate tips, joints and highlights.
  function hand(grip:boolean) {
    const salute=!grip&&pose==='salute', horns=!grip&&pose==='rock-on'
    const raised=!grip&&(horns||salute||pose==='point'||pose==='shush')
    p('M-19 22 L-39 164 26 164 18 20Z',cloth,6)
    p('M-14 36 L-20 103 -6 72 -1 43Z',seam)
    p('M-23 16 L20 16 24 44 -25 44Z',glove,5)
    line('M-20 36 H19',ink,5)
    p('M-25 -7 L-17 -21 17 -19 26 2 17 26 -15 26 -25 12Z',leather,5)
    p('M-21 3 L-8 15 15 10 19 20 -13 23Z',glove)
    for (let i=0;i<4;i++) {
      const straight=raised&&(i===3||salute&&i===2||horns&&i===0)
      const y=i===0?-5:i===2?-13:-10
      const angle=straight ? horns?(i===0?-.22:.09):salute&&i===2?-.03:0 : (i-2)*.09
      layer(-18+i*12,y,angle,()=>{
        if (straight) {
          p('M-7 7 L-8 -44 -6 -52 Q1 -60 7 -52 L8 -42 7 6Z',glove,4)
          p('M-6 -45 L-3 -49 -2 -4 -6 0Z',leather)
          line('M-5 -21 L5 -22 M-5 -37 L4 -37',ink,3)
          line('M1 -50 L3 -48 3 -43',ice,3)
        } else {
          if (spikes) p('M-8 -8 L0 -25 7 -8Z',steel,3)
          p('M-7 -6 L-4 -12 4 -12 8 -6 7 7 1 12 -7 8Z',glove,3.5)
          p('M-5 2 L6 -1 5 6 0 9 -5 6Z',leather)
          line('M-3 -6 L2 -7',ice,3)
        }
      })
    }
    if(grip) {
      p('M19 -1 Q29 -15 35 -6 L34 5 22 19 11 14Z',glove,4)
      line('M25 -1 L30 -5',ice,3)
      p('M-15 11 L-4 17 9 9 4 20 -8 21Z',ink)
    } else {
      p('M20 21 Q33 13 26 0 L5 -8 Q-9 -10 -7 2 L9 10 7 15Z',glove,4)
      line('M0 -3 L10 0',ice,3)
      line('M12 1 L8 8',ink,3)
    }
  }

  function hands() {
    const steering=(boost?.06:.105)*rev+(hit?.18*sway:0)-turn*.36
    layer(112,251,steering,()=>{
      c.translate(-112,-251)
      wheel()
      layer(179,193,.35,()=>hand(true),-1)
      if(!gesture&&pose!=='shush') layer(45,193,-.35,()=>hand(true))
    })
    switch (pose) {
      case 'salute':
        layer(26,121+14*accent,.34+.19*accent,()=>hand(false))
        break
      case 'rock-on':
        layer(38+3*sway,141+7*sin(beat*1.52),-.005+.085*rev,()=>hand(false))
        break
      case 'fist-pump':
        layer(37+6*rev,136-44*accent,.21-.38*accent,()=>hand(false),1.15,1.15)
        break
      case 'point':
        layer(31+7*accent,137-14*accent,-.32+.32*accent+.09*sway,()=>hand(false))
        break
      case 'shush':
        layer(94+2*rev,186+9*accent+bob,-.05+.09*sway,()=>hand(false))
        break
    }
  }

  c.save()
  c.setTransform(canvas.width/224,0,0,canvas.height/224,0,0)
  c.lineJoin='round'; c.lineCap='round'
  scene()
  layer(0,bob*.52,0,shoulders)
  const tilt=hit?-.15+.08*rev:pose==='shush'?.065:gesture?.072:-.055
  layer(112+(gesture?10:0)+2.2*rev-5*turn,96+bob,tilt+.035*sway+.105*turn,()=>{
    c.translate(-112,-96)
    helmet()
  })
  hands()
  spark(194,155,1+.42*sway,mint)
  c.restore()
}
