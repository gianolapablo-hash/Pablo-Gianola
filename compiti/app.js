"use strict";
const $=i=>document.getElementById(i),h=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const TICK='<svg viewBox="0 0 16 16"><path d="M3 8.5 6.500 12 13 4.500"/></svg>',DOWN='<svg width="14" height="14" viewBox="0 0 14 14"><path d="M2.500 5 7 9.500 11.500 5"/></svg>',DOTS='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/></svg>',UP='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',CROSS='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const SIGN={daily:"☀️",weekly:"📆",monthly:"🌕","":""},EVERY={daily:"every day",weekly:"every week",monthly:"every month","":"once"},BACK={daily:"back tomorrow",weekly:"back on Monday",monthly:"back on the 1st","":"done for good"};
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};

// A to-do: g category, p main to-do (for a sub-task), t text, e how often, o place in the list, d the day it was last ticked.
const str=x=>typeof x==="string",num=x=>Number.isFinite(x);
const A=Account({app:"compiti",docs:["todo","todogroup","todoset"],changed:()=>{if(!leaving.size)draw()},status:()=>say(),
  ok:(d,k,v)=>!!v&&typeof v==="object"&&(d==="todo"?str(v.g)&&str(v.p)&&str(v.t)&&v.e in SIGN&&num(v.o)&&str(v.d):d==="todogroup"?str(v.n)&&num(v.o):str(v.c))});
const T=()=>A.data.todo,G=()=>A.data.todogroup,newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6),by=(a,b)=>a.o-b.o||(a.id<b.id?-1:1);
const groups=()=>Object.entries(G()).map(([id,g])=>({id,...g})).sort(by),all=()=>Object.entries(T()).map(([id,x])=>({id,...x})).filter(x=>G()[x.g]&&(!x.p||T()[x.p])).sort(by);
const set=(id,o)=>{if(T()[id])A.put("todo",id,{...T()[id],...o})};

// Days as 2027-01-31, in the time of this device
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`,today=()=>ymd(new Date),monday=s=>{const[y,m,d]=s.split("-").map(Number),x=new Date(y,m-1,d);x.setDate(x.getDate()-(x.getDay()+6)%7);return ymd(x)};
const main=x=>x.p?T()[x.p]:null,freq=x=>x.e||main(x)?.e||"";
// Ticked, and not due again yet
function done(x){const f=freq(x),t=today();return!!x.d&&(f==="daily"?x.d===t:f==="weekly"?monday(x.d)===monday(t):f==="monthly"?x.d.slice(0,7)===t.slice(0,7):true)}
const gone=x=>done(x)||!!(x.p&&done(main(x))),left=g=>all().filter(x=>x.g===g&&!gone(x)).length,kids=x=>x.p?[]:all().filter(y=>y.p===x.id);

// Links in a text: [words](address) and bare addresses
const LINK=/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(https?:\/\/[^\s<>]+)/g,nice=u=>{const t=u.replace(/^https?:\/\/(www\.)?/,"").replace(/\/$/,"");return t.length>38?t.slice(0,37)+"…":t};
function read(t){const P=[];let i=0;for(const m of t.matchAll(LINK)){if(m.index>i)P.push({text:t.slice(i,m.index)});P.push({raw:m[0],url:m[2]||m[3],text:m[1]||nice(m[3])});i=m.index+m[0].length}if(i<t.length)P.push({text:t.slice(i)});return{parts:P,links:P.filter(p=>p.url),title:P.map(p=>p.text).join("")}}
function compose(name,links){let rest=name.replace(/\s+/g," ").trim(),out="";for(const l of links){const i=rest.indexOf(l.text);if(i<0)continue;out+=rest.slice(0,i)+l.raw;rest=rest.slice(i+l.text.length)}return out+rest}
const words=x=>read(x.t).parts.map(p=>p.url?`<a href="${h(p.url)}" target="_blank" rel="noopener">${h(p.text)}</a>`:h(p.text)).join(""),title=x=>read(x.t).title;

let open=new Set,wasOpen=new Set,tab=store.get("compiti-tab")||"",drafts={},undo=null,timer=0,leaving=new Set,cur=null,shape="",seen=today(),form="",entering=false;
function toast(text,back){clearTimeout(timer);undo=back||null;const t=$("toast");(document.querySelector("dialog[open]")||document.body).append(t);t.hidden=false;t.firstElementChild.textContent=text;t.lastElementChild.hidden=!back;timer=setTimeout(()=>t.hidden=true,back?7000:5000)}
$("toast").lastElementChild.onclick=()=>{const u=undo;$("toast").hidden=true;u?.()};

// ---- Account ----
const WRONG={code:"That name or password isn't right.",full:"No more accounts can be made.",away:"No connection right now. Try again in a moment.",size:"There is too much to save."};
const sayState=()=>A.state==="full"?"This device is full: the last change isn't saved.":A.state==="away"?"No connection. Your changes are safe here and go out later.":A.state==="code"?"This account isn't there any more.":A.state==="size"?"There is too much to save.":A.lastOk?"Last synced at "+new Date(A.lastOk).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})+".":"Syncing…";
function say(){const e=$("sy");if(e)e.textContent=sayState()}
const loginForm=()=>`<form class="acc" data-login>${form==="new"?"<p>Choose a name and a password of at least 8 characters, and save it: a forgotten password can't be reset.</p>":""}<input name="username" aria-label="Name" placeholder="Name" autocapitalize="off" autocomplete="username" autocorrect="off" spellcheck="false" maxlength="60"><input name="password" type="password" aria-label="Password" placeholder="Password" autocomplete="${form==="new"?"new":"current"}-password" maxlength="200"><button type="button" class="plain" data-show>Show password</button><p class="err" role="alert" hidden></p><button class="go">${form==="new"?"Create account":"Log in"}</button></form>`;
function wire(box){const f=box.querySelector("[data-login]");if(!f)return;const[u,p]=f.querySelectorAll("input"),err=f.querySelector(".err"),b=f.querySelector(".go");
  f.querySelector("[data-show]").onclick=e=>{const s=p.type==="password";p.type=s?"text":"password";e.target.textContent=s?"Hide password":"Show password"};
  f.onsubmit=async e=>{e.preventDefault();const no=(t,i)=>{err.textContent=t;err.hidden=false;i?.focus()};if(u.value.trim().length<2)return no("Write your name first.",u);if(p.value.length<8)return no("The password has at least 8 characters.",p);err.hidden=true;const was=b.textContent;b.disabled=true;b.textContent="One moment…";entering=true;const x=await A.login(u.value,p.value,form==="new");entering=false;if(x){b.disabled=false;b.textContent=was;return no(WRONG[x]||WRONG.away)}form="";tellWidget();draw();if($("side").open)side();toast("Logged in as "+A.name)}}
// Inside the widget's own app, the widget gets the account too
function tellWidget(){try{window.webkit?.messageHandlers?.account?.postMessage({code:A.code,name:A.name})}catch{}}
function hello(){$("hello").hidden=false;$("bar").hidden=$("pager").hidden=$("prev").hidden=$("next").hidden=true;$("sum").textContent="";$("menu").hidden=true;if($("hello").querySelector("[data-login]")&&$("hello").dataset.f===form)return;$("hello").dataset.f=form;
  $("hello").innerHTML=`<h2>Compiti</h2><p>${form==="new"?"Make an account, so your to-dos are on all your devices.":"Use the same name and password as in your philosophy app."}</p>${loginForm()}<p></p><div class="acc"><button class="plain" id="sw">${form==="new"?"I have an account":"Make a new account"}</button></div>`;wire($("hello"));$("sw").onclick=()=>{form=form==="new"?"":"new";hello()}}

// ---- The list ----
function rowOf(x,was){const K=kids(x),some=K.length&&!was,is=open.has(x.id);
  return`<li><div class="row${was?" was":""}"><div class="tick" data-tick="${h(x.id)}"><button aria-label="${h((was?"Bring back ":"Done: ")+title(x)+", "+EVERY[freq(x)])}"><i>${TICK}</i></button><span><strong>${words(x)} ${SIGN[freq(x)]}</strong>${was?`<small>${BACK[freq(x)]}</small>`:""}</span></div>`+
  (some?`<button class="kids" data-kids="${h(x.id)}" aria-expanded="${is}" aria-label="Sub-tasks of ${h(title(x))}">${K.filter(done).length}/${K.length}${DOWN}</button>`:"")+
  `<button class="more" data-edit="${h(x.id)}" aria-label="Edit ${h(title(x))}">${DOTS}</button></div>`+
  (some&&is?`<ul class="sub">${K.filter(y=>!done(y)).map(y=>rowOf(y)).join("")||'<li class="left">All sub-tasks done</li>'}</ul>`:"")+"</li>"}
function draw(){
  paint(A.data.todoset.colour?.c);const g=groups();
  if(!A.code&&!g.length){if(!entering)hello();return}
  $("hello").hidden=true;$("hello").innerHTML="";$("menu").hidden=$("bar").hidden=$("pager").hidden=$("prev").hidden=$("next").hidden=false;
  const now=g.map(x=>x.id+x.n).join("\n"),same=now===shape&&$("pager").children.length;shape=now;const X=all();
  if(!g.length){$("tabs").innerHTML="";$("prev").hidden=$("next").hidden=true;$("sum").textContent="Compiti";$("pager").innerHTML='<section><p class="none">No sections yet<span>Add the first one.</span></p><button class="go" id="first">Add a section</button></section>';$("first").onclick=newSection;shape="";return}
  if(!same){$("pager").innerHTML=g.map((n,i)=>`<section aria-label="${h(n.n)}"><h2>${h(n.n)}</h2><div class="list"></div><form class="add" data-g="${h(n.id)}"><input aria-label="New to-do in ${h(n.n)}" placeholder="Add a to-do or paste a link" autocomplete="off" maxlength="300" enterkeyhint="done" value="${h(drafts[n.id]||"")}"><select aria-label="How often"><option value="daily">☀️ Every day</option><option value="weekly">📆 Every week</option><option value="monthly">🌕 Every month</option><option value="">Once</option></select><button class="go">Add</button></form></section>`).join("")}
  let sum=0;const L={};
  g.forEach((n,i)=>{const mine=X.filter(x=>x.g===n.id),on=mine.filter(x=>!x.p&&!done(x)),was=mine.filter(x=>done(x)&&!(x.p&&done(main(x)))),k=mine.filter(x=>!gone(x)).length;L[n.id]=k;sum+=k;
    $("pager").children[i].querySelector(".list").innerHTML=`<p class="left">${k?k+" left":"All done"}</p>`+(on.length?`<ul>${on.map(x=>rowOf(x)).join("")}</ul>`:`<p class="none">${mine.length?"All done here<span>They come back when they are due.</span>":"Nothing here yet<span>Add the first to-do below.</span>"}</p>`)+
    (was.length?`<details data-was="${h(n.id)}"${wasOpen.has(n.id)?" open":""}><summary>${was.length} done</summary><ul>${was.map(x=>rowOf(x,true)).join("")}</ul></details>`:"")});
  $("tabs").innerHTML=g.map((n,i)=>`<button data-tab="${i}">${h(n.n)} <b>${L[n.id]||"✓"}</b></button>`).join("");
  $("sum").textContent=sum?sum+(sum===1?" to-do left":" to-dos left"):"Everything is done";
  if(!same&&asked())tab=asked();if(!g.some(x=>x.id===tab))tab=g[0].id;mark();if(!same)go(g.findIndex(x=>x.id===tab),"instant")}
// #sport in the address opens that category: the widget uses it
const slug=n=>n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
function asked(){const x=decodeURIComponent(location.hash.slice(1));return x?groups().find(n=>n.id===x||slug(n.n)===x)?.id:""}
addEventListener("hashchange",()=>{const n=asked();if(n)go(groups().findIndex(x=>x.id===n))});
function mark(){const g=groups(),at=g.findIndex(x=>x.id===tab);$("prev").disabled=at<1;$("next").disabled=at>=g.length-1;[...$("tabs").children].forEach((b,i)=>{const on=g[i]?.id===tab;b.setAttribute("aria-current",on);if(on){const t=$("tabs"),x=b.offsetLeft-t.offsetLeft-(t.clientWidth-b.offsetWidth)/2;t.scrollTo({left:x,behavior:"smooth"})}})}
const step=n=>{const g=groups();go(Math.max(0,Math.min(g.length-1,g.findIndex(x=>x.id===tab)+n)))};$("prev").onclick=()=>step(-1);$("next").onclick=()=>step(1);
let steer=0;
function go(i,how){const s=$("pager").children[i];if(!s)return;steer=Date.now()+700;tab=groups()[i].id;store.set("compiti-tab",tab);$("pager").scrollTo({left:s.offsetLeft-$("pager").offsetLeft,behavior:how||(matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth")});mark()}
$("pager").addEventListener("scroll",()=>{if(Date.now()<steer)return;const p=$("pager"),w=p.children[0]?.offsetWidth||1,g=groups()[Math.round(p.scrollLeft/w)]?.id;if(g&&g!==tab){tab=g;store.set("compiti-tab",g);mark()}},{passive:true});
$("pager").addEventListener("pointerdown",()=>{steer=0});
$("tabs").onclick=e=>{const b=e.target.closest("[data-tab]");if(b)go(+b.dataset.tab)};
addEventListener("keydown",e=>{if(document.querySelector("dialog[open]")||/INPUT|SELECT/.test(e.target.tagName))return;const g=groups(),d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d&&g.length){e.preventDefault();go(Math.max(0,Math.min(g.length-1,g.findIndex(x=>x.id===tab)+d)))}});

const last=f=>Math.max(0,...all().filter(f).map(x=>x.o))+1;
function addSub(x,name){A.put("todo",newId(),{g:x.g,p:x.id,t:compose(name,[]),e:"",o:last(y=>y.p===x.id),d:""});open.add(x.id)}
$("pager").onclick=e=>{
  if(e.target.closest("a"))return;
  const t=e.target.closest("[data-tick]"),k=e.target.closest("[data-kids]"),m=e.target.closest("[data-edit]");
  if(k){const x=k.dataset.kids;open.has(x)?open.delete(x):open.add(x);draw();[...document.querySelectorAll("[data-kids]")].find(b=>b.dataset.kids===x)?.focus({preventScroll:true})}
  else if(m)edit(m.dataset.edit);
  else if(t){const id=t.dataset.tick,x=all().find(y=>y.id===id);if(!x||leaving.has(id))return;
    if(done(x)){set(id,{d:""});draw();return}
    leaving.add(id);const was=x.d,row=t.closest(".row");row.classList.add("bye");row.nextElementSibling?.classList.add("row","bye");set(id,{d:today()});
    setTimeout(()=>{leaving.delete(id);if(!leaving.size)draw();toast(title(x)+": "+BACK[freq(x)],()=>{set(id,{d:was});draw()})},480)}};
$("pager").addEventListener("toggle",e=>{const g=e.target.dataset?.was;if(g!==undefined)e.target.open?wasOpen.add(g):wasOpen.delete(g)},true);
$("pager").addEventListener("input",e=>{const f=e.target.closest(".add");if(f)drafts[f.dataset.g]=f.querySelector("input").value});
$("pager").addEventListener("submit",e=>{e.preventDefault();const f=e.target,g=f.dataset.g,i=f.querySelector("input"),v=i.value.trim();if(!v)return i.focus();A.put("todo",newId(),{g,p:"",t:compose(v,[]),e:f.querySelector("select").value,o:last(y=>y.g===g&&!y.p),d:""});i.value="";delete drafts[g];draw();toast("Added "+read(v).title)});

// ---- Change a to-do ----
const beside=x=>all().filter(y=>y.g===x.g&&y.p===x.p);
function edit(id){cur=all().find(x=>x.id===id);if(!cur)return;const r=read(cur.t),B=beside(cur),i=B.findIndex(y=>y.id===id);$("edh").textContent=r.title;$("ename").value=r.title;$("elink").hidden=!r.links.length;$("enew").value="";$("esub").hidden=$("ecat").hidden=!!cur.p;$("eup").disabled=i<1;$("edown").disabled=i>=B.length-1;
  $("egroup").innerHTML=groups().map(g=>`<option value="${h(g.id)}"${g.id===cur.g?" selected":""}>${h(g.n)}</option>`).join("");
  $("eseg").innerHTML=[["daily","☀️<br>Daily"],["weekly","📆<br>Weekly"],["monthly","🌕<br>Monthly"],["",cur.p?"Like main":"Once"]].map(([v,l])=>`<label><input type="radio" name="often" value="${v}"${v===cur.e?" checked":""}><span>${l}</span></label>`).join("");
  $("edel").textContent="Remove";$("edel").classList.remove("sure");if(!$("ed").open){$("ed").showModal();if(document.activeElement===$("ename"))$("ename").blur()}}
function move(by_){const B=beside(cur),i=B.findIndex(y=>y.id===cur.id),j=i+by_;if(!B[j])return;[B[i],B[j]]=[B[j],B[i]];B.forEach((y,n)=>{if(T()[y.id].o!==n+1)set(y.id,{o:n+1})});draw();$("eup").disabled=j<1;$("edown").disabled=j>=B.length-1}
$("eup").onclick=()=>move(-1);$("edown").onclick=()=>move(1);
$("ed").querySelector("form").addEventListener("submit",e=>{e.preventDefault();const x=cur&&T()[cur.id];if(x){const n=$("ename").value.trim(),e_=document.querySelector("[name=often]:checked")?.value??x.e,s=cur.p?"":$("enew").value.trim(),g=cur.p?x.g:$("egroup").value,r=read(x.t),t=n&&n!==r.title?compose(n,r.links):x.t;
    if(s)addSub(cur,s);if(t!==x.t||e_!==x.e||g!==x.g){const K=kids(cur);set(cur.id,{t,e:e_,g,...(g!==x.g?{o:last(y=>y.g===g&&!y.p)}:{})});if(g!==x.g)for(const k of K)set(k.id,{g});toast("Saved")}draw()}$("ed").close()});
$("eadd").onclick=()=>{const v=$("enew").value.trim();if(!v)return $("enew").focus();addSub(cur,v);$("enew").value="";$("enew").focus();draw();toast("Added "+v)};
$("edel").onclick=()=>{const b=$("edel"),K=kids(cur);if(!b.classList.contains("sure")){b.classList.add("sure");b.textContent=K.length?`Sure? ${K.length} sub-task${K.length>1?"s":""} too`:"Sure? Remove";return}
  const back=[cur,...K].map(({id})=>[id,T()[id]]);for(const[id]of back)A.put("todo",id,null);$("ed").close();draw();toast("Removed "+title(cur),()=>{for(const[id,v]of back)A.put("todo",id,v);draw()})};
for(const d of["ed","side","new"])$(d).onclick=e=>{if(e.target===$(d))$(d).close()};for(const d of["ed","side","new"])$(d).addEventListener("close",()=>document.body.append($("toast")));

// ---- Settings ----
function side(){$("acc").innerHTML=A.code?`<div class="acc"><p>Logged in as ${h(A.name)}. <span id="sy">${sayState()}</span></p><button class="plain" id="lo">Log out</button></div>`:loginForm();wire($("acc"));
  if($("lo"))$("lo").onclick=async()=>{$("lo").disabled=true;if(await A.logout()){tellWidget();$("side").close();open.clear();draw();toast("Logged out. Your to-dos come back when you log in.")}else{$("lo").disabled=false;toast("No connection, so you are still logged in. Nothing gets lost this way.")}};
  $("cats").innerHTML=groups().map((g,i)=>`<li data-c="${h(g.id)}"><input aria-label="Section name" value="${h(g.n)}" maxlength="40" autocomplete="off"><button data-up aria-label="Move ${h(g.n)} up"${i?"":" disabled"}>${UP}</button><button data-no aria-label="Remove ${h(g.n)}">${CROSS}</button></li>`).join("");if(!$("side").open)$("side").showModal()}
$("menu").onclick=side;$("shut").onclick=()=>$("side").close();
$("cats").addEventListener("change",e=>{const id=e.target.closest("[data-c]").dataset.c,n=e.target.value.trim();if(n)A.put("todogroup",id,{...G()[id],n});else e.target.value=G()[id].n;draw()});
$("cats").onclick=e=>{const li=e.target.closest("[data-c]");if(!li)return;const id=li.dataset.c;
  if(e.target.closest("[data-up]")){const g=groups(),i=g.findIndex(x=>x.id===id);[g[i-1],g[i]]=[g[i],g[i-1]];g.forEach((x,n)=>{if(x.o!==n+1)A.put("todogroup",x.id,{n:x.n,o:n+1})});side();draw()}
  if(e.target.closest("[data-no]")){const back=Object.entries(T()).filter(([,x])=>x.g===id),g=G()[id];A.put("todogroup",id,null);for(const[k]of back)A.put("todo",k,null);side();draw();toast(`Removed ${g.n}${back.length?" and its to-dos":""}`,()=>{A.put("todogroup",id,g);for(const[k,v]of back)A.put("todo",k,v);if($("side").open)side();draw()})}};
function addSection(n){const id=newId();A.put("todogroup",id,{n,o:Math.max(0,...groups().map(g=>g.o))+1});tab=id;draw();toast("Added "+n)}
$("newcat").onsubmit=e=>{e.preventDefault();const i=e.target.querySelector("input"),n=i.value.trim();if(!n)return i.focus();i.value="";addSection(n);side()};
function newSection(){$("nname").value="";$("new").showModal();$("nname").focus()}
$("plus").onclick=newSection;$("nno").onclick=()=>$("new").close();
$("new").querySelector("form").onsubmit=e=>{e.preventDefault();const n=$("nname").value.trim();if(!n)return $("nname").focus();$("new").close();addSection(n)};
// Colour: the rest of the palette is worked out from the ground, so that the text can always be read
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),hex=a=>"#"+a.map(v=>Math.round(v).toString(16).padStart(2,"0")).join(""),mix=(a,b,t)=>hex(rgb(a).map((v,i)=>v+(rgb(b)[i]-v)*t));
const lum=c=>rgb(c).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0),con=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05)};
const COLS=[["Blue","#2046b4"],["Night","#12141c"],["Purple","#5b2a9d"],["Red","#a81e32"],["Green","#0c5c40"],["Pink","#ffc2d6"],["Yellow","#ffd84d"],["White","#ffffff"]];
let painted="";
function paint(c){if(!/^#[0-9a-f]{6}$/i.test(c||""))c="#2046b4";if(c===painted)return;painted=c;const dark=con(c,"#ffffff")>=con(c,"#14161c"),ink=dark?"#ffffff":"#14161c",v={bg:c,ink};let k=.8;while(k<1&&con(mix(c,ink,k),c)<4.6)k+=.05;
  v.soft=mix(c,ink,Math.min(1,k));v.well=dark?mix(c,lum(c)<.02?"#ffffff":"#000000",lum(c)<.02?.1:.25):mix(c,"#000000",.07);v.deep=dark?mix(c,lum(c)<.02?"#ffffff":"#000000",lum(c)<.02?.18:.45):mix(c,"#ffffff",lum(c)>.9?1:.55);if(!dark&&lum(c)>.9)v.deep=mix(c,"#000000",.13);
  v.sun=dark&&con("#f6da6f",c)>=4.5?"#f6da6f":ink;v.onsun=con(c,v.sun)>=4.5?mix(c,v.sun===ink&&!dark?"#ffffff":"#000000",.3):dark?"#14161c":"#ffffff";v.card=ink;v.oncard=c;v.line=ink+"55";
  for(const n in v)document.documentElement.style.setProperty("--"+n,v[n]);document.body.style.colorScheme=dark?"dark":"light";document.querySelector("[name=theme-color]").content=c;$("own").value=c;
  $("cols").innerHTML=COLS.map(([n,x])=>`<button type="button" data-c="${x}" style="background:${x};color:${con(x,"#ffffff")>4?"#fff":"#14161c"}" aria-label="${n}" aria-pressed="${x===c.toLowerCase()}">${x===c.toLowerCase()?"✓":""}</button>`).join("")}
$("cols").onclick=e=>{const b=e.target.closest("[data-c]");if(b){A.put("todoset","colour",{c:b.dataset.c});paint(b.dataset.c);$("cols").querySelector("[aria-pressed=true]")?.focus()}};$("own").oninput=e=>paint(e.target.value);$("own").onchange=e=>A.put("todoset","colour",{c:e.target.value});

// A new day brings the to-dos back
function dawn(){if(today()!==seen){seen=today();draw()}}setInterval(dawn,20000);addEventListener("visibilitychange",()=>{if(!document.hidden){seen=today();draw()}});
draw();tellWidget();A.borrow().then(ok=>{if(ok){tellWidget();draw()}});A.sync();
if("serviceWorker"in navigator&&(location.protocol==="https:"||location.hostname==="localhost"))navigator.serviceWorker.register("sw.js").catch(()=>{});
