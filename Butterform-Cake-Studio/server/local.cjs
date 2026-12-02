const http=require("node:http"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {handler}=require("./api.cjs");
const root=path.resolve(__dirname,"../public"),folder=path.resolve(__dirname,"../.data");
fs.mkdirSync(folder,{recursive:true});
const keyFile=path.join(folder,"local-settings.json");
if(!fs.existsSync(keyFile))fs.writeFileSync(keyFile,JSON.stringify({password:crypto.randomBytes(10).toString("hex"),secret:crypto.randomBytes(32).toString("hex")}),{mode:0o600,flag:"wx"});
const generated=JSON.parse(fs.readFileSync(keyFile,"utf8"));
process.env.BAKER_PASSWORD ||= generated.password;process.env.SESSION_SECRET ||= generated.secret;
const mime={".html":"text/html",".css":"text/css",".js":"text/javascript",".svg":"image/svg+xml",".webp":"image/webp"};
const server=http.createServer((req,res)=>{
  let p;try{p=decodeURIComponent(new URL(req.url,"http://localhost").pathname)}catch{res.writeHead(400);return res.end()}
  if(p==="/api/studio")return handler(req,res);
  if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405);return res.end()}
  const file=path.resolve(root,"."+(p==="/" ? "/index.html":p));
  if(!file.startsWith(root+path.sep)){res.writeHead(404);return res.end()}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end("Page not found")}res.setHeader("Content-Type",(mime[path.extname(file)]||"application/octet-stream")+"; charset=utf-8");res.end(req.method==="HEAD"?undefined:data)});
});
const port=Number(process.env.PORT)||3000;
server.on("error",err=>{console.error(err.message);process.exitCode=1});
server.listen(port,"127.0.0.1",()=>{console.log("Butterform Cake Studio  http://localhost:"+port);console.log("Private baker password: "+process.env.BAKER_PASSWORD)});
