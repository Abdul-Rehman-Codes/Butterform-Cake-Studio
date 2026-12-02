const { mkdirSync } = require("node:fs");
const { join } = require("node:path");
const schema = "CREATE TABLE IF NOT EXISTS orders (code TEXT PRIMARY KEY,request_id TEXT UNIQUE NOT NULL,day TEXT NOT NULL,slot TEXT NOT NULL,name TEXT NOT NULL,phone TEXT NOT NULL,design TEXT NOT NULL,price INTEGER NOT NULL,status TEXT NOT NULL,created TEXT NOT NULL,UNIQUE(day,slot))";
class ApiError extends Error { constructor(status,message){super(message);this.status=status} }
function localStore(db) {
  db.exec(schema);
  const decode=row=>row ? {...row,design:JSON.parse(row.design)} : null;
  return {
    async reserve(order){
      const old=db.prepare("SELECT * FROM orders WHERE request_id=?").get(order.request_id);
      if(old)return decode(old);
      try{db.prepare("INSERT INTO orders (code,request_id,day,slot,name,phone,design,price,status,created) VALUES (?,?,?,?,?,?,?,?,?,?)")
        .run(order.code,order.request_id,order.day,order.slot,order.name,order.phone,JSON.stringify(order.design),order.price,order.status,order.created)}
      catch(err){
        const prior=db.prepare("SELECT * FROM orders WHERE request_id=?").get(order.request_id);
        if(prior)return decode(prior);
        if(db.prepare("SELECT 1 FROM orders WHERE day=? AND slot=?").get(order.day,order.slot))throw new ApiError(409,"That pickup window has just been reserved. Choose a different window.");
        throw err;
      }
      return order;
    },
    async busy(day){return db.prepare("SELECT slot FROM orders WHERE day=?").all(day).map(r=>r.slot)},
    async track(code){return decode(db.prepare("SELECT * FROM orders WHERE code=?").get(code))},
    async queue(){return db.prepare("SELECT * FROM orders ORDER BY day,created LIMIT 250").all().map(decode)},
    async advance(code,old,status){const r=db.prepare("UPDATE orders SET status=? WHERE code=? AND status=?").run(status,code,old);return r.changes===1}
  };
}
function remoteStore(url,key){
  async function rest(path,method="GET",data,represent=false){
    const headers={apikey:key,"Content-Type":"application/json"};
    if(key.split(".").length===3) headers.Authorization="Bearer "+key;
    if(represent)headers.Prefer="return=representation";
    const res=await fetch(url.replace(/\/$/,"")+"/rest/v1/"+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(9000)});
    const result=await res.json().catch(()=>null);
    if(!res.ok){if(result?.code==="23505")throw new ApiError(409,"That pickup window has just been reserved. Choose a different window.");throw new ApiError(503,"The bakery database is unavailable. Please try again.")}return result;
  }
  const enc=encodeURIComponent;
  return {
    async reserve(order){const rows=await rest("rpc/reserve_cake","POST",{p_order:order});return rows[0]},
    async busy(day){return (await rest("cake_orders?select=slot&day=eq."+enc(day))).map(r=>r.slot)},
    async track(code){return (await rest("cake_orders?select=*&code=eq."+enc(code)))[0]||null},
    async queue(){return rest("cake_orders?select=*&order=day.asc,created.asc&limit=250")},
    async advance(code,old,status){return (await rest("cake_orders?select=code&code=eq."+enc(code)+"&status=eq."+enc(old),"PATCH",{status},true)).length===1}
  };
}
let defaultStore;
function getStore(){
  if(defaultStore)return defaultStore;
  const { SUPABASE_URL:url, SUPABASE_SECRET_KEY:key }=process.env;
  if(url&&key)return defaultStore=remoteStore(url,key);
  if(process.env.VERCEL||url||key)throw new ApiError(503,"Configure the bakery database on the server.");
  const {DatabaseSync}=require("node:sqlite"),dir=join(__dirname,"..",".data");
  mkdirSync(dir,{recursive:true});const db=new DatabaseSync(join(dir,"bakery.sqlite"));
  db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL");
  return defaultStore=localStore(db);
}
module.exports={ApiError,localStore,getStore};
