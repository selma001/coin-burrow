// Coin Burrow pixel art. No dependencies. Every sprite is code, so it stays crisp at any whole-number scale.
const PAL={k:'#43203a',w:'#ffffff',r:'#e2476a',y:'#ffc83d',b:'#3f97c4',g:'#5fae57',o:'#f08a3c',n:'#8f5235',p:'#ffb0c0',t:'#f3cf9b',s:'#b9aebb',c:'#a9dff0',v:'#8a5fb8'};

// id, label, bar colour, 12x12 sprite (rows split by |, letters from PAL)
export const CATS=[
['food','Groceries','#d43a55','......kk....|.....kgk....|..kkkkgkkk..|.krrrkkrrrk.|krwrrrrrrrrk|krwrrrrrrrrk|krrrrrrrrrrk|krrrrrrrrrrk|krrrrrrrrrrk|.krrrrrrrrk.|..krrkkrrk..|...kk..kk...'],
['out','Eating out','#d9772b','............|...kkkkkk...|.kkooooookk.|kootoootoook|koooootoootk|kggggggggggk|krrrrrrrrrrk|kyynnnnnnyyk|knnnnnnnnnnk|kooooooooook|.kkkkkkkkkk.|............'],
['go','Transport','#2f7fa8','............|.kkkkkkkkkk.|kbbbbbbbbbbk|kbccbccbccbk|kbccbccbccbk|kbbbbbbbbbbk|kwwwwwwwwwwk|kbbbbbbbbbyk|kbbbbbbbbbbk|kkssk..kssk.|.kssk..kssk.|..kk....kk..'],
['home','Rent & home','#8f5235','.....kk.....|....krrk.kk.|...krrrrkrk.|..krrrrrrrk.|.krrrrrrrrk.|krrrrrrrrrrk|kkttttttttkk|.ktcckttttk.|.ktcckknnkk.|.kttttknnyk.|.kttttknnnk.|.kkkkkkkkkk.'],
['bills','Power & water','#b98500','......kkkk..|.....kyyk...|....kyyk....|...kyyk.....|..kyyykkkk..|.kyyyyyyyk..|..kkkkyyk...|....kyyk....|....kyk.....|...kyk......|...kk.......|............'],
['phone','Phone & internet','#7a50a8','..kkkkkkkk..|..kvvvvvvk..|..kvccccvk..|..kvcwccvk..|..kvwcccvk..|..kvccccvk..|..kvccccvk..|..kvccccvk..|..kvvvvvvk..|..kvvwwvvk..|..kvvvvvvk..|..kkkkkkkk..'],
['care','Health & beauty','#d8628a','............|..kk....kk..|.kppk..kppk.|kpwppkkppppk|kpwppppppppk|kppppppppppk|.kppppppppk.|..kppppppk..|...kppppk...|....kppk....|.....kk.....|............'],
['wear','Clothes','#38828f','............|..kkk..kkk..|.kcckkkkcck.|kcccccccccck|kcccccccccck|kkkcccccckkk|..kcccccck..|..kcwwwwck..|..kcccccck..|..kcccccck..|..kkkkkkkk..|............'],
['fun','Fun','#5f58b5','............|............|..kkk..kkk..|.kvvvkkvvvk.|kvvkvvvvrvvk|kvkkkvvrvrvk|kvvkvvvvrvvk|kvvvvvvvvvvk|kvvvkkkkvvvk|kvvk....kvvk|.kk......kk.|............'],
['gift','Gifts & family','#c4582f','..kk....kk..|.kyyk..kyyk.|..kyykkyyk..|kkkkkyykkkkk|koooooyooook|koooooyooook|kkkkkkkkkkkk|.kooooyoook.|.kooooyoook.|.kooooyoook.|.kooooyoook.|.kkkkkkkkkk.'],
['other','Other','#6f4a62','............|....kkkk....|....knnk....|...kttttk...|..kttttttk..|.kttttyyttk.|kttttyttyttk|kttttyttyttk|kttttyyytttk|.kttttttttk.|..kkkkkkkk..|............']
].map(([id,name,col,g])=>({id,name,col,g:g.split('|')}));
export const COIN={id:'in',name:'Received',g:'............|...kkkkkk...|..kyyyyyyk..|.kywyyyyyyk.|kywyykkyyyok|kywyyykyyyok|kyyyyykyyyok|kyyyyykyyyok|.kyyykkkyok.|..kyyooook..|...kkkkkk...|............'.split('|')};

/** Paint a 12x12 sprite at x,y on a 2D context. */
export const paint=(x,g,ox,oy)=>g.forEach((r,j)=>[...r].forEach((c,i)=>{if(PAL[c]){x.fillStyle=PAL[c];x.fillRect(ox+i,oy+j,1,1)}}));
/** Room colours for each theme. */
export const ROOMS={
  pink:{page:'#f9adbd',wall:'#6b2f55',brick:'#743660',brickDark:'#612a4d',jar:'#9b6a95',jarDark:'#855680',lid:'#e2476a',lidLight:'#ff8aa3'},
  blue:{page:'#a3d3f2',wall:'#28456f',brick:'#30507d',brickDark:'#213b61',jar:'#6d8fb8',jarDark:'#597aa3',lid:'#2f7fa8',lidLight:'#7cc3e6'}
};
let X=null,C=ROOMS.pink;
const R=(c,x,y,w,h,g=X)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
const E=(c,cx,cy,rx,ry,g=X)=>{for(let y=-Math.floor(ry);y<=ry;y++){const w=Math.round(rx*Math.sqrt(Math.max(0,1-(y*y)/(ry*ry+.6))));R(c,cx-w,cy+y,w*2+1,1,g)}};
const sp=document.createElement('canvas');sp.width=64;sp.height=56;const S=sp.getContext('2d',{willReadFrequently:true});
const outline=()=>{const d=S.getImageData(0,0,64,56),a=(x,y)=>x>=0&&y>=0&&x<64&&y<56&&d.data[(y*64+x)*4+3]>0,o=[];
  for(let y=0;y<56;y++)for(let x=0;x<64;x++)if(!a(x,y)&&(a(x-1,y)||a(x+1,y)||a(x,y-1)||a(x,y+1)))o.push([x,y]);o.forEach(([x,y])=>R('#2e1328',x,y,1,1,S))};
function hamster(g,ox,oy,f,sad,t){ // sprite is 64x56 with its feet at y=52
  S.clearRect(0,0,64,56);
  const b=t%8<4?0:1,ch=Math.round(f*5),fur='#f0a45c',sh='#d9833f',lt='#fff1df';
  E(fur,17,14+b,5,5,S);E(fur,47,14+b,5,5,S);E('#ff9fb0',17,14+b,2.6,3,S);E('#ff9fb0',47,14+b,2.6,3,S);
  E(sh,32,38,19,14,S);E(fur,31,37,18,13.5,S);E(lt,32,41,12,11,S);        // body
  E(fur,32,23+b,18,12.5,S);E('#ffc583',26,15+b,7,3,S);                   // head
  E(lt,32,28+b,11,7,S);E(lt,32,17+b,2,6,S);
  E(lt,18-ch*.4,29+b,6+ch*.8,5+ch*.6,S);E(lt,46+ch*.4,29+b,6+ch*.8,5+ch*.6,S); // cheeks fill with money
  E('#ff9fb0',16-ch*.5,30+b,2.4,1.5,S);E('#ff9fb0',48+ch*.5,30+b,2.4,1.5,S);
  E('#ff9fb0',23,52,5,2,S);E('#ff9fb0',41,52,5,2,S);                      // feet
  outline();
  const k='#2e1328',blink=t%22===0;
  for(const x of[23,39]){if(blink)R(k,x-1,24+b,4,1,S);else{R(k,x-1,21+b,4,5,S);R('#fff',x,22+b,1,2,S)}if(sad)R(k,x===23?x-2:x+1,18+b,4,1,S)}
  R('#d6456a',31,26+b,3,2,S);
  if(sad){R(k,30,31+b,5,1,S);R(k,29,32+b,1,1,S);R(k,35,32+b,1,1,S);R('#7cc9ea',44,26+b+t%6,2,3,S)}
  else{R(k,32,28+b,1,2,S);R(k,29,30+b,3,1,S);R(k,33,30+b,3,1,S);R(k,28,29+b,1,1,S);R(k,36,29+b,1,1,S)}
  if(!sad&&f>0){E(k,32,42+b,6,6,S);E('#ffc83d',32,42+b,5,5,S);E('#ffe48a',31,41+b,3,3,S);R('#c98a16',32,40+b,1,5,S)}
  E(k,24,42+b,3,2.6,S);E(fur,24,42+b,2,1.6,S);E(k,40,42+b,3,2.6,S);E(fur,40,42+b,2,1.6,S);
  g.drawImage(sp,ox,oy);
}
function jar(x,y,f){ // 40 wide, 46 tall, base at y
  const k='#2e1328',t=y-46;
  R(k,x+2,t+8,36,38);R(k,x,t+12,40,31);R(C.jar,x+2,t+10,36,34);R(C.jarDark,x+30,t+10,8,34);
  const n=Math.round(f*50);
  for(let i=0;i<n;i++){const r=Math.floor(i/5),cx=x+3+(i%5)*7-(r%2?1:0),cy=y-6-r*3;R('#a8660c',cx,cy+1,7,3);R('#ffc83d',cx,cy,7,3);R('#fff0ad',cx+1,cy,3,1);R('#d99a1c',cx+6,cy,1,3)}
  R(k,x+4,t+1,32,8);R(C.lid,x+5,t+2,30,6);R(C.lidLight,x+5,t+2,30,2);
  R('#ffffff',x+5,t+14,2,20);R('#ffffff',x+5,t+37,2,3);
}

/**
 * Draws the burrow. Call on resize, on data change, and about 6 times a second for the idle animation.
 * canvas must fill its parent and have CSS image-rendering: pixelated.
 * state: {frac: 0..1 share of money left, hasSalary, left: number (negative = overspent),
 *         theme: 'pink' or 'blue', items: category ids spent on this month, tick: frame counter, still: true for reduced motion}
 */
export function drawScene(cv,{frac=0,hasSalary=false,left=0,items=[],tick=0,still=false,theme='pink'}={}){
  C=ROOMS[theme];X=cv.getContext('2d');const mood={frac,has:hasSalary,left,items:CATS.filter(c=>items.includes(c.id))};
  const box=cv.getBoundingClientRect(),s=box.width<900?3:4;if(!box.width)return;
  const w=Math.ceil(box.width/s),h=Math.ceil(box.height/s);if(w!==cv.width||h!==cv.height){cv.width=w;cv.height=h}const W=w,H=h;
  X.imageSmoothingEnabled=false;
  const fl=H-13,phone=box.width<=600;
  R(C.wall,0,0,W,H);
  for(let y=6,r=0;y<fl;y+=15,r++)for(let x=r%2?-8:4;x<W;x+=34){R(C.brick,x,y,9,2);R(C.brickDark,x+14,y+7,6,2)}
  R('#2e1328',0,fl-1,W,1);R('#c9714d',0,fl,W,H);R('#e08d62',0,fl,W,2);for(let x=10;x<W;x+=38){R('#a5563a',x,fl+2,1,H);R('#a5563a',x+17,fl+7,8,1)}
  const hx=phone?Math.round(W*.5-58):Math.round(W*.52),jx=hx+(phone?68:66),sad=mood.has&&mood.left<0;
  if(!phone&&W>jx+82){ // round window, sky follows the clock
    const cx=Math.min(W-28,jx+66),cy=fl-28,hr=new Date().getHours(),n=hr<6||hr>=20,d=!n&&(hr<8||hr>=18);
    E('#2e1328',cx,cy,18,18);E('#b9643f',cx,cy,17,17);E('#2e1328',cx,cy,14,14);E(n?'#2b3f7a':d?'#ff9f7a':'#8fd6ee',cx,cy,13,13);
    if(n){E('#fff0ad',cx+4,cy-4,4,4);E('#2b3f7a',cx+6,cy-5,4,4);R('#fff',cx-6,cy-3,1,1);R('#fff',cx-3,cy+3,1,1);R('#fff',cx-8,cy+3,1,1)}
    else{E(d?'#ffe48a':'#ffc83d',cx+4,cy-4,4,4);const q=still?0:Math.floor(tick/6)%6;R('#fff',cx-9+q,cy+3,8,2);R('#fff',cx-7+q,cy+1,4,2)}
    R('#b9643f',cx-1,cy-13,2,27);R('#b9643f',cx-13,cy-1,27,2);
  }
  if(!phone){ // what was bought sits on the shelf
    const x0=hx+4,sw=Math.min(W-x0-6,150),sy=fl-(H<92?50:62)-(H<92?6:0);R('#2e1328',x0-1,sy,sw+2,5);R('#e08d62',x0,sy+1,sw,2);R('#a5563a',x0,sy+3,sw,1);
    mood.items.slice(0,Math.floor((sw-2)/14)).forEach((c,i)=>paint(X,c.g,x0+2+i*14,sy-12));
  }
  R('#a5563a',hx+8,fl+3,50,3);R('#a5563a',jx-1,fl+3,44,3);
  jar(jx,fl+4,mood.frac);
  hamster(X,hx,fl-49,mood.frac,sad,still?1:tick);
}

/** App icon: the hamster on pink (or another colour), as a square canvas. */
export function drawIcon(size=256,back=ROOMS.pink.page){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.fillStyle=back;g.fillRect(0,0,size,size);const k=document.createElement('canvas');k.width=64;k.height=56;hamster(k.getContext('2d'),0,0,.8,false,1);g.drawImage(k,0,size/16,size,size*56/64);return c}
