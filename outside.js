// New phrases from outside: they come live from Wikiquote, whose texts are free to share (CC BY-SA).
// None of these thinkers is among the philosophers of the app.
const Outside=(()=>{
const WHO=`Democritus;Pythagoras;Thucydides;Aesop;Plutarch;Plotinus;Pliny the Younger;Mozi;Xunzi;Nagarjuna;Gautama Buddha;Adi Shankara;Kabir;Rumi;Saadi;Omar Khayyám;Avicenna;Averroes;Al-Ghazali;Maimonides;Thomas Aquinas;Meister Eckhart;Francis of Assisi;Erasmus;Niccolò Machiavelli;Thomas More;Giordano Bruno;Francis Bacon;Thomas Hobbes;John Locke;George Berkeley;Gottfried Leibniz;Montesquieu;Denis Diderot;François de La Rochefoucauld;Jean de La Bruyère;Luc de Clapiers, Marquis de Vauvenargues;Nicolas Chamfort;Giambattista Vico;Cesare Beccaria;Adam Smith;Edmund Burke;Georg Christoph Lichtenberg;Friedrich Schiller;Novalis;Georg Wilhelm Friedrich Hegel;Ludwig Feuerbach;Alexis de Tocqueville;Auguste Comte;Margaret Fuller;Harriet Martineau;George Eliot;Leo Tolstoy;Fyodor Dostoevsky;Giacomo Leopardi;Henri-Frédéric Amiel;Charles Sanders Peirce;John Dewey;George Santayana;Henri Bergson;Miguel de Unamuno;María Zambrano;Rabindranath Tagore;Mahatma Gandhi;Sri Aurobindo;Swami Vivekananda;Jiddu Krishnamurti;Khalil Gibran;Kitaro Nishida;D. T. Suzuki;Shunryu Suzuki;Thích Nhất Hạnh;14th Dalai Lama;Lin Yutang;Alan Watts;Alfred North Whitehead;Edmund Husserl;Karl Jaspers;Gabriel Marcel;Maurice Merleau-Ponty;Emmanuel Levinas;Paul Ricœur;Gaston Bachelard;Hans-Georg Gadamer;Karl Popper;Isaiah Berlin;Theodor W. Adorno;Walter Benjamin;Erich Fromm;Viktor Frankl;Carl Jung;Edith Stein;Rosa Luxemburg;Antonio Gramsci;W. E. B. Du Bois;James Baldwin;Frantz Fanon;Léopold Sédar Senghor;Desmond Tutu;Chinua Achebe;Audre Lorde;Bell hooks;Martha Nussbaum;Amartya Sen;Paulo Freire;Octavio Paz;Jorge Luis Borges;Eduardo Galeano;José Martí;Umberto Eco;Emil Cioran;Michel Foucault;Susan Sontag;Mary Midgley;Philippa Foot;Joseph Campbell;Abraham Joshua Heschel;Thomas Merton;Hermann Hesse;Rainer Maria Rilke;Antoine de Saint-Exupéry;Marie von Ebner-Eschenbach;Baltasar Gracián`.split(";");
const SCENES=["calm","courage","freedom","time","self","others","doing","wonder"];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const hash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=(a*33^c)>>>0;b=(b*31+c)>>>0}return"x"+a.toString(36)+b.toString(36)};
const clean=s=>s.replace(/\[[^\]]{1,20}\]/g,"").replace(/\s+/g," ").replace(/\s+([.,;:!?])/g,"$1").trim();
// A phrase has to stand on its own: 1 or 2 whole sentences, in English, that don't lean on what came before
const good=q=>q.length>=28&&q.length<=170&&/^["“'‘]?[A-Z]/.test(q)&&/[.!?]["”'’]?$/.test(q)&&!/\.\.|…|[\[\]{}=<>|]|https?:|\d{3}|\bp\. |\bcf\./.test(q)
  &&!/^["“'‘]?(This|These|Those|He|She|They|His|Her|Their|Its|But|And|So|Such|Thus|However|Yet|Hence|Therefore|Moreover|For|Then|Here|There he|That|Also|Or|Nor|Which|In this|In that|On this|At this|The (latter|former|same)|It (was|has|had|did|does|will|can|may|must|seems))\b/.test(q)
  &&(q.match(/\b(the|is|of|to|and|a|in|not|you|we|that|be|are|it|who|what|no|one|all)\b/gi)||[]).length>=Math.max(2,q.split(" ").length/8)
  &&!/\b(rape|negro(es)?|jews?|jewish|savages?|whores?|suicide|slut|inferior race|nazis?|hitler|muslims?|homosexual\w*)\b/i.test(q)&&(q.match(/["“”]/g)||[]).length%2===0;
// The higher, the more it is a thought about life that stays with you. Names, dates, old words and stories count against it
const BIG=/\b(life|live|lives|living|love|loves|truth|true|freedom|free|happiness|happy|wisdom|wise|mind|soul|heart|self|yourself|oneself|ourselves|courage|fear|death|time|world|knowledge|know|learn|learning|think|thinking|thought|hope|friend|friendship|virtue|good|evil|beauty|silence|patience|anger|suffering|joy|peace|kindness|justice|nature|reason|change|begin|become|being|meaning|dream|dreams|human|humanity|character|understand|understanding|question|questions|doubt|future|past|present|moment|strength|failure|success|nothing|everything)\b/gi;
const score=p=>{const q=p.q,w=q.split(" ").length,big=new Set((q.match(BIG)||[]).map(x=>x.toLowerCase())).size,caps=(q.slice(1).match(/[^.!?“"'‘] [A-Z][a-z]+/g)||[]).filter(x=>!/God|I'|I’/.test(x)).length;
  return Math.min(big,4)*1.5+p.b*2+(w>=7&&w<=22?2:w>30?-2:0)+(/\b(we|our|us|you|your|one|no one|who|whoever|every|never|always)\b/i.test(q)?1:0)-caps*2-(/\b(was|were|had|said|did|replied|went|came|told|asked)\b/.test(q)?2:0)-(/\b(thou|thee|thy|hath|doth|unto|ye|tis|shalt|whilst|herein|thereof|yon)\b/i.test(q)?4:0)-(/\b(I|my|me)\b/.test(q)?1.5:0)-(/[;:]/.test(q)?.5:0)-(/\b(chapter|lord|king|emperor|theorem|proposition|state of affairs|bourgeois\w*|proletaria\w*)\b/i.test(q)?3:0)};
const BAD=/disput|misattrib|attribut|quot\w* (about|regarding|on )|^about|external|see also|references|notes|sources|criticism|dialogue|quotes by others|cited in|further reading|bibliograph|contents/i;

function read(html,name){
  const doc=new DOMParser().parseFromString(html.replace(/<br[^>]*>/g," "),"text/html"),root=doc.querySelector(".mw-parser-output")||doc.body,out=[];
  root.querySelectorAll("sup,style,figure,table,.toc,.mw-editsection,.navbox,.gallery").forEach(e=>e.remove());
  // The first lines of the page say who this is
  let about="";for(const p of root.children){if(/mw-heading|^H[23]$/.test(p.className+" "+p.tagName))break;if(p.tagName==="P"){about=clean(p.textContent).replace(/\s*\((?:[^()]|\([^()]*\))*\)/,m=>/\d/.test(m)&&m.length<60?m:"");if(about.length>40)break}}
  const end=about.search(/[a-zà-ÿ)]{4}\. [A-Z]|[a-zà-ÿ)]{2}\.$/);if(end>0)about=about.slice(0,about.indexOf(".",end)+1);if(about.length>190)about=about.slice(0,about.lastIndexOf(" ",180)).replace(/[,;:]$/,"")+"…";
  let skip=false,skip3=false,work="";
  for(const e of root.children){
    const H=/^H([2-4])$/.test(e.tagName)?e:e.querySelector(":scope > h2,:scope > h3,:scope > h4");
    if(H){const t=clean(H.textContent);if(H.tagName==="H2"){skip=BAD.test(t);skip3=false;work=/^(quotes|sourced|quotations)$/i.test(t)?"":t}else if(H.tagName==="H3"){skip3=BAD.test(t);work=t}continue}
    if(skip||skip3||e.tagName!=="UL")continue;
    for(const li of e.children){if(li.tagName!=="LI")continue;
      const sub=[...li.children].find(c=>/^(UL|DL)$/.test(c.tagName)),src=sub?clean(sub.querySelector("li,dd")?.textContent||""):"";sub?.remove();
      if(!src&&!work)continue;if(/attributed|misattributed|disputed|unsourced|as quoted by|about /i.test(src))continue;
      let s=work&&(/^(p|pp|ch|chapter|book|vol|§|section|part|line|no|aphorism)\b/i.test(src)||!src||src.length<12)?work+(src?", "+src:""):src;if(s.length>90)s=s.slice(0,s.lastIndexOf(" ",86)).replace(/[,;:(]$/,"")+"…";
      const all=clean(li.textContent),bold=[...li.querySelectorAll("b")].map(b=>clean(b.textContent));
      for(const q of new Set([...bold,all])){if(!good(q))continue;out.push({q,by:name.replace(/^Luc de Clapiers, Marquis de /,"").replace("Bell hooks","bell hooks"),s,n:about,u:"https://en.wikiquote.org/wiki/"+encodeURIComponent(name.replace(/ /g,"_")),b:bold.includes(q)?1:0})}}}
  return out.map(p=>({...p,v:score(p)})).filter(p=>p.v>=5).sort((a,b)=>b.v-a.v).slice(0,40)}

async function person(name){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);
  try{const r=await fetch("https://en.wikiquote.org/w/api.php?action=parse&prop=text&redirects=1&format=json&formatversion=2&origin=*&page="+encodeURIComponent(name),{signal:c.signal});
    if(!r.ok)throw Error(r.status);const j=await r.json();return j.parse?read(j.parse.text,name):[]}finally{clearTimeout(t)}}

// Asks n thinkers, leaving out those who came up lately. Gives up to 3 phrases of each, the best-known ones first
async function batch(n,recent,seen){
  const names=shuffle(WHO.filter(w=>!recent.includes(w))),got=[];let failed=0;
  while(got.length<n&&names.length&&failed<2){
    const R=await Promise.allSettled(names.splice(0,Math.min(6,n-got.length+1)).map(async w=>[w,await person(w)]));
    if(R.every(r=>r.status==="rejected"))failed++;
    for(const r of R){if(r.status!=="fulfilled")continue;const[w,L]=r.value,free=shuffle(L.filter(p=>!seen[hash(p.q.toLowerCase())]).slice(0,12)),mine=[];
      for(const p of free){if(mine.length===3)break;if(!mine.some(m=>m.q.includes(p.q)||p.q.includes(m.q)))mine.push(p)}
      if(mine.length)got.push([w,mine.map(({b,v,...p})=>{const id=hash(p.q.toLowerCase());return{id,...p,t:SCENES[parseInt(id.slice(-3),36)%8]}})])}}
  return got}
return{batch,person,WHO}})();
