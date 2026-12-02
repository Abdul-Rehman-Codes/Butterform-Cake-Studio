/* A small 3D model in cake-sized units. The same faces feed WebGL and Canvas. */
(function (root) {
  const {details}=root.ButterCatalog;
  const PI=Math.PI, TAU=2*PI, sin=Math.sin, cos=Math.cos;
  const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
  const light=norm([-.52,.88,.44]);
  function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
  function mix(a,b,t){const x=rgb(a),y=rgb(b);return "#"+x.map((v,i)=>Math.round(v*(1-t)+y[i]*t).toString(16).padStart(2,"0")).join("")}
  function model(d) {
    const faces=[], vertices=[];
    const soft=d.shape==="Soft square";
    const c=details("icing",d.icing)[2], cream=mix(c,"#fff5de",.46);
    const H=.81+(d.size==="2 lb"?.11:d.size==="3 lb"?.19:0);
    function edge(t,r,rounded=soft){let x=cos(t),z=sin(t);if(rounded){const k=Math.pow(Math.pow(Math.abs(x),4)+Math.pow(Math.abs(z),4),-.25);x*=k*.93;z*=k*.93}return [x*r,z*r]}
    function face(points,n,hue,lift=0,cover=0,gloss=0){
      const normal=norm(n), dot=Math.max(0,normal.reduce((s,x,i)=>s+x*light[i],0));
      const lum=.73+.28*dot, shine=gloss*Math.pow(dot,10);
      const color=rgb(hue).map(v=>Math.round(Math.min(255,v*lum+shine)));
      const center=points.reduce((a,p)=>a.map((x,i)=>x+p[i]/points.length),[0,0,0]);
      faces.push({points,center,lift,cover,fill:"rgb("+color.join(",")+")"});
      for(let k=1;k<points.length-1;k++)for(const p of [points[0],points[k],points[k+1]])vertices.push(...p,...color.map(x=>x/255),lift,cover);
    }
    function cylinder(r0,r1,y0,y1,color,lift=0,cover=0,rounded=soft){
      const N=48;
      for(let i=0;i<N;i++){
        const t=i*TAU/N,u=(i+1)*TAU/N;
        const [a,b]=edge(t,r0,rounded),[e,g]=edge(u,r0,rounded),[h,j]=edge(t,r1,rounded),[k,l]=edge(u,r1,rounded);
        face([[a,y0,b],[e,y0,g],[k,y1,l],[h,y1,j]],[g-b,(r0-r1)*(Math.hypot(e-a,g-b)/(y1-y0||1)),a-e],color,lift,cover);
        face([[0,y1,0],[h,y1,j],[k,y1,l]],[0,1,0],color,lift,cover);
      }
    }
    function ball(x,y,z,rx,ry,rz,color,lift=0,gloss=4,segments=10,rings=6,turn=0){
      function point(t,p){let a=rx*cos(p)*cos(t),b=rz*cos(p)*sin(t);return [x+a*cos(turn)-b*sin(turn),y+ry*sin(p),z+a*sin(turn)+b*cos(turn)]}
      for(let row=0;row<rings;row++)for(let i=0;i<segments;i++){
        const a=i*TAU/segments,b=(i+1)*TAU/segments,p=-PI/2+row*PI/rings,q=p+PI/rings;
        const normal=[cos((p+q)/2)*cos((a+b)/2+turn),sin((p+q)/2),cos((p+q)/2)*sin((a+b)/2+turn)];
        face([point(a,p),point(b,p),point(b,q),point(a,q)],normal,color,lift,0,gloss);
      }
    }
    function tube(a,b,r,color,lift=0){
      const dir=norm(b.map((x,i)=>x-a[i])),ref=Math.abs(dir[1])>.9?[1,0,0]:[0,1,0];
      const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      const x=norm(cross(dir,ref)),z=cross(dir,x);
      function side(t){return x.map((v,k)=>v*cos(t)+z[k]*sin(t))}
      for(let i=0;i<6;i++){const n=side(i*TAU/6),m=side((i+1)*TAU/6),at=(p,v)=>p.map((u,k)=>u+r*v[k]);face([at(a,n),at(a,m),at(b,m),at(b,n)],n,color,lift)}
    }
    cylinder(1.11,1.13,-.12,-.085,"#bb895e",0,0,false);
    cylinder(1.13,1.11,-.085,-.05,"#fcdfb1",0,0,false);
    cylinder(.958,.963,-.045,H*.43,details("sponge",d.sponge)[2],0);
    cylinder(.956,.956,H*.43,H*.55,details("filling",d.filling)[2],.36);
    cylinder(.958,.953,H*.55,H-.085,details("sponge",d.sponge)[2],.72);
    cylinder(.99,1.0,-.035,.025,c,0,1);
    cylinder(1,1,.025,H-.035,c,0,1);
    cylinder(1,.982,H-.035,H+.008,c,1);
    cylinder(.982,.94,H+.008,H+.023,mix(c,"#fff8e6",.10),1);
    if(d.piping!=="Smooth"){
      const shells=d.piping==="Shells", count=shells?30:36;
      for(const level of [0,1])for(let k=0;k<count;k++){
        const t=k*TAU/count,[x,z]=edge(t,level?.931:.982);
        ball(x,level?H+.037:.034,z,shells?.118:.069,shells?.073:.065,.069,cream,level,3,8,4,t+PI/2-.14);
      }
      if(shells)for(let k=0;k<12;k++){
        let previous;
        for(let j=0;j<=6;j++){
          const t=(k+j/6)*TAU/12,[x,z]=edge(t,1.005),pt=[x,H*.79-.098*sin(PI*j/6),z];
          if(previous)tube(previous,pt,.011,cream,0);previous=pt;
        }
      }
    }
    if(d.topping==="Sprinkles"){
      for(let k=0;k<46;k++){const t=k*2.39996,r=.23+.58*((k*17%47)/47),x=r*cos(t),z=r*sin(t);
        tube([x,H+.033,z],[x+.055*cos(k),H+.04,z+.055*sin(k)],.013,["#fff1ad","#b34260","#e59a62","#83acaa","#b690be"][k%5],1)}
    } else if(d.topping!=="Bare"){
      for(let k=0;k<(d.topping==="Daisies"?7:6);k++){
        const t=k*TAU/(d.topping==="Daisies"?7:6)+.19,[x,z]=edge(t,.736),y=H+.038;
        if(d.topping==="Cherries"){
          ball(x,y+.112,z,.116,.116,.112,k%2?"#b82141":"#c3314d",1,62,14,8);
          let old=[x,y+.203,z];for(let j=1;j<=6;j++){const u=j/6,pt=[x+.13*u*u*cos(t+.7),y+.20+.25*u-.045*u*u,z+.15*u*u*sin(t+.7)];tube(old,pt,.009,"#633d37",1);old=pt}
        } else if(d.topping==="Daisies"){
          for(let j=0;j<7;j++){const a=j*TAU/7+t;ball(x+.081*cos(a),y+.028,z+.081*sin(a),.074,.029,.041,"#fff3d6",1,3,7,4,a)}
          ball(x,y+.048,z,.05,.037,.05,"#eab34d",1,7,8,4);
        } else if(d.topping==="Candles"){
          const top=[x,y+.29,z];tube([x,y,z],top,.031,k%2?"#edc3bb":"#e9b872",1);tube(top,[x,y+.332,z],.006,"#593d32",1);
          ball(x,y+.358,z,.031,.064,.031,"#ffb457",1,18,8,5);
        }
      }
    }
    return {faces,buffer:new Float32Array(vertices),height:H};
  }
  let engine;
  function gpu(){
    if(engine!==undefined)return engine;
    engine=null;
    try{
      const surface=document.createElement("canvas"),gl=surface.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false});
      if(!gl)return null;
      function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error("shader");return sh}
      const program=gl.createProgram();
      gl.attachShader(program,shader(gl.VERTEX_SHADER,"attribute vec3 pos,col; attribute vec2 layer; uniform vec4 view; uniform vec4 scene; varying vec3 color; varying float hide; void main(){float x=pos.x*view.x+pos.z*view.y;float z=-pos.x*view.y+pos.z*view.x;float y=pos.y+layer.x*scene.z-scene.w;gl_Position=vec4(x*scene.x,(y*view.z-z*view.w)*scene.y,-(z*view.z+y*view.w)*0.25,1.0);color=col;hide=layer.y;}"));
      gl.attachShader(program,shader(gl.FRAGMENT_SHADER,"precision mediump float; uniform float open; varying vec3 color; varying float hide; void main(){if(hide>.5&&open>.035)discard;gl_FragColor=vec4(color,1.0);}"));
      gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
      const buffer=gl.createBuffer(),attributes=["pos","col","layer"].map(n=>gl.getAttribLocation(program,n));
      const [view,scene,open]=["view","scene","open"].map(n=>gl.getUniformLocation(program,n));
      gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      [3,3,2].forEach((size,i)=>{gl.enableVertexAttribArray(attributes[i]);gl.vertexAttribPointer(attributes[i],size,gl.FLOAT,false,32,[0,12,24][i])});
      surface.addEventListener("webglcontextlost",()=>{engine=null});
      let last=null;
      engine={paint(ctx,data,w,h,angle,elev,scale,spread,center){
        if(gl.isContextLost())return false;
        if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
        gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        if(last!==data){gl.bufferData(gl.ARRAY_BUFFER,data.buffer,gl.STATIC_DRAW);last=data}
        gl.uniform4f(view,cos(angle),sin(angle),cos(elev),sin(elev));gl.uniform4f(scene,2*scale/w,2*scale/h,spread,center);gl.uniform1f(open,spread);
        gl.drawArrays(gl.TRIANGLES,0,data.buffer.length/8);ctx.drawImage(surface,0,0);return true;
      }};
    }catch(_){engine=null}return engine;
  }
  const active=new Set();let timer=0,last=0;
  function clock(now){timer=0;if(document.hidden)return;if(now-last>=40){last=now;for(const v of active)if(v.visible&&v.canvas.isConnected)v.tick(now)}
    if([...active].some(v=>v.visible&&v.animate&&!v.reduced))timer=requestAnimationFrame(clock)}
  function wake(){if(!timer&&!document.hidden)timer=requestAnimationFrame(clock)}
  if(typeof document!=="undefined")document.addEventListener("visibilitychange",wake);
  class CakeView{
    constructor(canvas,design,animated=false){
      this.canvas=canvas;this.ctx=canvas.getContext("2d");this.animate=animated;this.turn=-.22;this.elev=.39;this.mode="studio";this.spread=0;this.tilt=.39;this.visible=true;
      this.reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;this.set(design);active.add(this);
      this.resize=new ResizeObserver(()=>{this.draw(performance.now());wake()});this.resize.observe(canvas);
      this.observe=new IntersectionObserver(entries=>{this.visible=entries[0].isIntersecting;if(this.visible){this.draw(performance.now());wake()}});this.observe.observe(canvas);wake();
    }
    set(design){this.design={...design};this.data=model(design);this.draw(performance.now());wake()}
    label(message){this.design.message=message;this.draw(performance.now())}
    camera(mode){this.mode=mode;this.tilt=mode==="top"?1.43:mode==="layers"?.32:.39;if(this.reduced){this.elev=this.tilt;this.spread=mode==="layers"?.57:0}this.draw(performance.now());wake()}
    rotate(delta){this.turn+=delta;this.draw(performance.now())}
    tick(now){if(!this.animate)return;this.elev+=(this.tilt-this.elev)*.17;this.spread+=((this.mode==="layers"?.57:0)-this.spread)*.17;this.draw(now)}
    draw(now){
      const canvas=this.canvas,ctx=this.ctx,data=this.data;if(!ctx||!data)return;
      const w=Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,1.65)),h=Math.round(canvas.clientHeight*Math.min(devicePixelRatio||1,1.65));
      if(w<4||h<4)return;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      const wave=this.animate&&!this.reduced&&!this.dragging?sin(now*.00085):0,angle=this.turn+.045*wave,elev=this.elev,spread=this.spread;
      const scale=Math.min(w*.346,h*(.395-.06*spread)),center=data.height*.48+.13+spread*.52+wave*.023;
      const ca=cos(angle),sa=sin(angle),ce=cos(elev),se=sin(elev);
      function project(x,y,z){const q=-x*sa+z*ca;return [w/2+scale*(x*ca+z*sa),h/2-scale*((y-center)*ce-q*se),q*ce+(y-center)*se]}
      ctx.clearRect(0,0,w,h);
      const ground=project(0,-.21,0),sx=scale*1.15,sy=Math.max(scale*.095,scale*.22*se);
      ctx.save();ctx.translate(w/2,ground[1]+sy*.42);ctx.scale(sx,sy);const grad=ctx.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,"rgba(85,39,49,.25)");grad.addColorStop(.52,"rgba(103,56,58,.12)");grad.addColorStop(1,"rgba(103,56,58,0)");ctx.fillStyle=grad;ctx.beginPath();ctx.arc(0,0,1,0,TAU);ctx.fill();ctx.restore();
      const renderer=gpu();
      if(!renderer||!renderer.paint(ctx,data,w,h,angle,elev,scale,spread,center)){
        const faces=data.faces.filter(f=>!f.cover||spread<.035).map(f=>[project(f.center[0],f.center[1]+spread*f.lift,f.center[2])[2],f]).sort((a,b)=>a[0]-b[0]);
        for(const [,f] of faces){ctx.beginPath();f.points.forEach((p,i)=>{const q=project(p[0],p[1]+spread*f.lift,p[2]);if(i)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1])});ctx.closePath();ctx.fillStyle=f.fill;ctx.fill()}
      }
      if(this.design.message){
        const y=data.height+.035+spread,o=project(0,y,0),a=project(1,y,0),b=project(0,y,1);
        ctx.save();ctx.transform(a[0]-o[0],a[1]-o[1],b[0]-o[0],b[1]-o[1],o[0],o[1]);
        /* Work in 100 units per cake radius so font metrics stay consistent. */
        ctx.scale(.01,.01);ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="italic 600 19px Georgia,serif";
        ctx.fillStyle=this.design.icing==="Cocoa"?"#fff0d2":"#842441";
        const s=this.design.message,words=s.split(" ");if(words.length>1&&s.length>14){
          let cut=1;while(cut<words.length-1&&words.slice(0,cut).join(" ").length<s.length/2-3)cut++;
          ctx.fillText(words.slice(0,cut).join(" "),0,-10,105);ctx.fillText(words.slice(cut).join(" "),0,11,105);
        }else ctx.fillText(s,0,0,108);ctx.restore();
      }
    }
  }
  root.ButterView={CakeView,model};
})(globalThis);
