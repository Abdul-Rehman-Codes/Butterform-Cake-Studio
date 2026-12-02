/* Shared between the designer and the order API. Prices are in PKR. */
(function (root) {
  const options = {
    shape: [["Round",0],["Soft square",150]],
    size: [["1 lb",1450],["2 lb",2450],["3 lb",3400]],
    sponge: [["Vanilla bean",0,"#e6b77d"],["Chocolate",150,"#735046"],["Strawberry",100,"#ea9b9f"]],
    filling: [["Vanilla cream",0,"#fff0cc"],["Berry jam",150,"#ae3852"],["Dark ganache",200,"#593935"]],
    icing: [["Rose",0,"#f19db1"],["Vanilla",0,"#fae8bd"],["Pistachio",0,"#afc6a0"],["Cocoa",0,"#83574e"],["Lavender",0,"#c6b1dc"]],
    piping: [["Shells",100],["Pearls",75],["Smooth",0]],
    topping: [["Cherries",200],["Daisies",175],["Candles",125],["Sprinkles",75],["Bare",0]]
  };
  const titles = {shape:"Shape",size:"Size",sponge:"Sponge",filling:"Filling",icing:"Buttercream",piping:"Piping",topping:"Topping"};
  const base = {shape:"Round",size:"1 lb",sponge:"Vanilla bean",filling:"Vanilla cream",icing:"Rose",piping:"Shells",topping:"Cherries",message:""};
  const cakes = [
    {name:"Cherry Ribbon",note:"Rose buttercream, scalloped piping and glossy red cherries.",design:{...base}},
    {name:"Midnight Cocoa",note:"Chocolate sponge, dark ganache and a ring of birthday candles.",design:{...base,sponge:"Chocolate",filling:"Dark ganache",icing:"Cocoa",topping:"Candles",piping:"Pearls"}},
    {name:"Daisy Daydream",note:"Strawberry sponge, berry jam and hand-piped vanilla daisies.",design:{...base,sponge:"Strawberry",filling:"Berry jam",icing:"Pistachio",topping:"Daisies"}}
  ];
  const slots = ["11 am – 1 pm","2 pm – 4 pm","5 pm – 7 pm"];
  const stages = ["Received","Baking","Ready for pickup","Collected"];
  function details(key, value) { return options[key].find(row=>row[0]===value); }
  function price(design) { return Object.keys(options).reduce((sum,key)=>sum+details(key,design[key])[1],0); }
  function money(value) { return "PKR "+Number(value).toLocaleString("en-US"); }
  function cleanDesign(input) {
    if (!input || typeof input!=="object") return null;
    const design={};
    for (const key of Object.keys(options)) {
      if (!details(key,input[key])) return null;
      design[key]=input[key];
    }
    if(typeof input.message!=="string" || [...input.message].length>32 || /[\u0000-\u001f\u007f]/.test(input.message)) return null;
    design.message=input.message.trim();
    return design;
  }
  function dates(now=new Date()) {
    const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Karachi",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
    const get=key=>parts.find(part=>part.type===key).value;
    const day=Date.UTC(+get("year"),+get("month")-1,+get("day"));
    const iso=n=>new Date(day+n*86400000).toISOString().slice(0,10);
    return {min:iso(1),max:iso(30)};
  }
  const catalog={options,titles,base,cakes,slots,stages,details,price,money,cleanDesign,dates};
  if(typeof module!=="undefined" && module.exports) module.exports=catalog;
  else root.ButterCatalog=catalog;
})(globalThis);
