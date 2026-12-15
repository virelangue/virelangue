// Moteur des virelangues : lexique API, règles de variante et génération.
// Ce fichier est la seule copie du moteur : la page le charge par <script src>, les tests par require.
// Aucune dépendance. Version semver des livraisons : voir AGENTS.md.
(function(root,factory){const VL=factory();if(typeof module==='object'&&module.exports)module.exports=VL;if(root)root.VL=VL})(typeof window!=='undefined'?window:null,()=>{
const VERSION='1.4.0';
const N=s=>s.normalize('NFD').replace(/ɡ/g,'g');
const isM=c=>/[\u0300-\u036f]/.test(c);
// Un segment garde ses diacritiques, sa longueur (ː) et, pour une diphtongue, sa seconde voyelle non syllabique (◌̯) : aɛ̯ est un seul son.
function grp(p,keep){const o=[];let tie=false;for(const c of N(p)){if(tie&&o.length){o[o.length-1]+=c;tie=false;continue}if(c==='ː'&&o.length){o[o.length-1]+=c;continue}if(isM(c)&&o.length){o[o.length-1]+=c;if(c==='\u0361')tie=true;if(c==='\u032f'&&o.length>1)o[o.length-2]+=o.pop()}else if(keep||!" .‿|'".includes(c))o.push(c)}return o}
const toks=p=>grp(p,false),segs=p=>grp(p,true);
// Voyelles longues et diphtongues du Québec, en syllabe finale fermée seulement (voir qcw).
const LONGV='iː yː uː aː ɑː ɛː ɔː œː ãː aɛ̯ ɑʊ̯ ɑɔ̯ oʊ̯ øʏ̯ aœ̯ ẽɪ̯̃ õʊ̯̃ œ̃ʏ̯̃';
const VOW=new Set(toks('i ɪ e ɛ a ɑ o ɔ u ʊ y ʏ ø œ ə ɑ̃ ɛ̃ ɔ̃ œ̃ ã ẽ õ '+LONGV));
const ELI=new Set([...VOW,'w','ɥ']);
const NAS=Object.fromEntries([['ɑ̃','ã'],['ɛ̃','ẽ'],['ɔ̃','õ']].map(([a,b])=>[N(a),N(b)]));
const LAX={i:'ɪ',y:'ʏ',u:'ʊ'},LONG=new Set(['ʁ','v','z','ʒ']),AFF=new Set(toks('i ɪ y ʏ j ɥ iː yː')),TS=N('t͡s'),DZ=N('d͡z');
// Allongement et diphtongaison du Québec (registre familier courant), voyelle de la syllabe finale fermée de chaque mot :
// - longue devant /ʁ/ en coda, devant /v z ʒ/ seuls en coda ou suivis de /ʁ/ (père, neige, rose, chèvre) ;
// - longue par nature : /ɑ o ø/, les nasales, et /ɛ/ écrit ê, aî, ai, ei (fête, laine, neige), quelle que soit la coda ;
// - /a/ devient /ɑ/ devant /ʁ/ final (char) ;
// - diphtongues : ɛː aɛ̯, ɑː ɑʊ̯ (ɑɔ̯ devant /ʁ/), ɔː ɑɔ̯ et œː aœ̯ devant /ʁ/ seulement, oː oʊ̯, øː øʏ̯, ẽː ẽɪ̯̃, õː õʊ̯̃, œ̃ː œ̃ʏ̯̃ ;
// - restent longues sans diphtongue : iː yː uː aː ãː, ɑː après /w/ (trottoir, boîte), et ɛː ɔː œː devant /v/ (chèvre, fleuve) ou /z ʒ/ pour ɔ œ.
const ILONG=new Set(toks('ɑ o ø ã ẽ õ œ̃'));
const DIPH=Object.fromEntries([['ɛ','aɛ̯'],['ɑ','ɑʊ̯'],['o','oʊ̯'],['ø','øʏ̯'],['ẽ','ẽɪ̯̃'],['õ','õʊ̯̃'],['œ̃','œ̃ʏ̯̃']].map(([a,b])=>[N(a),N(b)]));
const DIPHR={'ɑ':'ɑɔ̯','ɔ':'ɑɔ̯','œ':'aœ̯'},NODIPHV=new Set(['ɛ','ɔ','œ']);
// /ɛ/ long par l'orthographe (ê, aî, ai, ei, mais pas -eil), sauf quelques mots courts.
const SHORTE=new Set(['prête','prêt','bêche','extrême','êtes']);
const longE=w=>!!w&&!SHORTE.has(w.toLowerCase())&&/(?:ê|aî|ai|ei(?!l))[^aeiouyàâäéèêëîïôöûüù]*$/i.test(w.replace(/(?:e|es|ent)$/i,''));
function qcw(sg,hat,le){
  const a=sg.map(s=>NAS[s]||s),idx=[];a.forEach((s,i)=>{if(s!=='‿')idx.push(i)});
  if(hat){const i=a.indexOf('a');if(i>=0)a[i]='ɑ'}
  let lv=-1;for(let j=idx.length-1;j>=0;j--)if(VOW.has(a[idx[j]])){lv=j;break}
  if(lv>=0&&LAX[a[idx[lv]]]&&lv<idx.length-1&&!LONG.has(a[idx[lv+1]]))a[idx[lv]]=LAX[a[idx[lv]]];
  if(lv>=0&&lv<idx.length-1){
    const coda=idx.slice(lv+1).map(i=>a[i]),c0=coda[0];let v=a[idx[lv]];
    const byC=c0==='ʁ'||(LONG.has(c0)&&(coda.length===1||(coda.length===2&&coda[1]==='ʁ')));
    if(v!=='ə'&&v!=='e'&&!Object.values(LAX).includes(v)&&(byC||ILONG.has(v)||(v==='ɛ'&&le))){
      if(v==='a'&&c0==='ʁ')v='ɑ';
      const w=lv>0&&a[idx[lv-1]]==='w';
      a[idx[lv]]=(w&&v==='ɑ'?'ɑː':null)||(c0==='ʁ'&&DIPHR[v])||((v==='ɛ'&&c0==='v')||(NODIPHV.has(v)&&v!=='ɛ'&&c0!=='ʁ')?v+'ː':null)||DIPH[v]||v+'ː';
    }
  }
  for(let j=0;j<idx.length-1;j++){const c=a[idx[j]];if((c==='t'||c==='d')&&AFF.has(a[idx[j+1]]))a[idx[j]]=c==='t'?TS:DZ}
  return N(a.join(''));
}
const QC=(p,t,ov)=>{const ch=N(ov||p).split(' '),w=String(t||'').split(/\s+/),last=w[w.length-1];
  return ch.map((c,i)=>qcw(segs(c),!ov&&/â/.test(t||''),longE(w.length===ch.length?w[i]:i===ch.length-1?last:''))).join(' ')};
const CONS=[['p','pain'],['b','bon'],['t','tasse'],['d','dé'],['k','cou'],['g','gant'],['f','fil'],['v','vent'],['s','sel'],['z','zéro'],['ʃ','chat'],['ʒ','jus'],['m','mot'],['n','nez'],['ɲ','cygne'],['ʁ','roi'],['l','lune'],['j','paille'],['w','oui'],['ɥ','huit']];
const INV={fr:{c:CONS,v:[['i','lit'],['e','thé'],['ɛ','lait'],['a','patte'],['o','pot'],['ɔ','porte'],['u','loup'],['y','rue'],['ø','feu'],['œ','peur'],['ə','le'],['ɑ̃','an'],['ɔ̃','on'],['ɛ̃','vin'],['œ̃','un']]},
 qc:{c:[...CONS.slice(0,4),['t͡s','petit'],['d͡z','dur'],...CONS.slice(4,12),['t͡ʃ','chum'],['d͡ʒ','job'],...CONS.slice(12)],v:[['i','lit'],['ɪ','vite'],['e','thé'],['ɛ','lait'],['a','patte'],['ɑ','pâle'],['o','pot'],['ɔ','porte'],['u','loup'],['ʊ','poule'],['y','rue'],['ʏ','jupe'],['ø','feu'],['œ','peur'],['ə','le'],['ã','an'],['õ','on'],['ẽ','vin'],['œ̃','un'],
  ['iː','cuir'],['yː','mur'],['uː','ours'],['aː','plage'],['ɑː','trottoir'],['ɛː','chèvre'],['ɔː','loge'],['ãː','ange'],['aɛ̯','fête'],['ɑʊ̯','pâle'],['ɑɔ̯','bord'],['oʊ̯','rose'],['øʏ̯','creuse'],['aœ̯','cœur'],['ẽɪ̯̃','dinde'],['õʊ̯̃','ronde'],['œ̃ʏ̯̃','humble']]}};
for(const k in INV)for(const g of ['c','v'])INV[k][g]=INV[k][g].map(([p,e])=>[N(p),e]);
function E(t,p,ov){const ph=toks(p),pq=QC(p,t,ov);return {t,p:N(p),ph,pq,phq:toks(pq),v0:ELI.has(ph[0])}}
const list=s=>s.split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf('=');const[p,ov]=x.slice(i+1).split('|');return E(x.slice(0,i),p,ov)});
const adj=s=>s.split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const pre=x[0]==='+';if(pre)x=x.slice(1);const[m,f]=x.split('/');const[mt,mp]=m.split('=');let ft=mt,fp=mp;if(f){const[a,b]=f.split('=');ft=a;fp=b||mp}return {pre,m:E(mt,mp),f:E(ft,fp)}});

// ===== Morphologie : graphie → API, conjugaison, flexion, dérivation, métamots =====
// Aucune liste de formes : des racines (modèles du 3e groupe, exceptions) et des règles. Couverture mesurée par tools/couverture.js.
const M=(()=>{
// ---------- graphie → API ----------
const VL = 'aeiouyàâäéèêëîïôöûüùœæ';
const isVL = c => !!c && VL.includes(c);
const FRONT = 'eiyéèêëîï';
const inF = ch => !!ch && FRONT.includes(ch);
// Mots dont la prononciation échappe aux règles (racines, pas formes fléchies) : graphie=API.
const EXC = Object.fromEntries(`monsieur=məsjø,messieurs=mesjø,femme=fam,femmes=fam,oignon=ɔɲɔ̃,second=səgɔ̃,seconde=səgɔ̃d,secondes=səgɔ̃d,est=ɛ,et=e,fils=fis,œil=œj,yeux=jø,pays=pei,paysan=peizɑ̃,paysanne=peizan,abbaye=abei,août=ut,automne=otɔn,examen=ɛgzamɛ̃,solennel=sɔlanɛl,ennemi=ɛnmi,ennemie=ɛnmi,hier=ijɛʁ,clef=kle,cerf=sɛʁ,nerf=nɛʁ,gentil=ʒɑ̃ti,outil=uti,fusil=fyzi,sourcil=suʁsi,persil=pɛʁsi,nombril=nɔ̃bʁi,chenil=ʃəni,fournil=fuʁni,ville=vil,mille=mil,tranquille=tʁɑ̃kil,village=vilaʒ,million=miljɔ̃,milliard=miljaʁ,oui=wi,ouest=wɛst,un=œ̃,eu=y,eue=y,eus=y,eues=y,tous=tus,plus=ply,os=ɔs,ours=uʁs,bus=bys,as=ɑs,sens=sɑ̃s,six=sis,dix=dis,huit=ɥit,sept=sɛt,vingt=vɛ̃,cinq=sɛ̃k,but=byt,net=nɛt,chut=ʃyt,zut=zyt,brut=bʁyt,fat=fat,mat=mat,dot=dɔt,est=ɛ,œufs=ø,bœufs=bø,aquarium=akwaʁjɔm,album=albɔm,maximum=maksimɔm,minimum=minimɔm,forum=fɔʁɔm,club=klœb,sandwich=sɑ̃dwitʃ,parking=paʁkiŋ,cactus=kaktys,virus=viʁys,bonus=bɔnys,campus=kɑ̃pys,atlas=atlas,hélas=elas,tennis=tenis,maïs=mais,oasis=ɔazis,iris=iʁis,lys=lis,vis=vis,jadis=ʒadis,mars=maʁs,mœurs=mœʁ,gars=ga,fusils=fyzi,outils=uti,cap=kap,slip=slip,stop=stɔp,grog=gʁɔg,gang=gɑ̃g,zigzag=zigzag,donc=dɔ̃k,blanc=blɑ̃,banc=bɑ̃,franc=fʁɑ̃,flanc=flɑ̃,tabac=taba,estomac=ɛstɔma,porc=pɔʁ,caoutchouc=kautʃu,croc=kʁo,escroc=ɛskʁo,accroc=akʁo,broc=bʁo,clerc=klɛʁ,respect=ʁɛspɛ,aspect=aspɛ,suspect=syspɛ,instinct=ɛ̃stɛ̃,distinct=distɛ̃,exact=ɛgzakt,tact=takt,contact=kɔ̃takt,intact=ɛ̃takt,abject=abʒɛkt,direct=diʁɛkt,correct=kɔʁɛkt,strict=stʁikt,district=distʁikt,verdict=vɛʁdikt,rapt=ʁapt,concept=kɔ̃sɛpt,sept=sɛt,compte=kɔ̃t,comptes=kɔ̃t,dompter=dɔ̃te,sculpter=skylte,baptême=batɛm,condamner=kɔ̃dane,automnal=otɔnal,amen=amɛn,pollen=pɔlɛn,abdomen=abdɔmɛn,spécimen=spesimɛn,lichen=likɛn,gluten=glytɛn,hymen=imɛn,dolmen=dɔlmɛn,orchestre=ɔʁkɛstʁ,chorale=kɔʁal,chœur=kœʁ,écho=eko,chaos=kao,psychologie=psikɔlɔʒi,technique=tɛknik,yacht=jɔt,jazz=dʒaz,week-end=wikɛnd,whisky=wiski,wagon=vagɔ̃,taon=tɑ̃,paon=pɑ̃,faon=fɑ̃,poêle=pwal,moelle=mwal,moelleux=mwalø,fœtus=fetys,œsophage=ezɔfaʒ,femmelette=famlɛt,solennité=sɔlanite,hennir=aniʁ,dessus=dəsy,dessous=dəsu,ressembler=ʁəsɑ̃ble,ressentir=ʁəsɑ̃tiʁ,resserrer=ʁəseʁe,ressource=ʁəsuʁs,ressort=ʁəsɔʁ,ressortir=ʁəsɔʁtiʁ,ressusciter=ʁesysite,cueillir=kœjiʁ,orgueil=ɔʁgœj,accueil=akœj,recueil=ʁəkœj,cercueil=sɛʁkœj,écueil=ekœj,aiguille=egɥij,aiguiser=egize,linguiste=lɛ̃gɥist,ambiguïté=ɑ̃bigɥite,aiguë=egy,ambiguë=ɑ̃bigy,arguer=aʁgɥe,équateur=ekwatœʁ,quatuor=kwatɥɔʁ,square=skwaʁ,aquatique=akwatik,juin=ʒɥɛ̃,huile=ɥil,quiche=kiʃ,shampooing=ʃɑ̃pwɛ̃,zoo=zo,alcool=alkɔl,coopérer=kɔɔpeʁe,cool=kul,football=futbol,baby=bebi,hobby=ɔbi,rugby=ʁygbi,city=siti,curry=kyʁi,jury=ʒyʁi,poney=pɔnɛ,hockey=ɔkɛ,jockey=ʒɔkɛ,volley=vɔlɛ,golf=gɔlf,sport=spɔʁ,short=ʃɔʁt,boxer=bɔkse,gens=ʒɑ̃,ail=aj,ex=ɛks,deuxième=døzjɛm,sixième=sizjɛm,dixième=dizjɛm,soixante=swasɑ̃t,bruxelles=bʁysɛl,auxerre=osɛʁ,exprès=ɛkspʁɛ,express=ɛkspʁɛs,ananas=anana,cassis=kasis,mas=ma,lis=lis,tamis=tami,gratis=gʁatis,laps=laps,biceps=bisɛps,mœurs=mœʁ,ours=uʁs,fœhn=føn,asthme=asm,isthme=ism,schéma=ʃema,schizophrène=skizɔfʁɛn,orchidée=ɔʁkide,archéologie=aʁkeɔlɔʒi,chlore=klɔʁ,chrétien=kʁetjɛ̃,christ=kʁist`.split(',').map(x => x.split('=')));
// Fins muettes de mot : s pluriel, x, t, d, p, g (après voyelle ou consonne), e, es, ent (verbe à la 3e du pluriel).
const SIL_CONS = 'sxtdpgz';
// Consonnes finales prononcées par défaut : c, f, l, r, q, k, b.
const PRON_FINAL = 'cflrqkb';
const LR = 'lr', OBST = 'pbtdkgfvc';
const VPL = { a: 1, e: 1, i: 1, o: 1, u: 1, y: 1 };

function g2p(word, opt = {}) {
  const w0 = String(word).toLowerCase().normalize('NFC').trim();
  if (!w0) return '';
  if (/[\s]/.test(w0)) return w0.split(/\s+/).map(x => g2p(x, opt)).join(' ');
  if (w0.includes('-')) return w0.split('-').filter(Boolean).map(x => g2p(x, opt)).join('');
  if (!opt.verb && EXC[w0] !== undefined) return EXC[w0];
  let w = w0.replace(/['’]/g, '');
  // Verbe à la 3e personne du pluriel : -ent est muet.
  let tail = '';
  if (opt.p6 && /[^a]ent$/.test(w) && !/ient$/.test(w.slice(-4)) || opt.p6 && /(?:[^a]|^)ient$/.test(w)) { /* traité plus bas */ }
  // -ent muet de la 3e du pluriel : la forme se lit comme si elle finissait par un e muet (parlent comme parle).
  if (/ent$/.test(w) && (!!opt.p6 || !opt.verb && /(?:aient|[èi]rent|urent|ssent|inrent)$/.test(w))) w = w.slice(0, -2);
  const p6 = false;
  const L = w.length;
  const c = [...w], out = [];
  const at = i => (i < L && i >= 0 ? c[i] : '');
  const rest = i => w.slice(i);
  const nV = (() => { let n = 0; for (let i = 0; i < L; i++) if (isVL(c[i]) && !(c[i] === 'e' && i === L - 1) && !isVL(c[i - 1])) n++; return n; })();
  // la suite de i jusqu'à la fin n'est faite que de lettres muettes
  const silentFrom = i => {
    const r = rest(i);
    return r === '' || r === 'e' || r === 'es' || /^[sxtdpgz]+$/.test(r);
  };
  const finalCons = i => { const r = rest(i + 1); return r === '' || r === 's'; };
  const prevOutV = () => out.length && /[aeiouyɑɛɔøœəɛ̃ɑ̃ɔ̃œ̃]$/.test(out[out.length - 1]);
  const nasalAt = k => (at(k) === 'n' || at(k) === 'm') && !isVL(at(k + 1)) && at(k + 1) !== 'n' && at(k + 1) !== 'm' && at(k + 1) !== 'h';
  const clusterBefore = i => !!at(i - 1) && !!at(i - 2) && LR.includes(at(i - 1)) && OBST.includes(at(i - 2)); // pl, tr, cr…
  const muteE = k => at(k) === 'e' && isVL(at(k - 1)) && (silentFrom(k) || at(k + 1) && !isVL(at(k + 1)) && at(k + 1) !== 'z' && isVL(at(k + 2)));
  const vowelAhead = k => isVL(at(k)) && !(at(k) === 'e' && silentFrom(k)) && !muteE(k);
  const fv = c.findIndex(isVL);
  let i = 0;
  const push = (p, n) => { out.push(p); i += n; };
  while (i < L) {
    const ch = c[i], s = rest(i), nx = at(i + 1);
    // ---- voyelles ----
    if (s.startsWith('eau')) { push('o', 3); continue; }
    if (s.startsWith('emment') && i + 6 === L) { push('amɑ̃', 6); continue; }
    if (/^(?:âill)/.test(s)) { push('aj', 4); continue; }
    if (/^(?:ai|aî|ei|eî)/.test(s)) {
      if (s.startsWith('aill') || s.startsWith('eill')) { push(ch === 'a' ? 'aj' : 'ɛj', 4); continue; }
      if (/^ls?$/.test(rest(i + 2))) { push(ch === 'a' ? 'aj' : 'ɛj', 3); continue; }
      if (nasalAt(i + 2)) { push('ɛ̃', 3); continue; }
      if (opt.verb && i + 2 === L && ch === 'a') { push('e', 2); continue; }
      push('ɛ', 2); continue;
    }
    if ((s.startsWith('ay') || s.startsWith('ey')) && isVL(at(i + 2))) { push('ɛj', 2); continue; }
    if (s.startsWith('oy') && isVL(at(i + 2))) { push('waj', 2); continue; }
    if (s.startsWith('uy') && isVL(at(i + 2))) { push('ɥij', 2); continue; }
    if (/^o[iî]/.test(s)) { if (nasalAt(i + 2)) { push('wɛ̃', 3); continue; } push('wa', 2); continue; }
    if (/^o[uùû]/.test(s)) {
      if (s.startsWith('ouill')) { push('uj', 5); continue; }
      if (at(i + 2) === 'i' && vowelAhead(i + 3)) { push('u', 2); continue; }
      if (vowelAhead(i + 2) && !clusterBefore(i)) { push('w', 2); continue; }
      push('u', 2); continue;
    }
    if (/^(?:eu|eû|œu)/.test(s) || ch === 'œ') {
      const n = ch === 'œ' && nx !== 'u' ? 1 : 2;
      if (/^(?:euill|œill)/.test(s)) { push('œj', 5); continue; }
      if (/^(?:euil|œil)s?$/.test(s)) { push('œj', s.length); continue; }
      if (ch === 'e' && nasalAt(i + 2)) { /* "eun" rare */ }
      const k = i + n, r = rest(k);
      let v = 'ø';
      if (at(k) === 'r' || at(k) === 'f' || at(k) === 'l' && at(k + 1) !== 'l' || at(k) === 'v' && /^ve?s?$/.test(r)) v = 'œ';
      else if (at(k) && !isVL(at(k)) && !'sztx'.includes(at(k)) && /^.(?:e|es)?$/.test(r) && r.length > 1) v = 'œ';
      else if (/^(?:ne|nes|pl|bl|gl|pt)/.test(r)) v = 'œ';
      push(v, n); continue;
    }
    if (ch === 'a' || ch === 'à' || ch === 'â') {
      if (ch === 'a' && s.startsWith('aon')) { push('ɑ̃', 3); continue; }
      if (s.startsWith('au')) { push('o', 2); continue; }
      if (ch !== 'à' && nasalAt(i + 1)) { push('ɑ̃', 2); continue; }
      push('a', 1); continue;
    }
    if (ch === 'é') { push('e', 1); continue; }
    if (ch === 'è' || ch === 'ê' || ch === 'ë') { if (ch === 'ë' && prevOutV()) { i++; continue; } push('ɛ', 1); continue; }
    if (ch === 'i' || ch === 'î' || ch === 'ï' || (ch === 'y' && !isVL(at(i - 1)))) {
      if ((ch === 'i' || ch === 'y') && s.length >= 2 && nasalAt(i + 1)) { push('ɛ̃', 2); continue; }
      if (ch === 'i' && s.startsWith('ill') && i > 0) {
        const pre = rest(0).slice(0, i + 3);
        push(/(?:^mi|^vi|tranqui|[st]ti|sci|^pupi|^li)ll$/.test(pre) || /^(?:kilo|bi|tri|demi|sur|sous)?mill/.test(w) && /mill$/.test(pre) || /vill(?:e|es)$/.test(w) && rest(i + 3) === (w.endsWith('s') ? 'es' : 'e') ? 'il' : 'ij', 3); continue;
      }
      if (ch === 'i' && s.startsWith('il') && finalCons(i + 1) && i > 0) { push('il', 2); continue; }
      if (ch === 'i' && s.startsWith('ien') && nasalAt(i + 2)) {
        const t = rest(i + 3);
        if (/^[tc]/.test(t) && !/(?:^|main|sou|ob|re|dé|con|abs|appar|entre|at|per|pré|ad|circon|sub|sur|inter|par|contre|de|pro|ap)[tv]$/.test(rest(0).slice(0, i))) { push(at(i - 1) === 'c' && t[0] === 'c' ? 'jɑ̃' : 'jɑ̃', 3); continue; }
        push(clusterBefore(i) ? 'ijɛ̃' : 'jɛ̃', 3); continue;
      }
      if (vowelAhead(i + 1) && i > 0 && /j$/.test(out[out.length - 1] || '') && ch === 'i') { push('', 1); continue; }
      if (vowelAhead(i + 1) && i > 0 && at(i + 1) !== 'i') { push(clusterBefore(i) ? 'ij' : 'j', 1); continue; }
      if (ch === 'y' && i === 0 && isVL(nx)) { push('j', 1); continue; }
      push('i', 1); continue;
    }
    if (ch === 'y' && i === L - 1 && at(i - 1) === 'a') { out[out.length - 1] = out[out.length - 1].replace(/a$/, 'ɛ'); i++; continue; }
    if (ch === 'y') { // y après voyelle (déjà traité par ay/oy/uy) : yod
      push(isVL(nx) ? 'j' : 'i', 1); continue;
    }
    if (ch === 'o' || ch === 'ô' || ch === 'ö') {
      if (ch === 'o' && nasalAt(i + 1)) { if (s.startsWith('um') && false) {} push('ɔ̃', 2); continue; }
      if (ch === 'ô') { push('o', 1); continue; }
      const k = i + 1;
      if (silentFrom(k)) { push('o', 1); continue; }
      if ((at(k) === 's' || at(k) === 'z') && isVL(at(k + 1))) { push('o', 1); continue; }
      if (s.startsWith('otion') || s.startsWith('osion')) { push('o', 1); continue; }
      push('ɔ', 1); continue;
    }
    if (ch === 'u' && /[cg]/.test(at(i - 1)) && s.startsWith('ueil')) { push('œj', s.startsWith('ueill') ? 5 : 4); continue; }
    if (ch === 'u' || ch === 'û' || ch === 'ù' || ch === 'ü') {
      if (ch === 'u' && nasalAt(i + 1)) {
        if (s === 'um' || s === 'ums') { push('ɔm', s.length); continue; }
        push('œ̃', 2); continue;
      }
      if (ch === 'u' && s.startsWith('ui')) { push(clusterBefore(i) ? 'ɥ' : 'ɥ', 1); continue; }
      if (vowelAhead(i + 1) && !clusterBefore(i) && i > 0) { push('ɥ', 1); continue; }
      push('y', 1); continue;
    }
    if (ch === 'e') {
      const r = rest(i + 1), n1 = at(i + 1), n2 = at(i + 2);
      if (muteE(i) && !(r === 'r' || r === 'z')) { push('', 1); continue; }
      // e final ou suivi de lettres muettes
      if (r === '' || r === 's' && nV > 1 || (p6 && r === '')) {
        if (nV <= 1 && i === fv && i > 0 && !isVL(at(i - 1))) push(r === 's' ? 'e' : 'ə', 1 + r.length);
        else push('', 1 + r.length);
        continue;
      }
      if (r === 's' && nV <= 1 && i === fv) { push('e', 2); continue; }
      if (r === 'z' || r === 'd' || r === 'ds') { push('e', 1 + r.length); continue; }
      if ((r === 'r' || r === 'rs') && c.slice(0, i).some(isVL)) {
        if (i === 0) { push('ɛʁ', 1 + r.length); continue; }
        push('e', 1 + r.length); continue;
      }
      if (r === 't' || r === 'ts') { push(nV <= 1 && i === 0 ? 'e' : 'ɛ', 1 + r.length); continue; }
      if (nasalAt(i + 1)) {
        if (i === 0 && (n2 === 'n' || n2 === 'm')) { }
        const after = rest(i + 2);
        if (out.length && /j$/.test(out[out.length - 1]) || /e$/.test(out[out.length - 1] || '')) { push('ɛ̃', 2); continue; }
        if ((after === '' || after === 's') && n1 === 'n' && nV > 1 && /[^aeiouy]$/.test('')) { }
        push('ɑ̃', 2); continue;
      }
      if (i === 0 && (s.startsWith('enn') || s.startsWith('emm') || n1 === 'n' && isVL(n2))) { push('ɑ̃', 1); continue; }
      if (n1 === 'x') { push('ɛ', 1); continue; }
      // e + consonne finale prononcée : ɛ
      if (!isVL(n1) && n1 && finalCons(i + 1) && PRON_FINAL.includes(n1)) { push('ɛ', 1); continue; }
      // e + deux consonnes (hors groupe consonne + l/r, digrammes) : ɛ
      if (!isVL(n1) && n1 && !isVL(n2) && n2) {
        const dig = /^(?:ch|ph|th|gn|qu|gu)/.test(r);
        const clus = OBST.includes(n1) && LR.includes(n2) && n1 !== n2;
        if (!dig && !clus) {
          if (n1 === 's' && n2 === 's' && i === 1 && c[0] === 'r') { push('ə', 1); continue; }
          if (n1 === 's' && n2 === 's' && i === 1 && c[0] === 'd') { push('e', 1); continue; }
          push(i === fv && n1 === n2 && !/^(?:e|es|ent)?$/.test(c.slice(i + 3).join('')) ? 'e' : 'ɛ', 1); continue;
        }
      }
      if (n1 === 'r' && finalCons(i + 1)) { push('ɛ', 1); continue; }
      push('ə', 1); continue;
    }
    // ---- consonnes ----
    if (ch === 'c') {
      if (nx === 'h') {
        if (/^ch[rl]/.test(s)) { push('k', 2); continue; }
        push('ʃ', 2); continue;
      }
      if (nx === 'q') { push('k', at(i + 2) === 'u' ? 3 : 2); continue; }
      if (nx === 'k') { push('k', 2); continue; }
      if (nx === 'c') { if (inF(at(i + 2))) { push('ks', 2); continue; } push('k', 2); continue; }
      if (i === 3 && /^second/.test(w)) { push('g', 1); continue; }
      if (inF(nx)) { push('s', 1); continue; }
      if (finalCons(i) && i === L - 1 && nV >= 1 && /n$/.test(rest(0).slice(0, i))) { push('', 1); continue; }
      push('k', 1); continue;
    }
    if (ch === 'ç') { push(at(i - 1) === 's' ? '' : 's', 1); continue; }
    if (ch === 'g') {
      if (nx === 'n') { push('ɲ', 2); continue; }
      if (s.startsWith('gueil')) { push('gœj', s.startsWith('gueill') ? 6 : 5); continue; }
      if (nx === 'u' && isVL(at(i + 2))) { if (at(i + 2) === 'ë') { push('gy', 3); continue; } push('g', 2); continue; }
      if (nx === 'e' && /[aoâô]/.test(at(i + 2))) { push('ʒ', 2); continue; }
      if (nx === 'g') { push(inF(at(i + 2)) ? 'gʒ' : 'g', 2); continue; }
      if (inF(nx)) { push('ʒ', 1); continue; }
      if (finalCons(i) && i >= L - 2) { push('', 1 + (rest(i + 1) === 's' ? 1 : 0)); continue; }
      push('g', 1); continue;
    }
    if (ch === 'q') { if (nx === 'u' && /(?:^quadr|^quatu|^aqua|^équat|^équa(?:teur|tion)|^quinqu|^quartz)/.test(w) && /^qu[ae]/.test(s)) { push('kw', 2); continue; } push('k', nx === 'u' ? 2 : 1); continue; }
    if (ch === 's') {
      if (i === 2 && /^dés[aeiouyéèh]/.test(w)) { push('z', 1); continue; }
      if (nx === 'c' && inF(at(i + 2))) { push('s', 2); continue; }
      if (s.startsWith('sch')) { push('ʃ', 3); continue; }
      if (nx === 'h') { push('ʃ', 2); continue; }
      if (nx === 's') { push('s', 2); continue; }
      if (i === L - 1) { push('', 1); continue; }
      if (i > 0 && isVL(at(i - 1)) && isVL(nx)) { push('z', 1); continue; }
      push('s', 1); continue;
    }
    if (ch === 't') {
      if (nx === 'h') { push('t', 2); continue; }
      if (nx === 't') { push('t', 2); continue; }
      if (s.startsWith('tch')) { push('tʃ', 3); continue; }
      if (!(opt.verb && /^i(?:ons|ez)$/.test(rest(i + 1))) && nx === 'i' && /^ti(?:on|el|eu|al|a[^ʁ]|en|eux)/.test(s) && !/(?:^|main|sou|ob|re|dé|con|abs|appar|entre|at|per|pré|ad|contre|de|pro|ap)$/.test(rest(0).slice(0, i)) && i > 0 && !/[sx]/.test(at(i - 1))) { push('s', 1); continue; }
      if (finalCons(i)) { push('', 1 + (rest(i + 1) === 's' ? 1 : 0)); continue; }
      push('t', 1); continue;
    }
    if (ch === 'x') {
      if (i === L - 1) { push(/[ae]$/.test(rest(0).slice(0, i)) && !/(?:au|eu|ou)$/.test(rest(0).slice(0, i)) ? 'ks' : '', 1); continue; }
      if (nx === 'c' && inF(at(i + 2))) { push('ks', 2); continue; }
      if (at(i - 1) === 'e' && (isVL(nx) || nx === 'h') && /^(?:h|r|ré|in|pré|co|sur|sous|ré|r)?$/.test(rest(0).slice(0, i - 1))) { push('gz', 1); continue; }
      if (i === 3 && /^(?:inex|hex)/.test(w) && isVL(nx)) { push('gz', 1); continue; }
      push('ks', 1); continue;
    }
    if (ch === 'p') {
      if (nx === 'h') { push('f', 2); continue; }
      if (nx === 'p') { push('p', 2); continue; }
      if (nx === 't' && (at(i - 1) === 'm' && at(i - 2) !== 'm' || /(?:bapt|sept)/.test(w) && at(i - 1) === 'a' | at(i - 1) === 'e')) { if (at(i - 1) === 'm' || /bapt|sept/.test(w)) { push('', 1); continue; } }
      if (finalCons(i)) { push('', 1 + (rest(i + 1) === 's' ? 1 : 0)); continue; }
      push('p', 1); continue;
    }
    if (ch === 'h') { push('', 1); continue; }
    if (ch === 'r') { push('ʁ', nx === 'r' ? 2 : nx === 'h' ? 2 : 1); continue; }
    if (ch === 'l') { push('l', nx === 'l' ? 2 : 1); continue; }
    if (ch === 'd') { if (finalCons(i)) { push('', 1 + (rest(i + 1) === 's' ? 1 : 0)); continue; } push('d', nx === 'd' ? 2 : 1); continue; }
    if (ch === 'z') { if (finalCons(i) && i > 1) { push('', 1); continue; } push('z', nx === 'z' ? 2 : 1); continue; }
    if (ch === 'j') { push('ʒ', 1); continue; }
    if (ch === 'w') { push('w', 1); continue; }
    if (ch === 'k') { push('k', 1); continue; }
    if (ch === 'b') { push((nx === 's' || nx === 't') && i > 0 ? 'p' : 'b', nx === 'b' ? 2 : 1); continue; }
    if (ch === 'f') { push('f', nx === 'f' ? 2 : 1); continue; }
    if (ch === 'v') { push('v', 1); continue; }
    if (ch === 'm') { push('m', nx === 'm' ? 2 : 1); continue; }
    if (ch === 'n') { push('n', nx === 'n' ? 2 : 1); continue; }
    push('', 1); // caractère inconnu
  }
  let p = out.join('');
  // Effacement du e muet : voyelle + une consonne + ə + consonne (samedi, achetons).
  p = elide(p);
  return p.normalize('NFD').replace(/ɡ/g, 'g').replace(/ɑ(?!\u0303)/g, 'a');
}
const PV = /[aeiouyɑɛɔøœə]/;
function elide(p) {
  const s = [...p.normalize('NFC')];
  const isV = x => /[aeiouyɑɛɔøœəɛ̃ɑ̃ɔ̃œ̃]/.test(x) || x === '̃';
  for (let i = 2; i < s.length - 1; i++) {
    if (s[i] !== 'ə') continue;
    const a = s[i - 1], b = s[i - 2], d = s[i + 1];
    if (!isV(a) && a !== 'j' && a !== 'w' && a !== 'ɥ' && (isV(b)) && !isV(d) && d !== undefined) { s.splice(i, 1); i--; }
  }
  return s.join('');
}

// ---------- conjugaison par temps primitifs ----------

// Modèles du 3e groupe et des irréguliers, désignés par une fin d'infinitif (la plus longue gagne ; ^ = infinitif exact).
// fin=prés.1sg|prés.3sg|prés.1pl|prés.3pl|passé simple 3sg|participe passé|radical du futur[|options]
// Options : subj:radical(/radical de nous-vous), 2pl:forme, imp:2sg/1pl/2pl, ppr:participe présent, api:avant>après.
const MOD = `partir=pars|part|partons|partent|partit|parti|partir
sortir=sors|sort|sortons|sortent|sortit|sorti|sortir
mentir=mens|ment|mentons|mentent|mentit|menti|mentir
sentir=sens|sent|sentons|sentent|sentit|senti|sentir
servir=sers|sert|servons|servent|servit|servi|servir
dormir=dors|dort|dormons|dorment|dormit|dormi|dormir
vêtir=vêts|vêt|vêtons|vêtent|vêtit|vêtu|vêtir
venir=viens|vient|venons|viennent|vint|venu|viendr
tenir=tiens|tient|tenons|tiennent|tint|tenu|tiendr
courir=cours|court|courons|courent|courut|couru|courr
mourir=meurs|meurt|mourons|meurent|mourut|mort|mourr
ouvrir=ouvre|ouvre|ouvrons|ouvrent|ouvrit|ouvert|ouvrir
offrir=offre|offre|offrons|offrent|offrit|offert|offrir
souffrir=souffre|souffre|souffrons|souffrent|souffrit|souffert|souffrir
cueillir=cueille|cueille|cueillons|cueillent|cueillit|cueilli|cueiller
saillir=saille|saille|saillons|saillent|saillit|sailli|saillir
^faillir=faillis|faillit|faillissons|faillissent|faillit|failli|faillir
défaillir=défaille|défaille|défaillons|défaillent|défaillit|défailli|défaillir
bouillir=bous|bout|bouillons|bouillent|bouillit|bouilli|bouillir
fuir=fuis|fuit|fuyons|fuient|fuit|fui|fuir
quérir=quiers|quiert|quérons|quièrent|quit|quis|querr
^ouïr=ois|oit|oyons|oient|ouït|ouï|ouïr
cevoir=çois|çoit|cevons|çoivent|çut|çu|cevr
^devoir=dois|doit|devons|doivent|dut|dû|devr
redevoir=redois|redoit|redevons|redoivent|redut|redû|redevr
voir=vois|voit|voyons|voient|vit|vu|verr
prévoir=prévois|prévoit|prévoyons|prévoient|prévit|prévu|prévoir
pourvoir=pourvois|pourvoit|pourvoyons|pourvoient|pourvut|pourvu|pourvoir
pouvoir=peux|peut|pouvons|peuvent|put|pu|pourr|subj:puiss
vouloir=veux|veut|voulons|veulent|voulut|voulu|voudr|subj:veuill/voul|imp:veuille/veuillons/veuillez
savoir=sais|sait|savons|savent|sut|su|saur|subj:sach|imp:sache/sachons/sachez|ppr:sachant
valoir=vaux|vaut|valons|valent|valut|valu|vaudr|subj:vaill/val
prévaloir=prévaux|prévaut|prévalons|prévalent|prévalut|prévalu|prévaudr
^falloir=-|faut|-|-|fallut|fallu|faudr|subj:faill
pleuvoir=-|pleut|-|pleuvent|plut|plu|pleuvr|ppr:pleuvant
mouvoir=meus|meut|mouvons|meuvent|mut|mû|mouvr
émouvoir=émeus|émeut|émouvons|émeuvent|émut|ému|émouvr
promouvoir=promeus|promeut|promouvons|promeuvent|promut|promu|promouvr
asseoir=assieds|assied|asseyons|asseyent|assit|assis|assiér
endre=ends|end|endons|endent|endit|endu|endr
andre=ands|and|andons|andent|andit|andu|andr
ondre=onds|ond|ondons|ondent|ondit|ondu|ondr
erdre=erds|erd|erdons|erdent|erdit|erdu|erdr
ordre=ords|ord|ordons|ordent|ordit|ordu|ordr
prendre=prends|prend|prenons|prennent|prit|pris|prendr
attre=ats|at|attons|attent|attit|attu|attr
mettre=mets|met|mettons|mettent|mit|mis|mettr
indre=ins|int|ignons|ignent|ignit|int|indr
ompre=omps|ompt|ompons|ompent|ompit|ompu|ompr
vaincre=vaincs|vainc|vainquons|vainquent|vainquit|vaincu|vaincr
aître=ais|aît|aissons|aissent|ut|u|aîtr
^naître=nais|naît|naissons|naissent|naquit|né|naîtr
renaître=renais|renaît|renaissons|renaissent|renaquit|rené|renaîtr
^croître=croîs|croît|croissons|croissent|crût|crû|croîtr
croître=croîs|croît|croissons|croissent|crut|crû|croîtr
accroître=accroîs|accroît|accroissons|accroissent|accrut|accru|accroîtr
uire=uis|uit|uisons|uisent|uisit|uit|uir
nuire=nuis|nuit|nuisons|nuisent|nuisit|nui|nuir
luire=luis|luit|luisons|luisent|luit|lui|luir
dire=dis|dit|disons|disent|dit|dit|dir
^dire=dis|dit|disons|disent|dit|dit|dir|2pl:dites
redire=redis|redit|redisons|redisent|redit|redit|redir|2pl:redites
maudire=maudis|maudit|maudissons|maudissent|maudit|maudit|maudir
lire=lis|lit|lisons|lisent|lut|lu|lir
crire=cris|crit|crivons|crivent|crivit|crit|crir
rire=ris|rit|rions|rient|rit|ri|rir
suffire=suffis|suffit|suffisons|suffisent|suffit|suffi|suffir
confire=confis|confit|confisons|confisent|confit|confit|confir
boire=bois|boit|buvons|boivent|but|bu|boir
croire=crois|croit|croyons|croient|crut|cru|croir
faire=fais|fait|faisons|font|fit|fait|fer|subj:fass|2pl:faites|api:fɛz>fəz
plaire=plais|plaît|plaisons|plaisent|plut|plu|plair
taire=tais|tait|taisons|taisent|tut|tu|tair
traire=trais|trait|trayons|traient|-|trait|trair
vivre=vis|vit|vivons|vivent|vécut|vécu|vivr
suivre=suis|suit|suivons|suivent|suivit|suivi|suivr
braire=brais|brait|brayons|braient|-|brait|brair
foutre=fous|fout|foutons|foutent|-|foutu|foutr
clure=clus|clut|cluons|cluent|clut|clu|clur
occlure=occlus|occlut|occluons|occluent|occlut|occlus|occlur
inclure=inclus|inclut|incluons|incluent|inclut|inclus|inclur
soudre=sous|sout|solvons|solvent|solut|solu|soudr
absoudre=absous|absout|absolvons|absolvent|absolut|absous|absoudr
dissoudre=dissous|dissout|dissolvons|dissolvent|dissolut|dissous|dissoudr
coudre=couds|coud|cousons|cousent|cousit|cousu|coudr
moudre=mouds|moud|moulons|moulent|moulut|moulu|moudr
^clore=clos|clôt|closons|closent|-|clos|clor
clore=clos|clot|closons|closent|-|clos|clor
circoncire=circoncis|circoncit|circoncisons|circoncisent|circoncit|circoncis|circoncir
surseoir=sursois|sursoit|sursoyons|sursoient|sursit|sursis|surseoir
^être=suis|est|sommes|sont|fut|été|ser|subj:soi/soy|imp:sois/soyons/soyez|ppr:étant|pres:suis/es/est/sommes/êtes/sont|impf:ét|subjp:sois/sois/soit/soyons/soyez/soient
^avoir=ai|a|avons|ont|eut|eu|aur|imp:aie/ayons/ayez|ppr:ayant|pres:ai/as/a/avons/avez/ont|subjp:aie/aies/ait/ayons/ayez/aient|api:^ø>y|api:^œ>y|api:^ɛjɔ̃>ɛjɔ̃
^aller=vais|va|allons|vont|alla|allé|ir|subj:aill/all|pres:vais/vas/va/allons/allez/vont
envoyer=envoie|envoie|envoyons|envoient|envoya|envoyé|enverr`;
const MODELS = {};
for (const line of MOD.split('\n')) {
  const [k, rest] = line.split('='), parts = rest.split('|');
  const m = { k: k.replace('^', ''), exact: k[0] === '^', sg1: parts[0], sg3: parts[1], pl1: parts[2], pl3: parts[3], ps: parts[4], pp: parts[5], fut: parts[6], o: {}, api: [] };
  for (const o of parts.slice(7)) { const i = o.indexOf(':'), a = o.slice(0, i), b = o.slice(i + 1); if (a === 'api') m.api.push(b.split('>')); else m.o[a] = b; }
  (MODELS[m.k] = MODELS[m.k] || []).push(m);
}
// Verbes en -ir du 2e groupe malgré une fin de modèle du 3e.
const G2 = ['répartir', 'impartir', 'assortir', 'asservir'];
// Verbes en -eler/-eter qui prennent è au lieu de doubler la consonne.
const EGRAVE = new Set('aciseler celer ciseler congeler déceler démanteler écarteler embreler encasteler épinceler geler marteler modeler peler receler surgeler videler harceler acheter bégueter corseter crocheter émoucheter fileter fureter haleter jarreter valeter vergeter'.split(' '));
const eGrave = inf => EGRAVE.has(inf) || EGRAVE.has(inf.replace(/^(?:re|ré|dé|pré|sur|ra)/, ''));
// Verbes conjugués avec être.
const ETRE = new Set('aller venir devenir revenir parvenir intervenir survenir advenir provenir redevenir arriver partir repartir sortir ressortir entrer rentrer monter remonter descendre redescendre tomber retomber naître renaître mourir décéder rester retourner éclore'.split(' '));
// h aspiré : pas d'élision ni de liaison.
const HASP = /^h(?:a[iïrcnsl]|eu|i[bs]|on|ur|ou|aï|ér|ach|aï|ue|ur|oq)/;
const vInit = w => /^[aeiouyàâéèêëîïôûœ]/.test(w) || (/^h/.test(w) && !HASP.test(w));

function findModel(inf) {
  if (G2.some(v => inf.endsWith(v))) return null;
  let best = null;
  for (const k in MODELS) for (const m of MODELS[k]) {
    if (m.exact ? inf !== m.k : !inf.endsWith(m.k)) continue;
    if (!best || m.k.length > best.k.length || m.k.length === best.k.length && m.exact) best = m;
  }
  return best;
}
const P6 = { ent: 1 };
// Formes simples d'un verbe : tableaux de chaînes (variantes séparées par /) par mode et temps.
function simple(inf) {
  inf = inf.toLowerCase().trim();
  const T = {};
  const m = findModel(inf);
  let group;
  if (m) {
    group = 3;
    const r = inf.slice(0, inf.length - m.k.length), F = x => x === '-' ? null : r + x;
    const sg1 = F(m.sg1), sg3 = F(m.sg3), pl1 = F(m.pl1), pl3 = F(m.pl3);
    const sg2 = sg1 && (/e$/.test(sg1) ? sg1 + 's' : sg1);
    const pl2 = m.o['2pl'] ? F(m.o['2pl']) : pl1 && pl1.replace(/ons$/, 'ez');
    T.pres = m.o.pres ? m.o.pres.split('/').map(F) : [sg1, sg2, sg3, pl1, pl2, pl3];
    const s1 = pl1 ? pl1.replace(/ons$/, '') : null, s3 = pl3 ? pl3.replace(/(?:ent|ont)$/, '') : null;
    const ist = m.o.impf ? F(m.o.impf) : s1 || (inf === 'pleuvoir' ? r + 'pleuv' : inf === 'falloir' ? r + 'fall' : null);
    T.impf = ist ? ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'].map(e => ist + e) : [];
    const ps = F(m.ps);
    T.ps = ps ? psForms(ps) : [];
    T.subji = ps ? subjImp(ps) : [];
    const fs = F(m.fut);
    T.fut = ['ai', 'as', 'a', 'ons', 'ez', 'ont'].map(e => fs + e);
    T.cond = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'].map(e => fs + e);
    if (m.o.subjp) T.subjp = m.o.subjp.split('/').map(F);
    else {
      const [a, b] = m.o.subj ? m.o.subj.split('/').map(F) : [s3 || (pl3 === null && sg3 ? null : s3), s1];
      const A = a || (inf.endsWith('falloir') ? F('faill') : inf.endsWith('pleuvoir') ? F('pleuv') : null), B = m.o.subj ? (b || A) : (b || A);
      T.subjp = A ? [A + 'e', A + 'es', A + 'e', B + 'ions', B + 'iez', A + 'ent'] : [];
    }
    T.imp = m.o.imp ? m.o.imp.split('/').map(F) : sg2 && pl1 ? [sg2.replace(/(?:(?<=e)s|(?<=^v?a)s)$/, '').replace(/^(.*v)as$/, '$1a'), pl1, pl2] : [];
    if (inf.endsWith('aller')) T.imp[0] = r + 'va';
    T.ppr = m.o.ppr ? [F(m.o.ppr)] : s1 ? [s1 + 'ant'] : [];
    T.pp = ppForms(F(m.pp), inf);
    T.api = m.api;
    if (/^(?:faillir)$/.test(m.k)) {}
  } else if (/er$/.test(inf)) {
    group = 1; g1(inf, T);
  } else if (/[iï]r$/.test(inf)) {
    group = 2;
    const r = inf.slice(0, -2), h = /ïr$/.test(inf);
    const R = h ? r : r;
    T.pres = h ? [r + 'is', r + 'is', r + 'it', r + 'ïssons', r + 'ïssez', r + 'ïssent'] : ['is', 'is', 'it', 'issons', 'issez', 'issent'].map(e => R + e);
    const ss = r + (h ? 'ïss' : 'iss');
    T.impf = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'].map(e => ss + e);
    T.ps = h ? ['ïs', 'ïs', 'ït', 'ïmes', 'ïtes', 'ïrent'].map(e => r + e) : psForms(r + 'it');
    T.subji = h ? ['ïsse', 'ïsses', 'ït', 'ïssions', 'ïssiez', 'ïssent'].map(e => r + e) : subjImp(r + 'it');
    T.fut = ['ai', 'as', 'a', 'ons', 'ez', 'ont'].map(e => inf + e);
    T.cond = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'].map(e => inf + e);
    T.subjp = ['e', 'es', 'e', 'ions', 'iez', 'ent'].map(e => ss + e);
    T.imp = [h ? r + 'is' : r + 'is', ss + 'ons', ss + 'ez'];
    T.ppr = [ss + 'ant'];
    T.pp = ppForms(r + (h ? 'ï' : 'i'), inf);
  } else return null;
  T.inf = [inf];
  T.group = group;
  return T;
}
function psForms(ps) {
  let m;
  if ((m = ps.match(/^(.*)a$/))) return ['ai', 'as', 'a', 'âmes', 'âtes', 'èrent'].map(e => m[1] + e);
  if ((m = ps.match(/^(.*)int$/))) return ['ins', 'ins', 'int', 'înmes', 'întes', 'inrent'].map(e => m[1] + e);
  if ((m = ps.match(/^(.*)ût$/))) return ['ûs', 'ûs', 'ût', 'ûmes', 'ûtes', 'ûrent'].map(e => m[1] + e);
  if ((m = ps.match(/^(.*)ït$/))) return ['ïs', 'ïs', 'ït', 'ïmes', 'ïtes', 'ïrent'].map(e => m[1] + e);
  if ((m = ps.match(/^(.*)([iu])t$/))) { const v = m[2], c = v === 'i' ? 'î' : 'û'; return [v + 's', v + 's', v + 't', c + 'mes', c + 'tes', v + 'rent'].map(e => m[1] + e); }
  return [];
}
function subjImp(ps) {
  let m;
  if ((m = ps.match(/^(.*)a$/))) return ['asse', 'asses', 'ât', 'assions', 'assiez', 'assent'].map(e => m[1] + e);
  if ((m = ps.match(/^(.*)int$/))) return ['insse', 'insses', 'înt', 'inssions', 'inssiez', 'inssent'].map(e => m[1] + e);
  if ((m = ps.match(/^(.*)ût$/))) return ['ûsse', 'ûsses', 'ût', 'ûssions', 'ûssiez', 'ûssent'].map(e => m[1] + e);
  if ((m = ps.match(/^(.*)ït$/))) return ['ïsse', 'ïsses', 'ït', 'ïssions', 'ïssiez', 'ïssent'].map(e => m[1] + e);
  if ((m = ps.match(/^(.*)([iu])t$/))) { const v = m[2], c = v === 'i' ? 'î' : 'û'; return [v + 'sse', v + 'sses', c + 't', v + 'ssions', v + 'ssiez', v + 'ssent'].map(e => m[1] + e); }
  return [];
}
// Participe passé : masc. sing., masc. plur., fém. sing., fém. plur.
function ppForms(pp, inf) {
  if (!pp) return [];
  if (/(?:^|[^a-z])été$/.test(pp) || inf === 'être') return [pp];
  const b = pp.replace(/û$/, 'u').replace(/(?<=m)û$/, 'u');
  const ms = pp, mp = /[sx]$/.test(pp) ? pp : b === pp ? pp + 's' : b + 's';
  const f = /s$/.test(pp) && /(?:absous|dissous)$/.test(pp) ? pp.replace(/s$/, 'te') : b + 'e';
  return [ms, mp, f, f + 's'];
}
// 1er groupe : radical, accents et doublements devant une terminaison en e muet.
function g1(inf, T) {
  const r = inf.slice(0, -2);
  const E = { pres: ['e', 'es', 'e', 'ons', 'ez', 'ent'], impf: ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'], ps: ['ai', 'as', 'a', 'âmes', 'âtes', 'èrent'],
    fut: ['erai', 'eras', 'era', 'erons', 'erez', 'eront'], cond: ['erais', 'erais', 'erait', 'erions', 'eriez', 'eraient'], subjp: ['e', 'es', 'e', 'ions', 'iez', 'ent'],
    subji: ['asse', 'asses', 'ât', 'assions', 'assiez', 'assent'], imp: ['e', 'ons', 'ez'], ppr: ['ant'] };
  const allerLike = inf === 'aller';
  const mute = e => /^e(?:$|s$|nt$|r)/.test(e);
  const stem = (e, tense) => {
    let s = r;
    // e muet : é/e + consonne(s) + terminaison muette
    if (mute(e)) {
      let m;
      if ((m = s.match(/^(.*)e(l|t)$/)) && !eGrave(inf)) s = m[1] + 'e' + m[2] + m[2];
      else if ((m = s.match(/^(.*)e((?:[bcdfgjklmnpqrstvz]|ch|[bcdfgptv][lr]|qu|gu))$/)) && !/(?:é|[aiouy])$/.test(m[1].slice(-1)) && m[1] !== '' ) s = m[1] + 'è' + m[2];
      else if ((m = s.match(/^(.*)é((?:[bcdfgjklmnpqrstvz]|ch|[bcdfgptv][lr]|qu|gu|gn))$/)) && (!/^er/.test(e) || /^(?:g|gu|qu|t)$/.test(m[2]))) s = m[1] + 'è' + m[2];
      if (/[ou]y$/.test(s) || /ay$/.test(s) && false) s = s.replace(/y$/, 'i');
      else if (/ay$/.test(s)) s = s.replace(/y$/, 'i');
    }
    if (/^[aoâ]/.test(e)) { if (/c$/.test(s)) s = s.replace(/c$/, 'ç'); else if (/g$/.test(s)) s = s + 'e'; }
    return s;
  };
  for (const t in E) T[t] = E[t].map(e => stem(e, t) + e);
  T.pp = ppForms(r + 'é', inf);
}
// Phonétique d'une forme : règles graphie → API, avec -ent muet à la 3e du pluriel.
function api(form, tense, i, T) {
  if (!form) return '';
  if (T.inf && T.inf[0] === 'être' && (form === 'est' || form === 'es')) return 'ɛ';
  let p = g2p(form, { verb: 1, p6: i === 5 && /ent$/.test(form) && !/^(?:fut|cond)$/.test(tense) || i === 5 && tense === 'cond' });
  for (const [a, b] of (T.api || [])) p = p.normalize('NFC').replace(new RegExp(a.normalize('NFC')), b.normalize('NFC')).normalize('NFD');
  return p;
}

const NFD = s => s.normalize('NFD').replace(/ɡ/g, 'g');

// ---------- conjugaison complète ----------
const PRON = { m: ['je', 'tu', 'il', 'nous', 'vous', 'ils'], f: ['je', 'tu', 'elle', 'nous', 'vous', 'elles'] };
const PRONP = { je: ['ʒə', 'ʒ'], tu: ['ty', 'ty'], il: ['il', 'il'], elle: ['ɛl', 'ɛl'], nous: ['nu', 'nuz‿'], vous: ['vu', 'vuz‿'], ils: ['il', 'ilz‿'], elles: ['ɛl', 'ɛlz‿'] };
const REFL = [['me', 'mə', 'm'], ['te', 'tə', 't'], ['se', 'sə', 's'], ['nous', 'nu', 'nuz‿'], ['vous', 'vu', 'vuz‿'], ['se', 'sə', 's']];
const IMPERS = { falloir: [2], pleuvoir: [2, 5] };
const AV = simple('avoir'), ET = simple('être');
const cache = new Map();
const ipaForm = (T, form, tense, i, pre) => (pre ? pre.p : '') + NFD(api(form, tense, i, T));
// Un mot conjugué : graphie et API, avec préfixe figé (métamots).
function W(T, tense, i, pre) { const f = T[tense] && T[tense][i]; if (!f) return null; return { t: (pre ? pre.t : '') + f, p: ipaForm(T, f, tense, i, pre) }; }
// Participe passé accordé : i = 0 ms, 1 mp, 2 fs, 3 fp.
function PP(T, k, pre) { const a = T.pp; if (!a || !a.length) return null; const f = a[Math.min(k, a.length - 1)]; return { t: (pre ? pre.t : '') + f, p: (pre ? pre.p : '') + NFD(g2p(f, { verb: 1 })) }; }
// Pronom sujet + pronom réfléchi + forme, avec élision et liaison.
function phrase(parts) {
  let t = '', p = '';
  parts.forEach((w, i) => {
    if (!w) return;
    const nx = parts.slice(i + 1).find(Boolean), v = nx && vInit(nx.t);
    if (w.el && v) { t += w.el; p += w.pe; return; }
    if (w.lz && v) { t += w.t + ' '; p += w.lz; return; }
    t += w.t + (nx ? ' ' : ''); p += w.p + (nx ? ' ' : '');
  });
  return { t, p: NFD(p) };
}
const subj = (pron, i) => { const [a, b] = PRONP[pron]; return i === 0 ? { t: 'je', p: a, el: "j'", pe: b } : { t: pron, p: a, lz: b !== a ? b : null }; };
const refl = i => { const [t, p, b] = REFL[i]; return i < 3 || i === 5 ? { t, p, el: t[0] + "'", pe: b } : { t, p, lz: b }; };
const QUE = { t: 'que', p: 'kə', el: "qu'", pe: 'k' };
const MODES = [
  ['Indicatif', [['présent', 'pres'], ['imparfait', 'impf'], ['passé simple', 'ps'], ['futur simple', 'fut'], ['passé composé', 'pres', 1], ['plus-que-parfait', 'impf', 1], ['passé antérieur', 'ps', 1], ['futur antérieur', 'fut', 1]]],
  ['Subjonctif', [['présent', 'subjp'], ['imparfait', 'subji'], ['passé', 'subjp', 1], ['plus-que-parfait', 'subji', 1]]],
  ['Conditionnel', [['présent', 'cond'], ['passé première forme', 'cond', 1], ['passé deuxième forme', 'subji', 1]]],
  ['Impératif', [['présent', 'imp'], ['passé', 'imp', 1]]],
  ['Infinitif', [['présent', 'inf'], ['passé', 'inf', 1]]],
  ['Participe', [['présent', 'ppr'], ['passé', 'pp']]],
  ['Gérondif', [['présent', 'ppr'], ['passé', 'ppr', 1]]],
];
// Tableau complet d'un verbe, existant ou inventé. opt.genre 'm' ou 'f' (sujet et accord avec être), opt.pre : préfixe figé {t, p}.
function conjugue(inf0, opt = {}) {
  let inf = String(inf0).toLowerCase().trim(), pron = false;
  const m = inf.match(/^(?:se\s+|s['’])(.+)$/);
  if (m) { pron = true; inf = m[1]; }
  if (!/^[a-zàâäéèêëîïôöûüùçœæ]+$/.test(inf)) return null;
  const T = simple(inf);
  if (!T) return null;
  const g = opt.genre === 'f' ? 'f' : 'm', pre = opt.pre || null, full = (pre ? pre.t : '') + inf;
  const etre = pron || ETRE.has(inf) || opt.etre;
  const AUX = etre ? ET : AV;
  // accord du participe avec être : selon le genre et le nombre du sujet
  const ppk = i => etre ? (g === 'f' ? 2 : 0) + (i >= 3 ? 1 : 0) : 0;
  // verbes impersonnels : 3e personne seulement
  const imps = IMPERS[inf.replace(/^re/, '')] || null, okP = i => !imps || imps.includes(i);
  const out = [];
  for (const [mode, tenses] of MODES) {
    const rows = [];
    for (const [name, tense, comp] of tenses) {
      let forms = [];
      if (mode === 'Infinitif') {
        const verb = comp ? [{ t: etre ? 'être' : 'avoir', p: etre ? 'ɛtʁ' : 'avwaʁ' }, PP(T, etre ? (g === 'f' ? 2 : 0) : 0, pre)] : [W(T, 'inf', 0, pre)];
        forms = [phrase([pron ? refl(2) : null, ...verb])];
      } else if (mode === 'Participe') {
        if (!comp && tense === 'ppr') forms = [phrase([pron ? refl(2) : null, W(T, 'ppr', 0, pre)])];
        else {
          forms = (T.pp || []).map((_, k) => PP(T, k, pre)).filter(Boolean);
          forms = [...new Map(forms.map(f => [f.t, f])).values()];
          const aux = W(AUX, 'ppr', 0);
          forms.push(phrase([pron ? refl(2) : null, aux, PP(T, etre ? (g === 'f' ? 2 : 0) : 0, pre)]));
        }
      } else if (mode === 'Gérondif') {
        const en = { t: 'en', p: 'ɑ̃', lz: 'ɑ̃n‿' };
        forms = [comp ? phrase([en, pron ? refl(2) : null, W(AUX, 'ppr', 0), PP(T, etre ? (g === 'f' ? 2 : 0) : 0, pre)]) : phrase([en, pron ? refl(2) : null, W(T, 'ppr', 0, pre)])];
      } else if (mode === 'Impératif') {
        for (let i = 0; i < 3; i++) {
          if (imps) { forms.push(null); continue; }
          if (comp) {
            if (pron) { forms.push(null); continue; }
            const a = W(AUX, 'imp', i), pp = PP(T, etre ? (g === 'f' ? 2 : 0) + (i ? 1 : 0) : 0, pre);
            forms.push(a && pp ? phrase([a, pp]) : null);
          } else {
            const v = W(T, 'imp', i, pre);
            if (!v) { forms.push(null); continue; }
            if (pron) { const r = ['toi', 'nous', 'vous'][i], rp = ['twa', 'nu', 'vu'][i]; forms.push({ t: v.t + '-' + r, p: NFD(v.p + ' ' + rp) }); }
            else forms.push(v);
          }
        }
      } else {
        for (let i = 0; i < 6; i++) {
          const pr = PRON[g][i];
          if (!okP(i)) { forms.push(null); continue; }
          let v;
          if (comp) { const a = W(AUX, tense, i), pp = PP(T, ppk(i), pre); v = a && pp ? [a, pp] : null; }
          else { const w = W(T, tense, i, pre); v = w ? [w] : null; }
          if (!v) { forms.push(null); continue; }
          const parts = [subj(pr, i), pron ? refl(i) : null, ...v];
          if (mode === 'Subjonctif') parts.unshift(QUE);
          forms.push(phrase(parts));
        }
      }
      rows.push({ temps: name, formes: forms });
    }
    out.push({ mode, temps: rows });
  }
  return { inf: (pron ? (vInit(full) ? "s'" : 'se ') : '') + full, groupe: T.group, aux: etre ? 'être' : 'avoir', modes: out };
}

// ---------- noms et adjectifs ----------
const PLX = { bijou: 1, caillou: 1, chou: 1, genou: 1, hibou: 1, joujou: 1, pou: 1 };
const PLS_EU = { bleu: 1, pneu: 1, landau: 1, sarrau: 1, émeu: 1, lieu: 0 };
const AL_S = new Set('bal carnaval chacal festival récital régal cal cérémonial banal fatal natal naval final idéal glacial chacal val narval'.split(' '));
const AIL_X = new Set('bail corail émail soupirail travail vantail vitrail'.split(' '));
const PLI = { œil: 'yeux', ciel: 'cieux', aïeul: 'aïeux', monsieur: 'messieurs', madame: 'mesdames', mademoiselle: 'mesdemoiselles', bonhomme: 'bonshommes', gentilhomme: 'gentilshommes' };
function pluriel(w) {
  if (PLI[w]) return PLI[w];
  if (/[sxz]$/.test(w)) return w;
  if (/(?:au|eu)$/.test(w)) return PLS_EU[w] ? w + 's' : w + 'x';
  if (/al$/.test(w)) return AL_S.has(w) ? w + 's' : w.slice(0, -2) + 'aux';
  if (/ail$/.test(w)) return AIL_X.has(w) ? w.slice(0, -3) + 'aux' : w + 's';
  if (/ou$/.test(w)) return PLX[w] ? w + 'x' : w + 's';
  return w + 's';
}
const FEMI = { beau: 'belle', nouveau: 'nouvelle', vieux: 'vieille', fou: 'folle', mou: 'molle', doux: 'douce', faux: 'fausse', roux: 'rousse', frais: 'fraîche', sec: 'sèche', blanc: 'blanche', franc: 'franche', long: 'longue', grec: 'grecque', bénin: 'bénigne', malin: 'maligne', favori: 'favorite', gentil: 'gentille', tiers: 'tierce', jumeau: 'jumelle', héros: 'héroïne', loup: 'louve', roi: 'reine', coq: 'poule', dieu: 'déesse', prince: 'princesse', maître: 'maîtresse', bas: 'basse', gras: 'grasse', las: 'lasse', épais: 'épaisse', gros: 'grosse', métis: 'métisse', exprès: 'expresse', andalou: 'andalouse', chat: 'chatte', sot: 'sotte', vieillot: 'vieillotte', pâlot: 'pâlotte', complet: 'complète', concret: 'concrète', discret: 'discrète', inquiet: 'inquiète', secret: 'secrète', replet: 'replète', caduc: 'caduque', public: 'publique', turc: 'turque' };
const EURE = /(?:ieur|^majeur|^mineur|^meilleur)$/;
function feminin(w) {
  if (FEMI[w]) return FEMI[w];
  if (/e$/.test(w)) return w;
  if (/eux$/.test(w)) return w.slice(0, -1) + 'se';
  if (EURE.test(w)) return w + 'e';
  if (/[ac]teur$/.test(w)) return w.slice(0, -3) + 'rice';
  if (/eur$/.test(w)) return w.slice(0, -1) + 'se';
  if (/er$/.test(w)) return w.slice(0, -2) + 'ère';
  if (/if$/.test(w)) return w.slice(0, -1) + 've';
  if (/f$/.test(w)) return w.slice(0, -1) + 've';
  if (/(?:el|eil|ul|en|on|et)$/.test(w)) return w + w.slice(-1) + 'e';
  if (/eau$/.test(w)) return w.slice(0, -2) + 'lle';
  if (/c$/.test(w)) return w.slice(0, -1) + 'que';
  if (/g$/.test(w)) return w + 'ue';
  if (/x$/.test(w)) return w.slice(0, -1) + 'se';
  return w + 'e';
}
// Adverbe en -ment.
const MENT_E = new Set('aveugle commode conforme énorme immense intense précis profond confus diffus obscur opportun importun commun uniforme exprès impuni'.split(' '));
const MENT_I = { gentil: 'gentiment', bref: 'brièvement', lent: 'lentement', présent: 'présentement', véhément: 'véhémentement', traître: 'traîtreusement', impuni: 'impunément' };
function adverbe(w) {
  if (MENT_I[w]) return MENT_I[w];
  if (FEMI[w]) return FEMI[w] + 'ment';
  if (/ant$/.test(w)) return w.slice(0, -3) + 'amment';
  if (/ent$/.test(w)) return w.slice(0, -3) + 'emment';
  if (MENT_E.has(w)) return (/e$/.test(w) ? w.slice(0, -1) : feminin(w).slice(0, -1)) + 'ément';
  if (/(?:[iéy]|[^aeo]u|ai)$/.test(w)) return w + 'ment';
  if (/(?:[ao]|ou)$/.test(w)) return w + 'tement';
  return feminin(w) + 'ment';
}
// Radical d'un nom ou d'un adjectif devant un suffixe qui commence par une voyelle.
function base(w, cat) {
  if (cat === 'adj') { const f = feminin(w); return /e$/.test(f) ? f.slice(0, -1) : f; }
  if (/eau$/.test(w)) return w.slice(0, -3) + 'el';
  if (/(?:[aoé]|ou)$/.test(w)) return w + 't';
  if (/(?:on|en)$/.test(w)) return w + 'n';
  if (/eux$/.test(w)) return w.slice(0, -1) + 's';
  if (/[^aeiouyéè]e$/.test(w) || /[aiou]e$/.test(w)) return w.slice(0, -1);
  return w;
}
// Verbe en -er tiré d'un nom ou d'un adjectif.
function verbe(w, cat) {
  if (/(?:er|ir)$/.test(w) && simple(w)) return null;
  if (/c$/.test(w)) return w.slice(0, -1) + 'quer';
  if (/g$/.test(w)) return w + 'uer';
  if (/(?:ail|eil|euil|ouil)$/.test(w)) return w + 'ler';
  return base(w, cat) + 'er';
}
// Radical d'un verbe devant une terminaison en a/o (ç, ge) ou en e.
function radical(inf, before) {
  const T = simple(inf);
  if (!T) return null;
  if (T.group === 1) { let r = inf.slice(0, -2); if (/^[aoâ]/.test(before)) { if (/c$/.test(r)) r = r.slice(0, -1) + 'ç'; else if (/g$/.test(r)) r += 'e'; } return r; }
  const s = T.ppr && T.ppr[0];
  return s ? s.replace(/ant$/, '') : null;
}
// Genre deviné d'après la fin quand le mot n'est pas au lexique.
const genreDe = w => /(?:e|tion|sion|té|ude)$/.test(w) && !/(?:age|isme|ème|ègue|ble|tre|ste)$/.test(w) ? 'f' : 'm';
// Mots tirés d'un mot, existants ou inventés. Rend une liste {cat, proc, t, f, g} :
// f est la famille du procédé, g le genre d'un nom.
// opt.chaine : familles déjà employées pour arriver à ce mot (combinaisons de combinaisons). Une famille ne sert
// qu'une fois par chemin, et ce qui suit un suffixe ou un préfixe de renfort est limité à ce qui reste dicible :
// un nom à suffixe (douanage, chaterie) ne prend plus que archi-, super-, mini- ; un diminutif (chaton) se verbalise
// encore (chatonner) ; un adjectif à suffixe (chateux, lavable) donne son adverbe, et -able donne in-…-able et -abilité.
const RENFORT = ['archi', 'super', 'mini'];
const SUITE = { dim: ['verbe', 'en', 'eux', ...RENFORT], adj: ['ment', ...RENFORT], able: ['ment', 'in', 'ité', ...RENFORT] };
function derive(word, opt = {}) {
  const w = String(word).toLowerCase().trim(), out = [], chain = opt.chaine || [], last = chain[chain.length - 1];
  const isV = /(?:er|ir|re|oir)$/.test(w) && simple(w) && (opt.cat === 'v' || !opt.cat && /(?:er|ir|oir|dre|tre|ire|uire|aire|oire)$/.test(w));
  const c = isV ? 'v' : opt.cat === 'adj' ? 'adj' : 'n';
  const suite = !last || c === 'v' ? null : RENFORT.includes(last) ? (c === 'adj' ? ['ment', ...RENFORT] : RENFORT) : last === 'dim' ? SUITE.dim : c === 'n' ? RENFORT : last === 'able' ? SUITE.able : SUITE.adj;
  const add = (cat, f, proc, t, g) => { if (t && t !== w && !chain.includes(f) && (!suite || suite.includes(f) || f === 'pluriel' || f === 'féminin') && !out.some(o => o.t === t)) out.push(g ? { cat, proc, t, f, g } : { cat, proc, t, f }); };
  if (isV) {
    const ra = radical(w, 'a'), re = radical(w, 'e'), g1v = simple(w).group === 1, vo = /^[aeiouyéèêh]/.test(w);
    add('nom', 'age', 'action en -age', ra && ra + 'age', 'm');
    add('nom', 'ement', 'action en -ement', re && (g1v ? simple(w).pres[2] + 'ment' : re + 'ement'), 'm');
    add('nom', 'ation', 'action en -ation', g1v ? ra + 'ation' : null, 'f');
    add('nom', 'eur', 'agent en -eur', re && re + 'eur', 'm');
    add('nom', 'eur', 'agente en -euse', re && re + 'euse', 'f');
    add('nom', 'oir', 'outil en -oir', ra && ra + 'oir', 'm');
    add('adjectif', 'able', 'possibilité en -able', ra && ra + 'able');
    add('verbe', 're', 'répétition en re-', (vo ? 'ré' : 're') + w);
    add('verbe', 'dé', 'contraire en dé-', (vo ? 'dés' : 'dé') + w);
    add('verbe', 'pré', 'avance en pré-', 'pré' + w);
    add('verbe', 'sur', 'excès en sur-', 'sur' + w);
    return out;
  }
  const g = opt.genre || genreDe(w), b = base(w, c), cn = c === 'adj' ? 'adjectif' : 'nom', gn = c === 'adj' ? null : g;
  // c ou g final : dur s'il termine le mot (sac, long), doux s'il précédait un e (limace, plage, douce).
  const hard = /[cg]$/.test(w), be = hard ? b.replace(/c$/, 'qu').replace(/g$/, 'gu') : b, bo = hard ? b : b.replace(/c$/, 'ç').replace(/g$/, 'ge');
  const v = verbe(w, c);
  add(cn, 'pluriel', 'pluriel', pluriel(w), gn);
  add(cn, 'féminin', 'féminin', g === 'm' && (FEMI[w] || !/(?:[aoé]|ou|eu)$/.test(w)) ? feminin(w) : null, c === 'adj' ? null : 'f');
  add('adverbe', 'ment', 'manière en -ment', adverbe(w));
  add('verbe', 'verbe', 'verbe en -er', v);
  add('verbe', 'en', 'verbe en en-…-er', v && !chain.includes('verbe') && (/^[bmp]/.test(w) ? 'em' : 'en') + v);
  add('adjectif', 'eux', 'qualité en -eux', /eux$/.test(w) ? null : be + 'eux');
  add('adjectif', 'esque', 'manière en -esque', be + 'esque');
  add('adjectif', 'ien', 'relation en -ien', /i$/.test(be) ? null : be + 'ien');
  if (c === 'adj') {
    add('nom', 'ité', 'qualité en -ité', /able$/.test(w) ? w.slice(0, -2) + 'ilité' : be + 'ité', 'f');
    add('nom', 'esse', 'qualité en -esse', be + 'esse', 'f');
    add('adjectif', 'issime', 'superlatif en -issime', be + 'issime');
    add('adjectif', 'âtre', 'nuance en -âtre', bo + 'âtre');
    add('adjectif', 'in', 'contraire en in-', /able$/.test(w) ? (/^[bmp]/.test(w) ? 'im' : /^l/.test(w) ? 'il' : /^r/.test(w) ? 'ir' : 'in') + w : null);
  } else add('nom', 'ier', 'métier en -ier', /i$/.test(be) ? null : be + 'ier', 'm');
  add('nom', 'erie', 'collectif en -erie', be + 'erie', 'f');
  for (const [d, fin] of g === 'f' ? [[be + 'ette', /ette$/], [be + 'ine', /ine$/]] : [[be + 'et', /et$/], [bo + 'on', /on$/], [bo + 'ot', /ot$/]]) if (!fin.test(w)) add('nom', 'dim', 'diminutif', d, g === 'f' ? 'f' : 'm');
  add(cn, 'archi', 'renfort en archi-', 'archi' + w, gn);
  add(cn, 'super', 'renfort en super-', 'super' + w, gn);
  add(cn, 'mini', 'réduction en mini-', 'mini' + w, gn);
  return out;
}
// Combinaisons de combinaisons : les dérivés des dérivés, sur le modèle de redédouaner (re- sur dé- sur douaner).
// Chaque mot rendu garde son chemin : via (le dérivé de premier rang), fs (les familles employées), proc (les deux procédés).
// Les flexions (pluriel, féminin) et les adverbes ne se redérivent pas ; une famille ne sert qu'une fois par chemin.
const catOf = d => d.cat === 'verbe' ? 'v' : d.cat === 'adjectif' ? 'adj' : 'n';
function combine(word, opt = {}) {
  const w = String(word).toLowerCase().trim(), chain = opt.chaine || [], first = derive(w, opt), seen = new Set([w, ...first.map(d => d.t)]), out = [];
  for (const d of first) {
    if (d.f === 'pluriel' || d.f === 'féminin' || d.cat === 'adverbe') continue;
    for (const e of derive(d.t, { cat: catOf(d), genre: d.g, chaine: [...chain, d.f] })) {
      if (e.f === 'pluriel' || e.f === 'féminin' || seen.has(e.t)) continue;
      seen.add(e.t); out.push({ ...e, proc: d.proc + ', puis ' + e.proc, via: d.t, fs: [d.f, e.f] });
    }
  }
  return out;
}
// ---------- métamots ----------
// Agglutine des adjectifs, un nom et un complément du nom, verbalise le tout en dé…er et le conjugue,
// sur le modèle de « Quand te dégrosgrasgrandgraindorgeras-tu ? ».
// L : lexique {NM, NF, ADJ:[{m,f}]} aux entrées {t, p, ph} ; T : sons visés ; R : tirage pseudo-aléatoire.
const VOWI = /^[aeiouyàâéèêëîïôûœh]/;
function metamot(L, T, R, opt = {}) {
  const sc = e => { let n = 0; for (const x of e.ph) if (T.has(x)) n++; return n + (T.has(e.ph[0]) ? 2 : 0) + R() * 0.9; };
  const best = (arr, k, ok = () => true) => arr.filter(ok).map(e => [sc(e.m || e), e]).sort((a, b) => b[0] - a[0]).slice(0, k).map(x => x[1]);
  const g = R() < .5 ? 'm' : 'f';
  const nouns = g === 'm' ? L.NM : L.NF, oneWord = e => !/[\s'-]/.test(e.t);
  const head = best(nouns, 1, oneWord)[0];
  const tail = best([...L.NM, ...L.NF], 1, e => oneWord(e) && e !== head && !/(?:er|ir)$/.test(e.t))[0];
  const na = opt.adj || 3;
  const pool = best(L.ADJ, 8, a => oneWord(a.m) && oneWord(a.f));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const adjs = pool.slice(0, na).map(a => a[g] || a.m);
  const de = VOWI.test(tail.t) && !HASPI.test(tail.t) ? { t: 'd', p: 'd' } : { t: 'de', p: 'də' };
  const core = [...adjs, head];
  const dé = VOWI.test(core[0].t) ? { t: 'dés', p: 'dez' } : { t: 'dé', p: 'de' };
  const pre = { t: dé.t + core.map(e => e.t).join('') + de.t, p: NFD(dé.p + core.map(e => e.p).join('') + de.p) };
  const inf = verbe(tail.t, 'n');
  const C = conjugue(inf, { pre, genre: g });
  const form = (tense, i) => W(simple(inf), tense, i, pre);
  const ppl = PP(simple(inf), g === 'f' ? 3 : 1, pre);
  const pl = e => { const t = pluriel(e.t); return { t, p: t === e.t || t === e.t + 's' || t === e.t + 'x' ? e.p : NFD(g2p(t)) }; };
  const un = g === 'f' ? { t: 'une', p: 'yn' } : { t: 'un', p: 'œ̃', lz: 'œ̃n‿' };
  const les = { t: 'les', p: 'le', lz: 'lez‿' }, tous = g === 'f' ? { t: 'toutes', p: 'tut', lz: 'tutz‿' } : { t: 'tous', p: 'tu' };
  const dew = de.t === 'd' ? { t: 'de', p: 'də', el: "d'", pe: 'd' } : { t: 'de', p: 'də' };
  const f2 = form('fut', 1), f1 = form('fut', 0);
  const s1 = phrase([{ t: 'Je', p: 'ʒə' }, { t: 'suis', p: 'sɥi', lz: 'sɥiz‿' }, un, ...core, dew, tail]);
  const s2 = phrase([{ t: 'Quand', p: 'kɑ̃', lz: 'kɑ̃t‿' }, { t: 'te', p: 'tə', el: "t'", pe: 't' }, { t: f2.t + '-tu', p: f2.p + ' ty' }]);
  const s3 = phrase([{ t: 'Je', p: 'ʒə', el: "J'", pe: 'ʒ' }, { t: 'me', p: 'mə', el: "m'", pe: 'm' }, f1, { t: 'quand', p: 'kɑ̃', lz: 'kɑ̃t‿' }, tous, les, ...core.map(pl), dew, tail, { t: 'se', p: 'sə' }, { t: 'seront', p: 'səʁɔ̃', lz: 'səʁɔ̃t‿' }, ppl]);
  return { mot: { t: C.inf, p: C.modes[4].temps[0].formes[0].p }, inf: C.inf, base: { adjs, head, tail, genre: g }, conj: C,
    phrases: [{ t: s1.t + '.', p: s1.p }, { t: s2.t + ' ?', p: s2.p }, { t: s3.t + '.', p: s3.p }] };
}
const HASPI = /^h(?:a[iïrcnsl]|eu|i[bs]|on|ur|ou|aï|ér|ach|ue|oq)/;

return {g2p,api,simple,conjugue,derive,combine,catOf,pluriel,feminin,adverbe,verbe,metamot,genreDe};
})();
// ===== Lexique : des racines, pas des formes =====
// Chaque entrée est une graphie de base : nom au singulier, adjectif au masculin, verbe à l'infinitif.
// Féminins, pluriels, conjugaisons, adverbes en -ment, dérivés et transcriptions viennent des règles de M.
// « mot=API » : prononciation que les règles ne trouvent pas ; « |API » : variante du Québec imposée.
// Adjectifs : « + » se place devant le nom, « ~ » a un adverbe en -ment usuel, « m/f » féminin irrégulier.
const R={
 NM:`chat,chien,chiot,chou,chapeau,château,chasseur,chausson,chameau,champ,chant,cheval,chef,chêne,chocolat,chiffon,chouchou,sac,sel,sou,soleil,singe,saucisson,serpent,sifflet,souci,sachet,sapin,sabot,cerf,citron,cygne,seau,saut,sirop,sorcier,savon,salon,soldat,sultan,sanglier,serveur,saule,sol,seuil,sushi=suʃi,sucre,sucrier,poisson,pinson,garçon,glaçon,cuisinier,zèbre,zéro,zigzag,oiseau,lézard,raisin,cousin,voisin,blouson,gazon,buisson,gilet,jardin,juge,jongleur,jambon,journal,geai,genou,gendarme,pigeon,bijou,fromage,nuage,village,plumage,jus,jeu,ange,tambour,tapis,taureau=tɔʁo,tonton,toit,thé,tigre,tonnerre,trottoir,tatou,tracteur,trésor,tricot,train,thon,tonneau,talon,tutu,dindon,dé,doigt=dwa,docteur,dauphin,dragon,dos,papa,pape,pain,panier,papillon,pirate,poivron,pompier,plombier,poulet,poireau,peuplier=pøplije,pneu,paon,pot,port,puits,pou,bateau,bébé,boulanger,bonbon,bouton,buffet,bureau,baron,balai,blaireau,brochet,broc,bol,bord,bœuf,bus,bruit,caillou,canard,coq,crapaud,couteau,cadeau,cou,clou,coucou,cœur,cuir,crabe,cratère,crocodile,gâteau,gorille,goûter,grain,gant,grenier,grillon,gravier,fermier,facteur,feu,fil,flocon,fauteuil,fusil,feutre,fruit,veau,vélo,vent,ver,verre,violon,vautour,vœu,loup,lapin,lion,lit,renard,rat,roi,rocher,ruisseau,moulin,mouton,melon,mur,mot,navet,nain,nœud,écureuil,écrou,éléphant,épouvantail,ours,oursin,âne,élan,oncle,ogre,artichaut,escargot,océan,os,œuf,aspirateur,huissier,parfum=paʁfœ̃,lundi,emprunt,embrun,agneau,champignon,peigne,rossignol`,
 NF:`chaussette,chaussure,chanson,chèvre,chaise,chouette,cheminée,chemise,chenille,chaîne,chance,chose,souris,saucisse,sauce,serviette,sirène,cerise,cigale,soupe,sœur,sorcière,sardine,salade,seiche,sacoche,souche,sauterelle,sucette,statue,suie,tasse,tisane,tortue,tarte,tante,tomate,trompette,toupie,trousse,tresse,truite,tuile,dinde,dent,danse,douche,dame,dentelle,dune,pomme,poule,plume,pipe,patate,pie,poupée,prune,puce,plage,page,pluie,pelouse,peur,bouche,bouteille,barbe,baleine,banane,biche,brosse,bûche,bougie,bise,brise,blouse,cage,cabane,carotte,cuillère,cuisine,cuisse,crêpe,corde,queue,gare,guêpe,grenouille,gazelle,gazette,girafe,jupe,joue,jument,gelée,jalousie,neige,loge,tige,zizanie,fusée,fourchette,fourmi,fraise,flûte,fée,fête,feuille,fleur,flamme,ficelle,phrase,valise,vache,voiture,vipère,valse,vapeur,ventouse,louve,lune,laine,limace,rose,roue,reine,ruche,rivière,ruse,mouche,mousse,moustache,marmite,musique,muse,niche,nuit,noix,nouille,huître,autruche,araignée=aʁeɲe,abeille,étoile,orange,île,usine,écharpe,assiette,ombre,ondée,oie,montagne,vigne,ligne,baignoire,châtaigne`,
 ADJ:`~sec,frais,blanc,sot,chaud,chic/chic,chauve,chétif,chiffonné,séché,fâché,enchanté,ensorcelé,sérieux,soucieux,~sage,sourd,~doux,roux,gris,gras,suisse,sucré,salé,jaune,jaloux,~joyeux,~gentil,joufflu,juteux,rouge,rose,vert,~vif,~fou,~fier=fjɛʁ,fin,faux,fougueux,tendre,tordu,têtu=tety/têtue=tety,tatillon,touffu,dodu=dody/dodue=dody,doré,droit,dur,pâle,plat,pressé,poli,propre,pointu,pimpant,pataud,pur,bavard,blond,brun,bossu,barbu,boudeur,bougon,creux,cru,cuit,court,curieux,craintif,crépu,~gai=ge/gaie=ge,gourmand,glacé,grognon,~lent,lisse,lourd,mou,muet,mûr,nu,ronchon,rusé,rieur=ʁijœʁ/rieuse=ʁijøz,rond,zélé,zébré,usé,velu,vorace,verni,violet,visqueux,mignon,humble,défunt,+gros/grosse=gʁos,+grand,+petit,+bon,+joli,~bruyant,~sournois,~tranquille`,
 VT:`chercher,sécher,sucer,suçoter,sucrer,saisir,chasser,chausser,chatouiller,chiper,changer,chanter,choisir,casser,couper,croquer,cacher,cuisiner,cueillir,cuire,gratter,goûter,grignoter,garder,gober,gâcher,gâter,jeter,juger,gifler,tirer,tondre,tâter,toucher,tresser,tordre,tremper,taquiner,tapoter,dévorer,dessiner,décoiffer,déchirer,déposer,dorloter,pousser,porter,prendre,piquer,pincer,peser,pêcher,pétrir,plier,bousculer,brosser,broder,boire,battre,fouetter,froisser,ficeler,frotter,friser,voler,voir,vendre,visser,viser,laver,lécher,lancer,ranger,ronger,raser,manger,mordre,siffler,suivre,séduire,secouer,saluer,soulever,souffler,saupoudrer,essuyer,astiquer,attacher,écraser,éplucher,embrasser,zieuter,peigner,soigner,gagner,signer`,
 VI:`chuchoter,zézayer,siffler,sursauter,soupirer,sangloter,sautiller,chanceler,chavirer,chuter,tousser,trembler,trotter,tourner,trépigner,tressaillir,danser,dormir,digérer,pleurer,partir,pouffer,bougonner,bâiller,bégayer,bouder,grogner,glisser,galoper,gigoter,jaser,jubiler,jongler,filer,flâner,frissonner,ronfler,rougir,râler,radoter,ricaner,rire,roucouler,loucher,miauler,mijoter,nager,crier`,
 ADV:`souvent,sans cesse,sans souci,sitôt,aussitôt,sur-le-champ=syʁ lə ʃɑ̃,sous peu,çà et là,chaque soir,chaque jour,tout doucement,tout de suite=tu d sɥit,toujours,très tôt,trop tard,tant bien que mal=tɑ̃ bjɛ̃ kə mal,à tâtons=a tatɔ̃|a tɑtɔ̃,de bon cœur,partout,par-ci par-là=paʁ si paʁ la,pas à pas=pa z‿a pa|pɑ z‿a pɑ,jour et nuit,vite,beaucoup`,
 NMQ:`char,chum=t͡ʃɔm,dépanneur,bleuet,maringouin,ouaouaron,siffleux,suisse,carcajou,chevreuil,orignal,caribou,castor,pic-bois,cabanon,chalet,banc de neige=bɑ̃ d nɛʒ,poêle,chandail,bas=bɑ,soulier,cégep=seʒɛp,guichet,cellulaire,courriel,magasinage,pâté chinois=pate ʃinwa|pɑte ʃinwa,sirop d'érable,beigne,bonhomme,gugusse,bazou,toutou,suçon,chiard,dégât,placotage,niaiseux,flo,pitou,minou,boss=bɔs,piton,cossin,traîneau,toboggan,dépotoir,tuyau,écureux`,
 NFQ:`tuque,poutine,tourtière,cabane à sucre,tire,bécosse,patente,bébelle,guenille=gənij,débarbouillette,gougoune,sloche,gadoue,poudrerie,épinette,outarde,mouffette,chicane,jasette,piasse,cenne,blonde,job=d͡ʒɔb,tabagie,binerie,motoneige,cantine,crème glacée,mitaine,bine,chaudière,catalogne,galerie`,
 ADJQ:`quétaine,niaiseux,écœurant,plate,tannant,smatte,chicaneux,épais,croche,mêlé=mele/mêlée=mele,pogné,chaudasse,gossant,tiguidou/tiguidou,flyé=flaje/flyée=flaje,tata/tata,débiscaillé,magané,frette,bébête,téteux`,
 VTQ:`magasiner,niaiser,achaler,taponner,gosser,checker,pogner,garrocher,zigonner,chicaner,flatter,patenter,pitcher,catcher,maganer,bizouner`,
 VIQ:`placoter,chialer,capoter,pelleter,niaiser,zigonner,bretter,sacrer,dégeler,jaser,patiner,glisser`,
 ADVQ:`pantoute,astheure,icitte,en masse,à matin,drette là,tantôt,de même,en titi,pas pire=pa piʁ|pɑ piʁ,en tabarnouche,à soir,tout le temps=tu l tɑ̃,en simonaque,ben raide=bɛ̃ ʁɛd`,
 // formes fléchies dont la prononciation s'écarte de la règle
 X:`œufs=ø,bœufs=bø,gaiment=gemɑ̃`,
 // radical verbal dont le son s'écarte de la règle, remplacé dans toutes les formes conjuguées
 VX:`checker=ʃɛk>t͡ʃɛk,pitcher=pitʃ>pit͡ʃ,catcher=katʃ>kat͡ʃ`};
const PRON=new Map,PRONQ=new Map;
const rd=s=>s.split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf('=');if(i<0)return x;const t=x.slice(0,i),[p,ov]=x.slice(i+1).split('|');PRON.set(t,N(p));if(ov)PRONQ.set(t,N(ov));return t});
rd(R.X);
const VX=new Map(R.VX.split(',').map(x=>{const[t,r]=x.split('=');return [t,r.split('>').map(N)]}));
for(const[t,[a,b]]of VX)PRON.set(t,N(M.g2p(t)).replace(a,b));
const pron=t=>PRON.get(t)||N(t.split(' ').map(w=>M.g2p(w)).join(' '));
const W=t=>Object.assign(E(t,pron(t),PRONQ.get(t)),{ov:PRONQ.get(t)});
// Forme fléchie : la prononciation de la base tient tant que la graphie ne fait qu'ajouter s ou x.
const FL=(e,t)=>t===e.t?e:(t===e.t+'s'||t===e.t+'x')&&!PRON.has(t)?Object.assign(E(t,e.p,e.ov),{ov:e.ov}):W(t);
const radj=s=>s.split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const fl=x.match(/^[+~]*/)[0];x=x.slice(fl.length);const[m,f]=x.split('/'),mt=rd(m)[0],ft=f?rd(f)[0]:M.feminin(mt);return {pre:fl.includes('+'),adv:fl.includes('~'),m:W(mt),f:W(ft)}});
const rv=(s,tr)=>rd(s).filter(t=>M.simple(t)).map(t=>Object.assign(W(t),{inf:t,tr}));
const uniq=a=>{const s=new Set;return a.filter(e=>{const k=e.t;if(s.has(k))return false;s.add(k);return true})};
const advOf=A=>A.filter(a=>a.adv).map(a=>W(M.adverbe(a.m.t)));
const NM=rd(R.NM).map(W),NF=rd(R.NF).map(W),ADJ=radj(R.ADJ),VT=rv(R.VT,1),VI=rv(R.VI,0),ADV=[...rd(R.ADV).map(W),...advOf(ADJ)];
const NMQ=rd(R.NMQ).map(W),NFQ=rd(R.NFQ).map(W),ADJQ=radj(R.ADJQ),VTQ=rv(R.VTQ,1),VIQ=rv(R.VIQ,0),ADVQ=[...rd(R.ADVQ).map(W),...advOf(ADJQ)];
const LX={fr:{NM,NF,ADJP:ADJ.filter(a=>a.pre),ADJN:ADJ.filter(a=>!a.pre),VT,VI,ADV},
 qc:{NM:uniq([...NM,...NMQ]),NF:uniq([...NF,...NFQ]),ADJP:ADJ.filter(a=>a.pre),ADJN:[...ADJ.filter(a=>!a.pre&&!ADJQ.some(b=>b.m.t===a.m.t)),...ADJQ],VT:uniq([...VT,...VTQ]),VI:uniq([...VI,...VIQ]),ADV:uniq([...ADV,...ADVQ])}};
const PREPS=`sur=syʁ,sous=su~z,dans=dɑ̃~z,avec=avɛk,sans=sɑ̃~z,vers=vɛʁ,pour=puʁ,chez=ʃe~z,contre=kɔ̃tʁ,derrière=dɛʁjɛʁ,devant=dəvɑ̃,près de=pʁɛ də~de,loin de=lwɛ̃ də~de,autour de=otuʁ də~de,à côté de=a kote də~de`.split(',').map(x=>{const[a,b]=x.split('~');const e=list(a)[0];if(b==='de')e.de=1;else if(b)e.lz=b;return e});
const DE=Object.assign(E('de','də'),{de:1});
const CJ={et:E('et','e'),mais:E('mais','mɛ'),puis:E('puis','pɥi'),si:E('si','si'),alors:E('alors','alɔʁ'),car:E('car','kaʁ')};
const LINK=['et','mais','puis','alors','car'];
const dt=(t,p,vt,vp,lz)=>({...E(t,p),vt,vp:vp&&N(vp),lz});
const DET={m:[dt('le','lə',"l'",'l'),dt('un','œ̃','un','œ̃n','n'),dt('ce','sə','cet','sɛt'),dt('mon','mɔ̃','mon','mɔ̃n','n'),dt('son','sɔ̃','son','sɔ̃n','n'),dt('ton','tɔ̃','ton','tɔ̃n','n'),dt('chaque','ʃak')],
 f:[dt('la','la',"l'",'l'),dt('une','yn'),dt('cette','sɛt'),dt('ma','ma','mon','mɔ̃n','n'),dt('sa','sa','son','sɔ̃n','n'),dt('ta','ta','ton','tɔ̃n','n'),dt('chaque','ʃak')],
 p:[dt('les','le','les','lez','z'),dt('des','de','des','dez','z'),dt('ces','se','ces','sez','z'),dt('mes','me','mes','mez','z'),dt('ses','se','ses','sez','z'),dt('tes','te','tes','tez','z')]};

const PR={fr:[['s ʃ','sifflante, chuintante'],['z ʒ','zézaiement, jeu'],['s z','sourde, sonore'],['ʃ ʒ','les deux chuintantes'],['t d','dentales'],['p b','bilabiales'],['k g','vélaires'],['f v','labiodentales'],['ʁ l','r et l'],['ʁ','r seul'],['p t k','occlusives sourdes'],['y u','u et ou'],['i y','i et u'],['e ɛ','é et è'],['o ɔ','o fermé, o ouvert'],['ø œ','eu fermé, eu ouvert'],['ɑ̃ ɔ̃','an et on'],['ɛ̃ ɑ̃','in et an'],['ɥ w','ui et oi']]};
const nasq=k=>toks(k).map(s=>NAS[s]||s);
PR.qc=[['t t͡s','t et ts'],['d d͡z','d et dz'],['t͡s d͡z','tsi et dzu'],['s t͡s','s et ts'],['z d͡z','z et dz'],['i ɪ','i tendu, i relâché'],['y ʏ','u tendu, u relâché'],['u ʊ','ou tendu, ou relâché'],['a ɑ','patte et pâle'],['ʃ t͡ʃ','ch et tch'],['ɛ aɛ̯','mettre et fête'],['ɔ ɑɔ̯','botte et bord'],['œ aœ̯','neuf et cœur'],['ɔ oʊ̯','botte et rose'],['ɪ iː','vite et cuir'],['a aː','patte et plage'],...PR.fr.map(([k,d])=>[nasq(k).join(' '),d])];
const PRESETS={};for(const v in PR)PRESETS[v]=PR[v].map(([t,d])=>({t:toks(t),d,k:toks(t).join(' ')}));
const ALLV={};for(const v of ['fr','qc']){const L=LX[v];ALLV[v]=uniq([...L.NM,...L.NF,...[...L.ADJN,...L.ADJP].flatMap(a=>a.m.t===a.f.t?[a.m]:[a.m,a.f]),...L.VT,...L.VI,...L.ADV])}
const count=(p,v)=>ALLV[v].filter(e=>(v==='qc'?e.phq:e.ph).includes(p)).length;
// Retour vers la France : une voyelle longue ou une diphtongue redevient sa voyelle de base.
const BASE=Object.fromEntries([['aɛ̯','ɛ'],['ɑʊ̯','ɑ'],['ɑɔ̯','ɔ'],['oʊ̯','o'],['øʏ̯','ø'],['aœ̯','œ'],['ẽɪ̯̃','ẽ'],['õʊ̯̃','õ'],['œ̃ʏ̯̃','œ̃']].map(([a,b])=>[N(a),N(b)]));
const mapVar=(p,to)=>{if(to==='qc')return NAS[p]||p;p=BASE[p]||p.replace(/ː$/,'');const r=Object.entries(NAS).find(([a,b])=>b===p);return r?r[0]:p};

function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const tk=(x,e,sT=' ',sP=' ')=>{const p=x.q?(e.pq||QC(e.p,e.t)):e.p,ph=toks(p);const k={t:e.t,p,ph,v0:e.v0!==undefined?e.v0:ELI.has(toks(e.p)[0]),sT,sP};if(e.d)k.d=e.d;return k};
const P=(x,e)=>x.q?e.phq:e.ph;
function lw(x,ph,key){let c=0;const m=new Set;for(const p of ph)if(x.T.has(p)){c++;m.add(p)}let b=1;if(m.size>1)for(const g of x.G)if(g.length>1&&g.filter(p=>m.has(p)).length>1)b*=1.6;let v=x.k*Math.log(1+c)+Math.log(Math.min(b,6));const u=key?x.used.get(key)||0:0;if(u)v-=u*(key[0]==='#'?.7:3+x.k*1.5);return v}
function pick(x,arr,ph,key){const ls=arr.map(e=>lw(x,ph(e),key&&key(e)));const mx=Math.max(...ls);let tot=0;const ws=ls.map(v=>{const e=Math.exp(v-mx);tot+=e;return e});let r=x.R()*tot;for(let i=0;i<arr.length;i++){r-=ws[i];if(r<=0)return arr[i]}return arr[arr.length-1]}
const use=(x,k)=>x.used.set(k,(x.used.get(k)||0)+1);
function dform(x,d,next){if(next.v0&&d.vt){const el=d.vt.endsWith("'");return tk(x,E(d.vt,d.vp),el?'':' ',el?'':(d.lz?'‿':' '))}return tk(x,d)}
const COMMA=()=>({t:',',p:'',ph:[],punct:1}),PIPE=()=>({t:',',p:'|',ph:[],punct:1});
// ===== Mots tirés des racines par les règles : dérivés, souvent inventés =====
// Construit à la demande, une fois par variante. Un mot dont un son sort de l'inventaire est écarté.
const DER={},DERX={},RENFORTS=new Set(['archi','super','mini']);
const hiatus=ph=>ph.some((p,i)=>i&&VOW.has(p)&&VOW.has(ph[i-1]));
// Range un dérivé {cat, t, g} : rend [liste, entrée], ou null s'il est écarté (son hors inventaire, hiatus).
// meta : d (1 dérivé, 2 dérivé de dérivé), fam (famille du procédé), r (racine d'origine).
function ranger(v,d,tr,meta){
  const X=DERX[v],ok=e=>e.ph.length>1&&(v==='qc'?e.phq:e.ph).every(p=>X.inv.has(p))&&!hiatus(e.ph);
  if(d.cat==='adjectif'){const m=W(d.t),f=W(M.feminin(d.t));return ok(m)&&ok(f)?['ADJ',{pre:false,m:Object.assign(m,meta),f:Object.assign(f,meta),...meta}]:null}
  if(d.cat==='verbe'&&!M.simple(d.t))return null;
  const e=W(d.t);if(!ok(e))return null;
  if(d.cat==='nom'){const g=d.g||M.genreDe(d.t);return [g==='f'?'NF':'NM',Object.assign(e,meta,{g})]}
  if(d.cat==='adverbe')return ['ADV',Object.assign(e,meta)];
  return [tr?'VT':'VI',Object.assign(e,{inf:d.t,tr},meta)];
}
const trans=(d,from)=>from?from.tr:/^e[nm]/.test(d.f)||/^e[nm]/.test(d.t)?1:0;
function derives(v){
  if(DER[v])return DER[v];
  const L=LX[v],seen=new Set(ALLV[v].map(e=>e.t)),D={NM:[],NF:[],ADJ:[],VT:[],VI:[],ADV:[]};
  DERX[v]={inv:new Set([...INV[v].c,...INV[v].v].map(x=>x[0])),seen,plus:new Map};
  const take=(d,r,from)=>{
    if(d.f==='pluriel'||d.f==='féminin'||seen.has(d.t))return;
    const k=ranger(v,d,d.cat==='verbe'?trans(d,from):0,{d:1,fam:d.f,r});
    if(k){seen.add(d.t);D[k[0]].push(k[1])}
  };
  const one=t=>!/[\s'-]/.test(t);
  for(const [k,g] of [['NM','m'],['NF','f']])for(const n of L[k])if(one(n.t))for(const d of M.derive(n.t,{cat:'n',genre:g}))take(d,n.t);
  for(const a of [...L.ADJP,...L.ADJN])if(one(a.m.t))for(const d of M.derive(a.m.t,{cat:'adj'}))if(!(d.cat==='adverbe'&&a.adv))take(d,a.m.t);
  for(const e of uniq([...L.VT,...L.VI]))for(const d of M.derive(e.inf,{cat:'v'}))take(d,e.inf,d.cat==='verbe'?e:null);
  const fort=e=>RENFORTS.has(e.fam);
  for(const e of D.ADJ)seen.add(e.f.t); // « buissonneuse » reste le féminin de « buissonneux »
  DERX[v].src={v:[...D.VT,...D.VI],n:[...D.NM,...D.NF].filter(e=>e.fam==='dim'),a:D.ADJ.filter(e=>!fort(e))};
  return DER[v]=D;
}
// Combinaisons de combinaisons : les dérivés d'un dérivé (redouaner → redédouaner, chaton → chatonner),
// calculés à la demande et gardés en cache. Rend les entrées rangées par liste. Les renforts (archi-, super-, mini-)
// restent hors de ce tirage : empilés, ils noieraient les autres procédés.
function plus(v,e){
  const X=DERX[v];let r=X.plus.get(e);if(r)return r;r={};
  const t=e.m?e.m.t:e.t,src=e.inf?e:null;
  for(const d of M.derive(t,{cat:e.m?'adj':e.inf?'v':'n',genre:e.g,chaine:[e.fam]})){
    if(d.f==='pluriel'||d.f==='féminin'||RENFORTS.has(d.f)||X.seen.has(d.t))continue;
    const k=ranger(v,d,d.cat==='verbe'?trans(d,src):0,{d:2,fam:d.f,r:e.r,via:t});
    if(k)(r[k[0]]||(r[k[0]]=[])).push(k[1]);
  }
  X.plus.set(e,r);return r;
}
// Conjugaison des verbes du lexique, à la 3e personne, gardée en cache.
const CONJ=new Map,TEMPS=[['présent',.55],['imparfait',.15],['futur simple',.15],['passé composé',.15]];
function vform(x,e,pl,g){
  let r=x.R(),tm='présent';for(const[t,w]of TEMPS){if(r<w){tm=t;break}r-=w}
  const key=e.inf+'|'+g;let c=CONJ.get(key);if(c===undefined){c=M.conjugue(e.inf,{genre:g});CONJ.set(key,c)}
  const form=t=>{const f=c&&c.modes[0].temps.find(r=>r.temps===t),o=f&&f.formes[pl?5:2];if(!o)return null;
    const vx=VX.get(e.inf),ip=N(o.p.replace(/^(?:il|ɛl)(?:z‿| )/,'')),k=E(o.t.replace(/^(?:il|elle)s? /,''),vx?ip.replace(vx[0],vx[1]):ip);return (x.q?k.phq:k.ph).every(p=>x.I.has(p))?k:null};
  return form(tm)||form('présent')||e;
}
// Tirage dans les mots inventés (dérivés) avec la probabilité x.inv, sinon dans les racines.
// Une part PROFOND de ces tirages va un cran plus loin : six dérivés pris au hasard donnent leurs propres dérivés.
const PROFOND=.3,SOURCES={NM:'vvvvva',NF:'vvvvva',ADJ:'vvvvva',ADV:'aaaaaa',VT:'vvvvnn',VI:'vvvvnn'};
function pool(x,k,base){
  if(!x.D||!x.D[k].length||x.R()>=x.inv)return base;
  if(x.R()>=PROFOND)return x.D[k];
  const S=DERX[x.v].src,out=[];
  for(const c of SOURCES[k]){const a=S[c],r=a.length&&plus(x.v,a[Math.floor(x.R()*a.length)])[k];if(r)out.push(...r)}
  return out.length?out:x.D[k];
}
const plu=e=>{const f=FL(e,M.pluriel(e.t));return e.d&&f!==e?Object.assign(f,{d:e.d}):f};
function NP(x,dep=0){
  const o=x.o,L=x.L,g=x.R()<.5?'m':'f',K=g==='m'?'NM':'NF';
  let n=pick(x,pool(x,K,L[K]),e=>P(x,e),e=>e.t);use(x,n.t);
  const pl=x.R()<.25&&!/[\s'-]/.test(n.t);if(pl)n=plu(n);
  let pre=null;
  if(!n.v0&&x.R()<Math.min(.5,.08+.1*o)){pre=pick(x,L.ADJP,a=>P(x,a[g]),a=>a[g].t);use(x,pre[g].t)}
  const pa=.15+.2*o,na=Math.floor(pa)+(x.R()<pa%1?1:0),posts=[];
  for(let i=0;i<na;i++){const a=pick(x,pool(x,'ADJ',L.ADJN),a=>P(x,a[g]),a=>a[g].t);use(x,a[g].t);posts.push(pl?plu(a[g]):a[g])}
  const first=pre?(pl?plu(pre[g]):pre[g]):n;
  const d=pick(x,pl?DET.p:DET[g],dd=>dform(x,dd,first).ph,dd=>'#'+dd.t);use(x,'#'+d.t);
  const out=[dform(x,d,first)];
  if(pre)out.push(tk(x,first));
  out.push(tk(x,n));
  posts.forEach((a,i)=>{if(i>0)out.push(i===posts.length-1?tk(x,CJ.et):COMMA());out.push(tk(x,a))});
  if(o>0&&x.R()<o/(o+2+dep))out.push(...joinPrep(x,DE,NP(x,dep+1)));
  return Object.assign(out,{pl,g});
}
function joinPrep(x,pr,np){
  const f=np[0];let t=tk(x,pr);
  if(pr.de){
    if(f.t==='le'){t=tk(x,E(pr.t.replace(/de$/,'du'),pr.p.replace(/də$/,'dy')));np=np.slice(1)}
    else if(f.t==='les'){t={...tk(x,E(pr.t.replace(/de$/,'des'),pr.p.replace(/də$/,'de')+(f.sP==='‿'?'z':''))),sT:f.sT,sP:f.sP};np=np.slice(1)}
    else if(f.t==='des'){np=np.slice(1);if(np[0].v0)t=tk(x,E(pr.t.replace(/de$/,"d'"),pr.p.replace(/ə$/,'')),'','')}
    else if(f.v0){t=tk(x,E(pr.t.replace(/de$/,"d'"),pr.p.replace(/ə$/,'')),'','')}
  }else if(pr.lz&&f.v0){t=tk(x,E(pr.t,pr.p+pr.lz),' ','‿')}
  return [t,...np];
}
const one=(x,L)=>{const e=pick(x,L,e=>P(x,e),e=>e.t);use(x,e.t);return tk(x,e)};
const PP=x=>joinPrep(x,pick(x,PREPS,e=>P(x,e),e=>'p'+e.t),NP(x));
function clause(x){
  const o=x.o,t=NP(x),tr=x.R()<.6,K=tr?'VT':'VI';
  const v=pick(x,pool(x,K,x.L[K]),e=>P(x,e),e=>e.t);use(x,v.t);
  t.push({...tk(x,vform(x,v,t.pl,t.g)),verbe:1,pl:t.pl});if(tr)t.push(...NP(x));
  const npp=Math.floor(o/2)+(x.R()<(o%2?.55:.3)?1:0);for(let i=0;i<npp;i++)t.push(...PP(x));
  if(x.R()<Math.min(.85,.25+.15*o))t.push(one(x,pool(x,'ADV',x.L.ADV)));
  return t;
}
function sentence(x,n){
  const out=[],si=n>=2&&x.R()<.35;
  for(let i=0;i<n;i++){
    if(i===0){if(si)out.push(tk(x,CJ.si))}
    else if(i===1&&si)out.push(PIPE());
    else out.push(PIPE(),tk(x,CJ[LINK[Math.floor(x.R()*LINK.length)]]));
    out.push(...clause(x));
  }
  return out;
}
function fixQC(t){for(let i=0;i<t.length-1;i++){const a=t[i],b=t[i+1];if(a.punct||b.punct||a.sP===' ')continue;const l=a.ph[a.ph.length-1];if((l==='t'||l==='d')&&AFF.has(b.ph[0])){a.p=a.p.replace(/[td]$/,l==='t'?TS:DZ);a.ph=toks(a.p)}}return t}
function score(t,G,T){
  const ph=t.flatMap(k=>k.ph),seq=ph.filter(p=>T.has(p));
  const d=ph.length?seq.length/ph.length:0;let alt=0,bal=0,miss=0,sw=0,ng=0;
  for(const g of G){if(g.length<2)continue;ng++;const gs=new Set(g),s=seq.filter(p=>gs.has(p));let k=0;for(let i=1;i<s.length;i++)if(s[i]!==s[i-1])k++;sw+=k;alt+=s.length>1?k/(s.length-1):0;const c=g.map(p=>s.filter(q=>q===p).length);bal+=Math.min(...c)/Math.max(1,...c);if(c.some(v=>!v))miss++}
  const sc=d+(ng?(.18*alt+.15*bal-.12*miss)/ng:0)-(!ng&&T.size&&!seq.length?.1:0);
  return {s:sc,d,sw,n:seq.length,tot:ph.length};
}
function gen({groups=[],props=1,orn=1,den=3,inv=20,seed=1,v='fr'}){
  inv=Math.max(0,Math.min(100,+inv||0))/100;props=Math.max(1,Math.floor(props)||1);orn=Math.max(0,Math.floor(orn)||0);den=Math.max(1,+den||1);
  const R=rng(seed),G=groups.map(g=>g.map(N)).filter(g=>g.length),T=new Set(G.flat()),q=v==='qc',vv=q?'qc':'fr',I=new Set([...INV[vv].c,...INV[vv].v].map(x=>x[0]));
  const est=props*(4+3*orn)*(1+orn/3),C=Math.max(4,Math.min(80,Math.round(1500/est)));
  let best=null;
  for(let i=0;i<C;i++){
    const x={R,T,G,q,v:vv,L:LX[vv],D:inv>0?derives(vv):null,inv,I,k:T.size?.6*den**1.3:0,used:new Map,o:orn};
    let t=sentence(x,props);if(q)t=fixQC(t);
    const sc=score(t,G,T);
    if(!best||sc.s>best.sc.s)best={t,sc};
  }
  const t=best.t;t[0]={...t[0],t:t[0].t.charAt(0).toUpperCase()+t[0].t.slice(1)};
  return {tokens:t,score:best.sc,...flat(t)};
}
function flat(t){let text='',ipa='';t.forEach((k,i)=>{const pv=t[i-1];if(k.punct){text+=k.t;if(k.p)ipa+=' '+k.p;return}if(pv){text+=pv.punct?' ':pv.sT;ipa+=pv.punct?' ':pv.sP}text+=k.t;ipa+=k.p});return {text:text+'.',ipa}}
// Nombre de racines du lexique, et nombre de mots que les règles en tirent (calculé à la demande).
const LEXN={};for(const v of ['fr','qc']){const L=LX[v];LEXN[v]=L.NM.length+L.NF.length+L.ADJP.length+L.ADJN.length+uniq([...L.VT,...L.VI]).length+L.ADV.length}
const nDerives=v=>{const D=derives(v);return D.NM.length+D.NF.length+D.ADJ.length+D.VT.length+D.VI.length+D.ADV.length};
// Mots connus du lexique, par graphie : entrée, catégorie et genre.
const LEXI={};for(const v of ['fr','qc']){const L=LX[v],m=new Map;
  for(const a of [...L.ADJP,...L.ADJN]){m.set(a.m.t,{e:a.m,cat:'adj',g:'m'});if(!m.has(a.f.t))m.set(a.f.t,{e:a.f,cat:'adj',g:'f'})}
  for(const e of L.NF)m.set(e.t,{e,cat:'n',g:'f'});for(const e of L.NM)m.set(e.t,{e,cat:'n',g:'m'});LEXI[v]=m}
const qcf=(f,v)=>f&&v==='qc'?{...f,p:QC(f.p,f.t)}:f;
const qcConj=(c,v)=>c&&v==='qc'?{...c,modes:c.modes.map(m=>({...m,temps:m.temps.map(r=>({...r,formes:r.formes.map(f=>qcf(f,v))}))}))}:c;
// API d'un mot : lexique s'il y est, règles sinon.
const ipa=(t,v='fr')=>{const k=LEXI[v].get(String(t).toLowerCase());return k?(v==='qc'?k.e.pq:k.e.p):(v==='qc'?QC(M.g2p(t),t):M.g2p(t))};
// Combinaisons de combinaisons d'un mot, avec leur prononciation ; celles qui buteraient sur un hiatus sont écartées.
const combos=(t,o,v)=>M.combine(t,o).map(d=>({...d,p:ipa(d.t,v)})).filter(d=>!hiatus(toks(d.p)));
// Un mot, existant ou inventé : sa prononciation, sa conjugaison s'il est verbe, les mots qu'on en tire,
// puis les mots tirés de ceux-ci (combos).
function mot(word,{v='fr',cat,genre,sujet}={}){
  const t=String(word||'').toLowerCase().trim().replace(/’/g,"'");if(!t)return null;
  const k=LEXI[v].get(t);cat=cat||(k?k.cat:null);genre=genre||(k?k.g:null);
  const verb=!cat&&/^(?:se\s+|s')?[a-zàâäéèêëîïôöûüùçœæ]+(?:er|ir|ïr|re|oir)$/.test(t)&&!(k&&k.cat)&&M.simple(t.replace(/^(?:se\s+|s')/,''));
  if(verb){const c=M.conjugue(t,{genre:sujet});return {t,p:ipa(t.replace(/^(?:se\s+|s')/,''),v),cat:'verbe',connu:false,conj:qcConj(c,v),derives:M.derive(t.replace(/^(?:se\s+|s')/,''),{cat:'v'}).map(d=>({...d,p:ipa(d.t,v)})),combos:combos(t.replace(/^(?:se\s+|s')/,''),{cat:'v'},v)}}
  cat=cat||'n';genre=genre||M.genreDe(t);
  return {t,p:ipa(t,v),cat:cat==='adj'?'adjectif':'nom',genre,connu:!!k,derives:M.derive(t,{cat,genre}).map(d=>({...d,p:ipa(d.t,v)})),combos:combos(t,{cat,genre},v)};
}
// Métamot reproductible par germe : adjectifs et noms choisis pour les sons visés, agglutinés puis conjugués.
function metamot({groups=[],seed=1,v='fr',adj=3}={}){
  const L=LX[v==='qc'?'qc':'fr'],T=new Set(groups.flat().map(N));
  const r=M.metamot({NM:L.NM,NF:L.NF,ADJ:[...L.ADJP,...L.ADJN]},T,rng(seed),{adj});
  return {...r,seed,mot:qcf(r.mot,v),conj:qcConj(r.conj,v),phrases:r.phrases.map(f=>qcf(f,v))};
}
const conjugue=(inf,o={})=>qcConj(M.conjugue(inf,o),o.v);

return {VERSION,N,toks,segs,INV,PRESETS,count,gen,LEXN,nDerives,derives,ALLV,DET,PREPS,mapVar,QC,ipa,mot,metamot,conjugue,M};
});
