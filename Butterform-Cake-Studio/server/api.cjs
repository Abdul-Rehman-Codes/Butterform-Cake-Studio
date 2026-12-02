const crypto=require("node:crypto");
const {ApiError,getStore}=require("./store.cjs");
const C=require("../public/js/catalog.js");
const safeEqual=(a,b)=>crypto.timingSafeEqual(crypto.createHash("sha256").update(a).digest(),crypto.createHash("sha256").update(b).digest());
const okCode=/^BF-[A-F0-9]{16}$/;
function dayOK(day){
  if(typeof day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
  const {min,max}=C.dates(),parsed=new Date(day+"T12:00:00Z");
  return day>=min&&day<=max&&Number.isFinite(+parsed)&&parsed.toISOString().slice(0,10)===day;
}
const publicOrder=o=>({code:o.code,day:o.day,slot:o.slot,design:o.design,price:o.price,status:o.status});
function makeService(store,settings){
  const signature=t=>crypto.createHmac("sha256",settings.secret).update(t).digest("hex");
  function signedIn(cookie=""){
    const token=cookie.match(/(?:^|;\s*)baker=([^;]+)/)?.[1]||"",[expires,sig]=token.split(".");
    return settings.secret.length>=32&&/^\d+$/.test(expires||"")&&Number(expires)>Date.now()&&safeEqual(signature(expires),sig||"");
  }
  const cookie=(v,seconds)=>"baker="+v+"; Path=/; HttpOnly; SameSite=Strict; Max-Age="+seconds+(settings.secure?"; Secure":"");
  return async function call(action,method,q,body={},cookies=""){
    const methods={slots:"GET",track:"GET",order:"POST",login:"POST",queue:"GET",advance:"POST",logout:"POST"};
    if(!Object.hasOwn(methods,action))throw new ApiError(404,"Unknown request.");
    if(method!==methods[action])throw new ApiError(405,"This method is unavailable.");
    if(action==="slots"){if(!dayOK(q.day))throw new ApiError(400,"Choose a pickup date in the next 30 days.");return {body:{busy:await store.busy(q.day)}}}
    if(action==="order"){
      const design=C.cleanDesign(body.design),name=typeof body.name==="string"?body.name.trim():"",phone=typeof body.phone==="string"?body.phone.trim():"";
      if(!design)throw new ApiError(400,"Choose valid cake options and use up to 32 letters for the inscription.");
      if(name.length<2||name.length>70||!/^\+?[0-9 ()-]{7,20}$/.test(phone)||phone.replace(/\D/g,"").length<7)throw new ApiError(400,"Enter a name and a valid pickup phone number.");
      if(!dayOK(body.day)||!C.slots.includes(body.slot))throw new ApiError(400,"Choose a valid pickup date and window.");
      if(typeof body.requestId!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body.requestId))throw new ApiError(400,"Reload the form and try again.");
      const saved=await store.reserve({code:"BF-"+crypto.randomBytes(8).toString("hex").toUpperCase(),request_id:body.requestId,day:body.day,slot:body.slot,name,phone,design,price:C.price(design),status:C.stages[0],created:new Date().toISOString()});
      return {status:201,body:publicOrder(saved)};
    }
    if(action==="track"){const code=String(q.code||"").trim().toUpperCase();const order=okCode.test(code)?await store.track(code):null;if(!order)throw new ApiError(404,"No order matches that tracking code.");return {body:publicOrder(order)}}
    if(action==="login"){
      if(!settings.password||settings.password.length<12||!settings.secret||settings.secret.length<32)throw new ApiError(503,"Configure baker access on the server.");
      if(typeof body.password!=="string"||!safeEqual(settings.password,body.password))throw new ApiError(401,"The baker password did not match.");
      const expires=String(Date.now()+8*3600000);return {cookie:cookie(expires+"."+signature(expires),28800),body:{ok:true}};
    }
    if(action==="logout")return {cookie:cookie("",0),body:{ok:true}};
    if(!signedIn(cookies))throw new ApiError(401,"Sign in to the baker desk.");
    if(action==="queue")return {body:{orders:await store.queue()}};
    const at=C.stages.indexOf(body.status);if(!okCode.test(body.code||"")||at<0||at>=C.stages.length-1)throw new ApiError(400,"Choose a valid next status.");
    if(!await store.advance(body.code,body.status,C.stages[at+1]))throw new ApiError(409,"The order changed. Refresh the queue.");
    return {body:{status:C.stages[at+1]}};
  };
}
async function readBody(req){
  if(!String(req.headers["content-type"]||"").toLowerCase().startsWith("application/json"))throw new ApiError(415,"Send JSON.");
  let raw=req.body;
  if(raw===undefined){const parts=[];let length=0;for await(const chunk of req){length+=chunk.length;if(length>12000)throw new ApiError(413,"The form is too large.");parts.push(chunk)}raw=Buffer.concat(parts).toString("utf8")}
  if(typeof raw==="string"||Buffer.isBuffer(raw)){if(raw.length>12000)throw new ApiError(413,"The form is too large.");try{raw=JSON.parse(raw)}catch{throw new ApiError(400,"Invalid JSON.")}}
  if(!raw||typeof raw!=="object"||Array.isArray(raw))throw new ApiError(400,"Invalid form data.");return raw;
}
async function handler(req,res){
  res.setHeader("Content-Type","application/json; charset=utf-8");res.setHeader("Cache-Control","no-store");
  try{
    const url=new URL(req.url,"http://localhost"),query=Object.fromEntries(url.searchParams),method=req.method;
    if(method==="POST"&&req.headers.origin){let host;try{host=new URL(req.headers.origin).host}catch{}if(host!==req.headers.host)throw new ApiError(403,"Submit from the cake studio website.")}
    const call=makeService(getStore(),{password:process.env.BAKER_PASSWORD||"",secret:process.env.SESSION_SECRET||"",secure:Boolean(process.env.VERCEL)});
    const r=await call(query.action,method,query,method==="POST"?await readBody(req):{},req.headers.cookie);
    if(r.cookie)res.setHeader("Set-Cookie",r.cookie);res.statusCode=r.status||200;res.end(JSON.stringify(r.body));
  }catch(err){res.statusCode=err.status||500;res.end(JSON.stringify({error:err.status?err.message:"The bakery could not complete the request. Please try again."}))}
}
module.exports={handler,makeService};
