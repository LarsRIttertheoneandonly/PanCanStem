const {chromium}=require('playwright'),fs=require('fs'),d='/tmp/claude-0/s/406107989777/scratchpad/work/draw/';
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:512,height:512}});const f=fs.readdirSync(d).filter(x=>x.endsWith('.svg'));
for(const x of f){await p.setContent('<style>body{margin:0}</style>'+fs.readFileSync(d+x,'utf8'));await p.screenshot({path:d+x.replace('.svg','.png')});}
await b.close();console.log(f.length)})()
