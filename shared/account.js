// One account for several small apps. Everything is kept on the device first and then sent to the database.
// The name and password become a secret code here on the device: they are never sent or saved.
function Account({app,docs,ok,changed,status}){
  const URL_="https://lzddqhaczslcntddphwh.supabase.co/rest/v1/rpc/sync",KEY="sb_publishable_iK2l7T8lpKSJyt7UXgVjtg_ryFrAls5",AB="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const blank=()=>({data:Object.fromEntries(docs.map(d=>[d,{}])),me:null,out:0}),same=(a,b)=>canon(a)===canon(b);
  const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==="object"&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(n=>[n,x[n]])):x);
  let st,busy=null,again=false,later=0,state="",lastOk=0,full=false;
  const read=()=>{let s=null;try{s=JSON.parse(localStorage.getItem(app))}catch{}const b=blank();if(s?.data){for(const d of docs)if(s.data[d]&&typeof s.data[d]==="object")b.data[d]=s.data[d];b.me=s.me?.code?s.me:null;b.out=s.out||0}return b};
  const save=()=>{try{localStorage.setItem(app,JSON.stringify(st));full=false}catch{full=true}status()};
  // me: code, name, rev (how far this device has read), max (latest time seen), due (what is not sent yet, with its time)
  const clock=()=>st.me.max=Math.max(Date.now(),(st.me.max||0)+1);
  function put(d,k,v){if(v===null){if(!(k in st.data[d]))return;delete st.data[d][k]}else st.data[d][k]=v;if(st.me){st.me.due[d+"\n"+k]=clock();clearTimeout(later);later=setTimeout(sync,500)}save()}
  function take(items){const due=st.me.due;let n=0;for(const{d,k,v,t}of items){if(!docs.includes(d)||typeof k!=="string"||k==="__proto__")continue;const id=d+"\n"+k;st.me.max=Math.max(st.me.max||0,t);if(due[id]){due[id]=Math.max(due[id],t+1);continue}
      const D=st.data[d];if(v===null){if(k in D){delete D[k];n++}}else if(ok(d,k,v)&&!(k in D&&same(D[k],v))){D[k]=v;n++}}return n}
  async function ask(code,since,items,make){const body=JSON.stringify({p_code:code,p_since:since,p_items:items,p_new:!!make,p_docs:docs}),r=await fetch(URL_,{method:"POST",headers:{apikey:KEY,"content-type":"application/json"},body,signal:AbortSignal.timeout(15000),keepalive:document.hidden&&body.length<50000});if(!r.ok)throw Error(r.status);return r.json()}
  function sync(){if(!st.me)return Promise.resolve();if(busy){again=true;return busy}return busy=(async()=>{let n=0;try{for(let i=0;i<60;i++){again=false;const s=st,sent={},items=[];
        for(const id in s.me.due){if(items.length>=200)break;const c=id.indexOf("\n"),d=id.slice(0,c),k=id.slice(c+1);items.push({d,k,v:s.data[d]?.[k]??null,t:sent[id]=s.me.due[id]})}
        const a=await ask(s.me.code,s.me.rev,items);if(s!==st||!s.me)return;if(a.error){state=a.error;return}
        for(const id in sent)if(s.me.due[id]===sent[id])delete s.me.due[id];n+=take(a.items);s.me.rev=a.rev;state="ok";lastOk=Date.now();if(a.items.length||items.length)save();if(!Object.keys(s.me.due).length&&!again)return}}
      catch{state="away"}finally{busy=null;status();if(n)changed()}})()}
  async function codeOf(name,pass){const e=new TextEncoder,k=await crypto.subtle.importKey("raw",e.encode(pass.normalize("NFKC")),"PBKDF2",false,["deriveBits"]),b=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:e.encode("daily-philosophy:"+name.trim().normalize("NFKC").toLowerCase()),iterations:600000},k,128);return[...new Uint8Array(b)].map(n=>AB[n&31]).join("")}
  // "" when it worked, or what went wrong: code, full, away
  async function join(name,code,make){let a;try{a=await ask(code,0,[],make)}catch{return"away"}if(a.error)return a.error;st.me={code,name,rev:0,max:0,due:{}};st.out=0;take(a.items);st.me.rev=a.rev;const have=new Set(a.items.map(x=>x.d+"\n"+x.k));for(const d of docs)for(const k in st.data[d])if(!have.has(d+"\n"+k))st.me.due[d+"\n"+k]=clock();state="ok";lastOk=Date.now();save();await sync();changed();return""}
  const api={get data(){return st.data},get name(){return st.me?.name||""},get code(){return st.me?.code||""},get state(){return full?"full":state},get lastOk(){return lastOk},get waiting(){return st.me?Object.keys(st.me.due).length:0},put,sync,
    async login(name,pass,make){try{return await join(name.trim(),await codeOf(name,pass),make)}catch{return"away"}},
    // Logged in to another of the apps in this browser: the same account works here
    async borrow(){if(st.me||st.out)return false;try{const y=JSON.parse(localStorage.getItem("phil-sync"));return!!(y?.u&&y.code)&&await join(y.u,y.code)===""}catch{return false}},
    async logout(){if(busy)await busy;await sync();if(!st.me||state!=="ok"||api.waiting)return false;st=blank();st.out=1;save();changed();return true}};
  st=read();addEventListener("storage",e=>{if(e.key===app){st=read();changed()}});
  addEventListener("visibilitychange",()=>{if(!document.hidden&&!busy&&!full)st=read();sync()});addEventListener("online",sync);setInterval(()=>{if(!document.hidden)sync()},15000);
  return api}
