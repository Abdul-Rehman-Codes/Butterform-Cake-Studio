(function(){
  const C=ButterCatalog, $=id=>document.getElementById(id);
  function el(tag,cls,txt){const node=document.createElement(tag);if(cls)node.className=cls;if(txt!==undefined)node.textContent=txt;return node}
  function dot(color){const node=el("span","dot");node.style.background=color;node.setAttribute("aria-hidden","true");return node}
  const preview=document.documentElement.dataset.preview==="yes"||location.protocol==="file:";
  let design={...C.base},step="base",feature=0;
  try{design=C.cleanDesign(JSON.parse(localStorage.getItem("butterform.design")))||design}catch{}
  const live=new ButterView.CakeView($("liveCake"),design,true);
  const hero=new ButterView.CakeView($("heroCake"),C.cakes[0].design,true);
  const washes=["#edbdca","#cdb0a1","#bccfba"];
  function setHero(index){feature=(index+C.cakes.length)%C.cakes.length;const c=C.cakes[feature];hero.set(c.design);$("feature").style.setProperty("--wash",washes[feature]);$("heroTitle").textContent=c.name;$("heroCake").setAttribute("aria-label",c.name+". "+c.note)}
  $("prevHero").onclick=()=>setHero(feature-1);$("nextHero").onclick=()=>setHero(feature+1);
  function persist(){try{localStorage.setItem("butterform.design",JSON.stringify(design))}catch{}}
  function renderTotal(){const price=C.money(C.price(design));$("total").textContent=price;$("ingredients").replaceChildren(...["sponge","filling"].map(k=>{const s=el("span");s.append(dot(C.details(k,design[k])[2]),design[k]);return s}));$("liveCake").setAttribute("aria-label",design.shape+" "+design.size+" cake, "+design.icing+" buttercream and "+design.topping+". Drag or use arrow keys to rotate.");if(!preview)document.dispatchEvent(new Event("designchange"))}
  function camera(name){live.camera(name);document.querySelectorAll("[data-camera]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.camera===name))}
  function renderChoices(){
    document.querySelectorAll("[data-step]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.step===step));
    const parent=$("choices");parent.replaceChildren();
    if(step==="letter"){
      const lab=el("label","letter-label","Message on top"),input=el("input");input.id="inscription";input.maxLength=32;input.value=design.message;input.placeholder="Happy Birthday, Azka!";lab.append(input);
      const counter=el("p","subtle",Array.from(input.value).length+" / 32");
      input.addEventListener("input",()=>{design.message=input.value;live.label(design.message);counter.textContent=Array.from(input.value).length+" / 32";persist();renderTotal()});
      parent.append(lab,counter);return;
    }
    const keys=step==="base"?["shape","size","sponge","filling"]:["icing","piping","topping"];
    keys.forEach(key=>{
      const field=el("fieldset","choices");field.append(el("legend","",C.titles[key]));
      for(const [label,extra,color] of C.options[key]){
        const b=el("button","choice");b.type="button";if(color)b.append(dot(color));b.append(label);b.setAttribute("aria-pressed",design[key]===label);
        b.title=key==="size"?C.money(extra):extra?"Adds "+C.money(extra):"Included";
        b.onclick=()=>{design[key]=label;for(const sibling of field.querySelectorAll("button"))sibling.setAttribute("aria-pressed",sibling===b);live.set(design);if(key==="sponge"||key==="filling")camera("layers");persist();renderTotal()};field.append(b);
      }parent.append(field);
    });
  }
  document.querySelectorAll("[data-step]").forEach(b=>b.onclick=()=>{step=b.dataset.step;renderChoices();camera(step==="letter"?"top":"studio")});
  document.querySelectorAll("[data-camera]").forEach(b=>b.onclick=()=>camera(b.dataset.camera));
  function selectCake(c){design={...c.design};step="base";renderChoices();live.set(design);camera("studio");persist();renderTotal();location.hash="studio";$("studio").scrollIntoView()}
  C.cakes.forEach((c,i)=>{
    const card=el("article","product"),canvas=el("canvas","swatch-art");canvas.style.setProperty("--wash",washes[i]);canvas.setAttribute("role","img");canvas.setAttribute("aria-label",c.name+". "+c.note);
    const body=el("div","product-info"),bottom=el("div","product-bottom"),b=el("button","linkbtn","Customize");b.type="button";b.setAttribute("aria-label","Customize "+c.name);b.onclick=()=>selectCake(c);
    bottom.append(el("span","",C.money(C.price(c.design))),b);body.append(el("h3","",c.name),el("p","",c.note),bottom);card.append(canvas,body);$("presets").append(card);new ButterView.CakeView(canvas,c.design);
  });
  const surface=$("liveCake");let lastX=null;
  surface.onpointerdown=e=>{if(e.pointerType==="mouse"&&e.button!==0)return;lastX=e.clientX;live.dragging=true;surface.setPointerCapture(e.pointerId)};
  surface.onpointermove=e=>{if(lastX!==null){live.rotate((e.clientX-lastX)*.014);lastX=e.clientX}};
  surface.onlostpointercapture=surface.onpointercancel=surface.onpointerup=()=>{lastX=null;live.dragging=false};
  surface.onkeydown=e=>{if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();live.rotate(e.key==="ArrowLeft"?-.18:.18)}};
  $("left").onclick=()=>live.rotate(-.35);$("right").onclick=()=>live.rotate(.35);
  function recipe(obj){const dl=el("dl","recipe");for(const [key,title] of Object.entries(C.titles)){dl.append(el("dt","",title),el("dd","",obj[key]))}if(obj.message)dl.append(el("dt","","Lettering"),el("dd","",obj.message));return dl}
  if(preview){document.querySelectorAll(".online").forEach(n=>n.hidden=true);$("reserve").textContent="Review design";$("reserve").onclick=()=>{$("designNotice").replaceChildren(recipe(design),el("span","subtle","Pickup ordering opens when you start the full project."))}}
  window.ButterApp={C,$,el,recipe,preview,current:()=>({...design})};
  renderChoices();renderTotal();
})();
