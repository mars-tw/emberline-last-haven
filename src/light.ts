/** 光影層：遊戲畫面（原色）和發光層（火、燈、眼睛）各是一張 2D 畫布，這裡用 WebGL2 把環境光、燈、車燈、霧、雨、灰燼和調色合成到最上面那張。
 * 開不起來或跑不動的手機退回 2D：發光層直接疊加，時段用一層顏色壓。遊戲規則完全不經過這裡。 */
export type RGB=[number,number,number];
/** x、y 是畫面比例（0–1），r 是照得到的範圍，以畫面高度為 1。 */
export type Lamp={x:number;y:number;r:number;color:RGB;power:number;background?:boolean};
export type Beam={x:number;y:number;angle:number;half:number;length:number;color:RGB;power:number};
export type Mood={ambient:RGB;lift:RGB;gain:RGB;sat:number;vignette:number;fog:number;fogColor:RGB;fogTop:number;rain:number;ash:number;ember:number;relief:number;wind:number};
export type Frame={mood:Mood;lamps:Lamp[];beams:Beam[];time:number;flash:RGB;alarm:number};
const MAX_LAMPS=10,MAX_BEAMS=3;
/** 保留互動燈和火光的位置，再補上有照進畫面的背景燈。 */
export function visibleLamps(all:Lamp[],aspect:number){
 const visible=all.filter(l=>l.power>0&&l.x*aspect>-l.r&&(l.x-1)*aspect<l.r&&l.y>-l.r&&l.y<1+l.r);
 if(visible.length<=MAX_LAMPS)return visible;
 return visible.filter(l=>!l.background).concat(visible.filter(l=>l.background)).slice(0,MAX_LAMPS);
}
const VERTEX=`#version 300 es
layout(location=0) in vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
const FRAGMENT=(full:boolean)=>`#version 300 es
precision highp float;precision mediump sampler2D;in vec2 v;out vec4 o;
uniform sampler2D uWorld,uGlow,uAir;uniform vec4 uLamp[${MAX_LAMPS}];uniform vec3 uLampC[${MAX_LAMPS}];uniform int uLamps;
uniform vec4 uBeam[${MAX_BEAMS}];uniform vec4 uBeamD[${MAX_BEAMS}];uniform vec3 uBeamC[${MAX_BEAMS}];uniform int uBeams;
uniform vec3 uAmb,uLift,uGain,uFogC,uFlash;uniform float uSat,uVig,uFog,uFogTop,uRain,uAsh,uEmber,uRelief,uWind,uTime,uAsp,uAlarm;uniform vec2 uPx;
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){
 vec3 base=texture(uWorld,v).rgb;vec3 a=base*base;vec2 p=vec2(v.x*uAsp,v.y);vec3 L=uAmb;vec3 air=vec3(0.);
${full?` // 從畫面明暗推一點起伏，燈從哪邊來，哪邊就亮
 vec2 e=uPx*2.5;float hx=lum(textureLod(uWorld,v-vec2(e.x,0.),1.).rgb)-lum(textureLod(uWorld,v+vec2(e.x,0.),1.).rgb),hy=lum(textureLod(uWorld,v-vec2(0.,e.y),1.).rgb)-lum(textureLod(uWorld,v+vec2(0.,e.y),1.).rgb);
 vec3 n=normalize(vec3(hx*uRelief,hy*uRelief,1.));`:' vec3 n=vec3(0.,0.,1.);'}
 float f1=texture(uAir,p*.55+vec2(uTime*.013*uWind,uTime*.004)).r,f2=${full?'texture(uAir,p*1.15-vec2(uTime*.021*uWind,-uTime*.007)).r':'f1'},mist=f1*f2*1.5+f1*.25;
 for(int i=0;i<${MAX_LAMPS};i++){if(i>=uLamps)break;vec2 d=vec2(uLamp[i].x*uAsp,uLamp[i].y)-p;float r=uLamp[i].z,q=dot(d,d)/(r*r),w=clamp(1.-q,0.,1.);w=w*w/(1.+q*7.);vec3 l=normalize(vec3(d/r,.42));L+=uLampC[i]*uLamp[i].w*w*(.35+1.05*max(dot(n,l),0.));air+=uLampC[i]*uLamp[i].w*w*w*(.02+.10*mist);}
 for(int i=0;i<${MAX_BEAMS};i++){if(i>=uBeams)break;vec2 d=p-vec2(uBeam[i].x*uAsp,uBeam[i].y);vec2 dir=uBeamD[i].xy;float along=dot(d,dir),len=uBeamD[i].z,side=abs(dot(d,vec2(-dir.y,dir.x)));float edge=uBeamD[i].w*max(along,0.)+.012;float k=smoothstep(edge*1.25,edge*.35,side)*smoothstep(-.012,.03,along)*pow(clamp(1.-along/len,0.,1.),1.4);L+=uBeamC[i]*uBeam[i].w*k;air+=uBeamC[i]*uBeam[i].w*k*(.012+.10*mist);}
 vec3 c=a*L;
 float fog=clamp(uFog*mist*mix(1.,smoothstep(1.,.0,v.y),uFogTop),0.,.88);c=mix(c,uFogC*(.6+.7*f2),fog);c+=air;
 vec3 g=texture(uGlow,v).rgb;c+=g*g*1.15;
${full?' vec3 b=textureLod(uGlow,v,2.5).rgb*.30+textureLod(uGlow,v,4.).rgb*.34+textureLod(uGlow,v,5.2).rgb*.30;c+=b*b*1.6+b*.035;vec3 hot=max(textureLod(uWorld,v,3.).rgb-.62,0.);c+=hot*hot*1.4*uGain;':''}
 if(uRain>0.){float r1=texture(uAir,p*vec2(1.7,1.25)+vec2(.10,-1.)*uTime*2.3).g${full?',r2=texture(uAir,p*vec2(1.05,.8)+vec2(.08,-1.)*uTime*1.8+.37).g':',r2=0.'};c+=(uFogC*1.6+air*3.+.03)*(r1*.34+r2*.5)*uRain;}
 float s1=texture(uAir,p*1.25+vec2(uTime*.030*uWind,-uTime*.050)+vec2(sin(uTime*.7+p.y*5.)*.004,0.)).b,s2=${full?'texture(uAir,p*.74+vec2(uTime*.052*uWind,-uTime*.083)+.31).b':'0.'};
 c=mix(c,(uAmb*.55+L*.18+air*2.)*vec3(.80,.78,.76),clamp((s1*.65+s2)*uAsh,0.,.85));
 if(uEmber>0.){float m=texture(uAir,p*.92+vec2(uTime*.022*uWind+sin(uTime*.9+p.y*7.)*.006,uTime*.062)+.57).b;float tw=.55+.45*sin(uTime*7.+p.x*41.+p.y*23.);c+=vec3(1.,.36,.07)*m*m*2.6*tw*uEmber*smoothstep(-.1,.7,v.y);}
 vec2 q=(v-.5)*vec2(1.05,1.);float far=dot(q,q);
 c*=uGain;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=sqrt(clamp(c,0.,1.));float y=lum(c);c=mix(vec3(y),c,uSat);c+=uLift*(1.-y)*(1.-y);c*=1.-uVig*smoothstep(.10,.52,far);
 c+=vec3(.85,.16,.08)*uAlarm*smoothstep(.12,.5,far);c+=uFlash;
 o=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uTime)*43758.5)-.5)*.012,1.);
}`;

export class LightLayer{
 private gl:WebGL2RenderingContext|null=null;private uniforms=new Map<string,WebGLUniformLocation>();private textures:WebGLTexture[]=[];private airReady=false;private sizes=['',''];
 /** 2 全開、1 省電、0 退回 2D。 */
 level=2;private slow=0;private seen=0;private last=0;pinned=false;
 constructor(public canvas:HTMLCanvasElement,private world:HTMLCanvasElement,private glow:HTMLCanvasElement){
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.gl=null;this.show();});canvas.addEventListener('webglcontextrestored',()=>this.start());
  this.start();
 }
 /** WebGL 能用就把 2D 畫布藏在底下（仍收得到點擊）。 */
 private show(){const on=!!this.gl&&this.level>0&&this.airReady;this.canvas.hidden=!on;this.world.style.opacity=on?'0':'1';}
 get active(){return !this.canvas.hidden;}
 setLevel(level:number,pinned=false){this.pinned=pinned;if(level===this.level&&this.gl)return this.show();this.level=level;if(level>0)this.start();this.show();}
 private start(){
  if(this.level===0)return this.show();const gl=this.gl??this.canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});this.gl=gl;if(!gl||gl.isContextLost()){this.gl=null;return this.show();}
  const build=(type:number,code:string)=>{const s=gl.createShader(type)!;gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)??'');return s;};
  try{const program=gl.createProgram()!;gl.attachShader(program,build(gl.VERTEX_SHADER,VERTEX));gl.attachShader(program,build(gl.FRAGMENT_SHADER,FRAGMENT(this.level>1)));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)??'');gl.useProgram(program);
   this.uniforms.clear();for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(program,i)!.name;this.uniforms.set(n.replace('[0]',''),gl.getUniformLocation(program,n)!);}
  }catch(e){console.warn('光影層開不起來，改用簡單畫面',e);this.gl=null;return this.show();}
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  this.sizes=['',''];this.textures=[0,1,2].map(i=>{const t=gl.createTexture()!;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);const wrap=i===2?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,i<2&&this.level<2?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR);return t;});
  if(this.air)this.useAir(this.air);this.show();
 }
 private air:HTMLImageElement|null=null;
 useAir(im:HTMLImageElement){this.air=im;const gl=this.gl;if(gl){gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.textures[2]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);this.airReady=true;}this.show();}
 /** 跑不動就降一級。手機量的是實際畫出來的間隔，背景分頁回來那一格不算。 */
 private pace(now:number){const gap=now-this.last;this.last=now;if(this.pinned||gap>250||gap<=0)return;this.seen++;this.slow=this.slow*.97+gap*.03;if(this.seen>90&&this.slow>24){this.seen=0;this.slow=0;this.setLevel(this.level-1);}}
 private upload(i:number,from:HTMLCanvasElement){
  const gl=this.gl!,key=`${from.width}x${from.height}`;gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,this.textures[i]);
  if(this.sizes[i]===key)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,from);else{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,from);this.sizes[i]=key;}
  if(this.level>1)gl.generateMipmap(gl.TEXTURE_2D);
 }
 draw(f:Frame,now:number){
  if(!this.gl||this.level===0||!this.airReady){this.plain(f);return;}this.pace(now);if(!this.gl||this.level===0)return;const gl=this.gl,k=this.level>1?1:.7,w=Math.round(this.world.width*k),h=Math.round(this.world.height*k);if(!w||!h)return;
  if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}gl.viewport(0,0,w,h);this.upload(0,this.world);this.upload(1,this.glow);
  const u=(n:string)=>this.uniforms.get(n)??null,m=f.mood,one=(n:string,v:number)=>gl.uniform1f(u(n),v),three=(n:string,v:RGB)=>gl.uniform3f(u(n),v[0],v[1],v[2]);
  gl.uniform1i(u('uWorld'),0);gl.uniform1i(u('uGlow'),1);gl.uniform1i(u('uAir'),2);gl.uniform2f(u('uPx'),1/this.world.width,1/this.world.height);one('uAsp',w/h);one('uTime',f.time%600);
  three('uAmb',m.ambient);three('uLift',m.lift);three('uGain',m.gain);three('uFogC',m.fogColor);three('uFlash',f.flash);one('uSat',m.sat);one('uVig',m.vignette);one('uFog',m.fog);one('uFogTop',m.fogTop);one('uRain',m.rain);one('uAsh',m.ash);one('uEmber',m.ember);one('uRelief',m.relief);one('uWind',m.wind);one('uAlarm',f.alarm);
  const lamps=visibleLamps(f.lamps,w/h),beams=f.beams.slice(0,MAX_BEAMS);gl.uniform1i(u('uLamps'),lamps.length);gl.uniform1i(u('uBeams'),beams.length);
  if(lamps.length){gl.uniform4fv(u('uLamp'),lamps.flatMap(l=>[l.x,l.y,l.r,l.power]));gl.uniform3fv(u('uLampC'),lamps.flatMap(l=>l.color));}
  if(beams.length){gl.uniform4fv(u('uBeam'),beams.flatMap(b=>[b.x,b.y,0,b.power]));gl.uniform4fv(u('uBeamD'),beams.flatMap(b=>[Math.cos(b.angle),Math.sin(b.angle),b.length,Math.tan(b.half)]));gl.uniform3fv(u('uBeamC'),beams.flatMap(b=>b.color));}
  gl.drawArrays(gl.TRIANGLES,0,3);
 }
 /** 沒有 WebGL2 的手機：同一批燈和時段顏色，用混色疊在遊戲畫面上。 */
 private plain(f:Frame){
  const ctx=this.world.getContext('2d')!,w=this.world.width,h=this.world.height,m=f.mood,ch=(v:number)=>Math.round(255*Math.min(1,Math.sqrt(v)*1.1));ctx.save();ctx.setTransform(1,0,0,1,0,0);
  ctx.globalCompositeOperation='multiply';ctx.fillStyle=`rgb(${m.ambient.map(ch).join()})`;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='lighter';
  for(const l of visibleLamps(f.lamps,w/h)){const x=l.x*w,y=l.y*h,r=l.r*h*.8,g=ctx.createRadialGradient(x,y,1,x,y,r),c=l.color.map(v=>Math.round(255*Math.min(1,v)));g.addColorStop(0,`rgba(${c.join()},${Math.min(.34,l.power*.16)})`);g.addColorStop(1,`rgba(${c.join()},0)`);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
  ctx.drawImage(this.glow,0,0,w,h);if(f.alarm>0){const g=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.4,w/2,h/2,Math.max(w,h)*.7);g.addColorStop(0,'rgba(200,40,20,0)');g.addColorStop(1,`rgba(200,40,20,${f.alarm*.8})`);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
  ctx.restore();
 }
}
