(function(){
  const {C,$,el,recipe,current,preview}=ButterApp;if(preview)return;
  async function api(action,args={},method="GET"){
    const q=new URLSearchParams({action});if(method==="GET")for(const [k,v] of Object.entries(args))q.set(k,v);
    let res;try{res=await fetch("/api/studio?"+q,{method,credentials:"same-origin",headers:method==="POST"?{"Content-Type":"application/json"}:{},body:method==="POST"?JSON.stringify(args):undefined})}catch{throw Error("Could not reach the bakery. Check your connection and try again.")}
    const data=await res.json().catch(()=>({}));if(!res.ok){const e=Error(data.error||"Could not complete the request.");e.status=res.status;throw e}return data;
  }
  const msg=(id,text)=>$(id).textContent=text;
  function totals(){$("recipe").replaceChildren(recipe(current()));msg("checkoutPrice",C.money(C.price(current())))}
  document.addEventListener("designchange",totals);
  let busyCheck=0;
  async function availability(){
    const id=++busyCheck,day=$("day").value,slot=$("slot"),place=$("place");slot.replaceChildren();place.disabled=true;slot.disabled=true;
    if(!day)return;
    msg("orderNotice","Checking pickup windows…");
    try{
      const data=await api("slots",{day});if(id!==busyCheck)return;
      for(const time of C.slots){const busy=data.busy.includes(time),opt=el("option","",time+(busy?" · reserved":""));opt.value=time;opt.disabled=busy;slot.append(opt)}
      const free=[...slot.options].find(o=>!o.disabled);
      if(free){slot.value=free.value;slot.disabled=false;place.disabled=false;msg("orderNotice","")}else msg("orderNotice","All windows are reserved. Choose another date.");
    }catch(e){if(id===busyCheck)msg("orderNotice",e.message)}
  }
  function showPickup(){const bounds=C.dates();$("pickup").hidden=false;$("day").min=bounds.min;$("day").max=bounds.max;
    if(!$("day").value||$("day").value<bounds.min||$("day").value>bounds.max)$("day").value=bounds.min;totals();availability()}
  $("reserve").onclick=()=>{if(location.hash==="#pickup")showPickup();else location.hash="pickup";$("pickup").hidden=false;$("pickup").scrollIntoView()};
  $("day").onchange=availability;
  let previousPayload="",requestId="";
  $("orderForm").onsubmit=async e=>{
    e.preventDefault();const form=e.currentTarget,btn=$("place"),fields=Object.fromEntries(new FormData(form)),payload={...fields,design:current()};
    const key=JSON.stringify(payload);if(key!==previousPayload){previousPayload=key;requestId=crypto.randomUUID()}
    btn.disabled=true;msg("orderNotice","Reserving your cake…");
    try{
      const o=await api("order",{...payload,requestId},"POST");try{localStorage.setItem("butterform.code",o.code)}catch{}
      $("trackingCode").value=o.code;renderTracking(o);$("pickup").hidden=true;location.hash="track";$("track").scrollIntoView();form.reset();previousPayload="";requestId="";
    }catch(err){if(err.status===409)await availability();msg("orderNotice",err.message);btn.disabled=$("slot").disabled}
  };
  function renderTracking(o){
    const p=el("div");p.append(el("h3","",o.status),el("span","code",o.code),el("p","","Pickup on "+o.day+" · "+o.slot),el("p","",o.design.size+" · "+o.design.icing+" buttercream · "+C.money(o.price)));
    const note=el("p","subtle","Keep this code for your next visit.");p.append(note);$("tracking").replaceChildren(p);
  }
  try{$("trackingCode").value=localStorage.getItem("butterform.code")||""}catch{}
  $("trackForm").onsubmit=async e=>{e.preventDefault();const btn=e.currentTarget.querySelector("button");btn.disabled=true;msg("tracking","Looking up your order…");
    try{const o=await api("track",{code:$("trackingCode").value.trim()});renderTracking(o)}catch(err){msg("tracking",err.message)}finally{btn.disabled=false}};
  function loginView(logged){$("loginForm").hidden=logged;$("queueTools").hidden=!logged;if(!logged)$("queue").replaceChildren()}
  async function queue(){
    msg("bakerNotice","");try{const out=await api("queue");loginView(true);const list=$("queue");list.replaceChildren();
      if(!out.orders.length)list.append(el("p","subtle","New pickup orders will appear here."));
      for(const o of out.orders){
        const box=el("details","order-card"),sum=el("summary","",o.day+" · "+o.slot+" · "+o.name+" · "+o.status);
        box.append(sum,el("span","code",o.code),el("p","","Pickup phone · "+o.phone),recipe(o.design),el("b","",C.money(o.price)));
        const at=C.stages.indexOf(o.status);if(at>=0&&at<C.stages.length-1){
          const row=el("div"),btn=el("button","button","Mark "+C.stages[at+1]);btn.type="button";btn.onclick=async()=>{btn.disabled=true;try{await api("advance",{code:o.code,status:o.status},"POST");await queue()}catch(err){await queue();msg("bakerNotice",err.message)}};row.append(btn);box.append(row)}
        list.append(box);
      }
    }catch(err){if(err.status===401)loginView(false);else msg("bakerNotice",err.message)}
  }
  $("loginForm").onsubmit=async e=>{e.preventDefault();const form=e.currentTarget,btn=form.querySelector("button");btn.disabled=true;try{await api("login",{password:form.elements.password.value},"POST");form.reset();await queue()}catch(err){msg("bakerNotice",err.message)}finally{btn.disabled=false}};
  $("logout").onclick=async()=>{try{await api("logout",{},"POST");loginView(false);msg("bakerNotice","Signed out.")}catch(err){msg("bakerNotice",err.message)}};
  $("refresh").onclick=queue;
  function route(){const hash=location.hash;if(hash==="#baker"){$("baker").hidden=false;$("baker").scrollIntoView();queue()}else $("baker").hidden=true;
    if(hash==="#pickup"){showPickup();$("pickup").scrollIntoView()}}
  window.addEventListener("hashchange",route);route();
})();
