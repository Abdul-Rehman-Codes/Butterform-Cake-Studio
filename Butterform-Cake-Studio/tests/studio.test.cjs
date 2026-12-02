const test=require("node:test"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const {DatabaseSync}=require("node:sqlite");
const catalog=require("../public/js/catalog.js");
const {makeService}=require("../server/api.cjs");
const {localStore}=require("../server/store.cjs");

test("design prices and the Karachi pickup calendar",()=>{
  assert.equal(catalog.price(catalog.base),1750);
  assert.equal(catalog.price({...catalog.base,shape:"Soft square",size:"2 lb",sponge:"Strawberry",filling:"Berry jam"}),3150);
  assert.equal(catalog.cleanDesign({...catalog.base,topping:"unknown"}),null);
  assert.deepEqual(catalog.dates(new Date("2026-01-31T19:01:00Z")),{min:"2026-02-02",max:"2026-03-03"});
});
test("pickup order, duplicate submit, capacity, tracking and baker status",async t=>{
  const db=new DatabaseSync(":memory:");t.after(()=>db.close());
  const settings={password:"local-test-password",secret:"a".repeat(48),secure:false};
  const call=makeService(localStore(db),settings),day=catalog.dates().min;
  const input={design:{...catalog.base,message:"Happy Birthday, Azka!"},day,slot:catalog.slots[0],name:"Cake Demo",phone:"03001234567",requestId:crypto.randomUUID(),price:1};
  const fail=(action,m,q,body,n,cookie)=>assert.rejects(()=>call(action,m,q,body,cookie),e=>e.status===n);
  await fail("order","POST",{}, {...input,day:"2000-01-01"},400);
  const o=(await call("order","POST",{},input)).body;
  assert.equal(o.price,1750);assert.equal(o.status,"Received");assert.equal(o.phone,undefined);
  assert.equal((await call("order","POST",{},input)).body.code,o.code);
  await fail("order","POST",{}, {...input,requestId:crypto.randomUUID()},409);
  for(const slot of catalog.slots.slice(1))await call("order","POST",{}, {...input,slot,requestId:crypto.randomUUID()});
  assert.deepEqual((await call("slots","GET",{day})).body.busy.sort(),[...catalog.slots].sort());
  await fail("queue","GET",{}, {},401);
  await fail("login","POST",{}, {password:"wrong"},401);
  const login=await call("login","POST",{}, {password:settings.password}),cookie=login.cookie.split(";")[0];
  assert.match(login.cookie,/HttpOnly/);assert.equal((await call("queue","GET",{}, {},cookie)).body.orders.length,3);
  await call("advance","POST",{}, {code:o.code,status:"Received"},cookie);
  await fail("advance","POST",{}, {code:o.code,status:"Received"},409,cookie);
  assert.equal((await call("track","GET",{code:o.code.toLowerCase()})).body.status,"Baking");
  await call("advance","POST",{}, {code:o.code,status:"Baking"},cookie);
  await call("advance","POST",{}, {code:o.code,status:"Ready for pickup"},cookie);
  assert.equal((await call("track","GET",{code:o.code})).body.status,"Collected");
  assert.match((await call("logout","POST",{}, {},cookie)).cookie,/Max-Age=0/);
});
