// Moteur des virelangues : lexique API, règles de variante et génération.
// Ce fichier est la seule copie du moteur : la page le charge par <script src>, les tests par require.
// Aucune dépendance. Version semver des livraisons : voir AGENTS.md.
(function(root,factory){const VL=factory();if(typeof module==='object'&&module.exports)module.exports=VL;if(root)root.VL=VL})(typeof window!=='undefined'?window:null,()=>{
const VERSION='1.13.0';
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
  ['iː','cuir'],['yː','mur'],['uː','ours'],['aː','plage'],['ɑː','trottoir'],['ɛː','chèvre'],['ɔː','loge'],['œː','fleuve'],['ãː','ange'],['aɛ̯','fête'],['ɑʊ̯','pâle'],['ɑɔ̯','bord'],['oʊ̯','rose'],['øʏ̯','creuse'],['aœ̯','cœur'],['ẽɪ̯̃','dinde'],['õʊ̯̃','ronde'],['œ̃ʏ̯̃','humble']]}};
for(const k in INV)for(const g of ['c','v'])INV[k][g]=INV[k][g].map(([p,e])=>[N(p),e]);
function E(t,p,ov){const ph=toks(p),pq=QC(p,t,ov);return {t,p:N(p),ph,pq,phq:toks(pq),v0:ELI.has(ph[0])}}
const list=s=>s.split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf('=');const[p,ov]=x.slice(i+1).split('|');return E(x.slice(0,i),p,ov)});
const adj=s=>s.split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const pre=x[0]==='+';if(pre)x=x.slice(1);const[m,f]=x.split('/');const[mt,mp]=m.split('=');let ft=mt,fp=mp;if(f){const[a,b]=f.split('=');ft=a;fp=b||mp}return {pre,m:E(mt,mp),f:E(ft,fp)}});

// ===== Catalogues : les données du moteur, hors du code =====
// Un catalogue est un objet à sérialiser tel quel : {id, nom, note, variante, champs, verbe} et sept sections de texte,
// une entrée par ligne (les lignes vides et celles qui commencent par # sont ignorées) :
// - lexique : « code|nom|liens » ouvre un champ de sens (code : une lettre ; liens : code d'un champ voisin et poids de 1 à 9),
//   « code| » reprend un champ défini ailleurs ; puis « m », « f », « a », « t », « i » (noms masculins, noms féminins, adjectifs,
//   verbes transitifs, verbes intransitifs) et des racines séparées par des virgules : nom au singulier, adjectif au masculin,
//   verbe à l'infinitif. « mot=API » : prononciation que les règles ne trouvent pas ; « |API » : variante du Québec imposée ;
//   « mot:XY » : champs secondaires. Adjectifs : « + » se place devant le nom, « ~ » a un adverbe en -ment usuel,
//   « m/f » féminin irrégulier. Un mot repris dans un autre champ y gagne un champ secondaire, sans doublon ;
// - locutions : une locution adverbiale par ligne, avec =API au besoin ;
// - prononciations : « mot=API » hors règle ; « verbe=son>son » : radical dont le son change dans toute la conjugaison ;
// - sons : « s ʃ = sifflante, chuintante », un jeu de sons offert à l'onglet Virelangues, rangé sous le nom du catalogue ;
// - formants : « -ite = inflammation, f, e » (suffixe : sens, genre, puis la lettre qui décide du radical, 'e' devant e ou i,
//   'o' devant a ou o : c et g gardent leur son), « cardio- = cœur » (préfixe ; en -o, il perd son o devant une voyelle),
//   « maxi- = agrandissement, renfort, grand » (renfort : d'office sur tous les noms et adjectifs ; le dernier terme sert
//   aux gloses), « hyper- = excès, intensif, excessif » (comme un renfort, mais à la demande seulement) ;
// - racines : « céphal = la tête », le sens avec son article ; le nom du sens, s'il est au lexique, reçoit les mots bâtis
//   sur la racine (tête : céphalalgie) ;
// - tournures : « f sclérose en plaques », le genre puis le groupe nominal, pour l'onglet Parasynthétiques.
// variante 'qc' : tout le catalogue ne sert qu'à la variante du Québec. champs : codes des champs dont les noms reçoivent
// d'office les formants et les racines du catalogue ; ailleurs, il faut les demander. verbe : « être » ou « avoir », verbe de
// la première phrase d'un parasynthétique tiré de ses tournures.
// Restent dans le code : les inventaires de sons et les règles du Québec, la conjugaison, les accords, les procédés de
// dérivation réguliers, les mots-outils, les formes de poème.
const LIVRES=[
{id:'fr_FR',nom:'Français de France',note:"Socle commun : les champs de sens généraux, les locutions, les prononciations hors règle, les jeux de sons, les renforts et les racines savantes générales.",variante:'',champs:'',verbe:'être',
lexique:`a|animaux|F4j4o2i2k1
m chat:Sd,chien:d,chiot,cheval:Vj,chameau:r,singe:R,cerf:F,sanglier:F,zèbre,lézard:S,tigre,taureau=tɔʁo:j,tatou,blaireau:BF,veau:j,loup:FILRy,lapin:j,lion,renard:FR,rat:K,mouton:j,écureuil:F,éléphant:G,ours:F,âne:j,élan:FHV,agneau:j,gorille,crocodile:e,bœuf:j,serpent:LR,castor:Qe,hérisson:F,putois,chacal,chaton:H,poulain:j,bison,lama,koala,panda,kangourou:V,léopard,guépard:V,jaguar=ʒagwaʁ,puma,cochon:Kj,bouc:j,bélier:j,dromadaire:r,mulet:j,museau:k,pelage,terrier:FZ,troupeau:j,fauve:L,chimpanzé,ouistiti,tamanoir,lièvre:V,furet:R,loir:NS,mulot,sabot:t,croc:L,chamois:Z,bouquetin:Z,porcelet:j,louveteau,renardeau,lionceau,ourson:H,caniche,dogue,matou,minet,toutou:HJ
f chèvre:j,souris:Gd,girafe:G,gazelle:V,vache:Sj,jument:j,louve:F,biche:F,tortue:S,grenouille:e,vipère:LR,queue:Sku,patte:k,griffe:L,crinière,fourrure:IYt,corne,tanière:FR,meute:F,belette:R,marmotte:INS,taupe:Z,loutre:e,hyène,panthère,lionne,tigresse,chatte,chienne,brebis:j,truie:j,génisse:j,mule:j,antilope:V,hermine:I,gueule:k,trompe,bosse:DKLYk,moustache:k,fouine:R,couleuvre,salamandre:e,bête,bestiole,ménagerie:A,niche:d,cage:R,laisse
a velu,~féroce:CL,~sauvage:CFZ,~docile:S,poilu,rayé:Yt,tacheté,griffu,vorace:n,zébré,touffu:F,farouche:CL,câlin:H,craintif:L
t dresser:c,dompter:G,flairer,traquer:CFR,caresser:HS,apprivoiser,mordre:L,ronger:LZ,lécher,griffer:L,seller,atteler:j,flatter:HRS,museler
i miauler:q,galoper:JV,trotter:V,ronronner:HOS,aboyer:q,hurler:Lq,rugir:q,bêler:q,brouter:j,ramper:S,bondir:JV,grogner:Lq,japper:q,rôder:NR,ruminer:S,gambader:HJ
o|oiseaux|a2w4F2q2v1
m oiseau,pinson,geai,pigeon:u,dindon:j,poulet:jn,coq:j,canard:e,coucou:RT,vautour,paon,cygne:e,rossignol:z,corbeau:N,moineau:u,merle,hibou:N,aigle:Z,faucon:V,perroquet:q,pélican:M,flamant,héron:e,pingouin:I,manchot:I,goéland:M,poussin:j,caneton:e,oisillon,nid:HSd,bec,duvet:HSYkx,plumage,perchoir,envol:Vw,serin,colibri,pivert:F,toucan,busard,épervier,martinet,étourneau,sansonnet,roitelet,chardonneret,ramier,vol:R
f chouette:N,pie:R,poule:j,dinde:IPj,oie:j,autruche:V,plume:ESY,hirondelle:Vw,mésange,cigogne,colombe:H,mouette:M,alouette,perdrix:F,caille,fauvette,grive,buse,tourterelle:H,bécasse,pintade:j,cane:e,aile,volière,couvée,nichée,huppe,bergeronnette,linotte
a ailé,huppé:gu,déplumé,criard:q,migrateur:r
t plumer,couver,picorer:n,percher,nicher
i roucouler:Hq,voler:Vw,planer:Sw,voleter,piailler:q,gazouiller:q,pépier:q,caqueter:q,glousser:q,voltiger,pondre:j
i|petites bêtes|a2v2j2F1
m papillon:v,pou:K,ver:Z,grillon:q,escargot:S,moustique:G,scarabée,cafard:KLR,frelon:L,bourdon:q,puceron:Gj,hanneton,cloporte,ténia,cocon:HS,essaim,criquet,taon,charançon,moucheron:G,asticot:K,vermisseau,termite,têtard:e,insecte,dard:L
f chenille,cigale:z,puce:GV,guêpe:L,fourmi:Gj,mouche:K,limace:S,ruche,abeille:s,araignée=aʁeɲe:L,sauterelle:V,coccinelle,libellule:Ve,luciole:Nl,mite:t,punaise:EKO,tique,larve,fourmilière,toile:ARYt,sangsue=sɑ̃sy:De,chrysalide,mante,blatte:K,antenne:d,piqûre:DL,termitière,nuée:w
a minuscule:G,rampant,gluant:KY,grouillant
t piquer:DLR,butiner:v,grignoter:n,tisser:Yt,infester,pulluler
i bourdonner:q,grouiller,fourmiller,zigzaguer:V,vrombir:Oq,striduler:q
M|mer|e4r2w2n1a1
m poisson:n,bateau:r,thon:n,dauphin:a,océan:G,crabe,oursin,port:u,embrun,brochet:e,phare:lr,marin:m,matelot:m,capitaine:Cm,navire:r,voilier:r,canot:CQr,radeau:C,filet:JOn,hameçon,coquillage,galet:Z,rivage,récif,requin:L,homard:n,phoque:Ia,morse:Ia,mât,gouvernail,hublot,quai:r,sable:YZx,naufrage:CKL,corail,cachalot:G,calmar,goémon,varech=vaʁɛk,ponton,chalutier,paquebot:G,équipage:r,pêcheur:m,large,littoral,îlot,remous:V,roulis,cabillaud:n,hareng:n,maquereau:n,bulot,bigorneau,flot:V,sillage,cap:QZr,golfe,lagon,atoll,cordage,ancrage,tangage
f sirène:quy,sardine:n,seiche,truite:e,plage:Yx,huître:Sn,île:Z,dune:Z,baleine:Ga,vague:Y,marée,algue:v,ancre,voile:Jr,barque:r,coque,proue,poupe,rame,crevette:n,moule:Sn,méduse:L,pieuvre,écume,bouée,crique,baie:Q,falaise:Z,jetée,épave:K,houle,morue:n,sole:n,raie,anguille:RVe,langouste:n,palourde,coquille:Y,marine,flotte:C,chaloupe,goélette,pêche:s,nageoire,écaille:Y,otarie:a,lame,rade,digue,escale:r,tempête:CLw,boussole:Zr,mer
a salé:n,marin,iodé,houleux,échoué
t pêcher,naviguer,accoster,amarrer,ramer,chavirer,écoper,hisser:G,larguer
i nager:Je,plonger:JVe,flotter:Sw,voguer:r,sombrer:L,tanguer,dériver:S,barboter:e,surnager
e|eau douce|M4w3v2j1
m ruisseau,seau:Bd,lac:QS,étang:S,torrent:V,marais,puits:Z,canal,barrage,fleuve:GQ,gué,roseau:v,nénuphar:v,bassin:Bj,jet:Vr,tourbillon:V,ricochet:JV,courant:V,pont:ru,moulin,robinet:Od,arrosoir:Oj,tuyau:O,goulot:b,déluge:w,gouffre:Z,ruisselet,delta,affluent,bief,lavoir:B,abreuvoir:j,crapaud:a
f rivière:Q,fontaine:uy,source,cascade:V,mare:S,flaque:Kw,goutte:DGbw,rive,berge,écluse,vase:K,chute:ILQZ,pluie:w,rosée:Nw,bulle:BEYb,éclaboussure:K,noyade:L,crue,rigole,citerne,pompe:O,nappe:cd,lagune,onde,vasque,gouttière:d,inondation:L,eau
a mouillé,humide:w,trempé,limpide:lw,boueux:KZ,liquide,ruisselant,~clair:El,trouble:R
t arroser:Pbjw,mouiller,tremper:w,noyer,éclabousser:K,verser:b,puiser,inonder,asperger,submerger
i couler,ruisseler,jaillir:V,déborder,goutter,clapoter:q,dégouliner,suinter,gicler
F|forêt|v4a3o2Z2N1
m chêne,sapin:IP,saule:e,peuplier=pøplije,buisson,champignon:n,bois:Y,tronc,rameau,feuillage,sentier:Zr,fourré,taillis,bosquet,hêtre,bouleau,érable:Q,pin,cèdre,orme,frêne,tilleul:b,châtaignier,noisetier,chasseur:Cm,bûcheron:Qm,gland,lichen,gibier:n,piège:CLR,ravin:Z,brouillard:w,braconnier:R,fagot:x,copeau:OY,houx:IP,lierre,maquis,élagage,marron:ls,cèpe:n,arbre
f souche,bûche:IPsx,feuille:Yv,branche,écorce:YZ,racine,mousse:BSYbs,fougère,clairière:l,ronce,épine:LYv,lisière,futaie,brindille:G,cabane:Jd,chasse:C,noisette:s,châtaigne:s,sève,cime:Z,résine:Y,broussaille,forêt:Gy,trace:R,piste:ACIJRrz,battue,ramure,orée,myrtille:s,girolle:n,faîne
a boisé,feuillu,moussu,~sombre:LNl,épineux,sylvestre,noueux,tordu:KOY
t chasser:Vw,cueillir:v,abattre:J,scier:O,élaguer,débusquer,ramasser,fendre:KOVYZ,pister:R
i errer:Sr
v|plantes et fleurs|j4F4l2s1i1
m bouquet:HP,pétale,lilas,muguet,jasmin,coquelicot,tournesol=tuʁnəsɔl:l,pissenlit,bleuet:FQs,narcisse,œillet=œjɛ,iris,géranium=ʒeʁanjɔm,bourgeon,bouton:Dkt,chardon:L,trèfle,gazon:j,bambou:Y,cactus:L,lotus=lɔtys,nectar:bs,pollen,parfum=paʁfœ̃:BH,fleuriste:m,herbier:E,pavot,glaïeul,camélia,dahlia,mimosa,bégonia,chèvrefeuille,liseron,lis,liseré,rosier,laurier,thym:n,romarin:n,fenouil=fənuj:n,persil:n,basilic:n,plant,semis:j,arôme:ns,cyprès,palmier:x,baobab:G,bonsaï=bɔ̃zaj
f rose:Hy,fleur:H,tige:Y,violette,tulipe,marguerite,pâquerette,jonquille,jacinthe,pivoine,orchidée,lavande:B,ortie:L,herbe,mauve,capucine,primevère,azalée,glycine,pensée:E,corolle
a fleuri,fané:T,vert:l,parfumé:B,odorant,vivace:V
t planter:Oj,semer:JRVj,effeuiller,sentir,humer:S,embaumer
i pousser,faner,germer:j,bourgeonner,verdir
j|jardin et ferme|v4a3n3Z2O2
m jardin:S,champ:Z,grain:GMYw,navet:AKn,poireau:n,poivron:n,artichaut:n,melon:s,raisin:s,chou:n,fermier:m,tracteur:r,épouvantail:Ly,râteau:O,potager,verger:s,foin,blé,maïs,seigle,engrais:K,fumier:K,sillon,labour,enclos,poulailler:Ao,clapier,grenier:d,hangar,pré:Z,pâturage,berger:Zm,jardinier:m,paysan:m,moissonneur:m,semeur,haricot:n,radis:n,concombre:n,cornichon:n,potiron:n,oignon=ɔɲɔ̃:n,céleri:n,épinard:n,cresson:n,légume:n,pommier:s,poirier:s,cerisier:s,prunier:s,figuier:s,olivier,noyer,tuteur:h,arrosage:e,compost=kɔ̃pɔst:K,terreau:Z,purin:K,vignoble:b,pressoir:b,épi,chaume,silo,licol,joug
f vigne:b,ferme,grange,étable,écurie,bergerie,porcherie:K,prairie:S,moisson,récolte,paille:Yb,gerbe,botte:It,citrouille:ny,courge:n,courgette:n,betterave:n,laitue:n,rhubarbe:s,serre:x,haie:J,clôture,barrière,brouette:Or,bêche:O,pioche:O,fourche:O,faux:O,faucille:O,charrue,semence,pelouse,tonnelle,treille,mangeoire,auge,traite:g,avoine,orge,luzerne,friche,jachère,glaise:YZ,tondeuse:BO
a fertile,mûr:s,rustique:d,agricole,potager,champêtre,fumant:cx
t tondre,labourer,bêcher,récolter,faucher:R,biner,sarcler,greffer,tailler:OYZt,engranger,moissonner,cultiver,arracher:O,désherber,ratisser,repiquer
i jardiner,mûrir:Ts
n|repas et plats|c4s3b2j2P1
m saucisson,jambon,fromage,pain,sel,gâteau:Ps,goûter:s,œuf,os:k,riz,pâté,rôti,ragoût,potage,bouillon:Db,gratin,sandwich=sɑ̃dwitʃ,biscuit:s,croûton,lardon,gigot,steak=stɛk,beurre,poivre,vinaigre,cornet,festin:P,repas,dîner,souper,déjeuner,appétit:D,régal:Hs,menu,plat:c,dessert:Ps,hachis,boudin,cervelas,bifteck=biftɛk,jarret,pilon:c,flan:s,yaourt=jauʁt,camembert,gruyère=gʁyjɛʁ,roquefort,brie,couscous=kuskus,taboulé,pistou,navarin,cassoulet,velouté:Y,consommé,sushi=suʃi,ravioli,spaghetti,macaroni,chorizo,salami,pâtisson,morceau:Y,quignon,boulgour,soja,tofu=tɔfu,piment:x,cumin,safran:l,curry,gingembre,sésame:y,gruau,ail
f saucisse,sauce,soupe:I,salade,tomate,patate,carotte,nouille,crêpe:s,gelée:IYsw,tarte:s,noix:s,moutarde,mayonnaise=majɔnɛz,omelette,purée,frite,galette:I,quiche,pizza=pidza,brioche:s,baguette:Yyz,tartine,miche,mie,croûte:DYZ,viande,côtelette,volaille,charcuterie:cu,choucroute,ratatouille,lentille,fève:PR,farine:Yc,levure,pâte:Yc,épice,cannelle:s,muscade,vinaigrette,bouchée,miette:Gc,ration,portion,tranche,rondelle:O,bolée:b,fricassée,blanquette,daube,terrine:c,rillette,andouille,paupiette,escalope,entrecôte,bavette,macédoine,compotée,semoule,polenta=pɔlɛnta,chapelure,garniture,recette:Ec,faim,gourmandise:s,fringale,ripaille:P,tambouille,bectance,pitance,gamelle:c
a gourmand,cru,cuit,juteux:s,gras:Y,dodu=dody/dodue=dody,affamé,rassasié,goulu,épicé:x,fade,~tiède:Sx,croustillant=kʁustijɑ̃/croustillante=kʁustijɑ̃t,fondant,savoureux,~copieux:G,frit,farci,poivré,rance:K,croquant,goûteux,délicieux:H,~frugal
t manger,dévorer:L,croquer:A,goûter,gober,avaler,mâcher,savourer:S,déguster:S,engloutir:MZ,mastiquer,saler,poivrer,tartiner,beurrer,farcir,nourrir,rassasier,mordiller:k,laper:b,bouffer,ingurgiter,assaisonner,épicer,napper
i dîner,souper,déjeuner,digérer,festoyer:P,saliver,jeûner,roter:Dq,bâfrer
s|fruits et douceurs|n3v2H2P2j1
m chocolat,citron,bonbon,sucre:H,sirop:Db,sucrier:c,fruit,miel:DH,caramel,nougat,berlingot,macaron,éclair:LTVlw,beignet,cake=kɛk,sorbet:I,abricot,ananas,cassis,kiwi,pamplemousse,brugnon,coing,litchi,pruneau,chausson:tz,croissant,muffin=mœfin,sablé,praliné,bâtonnet,calisson,loukoum,palet:J,fondant,fraisier,clafoutis,pépin:KL,noyau,zeste:G,goût,délice:H,glaçage,coulis,nappage
f cerise,sucette:h,pomme:y,prune,banane,fraise,orange,confiture,compote,praline,dragée:P,guimauve:S,meringue,madeleine,gaufre,glace:I,crème:B,chantilly,vanille,framboise,mûre:F,groseille,poire,figue,datte,mangue,clémentine,mandarine,mirabelle,nectarine,pastèque,grenade:C,goyave=gɔjav,papaye=papaj,amande,pistache,cacahuète,friandise:P,sucrerie,pâtisserie:u,tartelette,charlotte,marmelade,mélasse:K,gomme:EY,pastille=pastij:D,papillote:P,nougatine,pulpe,pelure,peau:Yk,douceur:HSY
a sucré,~doux:HSYw,mielleux:R,acidulé,fruité,confit,caramélisé,sirupeux,amer=amɛʁ/amère:L,acide,velouté:SY,onctueux:S,exquis:AH,vanillé,chocolaté,pulpeux
t sucrer,sucer,suçoter,peler,éplucher:c,presser:TVY,confire,glacer:IL,caraméliser,dénoyauter,adoucir
i fondre:HYx
b|boissons|n3c2e2P2s1
m thé:DS,jus,verre:Yc,vin,cidre,café:u,lait:j,cacao:s,tonneau,pot,broc,bol,gobelet,bouchon:KOr,flacon,biberon:h,glaçon:I,pichet,carafon,calice:y,bar:u,bistrot:u,zinc=zɛ̃g:Y,comptoir:g,grog:DIx,punch=pɔ̃ʃ,cocktail=kɔktɛl:P,soda,cola,champagne:P,rhum=ʁɔm:M,whisky,porto,kir,pastis=pastis,panaché,apéritif:P,digestif,élixir:Dy,philtre:y,breuvage:y,buveur,ivrogne,soûlard,cafetier:m,sommelier=sɔməlje:m,échanson,bock,fût,alambic:O
f tasse:c,tisane:DINS,bouteille:P,soif:x,gorgée,gourde:r,carafe,cruche,chope,coupe:BJP,timbale,théière:c,cafetière:c,bière,limonade:s,citronnade:s,orangeade:s,grenadine:s,liqueur,vodka,lampée,rasade,infusion:DS,camomille:NS,verveine:S,menthe:v,buvette:P,taverne:u,cave:d,ivresse,cuite,canette,capsule,étiquette:Eg,barrique,outre,bonbonne,fiole:y
a ivre,pétillant,mousseux,frappé:I,corsé,~sobre:S,assoiffé,soûl=su/soûle=sul,gazeux,imbuvable,éméché:P,pompette:P,désaltérant
t boire,siroter:S,déboucher,servir:m,remplir:Y,vider:Y,infuser,diluer,filtrer,téter,distiller,décanter
i trinquer:P,mousser:B,pétiller:l,tituber:D
c|cuisine|n4d3x2O2b1
m couteau:CO,cuisinier:m,boulanger:m,four:AKx,fourneau:x,poêlon=pwalɔ̃,plateau:Z,tablier:t,torchon:B,évier,frigo:I,placard:d,tiroir:d,couvercle,chaudron:y,fouet,tamis,rouleau:OY,entonnoir,grill=gʁil:x,réchaud:x,wok,mortier:O,hachoir,éplucheur,saladier,ramequin,ravier,couvert,pâtissier:m,marmiton:m,charcutier:m,boucher:m,traiteur:m,cuistot:m,mitron:m,gril,barbecue=baʁbəkju:x,fumet,graillon:K,égouttoir,congélateur:I,buffet:Pd,bocal,beurrier,poivrier,huilier,sachet
f cuillère,fourchette,assiette,marmite,cuisine:d,serviette:B,casserole,louche,spatule,passoire,râpe:O,cocotte,soupière,saucière,salière,bouilloire:bx,planche:O,balance:g,boîte,conserve,vaisselle:B,cuisson:x,toque:t,hotte,cuisinière:mnx,friteuse,crêpière,sauteuse,écumoire,essoreuse,jatte,écuelle,popote,plonge:B,épluchure:K,huile:Y,graisse:KY,braise:lx,boulangerie:u,boucherie:u,rôtisserie:u,crêperie:u,pizzeria=pidzeʁja:u,cantine:E,cambuse:M
a culinaire,tranchant:OY,émoussé:OY,ébréché:K,graisseux:KY,brûlant:x,bouillant:x
t cuisiner,cuire:x,couper,pétrir:Y,fouetter:V,saupoudrer,rôtir:x,griller:x,hacher,râper:Y,émincer,mélanger:J,touiller,mitonner,réchauffer:x,dorer:l,flamber:x,gratiner,paner,mariner,pocher,braiser:x,trancher:O,découper:O,tamiser:l,battre:CJLz,malaxer:Y,étaler:SY,façonner:AY,enfourner:x,démouler,écumer,égoutter,essorer:B,concasser:Z,piler,délayer,lier,réduire:G,blanchir:Bl,ébouillanter:x
i mijoter:S,frémir:LV,bouillonner:x,rissoler,grésiller:q,cramer:x
d|maison|c3N2u2O2h2
m salon,toit,tapis,fauteuil:S,lit:DN,mur,seuil,sol:Z,aspirateur:B,balai:By,escalier,plafond,plancher,couloir,vestibule,garage:r,balcon:A,volet,rideau:A,store,coussin:S,matelas:N,oreiller:NS,drap:N,édredon:NSx,canapé:S,divan:S,tabouret,banc:Su,meuble,bahut,coffre:Cgr,miroir:Bly,cadre:A,lustre:BYl,lampadaire:Nlu,chandelier=ʃɑ̃dəlje:l,paillasson,loquet:O,verrou:OR,cadenas:OR,portail,perron,palier,foyer:hx,logis,taudis:K,manoir:y,pavillon,immeuble:u,studio,dortoir:N,boudoir,cellier,débarras:K,interphone,carillon:Tqz,heurtoir,judas,parquet,lambris,carrelage,linoléum=linɔleɔm,radiateur:x,poêle:Ix,âtre:x,chenet:x,soufflet:Ox,ménage:Bh,déménagement:r,loyer:g,bail:g,locataire:h,voisin:h,voisinage:u,gîte:r,abri:S,refuge:ISZ,domicile,bercail,auvent,préau:E,napperon,bibelot,pouf,hamac:NS
f chaise,cheminée:Ix,baignoire:B,loge:A,tuile:LY,maison,porte,fenêtre,vitre,chambre:N,mansarde,véranda,terrasse:u,cour:EJy,table:E,commode,armoire,étagère,lampe:l,bougie:INPlx,horloge:Tu,pendule:T,clé:OR,serrure:OR,poignée:O,sonnette:q,marche,rampe:A,poutre:O,cloison,façade,toiture,lucarne,persienne,tenture,moquette,carpette,couverture:EINS,couette:INS,housse,banquette:r,bibliothèque:Eu,penderie:t,remise:g,buanderie:B,chaumière:y,masure:K,bicoque,villa,demeure,résidence,baraque,hutte,tente:r,cahute,pièce:AOg,salle,antichambre,alcôve:N,entrée,sortie:E,issue:R,charpente:O,girouette:w,crémaillère:P,causeuse,bergère:jmy,ottomane,patère:t
a propre:B,douillet:DS,meublé,vide:Y,spacieux:G,~étroit:GY,exigu,habité,désert:u,familial:h,feutré:Sq,calfeutré:I,délabré:K,vétuste:KT,~coquet:t,cossu:g,confortable:S,domestique
t ranger:BE,meubler,habiter,loger,héberger,aménager,décorer:AP,tapisser,verrouiller:R,fermer,ouvrir,claquer:q,aérer,chauffer:x,éclairer:l,cirer:BY,louer:g,occuper,barricader:CL,calfeutrer
i déménager:r,emménager,sonner:Tq,rentrer,cohabiter
u|ville|g3r3d2m2q1
m trottoir,village,bus:r,facteur:Em,gendarme:Rm,pompier:mx,quartier,boulevard,carrefour:r,square:S,parc:Sj,kiosque,marché:g,magasin:g,bazar:Kg,cinéma:A,musée:A,théâtre:A,hôpital:D,hôtel:r,restaurant:n,métro:r,tramway=tʁamwɛ:r,taxi:r,réverbère:Nlx,passant:h,piéton:hr,citadin:h,badaud:h,maire:m,clocher:q,beffroi,donjon:Cy,rempart:C,faubourg,pavé:Z,caniveau:K,égout:K,embouteillage:r,vacarme:q,tumulte:q,ascenseur,stade:J,zoo=zoo:a,cirque:AZ,commissariat,tribunal,bureau:Em,guichet:A,panneau:O,néon:l,graffiti:A,monument:G,cimetière:N,bidonville:K,hameau,bourg,arrondissement,citoyen:h,concierge:m,éboueur:Km,balayeur:Bm,vigile:Cm,agent:m,policier:Rm,cambrioleur:R,clochard,riverain:h,urbanisme,béton:OZ,bitume:Z,asphalte:Z,macadam=makadam,passage:T,terminus=tɛʁminys:r,arrêt:S,horodateur:g,supermarché:g,dépôt:K,centre
f usine:Om,gare:r,ville:G,rue,ruelle,avenue,place,impasse,statue:A,mairie,église,cathédrale:G,chapelle,école:E,poste:E,banque:g,boutique:gm,vitrine:gl,enseigne:l,pharmacie:D,librairie:E,épicerie:n,foule:Ph,cohue:PV,circulation:r,cloche:Tq,tour:GJy,muraille:CZ,citadelle:CZy,caserne:C,prison:R,piscine:J,patinoire:IJ,halle,brocante:g,foire:Pg,kermesse:JPg,banlieue:r,cité,capitale:G,métropole:G,bourgade,agglomération,chaussée,voirie,poubelle:K,benne:K,décharge:K,affiche:AE,pancarte,passerelle,arcade,esplanade,promenade:Sr,galerie:AZ,rotonde,guérite,cabine,station:IZ,laverie:B,garderie:h,crèche:IPh,clinique:D,morgue:N,mosquée,synagogue,pagode,auberge:r,guinguette:Pz,file:S
a urbain,bondé:G,animé:P,pavé,citadin,municipal,~public,populaire,piétonnier,pollué:K,illuminé:Pl
t bâtir:O,construire:O,démolir:K,paver:Z,peupler,visiter:r,encombrer,fréquenter,arpenter:VZ
i flâner:S,déambuler:S,klaxonner:q,circuler:r,traîner:KST,musarder:S
r|route et voyage|V3u2M2Z2T1
m train:V,vélo:J,pneu,avion:Vw,camion:G,autobus=otɔbys,autocar,wagon,chemin:Z,voyage,départ:V,retour,détour:R,billet:g,passeport,bagage,sac:gt,guide:m,touriste:h,voyageur:h,pèlerin,nomade,vagabond,routard,chauffeur:m,pilote:Vm,conducteur:m,cycliste:JV,motard:V,moteur:OV,volant:Ot,guidon:O,frein:S,klaxon=klaksɔn:q,rétroviseur,capot,essieu,cric:O,carburant,bidon,péage:g,virage:V,tunnel:NZ,viaduc,rail,aéroport,hélicoptère:w,ballon:JPw,planeur:w,parachute:w,traîneau:IPQ,chariot:g,carrosse:y,fiacre,landau:h,tandem=tɑ̃dɛm:J,scooter=skutœʁ,kayak=kajak:e,périple:C,itinéraire,trajet,raccourci:V,lointain,horizon:w,désert:Zx,bivouac:CN,campement:C,souvenir:EHT,dépaysement=depeizmɑ̃,exil,convoi,cortège:P,attelage:a,relais,nord:I,sud=syd:x,funiculaire:Z,téléphérique:Z,bolide:V,tacot:S,corbillard:N,fourgon,cargo:M,ferry:M,zeppelin:w,aéronef:w,biplan,lieu,endroit
f voiture,roue:OV,valise,fusée:PVw,route,autoroute:V,carte:EJP,étape:T,halte:S,frontière:Z,douane:g,croisière:M,excursion,randonnée:JZ,balade:S,expédition:C,aventure:C,odyssée:Cy,traversée:CM,escapade:RV,fugue:R,errance,destination,contrée:Z,région:Z,province,campagne:SZj,bicyclette:J,moto:V,mobylette,trottinette:JV,charrette:j,calèche,diligence,roulotte:A,caravane,remorque,ambulance:D,locomotive,voie,ornière:K,panne:KO,vitesse:V,essence,vignette,navette:Ot,correspondance,malle,sacoche:Og,besace:y,pirogue:e,gondole:e,péniche:e,montgolfière=mɔ̃gɔlfjɛʁ:w,soucoupe:w,selle,sangle:O,bride:a,ceinture:Ot,portière,glissière,borne:Z,bifurcation,déviation,bretelle:t,rocade,nationale,départementale,arrivée
a lointain,nomade,perdu:L,étranger,exotique,routier,égaré:L,vagabond,itinérant,dépaysé=depeize/dépaysée=depeize,motorisé,cabossé:KY,~poussif:S
t conduire,piloter,transporter,emporter:Vw,guider,parcourir:EV,traverser:V,franchir:VZ,quitter,doubler:GJV,dépasser:GV,garer,remorquer,charger:C,décharger,embarquer:M,débarquer:M,explorer:CZ,sillonner:V,atteindre,longer,contourner:R,escorter:C,convoyer,acheminer,expédier:E,rapatrier
i partir:V,voyager,rouler:VYZ,arriver:T,vagabonder,cheminer:S,bifurquer,déraper:IKV,freiner:S,démarrer:V,caler:O,stationner:S,décoller:w,atterrir:w,camper:CFZ,pédaler:J,accélérer:V,ralentir:S,randonner:Z,bourlinguer:CM,émigrer,immigrer
t|vêtements|k3Y2l2B1g1
m chapeau,gilet,blouson,tricot:OY,tutu:z,gant:I,feutre:EYl,peigne:B,fil:OY,talon:k,manteau:I,pantalon,pull=pyl,chandail:Q,veston,costume:AP,habit,uniforme:C,pyjama:N,peignoir:B,maillot:J,short=ʃɔʁt:J,jean=dʒin,caleçon,slip,collant,bas=ba|bɑ,soulier,escarpin,mocassin,bonnet:I,béret,képi:C,casque:C,turban,foulard,châle,col:IZ,ruban:PY,lacet:Z,nœud:LPY,ourlet,revers=ʁəvɛʁ,pli:Y,tissu:Y,velours:HY,coton:Y,satin:Y,lin:Y,cuir:Y,daim,jupon,corsage,corset,bavoir:h,bermuda,survêtement:J,imperméable:w,parapluie:w,parasol=paʁasɔl:x,éventail:x,mouchoir:B,cabas:g,bijou:g,collier:g,bracelet:g,diadème:y,déguisement:APR,masque:APR,accoutrement,haillon:K,chiffon:BK,lambeau:K,tailleur:m,couturier:m,cordonnier:m,chapelier=ʃapəlje:m,mannequin:A,cintre,dé:JO,patron:gm,canevas,macramé,crochet:O,pompon:P,galon,froufrou:q,falbala,gousset:g,capuchon,caban:M,ciré:M,paletot,pardessus=paʁdəsy,anorak:I,kimono,sari,pagne,kilt=kilt,justaucorps:Jz
f chaussette:I,chaussure,chemise,blouse,jupe,écharpe:DI,trousse:EO,tresse:k,dentelle:Y,laine:IY,ficelle:OY,corde:ORYz,robe,veste,cape:y,casquette,cravate,bottine,sandale:x,pantoufle:NSy,basket=baskɛt:J,espadrille,semelle,manche:JR,poche:R,capuche,doublure:R,couture,broderie:A,maille:Y,pelote,aiguille:OT,épingle:GO,soie:SY,flanelle:Y,étoffe:Y,salopette:O,combinaison,culotte,layette:h,barboteuse:h,chemisette,camisole,nuisette:N,houppelande:y,redingote,pèlerine,toge,tunique,soutane,livrée,parure:g,bague:Hg,broche:g,perle:g,montre:T,voilette,mantille,étole,cagoule:R,moufle:I,mitaine:I,guêtre,jarretière,mode,friperie:g,mercerie:g,retouche:O,taille:Gk,pointure,agrafe:EO,boutonnière,emmanchure,encolure,fripe,nippe:K,loque:K,défroque,panoplie:P,perruque:AR,barrette,épaulette:C,collerette,crinoline,traîne,basque,paire
a chic/chic:H,chiffonné:K,usé:KOT,~élégant:A,pimpant:P,~ample:G,serré,moulant,rapiécé:K,froissé:KLY,brodé,tricoté,soyeux:Y,laineux:Y,débraillé:K,démodé:T,endimanché:P,nu:k,chaussé,vêtu,coiffé:B,décolleté,cintré,ajusté:O,fripé:K,troué:K,élimé:K,uni,imprimé
t chausser,tresser:Y,broder,froisser:KLY,ficeler:O,attacher:O,coudre,tricoter,repasser:B,plier:OYk,habiller,vêtir,déguiser:APR,coiffer:k,enfiler,boutonner,lacer,nouer:OY,raccommoder,repriser,rapiécer,ourler,teindre:l,essayer,porter:G,retrousser,agrafer,draper,ajuster:O,déboutonner,délacer,dénouer,ôter,retirer,chiffonner:K,friper:K
k|corps|D3t2B2V1h1
m doigt=dwa,dos,genou,cou,cœur:H,nez:R,front,menton,sourcil,cil,cheveu,poil:Y,ongle,pouce,poing:CG,poignet,coude,bras,ventre,nombril=nɔ̃bʁil,pied,orteil,mollet,muscle:G,sang:L,crâne,cerveau:E,squelette:Ny,visage,profil:Y,sourire:H,regard,geste:V,pas:S,souffle:Dqw,soupir:LSq,rot:q,hoquet:Dq,ronflement:Nq,frisson:DHILV,chignon,toupet,teint:l,buste:A,torse,flanc,rein,foie,poumon,estomac=ɛstɔma,gosier,palais,tympan:q,nerf:V,tendon,biceps=bisɛps:G,gras,bide,bedon,popotin,derrière,giron:H,sein,téton,lobe,goitre,rictus=ʁiktys:L,bâillement:N,éternuement:Dq,chatouillis:H,pouls=pu:D,corps,membre,organe,sens,toucher:Y,odorat,flair:R,tact:S,œil
f dent:D,bouche,barbe,joue,cuisse,tête,figure,face,frimousse:H,bouille:H,langue:E,lèvre,gorge:DZ,nuque,épaule,poitrine,main,paume,jambe,cheville=ʃəvij:O,hanche,fesse,chair,veine:H,ride:T,larme:GL,sueur:Kx,salive,grimace:AL,moue:L,mine:CZm,voix:Dqz,oreille:q,narine,paupière,pupille=pypij,prunelle,mâchoire,gencive,canine,molaire,natte,mèche:Ox,boucle:Y,frange:B,chevelure,tignasse:K,calvitie=kalvisi,barbiche,côte:Z,colonne,vertèbre,rotule,phalange,plante,foulée:V,enjambée:V,démarche,posture,carrure:G,silhouette:l,bedaine,panse,trogne,binette,caboche,cervelle:E,moelle,tripe,rate,vessie,verrue:DK,cicatrice:CD,ampoule:DOl,crampe:D,chatouille:H,gifle:CL,fessée:CLh,caresse:HS,étreinte:H
a chauve,joufflu,barbu,bossu,crépu,blond:l,brun:l,roux:l,pâle:Dl,sourd:q,muet:Sq,musclé:GJ,~maigre:G,ridé:TY,frisé:Y,bouclé,moustachu,chevelu,édenté,borgne,boiteux:D,trapu:G,svelte,potelé,ventru:GY,fluet:G,osseux,charnu,rougeaud:l,blême:DLl,livide:DLl,essoufflé:JV,hirsute:K,imberbe,glabre,gaucher,droitier,myope,bigleux
t toucher:H,tâter:D,gratter:Yz,chatouiller:HJ,pincer:z,gifler:CL,embrasser:H,décoiffer:Kw,peigner:B,friser:Y,serrer:HOY,tendre,palper:D,masser:D,frictionner:D,empoigner,agripper,étreindre:H,enlacer:H,renifler:q,moucher:D,baisser,lever,hocher,secouer:VZ,étirer:GY,croiser,tordre:KOY,tapoter:z
i loucher,tousser:Dq,rougir:l,bâiller:NS,transpirer:Dx,saigner:D,respirer:S,cligner,grimacer:AL,sourire:H,éternuer:Dq,cracher:K,suer:x,boiter:DS,trébucher:KZ,haleter:V,grelotter:DI,frissonner:DIL,trembler:LVZ,tressaillir:L,sursauter:LV
B|toilette et propreté|k3d2e2t1D1
m savon,bain:DS,shampoing=ʃɑ̃pwɛ̃,dentifrice,lavabo,rasoir,déodorant,séchoir,plumeau,détergent,lavage,rinçage,nettoyage,récurage,lessivage,coiffeur:m,barbier:m,ramoneur:mx,laveur:m,éclat:KOYl,bidet,hammam=amam:x,sauna:x,baume:D,onguent:D,talc,fard:A,vernis:AOY,maquillage:A,mascara,bac,baquet,étendoir
f douche,brosse,éponge:SY,lessive,lotion,pommade:D,toilette,propreté,hygiène,buée:w,vapeur:x,cuvette,bassine,serpillière,raclette:In,lavette,poudre:CVYx,manucure,coiffure:k,permanente,teinture:l,épilation,savonnette,lime:OR,pince:O,blanchisserie:u,teinturerie:u,javel,cire:Y,encaustique,lingette
a ~net,lisse:Y,verni:HY,immaculé:l,impeccable,soigné:DE,pur,frais:Iw,rincé,savonneux,récuré,briqué,astiqué,pomponné,rasé,brillant:El,étincelant:l
t laver,brosser,raser,essuyer,astiquer,rincer,savonner,frotter:Y,nettoyer:D,balayer:Vw,épousseter,récurer,lustrer:l,polir:OYZ,désinfecter:D,shampouiner,doucher,baigner,sécher:wx,éponger,décrasser,décrotter,lessiver,détacher,dégraisser,dépoussiérer,parfumer,maquiller:AR,farder:A,pomponner,bichonner:H,toiletter:a,démêler,étendre:GS
i briller:Al
K|saleté et casse|B2L2d1u1O1
m dégât,fouillis,désordre,chaos=kao,fatras,capharnaüm=kafaʁnaɔm,débris,déchet,détritus=detʁitys,rebut,gravats,tesson,trou:YZ,accroc,raté,gâchis,gaspillage,crottin:a,caca,pipi,crachat,vomi,pus:D,moisi,cambouis:O,résidu,souillon,pollueur,vandale:R,casseur:R,saccage:C,carnage:C,ravage,désastre:L,fiasco,dépotoir,cloaque,bourbier:e,tas:Y,amas,monceau:G,ramassis,couac:q,hic,pétrin,micmac:R
f suie:x,tache:El,crasse,poussière:GTYZ,boue:YZe,saleté,ordure,pagaille,casse,fêlure,fissure:YZ,brèche,déchirure,éraflure,rayure:Yl,bavure,fuite:RVe,rouille:OTY,moisissure,pourriture,vermine:i,puanteur,odeur,fange,gadoue,bouillie,crotte:a,bouse:a,fiente:o,morve,bave,ruine:TZg,catastrophe:L,bévue,gaffe,bourde:E,maladresse,sottise,bêtise:E,ânerie,idiotie=idjɔsi,niaiserie,pollution,souillure,salissure,chiure,charogne:a
a ~sale,crasseux,poisseux:Y,visqueux:Y,cassé,fêlé,fendu,rouillé:OT,moisi,pourri,puant,crotté,poussiéreux:Z,taché,souillé,déchiré,bancal:DO,branlant:O,détraqué:O,fichu,abîmé,esquinté,amoché,maladroit,~gauche,pataud:S,empoté:S,brouillon:E,négligé
t casser,déchirer,gâcher,salir,tacher,abîmer,briser,écraser:CGY,renverser:V,percer:OY,trouer,fêler,rayer:Y,érafler,cabosser,détruire,saccager:C,ravager:C,piétiner,polluer,souiller,crotter,barbouiller:Al,encrasser,ruiner:g,bousiller,esquinter,amocher,bâcler,saboter:R,gaspiller:g,dilapider:g,éparpiller,disperser,chambouler,bousculer:V,embrouiller:R,emmêler,détraquer,dérégler,bazarder,empester,empuantir
i puer,pourrir,moisir,rouiller:Y,baver,craquer:HYq,céder,crever,éclater:Lq,exploser:Lq,péter:q,foirer,patauger:e
h|gens et famille|H3d2m2P1E1
m papa,tonton,cousin,garçon,bébé:D,oncle,enfant,fils=fis,frère,père,parrain,mari,fiancé:H,ami:H,copain:H,camarade:E,jumeau,bambin,gamin,gosse,marmot,nourrisson,adolescent,adulte,vieillard:T,aïeul:T,ancêtre:T,parent,neveu,gendre,veuf,orphelin:L,héritier:g,aîné,cadet,benjamin=bɛ̃ʒamɛ̃,bonhomme:Q,monsieur,type,gars=ga,bougre,quidam=kidam,inconnu:L,étranger:r,invité:P,hôte:P,convive:Pn,compagnon,complice:HR,rival:CJL,ennemi:CL,peuple,clan,couple:H,prénom,surnom,nom,mariage:P,baptême:P,divorce:L,deuil:LN,berceau:N,hochet:J,doudou:HN,câlin:H,bisou:H,baiser:H,chagrin:L,caprice:L,secret:ENR,potin:q,commérage:q,ragot:q,pépé:T,papi:T,fiston,frangin,poupon,chérubin:H,garnement:R,galopin:RV,chenapan:LR,polisson:R,vaurien:LR,nigaud,benêt,bêta,gringalet:G,gaillard:G,costaud:G,colosse:G,nabot:G,avorton:G,moutard,loupiot,confident:H,témoin,célibataire,homme,monde,groupe
f sœur,tante,dame:J,fille,mère,maman,marraine:y,cousine,voisine,nièce,épouse,femme,fiancée:H,amie:H,copine:H,jumelle,gamine,fillette,demoiselle,madame,veuve,orpheline,héritière:g,aînée,cadette,famille,tribu,fratrie,parenté:Q,lignée:T,naissance:PT,enfance:JT,jeunesse:TV,vieillesse:T,tendresse:H,dispute:CLq,querelle:CL,bise:HIPw,nounou:m,nourrice:m,marmaille,smala,bru,mémé:T,mamie:T,frangine,poupée:J,tétine,couche:BYZ,comptine:Ez,berceuse:HNSz,ribambelle,commère:q,pipelette:q,chipie:LR,peste:L,mégère:L,harpie:Ly,coquine:R,friponne:R,donzelle,matrone,dulcinée:H,génération:T,descendance:T,progéniture,noce:P,alliance:Hg,dot:g,personne,visite
a ~gentil:H,~sage:ES,poli:Y,mignon:H,bavard:Eq,boudeur:L,têtu=tety/têtue=tety:L,sot,jeune:TV,aîné,cadet,adoptif,orphelin,veuf,marié,célibataire,~fidèle:H,familier,~intime,natal,paternel,maternel,fraternel,enfantin:J,~puéril,gâté:H,capricieux:Lw,turbulent:JV,espiègle:JR,dissipé:E,obéissant:S,serviable:H,dévoué:H,jaloux:L,ingrat:L,grincheux:L,pantouflard:S,casanier:S
t gâter:HP,dorloter:DH,taquiner:HJR,garder:CST,bercer:DHNS,élever,adopter,épouser:H,gronder:L,punir:EL,consoler:H,cajoler:H,chouchouter:H,câliner:H,choyer:HS,nommer:E,surnommer,baptiser:P,marier:P,inviter:HP,accueillir:H,présenter:A,saluer,rencontrer,réunir,materner,éduquer:E,pouponner,langer,torcher:B,sermonner:Lq,chapitrer,gourmander
i grandir:G,vieillir:T,bouder:L,obéir,désobéir:R,jaser:q,cancaner:q,papoter:q,bavarder:Eq,babiller:q,pleurnicher:L,chouiner:L
m|métiers|u3O3g2h2E1
m chef:G,juge:R,docteur:D,serveur:n,plombier:O,huissier:g,soldat:C,baron:y,ouvrier:O,artisan:O,menuisier:O,charpentier:O,maçon:OZ,forgeron:Ox,serrurier:R,peintre:A,vitrier,couvreur,électricien:l,mécanicien:r,garagiste:r,ingénieur:E,architecte:A,avocat,notaire:g,banquier:g,comptable:g,épicier:n,marchand:g,vendeur:g,caissier:g,commerçant:g,libraire:E,imprimeur:E,journaliste:E,écrivain:E,professeur:E,instituteur:E,infirmier:D,dentiste:D,chirurgien:D,pharmacien:D,vétérinaire:a,meunier:j,vigneron:b,brasseur:b,laitier:j,fromager:n,poissonnier:M,horloger:T,bijoutier:g,opticien,tapissier:d,ébéniste:O,potier:Z,verrier,tisserand:t,teinturier:l,blanchisseur:B,cocher:r,postier:E,douanier:g,gardien:R,veilleur:N,domestique:d,valet:Jd,majordome:d,mineur:Z,carrier:Z,cantonnier:r,déménageur:G,livreur:r,coursier:V,apprenti:E,employé,stagiaire:E,salaire:g,atelier=atəlje:AO,chantier:O,métier,travail,boulot,labeur,outil:O,établi:O,client:g,collègue:h,syndicat,chômage,congé:PS,retraité:T,ministre,député,préfet,président,secrétaire:E,commis,greffier:E,clerc:E,scribe:E,archiviste:E,savant:E,chercheur:E,astronome:w,géomètre,arpenteur,inspecteur,détective:R,espion:CR,garde:C,bourreau:L,fossoyeur:N,sacristain,curé,moine:S,évêque,pape,rabbin,bedeau,sonneur:q,crieur:q,camelot:g,colporteur:g,chiffonnier:K,rémouleur:O,vannier,sabotier:t,palefrenier:a,cornac:a,dompteur:ACa,vacher:j,chevrier:j,cueilleur:j,vendangeur:b,scaphandrier:M,éclusier:e,passeur:e
f boulangère:n,fermière:j,infirmière:D,maîtresse:E,institutrice:E,couturière:t,lingère:B,blanchisseuse:B,repasseuse:B,coiffeuse:k,vendeuse:g,caissière:g,serveuse:n,ouvrière:O,ouvreuse:A,hôtesse:r,gouvernante:d,servante:d,soubrette:d,factrice:E,directrice:E,patronne:g,apprentie:E,besogne,corvée:L,tâche,paie:g,grève:C,fabrique:O,forge:Ox,scierie:FO,menuiserie:O,imprimerie:E,carrière:Z,échoppe:g,officine:D,étude,agence,embauche,retraite:CST,promotion:g,réunion,pause:ST,vocation,équipe:J,brodeuse:t,fileuse:t,tricoteuse:t,laitière:j,crémière:gn,poissonnière:M,marchande:g,lavandière:B,bonne:d,tenancière:b,chanteuse:z,danseuse:Az,actrice:A
a zélé,pressé:TV,~habile:JOR,~adroit:JOR,laborieux,besogneux,appliqué:E,consciencieux,minutieux:O,compétent,~expert,novice,débutant,chevronné:T,débordé:V,surmené,fainéant:S,paresseux:S,~oisif:S,salarié,bénévole:H,qualifié,~manuel:O,ouvrier,professionnel,artisanal
t employer,embaucher,licencier,payer:g,fabriquer:O,produire,livrer:gr,réparer:O,vendre:g,diriger:z,commander:Cg,former:E,exercer,pratiquer,accomplir,exécuter,achever:T,entreprendre,gérer:g,administrer,recruter,rémunérer:g,congédier,remplacer,assister
i travailler,trimer,bosser,peiner,besogner,chômer:S,paresser:S,œuvrer,turbiner,marner,flemmarder:S
y|conte et magie|N3L2H2A2C2
m château:G,sorcier,roi:G,dragon:x,nain:G,ogre:GLn,trésor:CHg,sultan,vœu:HP,ange:Hw,géant:G,lutin:GPR,elfe,gnome=gnom:G,troll:L,fantôme:LN,vampire:N,monstre:L,diable:Vx,démon:x,magicien:AP,enchanteur,prince,chevalier:C,écuyer:C,troubadour:z,ménestrel:z,bouffon:A,fou,vizir,calife,génie:EG,korrigan,farfadet:R,grimoire:E,sortilège,sort:T,charme:H,maléfice:L,talisman,royaume:G,trône:G,sceptre,blason,parchemin:E,conte:E,mythe,mystère:EN,prodige:G,miracle,enchantement:H,envoûtement,présage:T,oracle,devin,prophète,mage,alchimiste,grigri:H,totem=tɔtɛm,fétiche,spectre:N,revenant:N,cyclope:G,centaure,griffon,phénix=feniks:x,sphinx=sfɛ̃ks,minotaure,cerbère,titan:G,héros:ACG,preux:C,paladin:C,destrier:a,palefroi:a,hennin:t,pourpoint:t,heaume:C,écu:Cg,graal=gʁal,labyrinthe:R,anneau:Yg,rubis:Zg,saphir:g,diamant:YZgl,joyau:g,cristal:IYZl,souterrain:Z,cachot:R,dieu
f sorcière:L,fée,reine:GJ,muse:A,princesse,magie:A,licorne:a,chimère,légende:CET,fable:E,énigme:EJR,formule,potion:Db,malédiction:L,prophétie=pʁɔfesi:T,couronne:Pg,oubliette:R,crypte:N,caverne:RZ,grotte:RZ,épée:C,armure:C,quête:Cg,sorcellerie,féerie:A,ogresse:GL,géante:G,naine:G,marâtre:L,nymphe:e,ondine:e,gorgone,momie:T,goule:N,apparition:N,ombre:LNRl,âme,destinée:T,amulette,incantation:q,châtelaine,duchesse,comtesse,baronne,marquise,quenouille:Ot,lanterne:Pl,chandelle:lx,relique:T,gargouille:Z
a enchanté:H,ensorcelé,~magique,féerique,maudit:L,envoûté,~royal:G,princier:g,merveilleux:H,fabuleux,légendaire:T,mystérieux:N,hanté:N,ensorcelant,fantastique,imaginaire,immortel:T,invisible:R,enchanteur,maléfique:L,diabolique:L,angélique:H,céleste:w,~sacré,béni,charmant:H,valeureux:C,preux:C,~ancien:T,féodal
t ensorceler,enchanter:H,envoûter:A,charmer:AH,bénir:H,délivrer:C,exaucer:H,transformer,métamorphoser,changer,hanter:LN,prédire:T,invoquer,conjurer,couronner:G,adouber:C,terrasser:CGZ,pourfendre:C,pétrifier:LZ
i régner:G,apparaître,disparaître:R,rêver:HN,léviter:w,trôner:G
g|argent et commerce|u3m2R2t1n1
m sou,emprunt,panier:J,cadeau:HP,prix:J,argent:Yl,or:Yl,chèque,budget,compte,impôt,pourboire,bénéfice,profit,gain,butin:CR,magot:R,pactole,lingot,franc,centime,denier,dollar,euro=øʁo,rabais,solde,crédit,prêt,reçu,ticket,devis,étal,rayon:l,caddie,portefeuille,acheteur,commerce,négoce,troc,achat,paquet:P,colis:E,emballage:P,bon,coupon,jeton:J,gage:H,héritage:h,pécule,capital,trafic:R,avare,radin,richard,rentier,mécène:A,mendiant,pauvre,gueux,usurier:R,luxe,stock,inventaire:E,étalage,arrivage,déballage,marchandage,bakchich:R,fisc,percepteur:m,trésorier:m,grossiste:m,détaillant:m,brocanteur:m,antiquaire:Tm,chineur,encan,étiquetage,tarif,taux,cours:E,krach=kʁak:L,déficit=defisit,découvert,acompte,arriéré,viager,besoin
f chance:HJ,monnaie,bourse,fortune:G,richesse,dette,facture,addition:E,note:Ez,rente,dépense,économie,épargne,tirelire,caisse,vente,enchère,affaire,aubaine:H,occasion:T,réclame,commande,livraison:r,marchandise,camelote:KR,pacotille:KR,babiole,bricole,valeur,taxe,amende:L,rançon:R,prime,obole,aumône:H,misère:L,pauvreté,faillite:L,avarice,cupidité,emplette,course:JV,liste,pesée,mesure:Sz,once:G,boutiquière:m,cliente,épicière:m,mercière:m,dépensière,trouvaille:H,ristourne,quittance,créance,hypothèque,cagnotte:J,mise:J,loterie:JP,tombola:JP,gemme:Zl,pépite:Zl,dorure:l,quincaillerie:O,droguerie:B,papeterie=papɛtʁi:E,bijouterie,horlogerie:T,maroquinerie:t,parfumerie:B,confiserie:Ps,poissonnerie:M,crémerie:n,fruiterie:s,moitié
a ~riche:G,~pauvre,~cher,~gratuit,avare,radin,pingre,généreux:H,prodigue,économe,fauché,ruiné,précieux:l,~rare,coûteux,~luxueux,~modeste:S,rentable,endetté,solvable,vénal:R,cupide:R,marchand,doré:Yl,soldé,dépensier,~chiche,rapiat,opulent:G,nanti,miséreux,nécessiteux
t peser,gagner:JT,acheter,prêter,emprunter,troquer,échanger,marchander,négocier,solder,brader,liquider,encaisser,rembourser,dépenser,économiser,épargner:S,compter:E,calculer:E,facturer,taxer,enrichir,amasser,thésauriser,investir,miser:J,parier:J,offrir:HP,donner:H,emballer:P,déballer:P,étiqueter,stocker,écouler,débourser,mendier,quémander,rançonner:R,spéculer,monnayer,soudoyer:R,choisir
i commercer,trafiquer:R,lésiner,prospérer:G
z|musique et danse|q3P3A3H1V1
m chant:H,violon,tambour:C,piano,violoncelle,accordéon,banjo,saxophone,trombone:E,clairon:C,cor:F,basson,tuba,triangle:Y,xylophone,gong=gɔ̃g:q,grelot:q,orgue,clavecin,luth,pipeau,fifre,biniou,harmonica,synthétiseur,micro:Pq,archet,refrain:Eq,couplet,air:w,rythme:T,tempo=tɛmpo,accord:S,solo,duo,trio,chœur=kœʁ,orchestre:P,concert:P,récital,opéra:A,bal:P,ballet:A,menuet,tango,rock=ʁɔk,jazz=dʒaz,blues=bluz,rap=ʁap,slow=slo,twist=twist,boléro,fandango,cancan:q,quadrille=kadʁij,chanteur:m,musicien:m,danseur:m,pianiste:m,violoniste:m,guitariste:m,batteur:m,flûtiste:m,ténor,baryton,soprano,maestro,compositeur:m,parolier:m,mélomane,tube:Y,disque:Y,album:E,phonographe,métronome:T,diapason,pupitre:E,solfège:E,bémol,dièse,arpège,trille,fredon,flonflon:P,tintamarre:q,entrechat:V
f chanson:HP,trompette:P,flûte:P,musique:AEPq,danse:AJP,valse,guitare,harpe:y,mandoline,contrebasse:G,clarinette,cornemuse,cymbale:q,castagnette,crécelle:Pq,batterie:Oq,cithare,lyre:y,viole,vielle,guimbarde,gamme,mélodie:q,ritournelle:T,rengaine:T,sérénade:HN,ballade,romance:H,complainte:L,cantate,sonate,symphonie:G,fanfare:P,chorale:P,troupe:ACP,ronde:CJNP,farandole:P,polka,mazurka,java:P,samba,rumba=ʁumba,salsa,gigue:Q,bourrée:x,sarabande,tarentelle,pirouette:AJV,révérence,cadence,partition:E,portée,croche,cantatrice:m,ballerine:m,diva:A,choriste=kɔʁist:m,tournée:APbr,scène:AL,estrade:A,discothèque:N,touche:J,anche,pédale:O,sourdine:S,gavotte,pavane,biguine
a mélodieux:H,rythmé:V,musical,dansant,endiablé:PV,langoureux:S,strident:q,harmonieux:H,faux:ER,~juste:E,aigu:q,~grave:q,lyrique,entraînant:V,envoûtant:y,cadencé,syncopé,vocal,sonore:q,accordé,désaccordé:K
t chanter,jouer:AJ,fredonner,siffler:AJq,siffloter,composer:AE,accorder:E,souffler:Pw,rythmer,scander:E,entonner,interpréter:A,répéter:AETq,improviser
i danser:HP,valser:V,jongler:AJ,chantonner:H,tambouriner:q,pianoter,gigoter:V,virevolter:V,tournoyer:V,sautiller:HJV,giguer:Q,pirouetter:V,trépigner:LV,frétiller:V,twister,guincher:P
q|bruits et voix|z3L2w1u1k1
m bruit,sifflet:JP,tonnerre:Lw,cri:L,murmure:S,chuchotement:S,écho:Z,tapage,boucan,raffut,chahut:E,brouhaha,fracas,grondement:L,ronron:S,bourdonnement,sifflement,craquement,grincement,claquement,crissement,tintement,cliquetis,clapotis,froissement,bruissement,gargouillis,glouglou:b,cocorico:o,miaou:a,hurlement:L,gémissement:L,sanglot:L,rire:HP,ricanement:R,gloussement,bégaiement,zézaiement,accent:E,ton:l,timbre:E,silence:NS,coup:CV,choc:CV,boum,pétard:Px,glas:N,tocsin:CL,mégaphone,écouteur,râle,pet,juron:L,blasphème,sermon:E,discours:EP,bavardage,babil,jacassement,caquet,racontar,charabia,baragouin,jargon,patois,argot,bagou,baratin:R,boniment:R,verbiage,radotage:T,slogan,appel,signal
f phrase:E,parole:E,rumeur:R,clameur,plainte:L,huée,ovation:AP,acclamation:P,exclamation,sonnerie:T,clochette,alarme:L,détonation,explosion:Lx,déflagration,pétarade,cacophonie,dissonance,résonance,vibration:V,causette,parlote,jacasserie,jérémiade:L,lamentation:L,injure:L,insulte:L,moquerie:R,raillerie:R,blague:HJPR,plaisanterie:HP,devinette:EJR,sornette,baliverne,faribole,fadaise,calembredaine,élocution,diction,syllabe:E,voyelle:E,consonne:E,rime:E,onomatopée,interjection,réplique:A,tirade:A,harangue,engueulade:L,algarade:L,chamaillerie:CL,écoute,ouïe,surdité,toux:DI,quinte,stridulation:i,roucoulade:o
a ~bruyant:P,rauque,silencieux:NS,assourdissant:G,tonitruant:G,retentissant,étouffé,audible,inaudible,nasillard,enroué:D,aphone:D,volubile,loquace,taciturne:S,jacasseur,braillard,gueulard,pleurnicheur,ronchon:L,grognon:L,bougon:L,rouspéteur:L,râleur:L,tapageur,fracassant,crissant,grinçant:O,sifflant,chuintant,zézayant,bègue
t crier,appeler,dire,raconter:E,murmurer,annoncer:AT,proclamer,clamer,brailler,gueuler,beugler,bredouiller,marmonner,grommeler,maugréer,baragouiner,jargonner,déclamer:A,réciter:E,énoncer,articuler,prononcer,épeler:E,héler,huer:A,acclamer:AP,applaudir:AP,conspuer,injurier:L,insulter:L,haranguer,baratiner:R,seriner,rabâcher:T,ressasser:T,claironner,carillonner,étouffer:x,assourdir,écouter:S,entendre
i chuchoter:S,zézayer,siffler,soupirer:HLS,sangloter:L,pouffer:H,bougonner:L,bégayer,ronfler:N,râler:L,radoter:T,ricaner:R,rire:HP,crier:L,parler,causer,jacasser,gémir:DL,geindre:L,couiner,glapir,grincer:LO,crisser,claquer,cliqueter:O,tinter,tintinnabuler,résonner,retentir,vibrer:V,gronder:LZw,tonner:Lw,pétarader,crépiter:x,glouglouter:b,gargouiller,crachoter,toussoter,chevroter:T,nasiller,zozoter,bafouiller,rouspéter:L,ronchonner:L,rager:L,pester:L,jurer:L
l|lumière et couleurs|w3x2A2N1v1
m soleil:Hwx,feu:Ix,reflet,halo,lampion:P,fanal,flambeau:x,projecteur:A,spot=spɔt,laser=lazɛʁ,lumignon:P,scintillement=sɛ̃tijmɑ̃,miroitement,chatoiement,crépuscule:NTw,vitrail:A,prisme,arc:CY,jaune,rouge,bleu:D,vert,violet,noir:N,blanc:EI,gris,brun,beige,indigo,ocre:Z,pourpre,vermillon,carmin,azur:w,émail:AY,pastel:A,fluo,coloris,pigment:A,colorant,pinceau:AEO,crayon:E,arlequin:A,caméléon:Ra,damier:J,bariolage,barbouillage:K,dégradé,camaïeu,cuivre:YZ,bronze:AYZ,ivoire:Y,charbon:Zx,jais,brillant,éblouissement,aveuglement,mirage:NRx,jour:T,matin:T,midi:Twx
f lune:Nw,étoile:AHNYw,lumière:H,lueur,clarté,flamme:Hx,étincelle:PVx,veilleuse:N,torche:x,guirlande:IP,paillette:P,couleur,teinte,nuance,zébrure,pénombre:NRS,obscurité:N,noirceur:N,transparence,brillance,blancheur,rougeur,pâleur:D,aube:NT,aurore:NT,palette:A,peinture:AO,aquarelle:A,gouache:A,encre:E,craie:EZ,mosaïque:A,marqueterie=maʁkɛtʁi:A,bigarrure,luminosité,réverbération,éclaircie:Sw,embellie:Sw,vision:Ny,vue,illumination:P,enluminure:E,phosphorescence,émeraude:Zg,opale:g,topaze:g,améthyste:Zg,turquoise:Zg,nacre:M
a jaune,rouge,rose,violet,gris:w,blanc:I,bleu,noir:N,orange/orange,marron/marron,beige,mauve,pourpre,écarlate,vermeil,turquoise,argenté:Y,cuivré:Y,bronzé:x,bariolé,multicolore,chamarré,bigarré,coloré:A,terne:S,~vif:IV,~obscur:N,lumineux,luisant,scintillant,éblouissant,aveuglant,chatoyant,irisé,nacré:Y,moiré,diaphane,transparent:Y,opaque:Y,blafard:L,verdâtre:K,jaunâtre:K,rougeâtre,noirâtre:K,grisâtre:w,rosé,bleuté,ambré,fauve,foncé,délavé:K,phosphorescent,pailleté:P,lustré,mat:Y,satiné:Y
t illuminer:P,allumer:Px,éteindre:Nx,colorer,colorier:E,peindre:AO,teinter,noircir:K,jaunir:T,argenter,éblouir:A,aveugler,refléter,voiler:w,assombrir:N,obscurcir:Nw,éclaircir,nuancer,bigarrer,chamarrer,barioler,zébrer,tacheter,moucheter,badigeonner:O,vernir:OY,laquer,voir
i scintiller,étinceler,flamboyer:x,rayonner:H,resplendir,rutiler,miroiter,chatoyer,clignoter,pâlir:L,blêmir:L,rougeoyer:x,bleuir,verdoyer:v,poudroyer
w|ciel et météo|l3e3I2x2T1
m nuage:S,vent,ciel,orage:L,crachin,grésil:I,ouragan:LV,cyclone:LV,typhon,zéphyr:S,blizzard:I,alizé:M,zénith,firmament:N,astre:N,cosmos=kɔsmos,univers=ynivɛʁ:G,espace:G,satellite,météore,astéroïde,climat,temps:T,baromètre:O,thermomètre:DO,paratonnerre,nimbus=nɛ̃bys,cumulus=kymylys,stratus=stʁatys,redoux:x,dégel:Ix,éther=etɛʁ,vide,astronaute:m,cosmonaute:m,télescope:O,observatoire:E,calendrier:T,almanach=almana:E,équinoxe,solstice,levant,couchant:N,noroît:M,suroît:M
f ondée,brise,neige:I,nuit:ILNRT,averse,bruine,grêle:I,giboulée,rafale:V,bourrasque:V,tornade:LV,trombe:V,tourmente:L,foudre:Lx,brume:S,canicule:x,sécheresse:x,chaleur:Hx,fraîcheur:I,accalmie:S,météo,saison:IT,atmosphère,stratosphère,planète:GZ,comète:V,galaxie:G,constellation:N,nébuleuse,éclipse:N,nue,voûte,immensité:G,altitude:Z,hauteur:G,tramontane,bouffée,intempérie,nébulosité,pression,température:x,humidité:e
a nuageux,pluvieux:e,~orageux:L,venteux,brumeux,ensoleillé:x,couvert,maussade:L,clément:S,lunaire:N,solaire:x,étoilé:N,azuré,aérien:Y,~léger:GNSY,vaporeux:SY,cotonneux:Y,menaçant:L,changeant,variable,tempétueux,lourd:GSY,moite:x,~sec:LYx,dégagé,bouché,voilé,nébuleux,stellaire,cosmique:G,astral,atmosphérique
t foudroyer:L,dissiper,pousser:GV,soulever:GV,ébouriffer:K,rafraîchir:I,couvrir:I,prévoir:T
i tourbillonner:V
x|feu et chaleur|l3c2w2C1d1
m brasier,incendie:L,bûcher,volcan:Z,cratère:Z,été:T,tison,briquet,chalumeau:O,tisonnier,extincteur,fumeur,cigare,tabac,calumet,encens:y,hâle,bronzage,tropique,équateur,sirocco:w,thermos=tɛʁmos:b,lainage:t,brûleur,magma:Z,geyser=ʒezɛʁ:Ze,enfer=ɑ̃fɛʁ:y,brandon,flamboiement,rougeoiement,embrasement,échauffement:JV,réchauffement
f fumée,cendre:Y,allumette:G,fournaise,chaudière,bouillotte:DIN,brûlure:DL,fièvre:DV,lave:Z,éruption:LZ,pipe,cigarette,flambée:V,grillade:n,rôtissoire:c,étuve,fonderie:O,dynamite:CV,combustion,ardeur:V,tiédeur:S,moiteur,touffeur,sieste:DNS,ombrelle:t,chaufferette,flammèche,escarbille,incandescence
a chaud,ardent:V,torride,caniculaire,enflammé,embrasé,incandescent,cuisant,brûlé,grillé,rôti,calciné:K,carbonisé:K,cramé:K,roussi,chauffé,étouffant,suffocant,tropical,estival:T,hâlé,fiévreux:D,aride:Z,desséché,flamboyant:l,rougeoyant:l,volcanique:Z,explosif:LV,inflammable,séché
t brûler,enflammer,embraser,incendier:CK,carboniser,calciner,roussir,fumer,attiser,tiédir,dessécher,fondre,dégeler,cautériser:D,consumer
i bronzer,suffoquer:DL
I|hiver et froid|w3Z2J2t1Q2
m flocon,hiver=ivɛʁ:T,froid,gel:Y,givre,verglas:Q,frimas:Q,glacier:Z,iceberg=ajsbɛʁg:M,igloo=iglu,ski:J,patin:JO,rhume:D,pôle,esquimau:s,renne:a,caribou,gui:P,noël=nɔɛl:P,réveillon:PQ,janvier:T,février:T,décembre:T,chalet,névé:Z,sérac:Z,patinage,hockey=ɔkɛ:JQ,slalom=slalɔm:JV,tremplin:JV,télésiège=telesjɛʒ,grelottement,engourdissement:S,dégivrage,chauffage:x,mazout=mazut
f banquise:MQ,avalanche:LVZ,congère,luge:J,raquette:JQ,doudoune:t,polaire:t,engelure:D,gerçure:D,grippe:D,froidure,froideur,glaciation,stalactite:Z,étrenne:P,fondue:n,hibernation:N,toundra:QZ,steppe:Z,poudreuse,descente:VZ,glissade:JV,onglée,veillée:NPQSy,trêve:CST,galoche:t,pelle:O,pelletée,souffleuse:O
a glacé,~froid,gelé,glacial:L,givré,enneigé:Q,neigeux,polaire,hivernal:T,~frileux,transi=tʁɑ̃zi/transie=tʁɑ̃zi,engourdi:NS,grelottant,frigorifié,congelé,surgelé,verglacé,glissant:VY,boréal:Q,arctique,nordique:Q,sibérien,emmitouflé:t,rigoureux,mordant,piquant:Y,cinglant,pinçant,cristallin:l,gercé:D,enrhumé:D
t geler,congeler,givrer,refroidir,frigorifier,engourdir:N,emmitoufler:t,déneiger,déblayer,dégivrer,damer,isoler:O
i glisser:JVYZ,skier:J,patiner:J,luger:J,hiberner:N,hiverner,dégeler,slalomer:J,dévaler:VZ
N|nuit et sommeil|y2l2S3d2T1
m rêve:Hy,cauchemar:L,sommeil:DS,somme:S,dodo,repos:DS,réveil:T,minuit:T,soir:T,somnambule,dormeur:S,rêveur:S,noctambule,fêtard:P,nounours=nunuʁs:HJ,songe:y,délire:D,tombeau:Z,caveau,cercueil,traversin,polochon:J,sommier,baldaquin:y,couffin,roupillon,assoupissement:S,somnifère:D,ronfleur,plaid
f insomnie:D,fatigue:D,lassitude:LS,torpeur:S,somnolence:S,léthargie:S,taie,couchette:r,paillasse,soirée:PST,nuitée:r,heure:T,hulotte:o,histoire:ET,prière:S,tombe:Z,veille:T,patrouille:C,rêverie:S,rêvasserie,hallucination:D,angoisse:L,frayeur:L
a endormi:S,nocturne:T,las:S,fatigué:D,épuisé:D,ensommeillé,somnolent:S,assoupi:S,éveillé:V,insomniaque,~rêveur:S,ténébreux:L,paisible:HS,~profond:GZ,couché:S,alité:D,fourbu:D,éreinté,harassé,crevé,vanné,exténué,lessivé,claqué
t border:DH,coucher:S,endormir:S,réveiller:T,veiller:D,assoupir,épuiser:D,fatiguer:D,lasser,harasser,éreinter,exténuer
i dormir:S,rêvasser:ES,somnoler:S,sommeiller:S,roupiller,pioncer,cauchemarder:L,découcher:R,songer:E
J|jeux et sport|V3P2h2E1H2
m jeu,but,match=matʃ,sport,terrain:Z,champion:CG,joueur,arbitre,vainqueur:C,perdant,record:G,score,point:E,pari,trophée:C,podium,football=futbol,rugby,tennis=tenis,golf,judo,karaté,volley,handball=ɑ̃dbal,saut:V,plongeon:Ve,sprint=spʁint:V,marathon:G,trampoline,toboggan:V,manège:APRV,cerceau,yoyo=jojo,puzzle=pœzl,domino,échiquier,pion,jouet,pantin:A,robot:O,bilboquet,diabolo,osselet,as=as|ɑs:R,joker=ʒɔkɛʁ:R,atout:R,loto,bingo,tiercé,casino:g,flipper=flipœʁ,billard,cochonnet,boulodrome,gymnase,vestiaire:t,crampon,chronomètre:T,poteau,trapèze:A,plongeoir,haltère:G,boxeur:C,lutteur:C,nageur:e,coureur:V,sauteur,lanceur,grimpeur:Z,cavalier:Ca,jockey=ʒɔkɛ:a,gymnaste,acrobate:A,athlète:G,entraîneur:m,tricheur:R,entraînement,exploit:CG,tournoi:C,championnat,derby,loisir:S,amusement:H,divertissement:A,galop:Va,trot:Va
f balle:V,bille:Y,toupie:V,quille,boule:Y,marelle,balançoire,bascule,cabriole:AV,culbute:V,roulade:V,galipette,partie,victoire:CH,défaite:CL,médaille:CPg,ligue,compétition,épreuve,finale,revanche:CL,belle,prolongation:T,passe,feinte:R,ruse:R,triche:R,règle:EO,charade:E,farce:APR,attrape:R,pétanque,natation:e,plongée:e,escrime:C,boxe:C,lutte:C,gymnastique,escalade:Z,équitation:a,batte,crosse,canne:D,perche,arène:AC,lice:C,récréation:E,récré:E,peluche:HY,marionnette:A,dînette:n,figurine,maquette:O,console,manette,belote,bataille:C,réussite,roulette:OVg,cachette:R,bande:Dh,bagarre:CL,bousculade:V,poursuite:CV
a joueur,~sportif,~agile:V,~souple:Y,~leste:V,~fort:G,costaud:GO,~rapide:TV,gagnant,perdant,battu,invaincu:C,rusé:R,malin:R,tricheur:R,~loyal:CH,~joyeux:HP,~gai=ge/gaie=ge:HP,rieur=ʁijœʁ/rieuse=ʁijøz:H,enjoué:H,taquin:R,farceur:R,blagueur:R,~drôle:H,amusant:H,ludique,chahuteur:q,téméraire:C,endurant:G,olympique:G,acrobatique:A,athlétique:G
t lancer:CV,jeter:V,viser:CR,tirer:CGV,perdre:T,vaincre:CG,défier:C,attraper:RV,rattraper:V,esquiver:CRV,feinter:R,dribbler,marquer,plaquer,relancer,smasher,distribuer,piocher,deviner:E,amuser:AH,divertir:A,entraîner:V,arbitrer,disputer:CL,remporter:C,décrocher,égaliser,dominer:G,surclasser:G,devancer:TV
i courir:V,sauter:V,grimper:VZ,ramer,cabrioler,trottiner:V,tricher:ER,batifoler:H,folâtrer:H,chahuter:Eq,rigoler:HP,plaisanter:H,blaguer:H,jubiler:HP,triompher:AC,lutter:C,boxer:C,ferrailler:C,concourir,rivaliser:C
P|fête|z3J2H3n2b2
m confetti,serpentin,cotillon,banquet:n,toast=tost:b,anniversaire:T,carnaval:AQ,défilé:AZu,char:r,clown=klun:A,jongleur:A,noceur,souhait=swɛ:H,bravo:A,hourra,vivat,dimanche:HST,samedi:T,stand=stɑ̃d,triomphe:ACG,jubilé:T,gala:A,festival:A,cierge,mirliton:z,tambourin:z,tralala,ramdam=ʁamdam:q,chambard:q
f fête:H,surprise:H,invitation:E,parade:ACR,procession,cérémonie,célébration,réjouissance:H,liesse:H,gaieté:H,joie:H,allégresse:H,bombance:n,bringue,bamboche,nouba,réception,santé:D,accolade:H,embrassade:H,récompense:EH,décoration,cocarde:C,bannière:C,banderole,bombe:C,ambiance,animation,rigolade:H,attraction
a festif,déguisé:R,masqué:R,enrubanné,réjoui:H,ravi:H,comblé:H,hilare:H,~jovial:H,~allègre:H,radieux:Hl,exubérant:V,survolté:V,grandiose:G,mémorable:T,inoubliable:T,convivial,chaleureux:Hx,accueillant:H,~annuel:T,nuptial,carnavalesque:A
t fêter:T,célébrer:H,féliciter:H,gonfler:GY,accrocher:AO,enrubanner,masquer:R,costumer:A,régaler:n,combler:HZ,surprendre,étonner,épater:AG,réjouir:H,égayer:H,animer:V,organiser:E,préparer,convier,honorer,commémorer:T
i chanter,exulter:H,bambocher,ripailler:n,banqueter:n,défiler:u,parader:A,pavoiser:C,réveillonner:n,fanfaronner:G,plastronner:G
E|école et écrit|h2J1m2A2q1
m mot,journal,zéro,lundi:T,livre,cahier,carnet,stylo,cartable,tableau:A,dictionnaire,alphabet,chiffre,nombre,calcul,problème,devoir,exercice,examen,concours,diplôme,bulletin,élève,écolier,lycéen,étudiant,cancre:S,maître:G,poète:A,auteur,lecteur,conteur:y,récit,roman:A,poème:AH,chapitre,paragraphe,titre,texte,brouillon:K,dessin:A,schéma,plan,compas:O,rapporteur:R,buvard,encrier,classeur,ciseau:O,réfectoire:n,pensionnat,collège,lycée,internat,plumier,casier,rang:Qj,coin:LY,savoir,oubli:T,code:R,rébus=ʁebys:J,calembour:H,proverbe:T,dicton:T,adage,message,courrier,télégramme:V,surligneur:l,manuel,atlas=atlas:r,globe:G,abécédaire,imagier,magazine,illustré,papyrus=papiʁys:T,manuscrit,volume:GY,tome,recueil,lexique,glossaire,index,sommaire,résumé,exposé,dialogue:q,monologue:A,alexandrin:A,sonnet:A,quatrain:A,tercet:A,distique:A,vers:A,hémistiche:A,acrostiche:A,virelangue:q,calligramme:A,pictogramme,hiéroglyphe:T,idéogramme,tréma,tiret,guillemet=gijmɛ,alinéa,langage,signe
f page,ligne:Y,lettre,classe,leçon,dictée,récitation,rédaction,lecture,écriture,grammaire,orthographe,conjugaison,strophe:A,poésie:A,soustraction,multiplication,division,géométrie,ardoise:YZ,colle:OY,rature:K,faute,erreur,correction,punition:L,retenue=ʁətəny:LS,rentrée:T,écolière,étudiante,mappemonde:Zr,encyclopédie:G,science,mathématique,physique,chimie:O,géographie:r,idée,mémoire:T,sagesse:ST,ignorance,question,réponse,solution,preuve:R,méthode,traduction,citation,maxime,devise,morale,anecdote,nouvelle,missive,enveloppe,adresse,signature,dédicace,annonce,marge,reliure,préface,virgule,majuscule,minuscule,parenthèse,apostrophe,cédille,ponctuation,métaphore:A,allitération:q,assonance:q,césure:A,ode:A,élégie:A,épopée:Cy,satire:R,parodie:R,contrepèterie:Rq,calligraphie:A,dactylo,sténo,copie:R,antisèche=ɑ̃tisɛʃ:R,gazette:q,vérité,raison,loi
a sérieux,~savant,studieux,attentif,distrait:S,~étourdi,curieux:R,instruit,cultivé,ignorant,illettré,lettré,érudit,pédant,scolaire,écrit,~oral,~lisible,illisible:K,raturé:K,~exact,~correct,~logique,~absurde:y,abstrait:A,~facile,difficile,ardu,compliqué,~simple,~confus:KL,poétique:A,littéraire:A,rimé:A,alphabétique,numérique,grammatical,phonétique:q,bilingue,polyglotte,doué:G,~nul:K,médiocre,~moyen,passable,excellent:G,tatillon:L
t dessiner:A,signer,juger,lire,écrire,apprendre,enseigner,expliquer,comprendre,étudier,réviser,copier:R,recopier,gommer,effacer,raturer,barrer,souligner,surligner,corriger,noter,récompenser:H,interroger,questionner,chercher,trouver,savoir,connaître,ignorer,oublier:T,mémoriser,rédiger,conter,narrer,décrire,traduire,citer,conjuguer,décliner,versifier:A,ponctuer,imprimer,publier,éditer,relier,annoter,griffonner:K,gribouiller:K,crayonner:A,tracer:O,mesurer:OT,additionner,multiplier:G,diviser,classer,trier,poster,timbrer,cacheter,affranchir,adresser
i réfléchir,penser,méditer:S,hésiter:LS,douter:L,redoubler,échouer:L,réussir:H,progresser:V,rimer:A,philosopher,raisonner,cogiter,gamberger,plancher,bûcher,potasser,bachoter
A|arts et spectacle|z3l2E2P2y1
m film,spectacle,numéro,décor,acteur:m,comédien:m,funambule,trapéziste,équilibriste,illusionniste,prestidigitateur,ventriloque:q,mime:S,guignol,polichinelle,pierrot:N,saltimbanque,baladin,bateleur,fakir,contorsionniste,artiste,sculpteur=skyltœʁ:Z,dessinateur,graveur,photographe,cinéaste,régisseur,souffleur,figurant,public,spectateur,fan=fan,rappel:Z,bis=bis,trac:L,succès:H,portrait,paysage=peizaʒ:F,croquis,fusain,chevalet,modèle,marbre:YZ,plâtre:DOY,socle,vernissage,chapiteau,gradin,parterre,programme,entracte:ST,dénouement,drame:L,mélodrame:L,vaudeville:H,sketch=skɛtʃ:H,gag=gag:H,canular:R,rôle,personnage,accessoire,trucage:R,postiche:R,cliché,écran,générique,scénario:E,feuilleton=fœjtɔ̃:T,cabaret:N,pochoir,collage,origami,mobile,automate:O,kaléidoscope:l,burin:O,trait
f comédie:HR,tragédie:L,pantomime,sculpture=skyltyʁ,gravure,photo,image,fresque:G,tapisserie,poterie:Z,céramique:Z,faïence=fajɑ̃s:Y,porcelaine:Y,statuette,esquisse,ébauche,caricature:R,exposition,collection,œuvre,création,inspiration,beauté:H,grâce:H,élégance,harmonie:H,vedette,star=staʁ,comédienne,écuyère:a,acrobatie=akʁɔbasi,voltige:V,jonglerie,illusion,prestidigitation,ventriloquie,mimique,répétition:T,représentation,première,salve,coulisse:R,fosse:Z,tribune,cavalcade:Va,projection,bobine:O,pellicule:Y,caméra,séance,claque,cabale:R,critique:E,chronique:E,gloire:CG,renommée:G,célébrité:G
a ~beau/belle,+joli,~laid:K,~superbe:G,splendide:G,magnifique:G,gracieux:H,grotesque,burlesque:H,~comique:H,tragique:L,dramatique:L,théâtral,artistique,pittoresque,baroque,classique:T,moderne:TV,figuratif,sublime:G,ravissant:H,~affreux:L,~hideux:L,loufoque:H,cocasse:H,farfelu:H,fantasque,excentrique,extravagant,spectaculaire:G,époustouflant:G,inouï:G,célèbre:G,~fameux,illustre:G,~anonyme,talentueux,créatif,inspiré,~génial:G,virtuose:z,maquillé,grimé,costumé
t graver:Z,modeler:YZ,créer,inventer:EO,imaginer:y,esquisser,ébaucher,photographier,filmer,projeter:V,exposer,encadrer,orner,embellir,illustrer:E,mimer,imiter:R,singer:a,parodier:R,caricaturer:R,incarner,admirer:HS,contempler:S,émerveiller:H,captiver,grimer,exhiber
i poser,cabotiner,gesticuler:V
T|temps qui passe|N2w2S2h1E1
m an,mois,siècle,instant,moment,délai:S,retard:S,avenir,passé,présent,âge,agenda=aʒɛ̃da,sablier,cadran,printemps:Hv,automne:F,mardi,mercredi,jeudi,vendredi,mars,avril,mai,juin,juillet,août=ut,septembre=sɛptɑ̃bʁ,octobre,novembre,lendemain,surlendemain,jadis,autrefois,antan,fossile:Z,vestige,dinosaure:Ga,mammouth=mamut:GIa,retardataire:S,centenaire,millénaire,début,milieu,bout:GY,terme,répit:S,sursis:S,intervalle,laps,cycle,déclin,destin:y,hasard:J,futur,progrès:V,changement,regret:L,remords:L,horaire:r,préavis,ajournement,report,contretemps:K,anachronisme
f minute,seconde,journée,matinée,semaine,année,époque,ère,date,durée,trotteuse:V,mort:N,fin,suite,attente:S,patience:HS,hâte:V,urgence:V,avance,échéance,éternité:G,tradition,coutume,habitude:S,routine:S,nostalgie:L,antiquité,préhistoire,origine,genèse,lurette,postérité,prévision,fois,reprise,quinzaine,décennie,vie
a vieux/vieille=vjɛj,~nouveau/nouvelle,neuf,~récent,antique,ancestral,séculaire,millénaire,~éternel:G,éphémère:V,~bref:V,court:GY,~long:GY,~lent:S,~tardif:S,précoce:V,matinal,quotidien,hebdomadaire,~mensuel,saisonnier,printanier:v,futur,passé,~présent,~actuel,désuet,périmé:K,flétri,antédiluvien,préhistorique,médiéval:y,provisoire,~durable,permanent,ponctuel,urgent:V,imminent:V,prochain,~dernier,~premier,~final,~initial,défunt
t attendre:S,retarder:S,avancer,remonter,régler:O,dater,passer,prendre,chronométrer,minuter,hâter:V,précipiter:V,différer,reporter,ajourner,remettre:D,prolonger,abréger,raccourcir:G,précéder,suivre:R,commencer,finir,terminer,recommencer,renouveler,rajeunir,user,flétrir,conserver,préserver
i durer,passer,tarder:S,patienter:S,changer,évoluer,cesser,continuer,persister,demeurer:S,rester:S,filer:RV
H|tendresse et joie|h3P3S1z1s1
m amour,bonheur,plaisir,espoir,merci,pardon,accueil,réconfort:D,soulagement:DS,apaisement:S,ravissement,émerveillement,émoi:L,béguin,flirt=flœʁt,chouchou,chéri,amoureux,galant,prétendant,soupirant,tourtereau:o,compliment,serment,bienfait,confort:S,paradis:y,éden=edɛn,enthousiasme:V,entrain:V,optimisme,humour,bienfaiteur,sauveur:C,philanthrope,éloge,désir
f amitié,affection,passion:x,idylle,déclaration,chérie,amoureuse,gentillesse,bonté,bienveillance,générosité,politesse,courtoisie,galanterie,délicatesse,attention,prévenance,indulgence,clémence,pitié,compassion,charité,gratitude,reconnaissance,confiance,fidélité,loyauté,franchise,sincérité,complicité:R,connivence:R,entente,paix:CS,concorde,félicité,béatitude,euphorie:V,jubilation,exultation,risette,cajolerie,câlinerie,papouille,merveille,louange,consolation,espérance,promesse,envie
a tendre:Y,~fier=fjɛʁ:G,~heureux,content,~béat,souriant,~aimable,affable,avenant,~cordial,~amical,affectueux,caressant,amoureux,épris,passionné:x,fervent:x,attendri,touché,bouleversé,reconnaissant,bienveillant,charitable,~franc/franche,~sincère,~honnête,confiant,optimiste,~serein:S,adorable,chouette/chouette,sympathique,attachant,attendrissant,touchant,craquant,trognon,chanceux:J,fortuné:g,choyé,chéri,+bon,~brave:C,~libre
t séduire:R,aimer,adorer,chérir,réconforter:D,rassurer:S,apaiser:DS,calmer:DS,soulager:D,encourager,complimenter,remercier,pardonner,excuser,partager,aider,secourir:CD,sauver:CD,protéger:C,défendre:C,épauler,ravir,attendrir,courtiser,bécoter,papouiller,mignoter,vanter,espérer,promettre
i badiner
L|colère et peur|C3K2q2N2y1
m souci,danger:C,péril:C,risque,tyran:G,despote,accident,malheur,pleur,tremblement,sursaut:V,effroi,spleen=splin,ennui:S,dégoût,mépris,dédain,affront,outrage,reproche,blâme,grief,ressentiment,dépit,courroux,emportement,esclandre:q,scandale:q,tollé:q,grabuge:C,conflit:C,litige,différend,malentendu,quiproquo:R,soupçon:GR,doute,tourment,supplice,calvaire,fardeau:G,poids:GY,trouble,malaise:D,vertige:DVZ,grincheux,ronchon,grognon,bougon,râleur,rouspéteur,trouillard,froussard,poltron,lâche,couard,peureux,pleurnichard,geignard,jaloux,envieux,rancunier,menteur:R,traître:R,scélérat:R,gredin:R,malotru,goujat,butor,mufle,rustre,tracas,embêtement,énervement,agacement,rugissement,grognement,aboiement,tort
f peur,jalousie,zizanie,colère,rage:C,fureur,furie,hargne,rancune,rancœur,haine,aversion,horreur,terreur,épouvante,panique:V,anxiété,inquiétude,crainte,appréhension,méfiance:R,trouille,frousse,pétoche,alerte,menace,brouille,fâcherie,bouderie,rupture,crise,calamité,détresse,tristesse,mélancolie,peine,douleur:D,souffrance:D,vengeance:C,cruauté,méchanceté,malice:R,perfidie:R,trahison:R,honte,gêne,timidité:S,solitude:S,déception,amertume,impatience:V,irritation,exaspération,indignation,révolte:C,rébellion:C,mutinerie:CM,émeute:Cu,teigne,blessure:CD,morsure:a,griffure,égratignure:D,plaie:D,poisse,guigne,déveine,malchance:J,remontrance,réprimande,semonce,folie
a fâché,soucieux,~fou,~furieux,furibond,enragé,irrité,énervé,agacé,exaspéré,excédé,courroucé,colérique,coléreux,~rageur,hargneux,acariâtre,revêche,bourru,morose,~triste,chagrin,malheureux,désolé,navré,déçu,aigri,rancunier,vexé,offensé,outré,indigné,~méchant,~cruel,~brutal:C,~violent:C,vilain,mauvais,~odieux,infâme,abominable,horrible,~atroce,effroyable,épouvantable,terrible,terrifiant,effrayant,redoutable:C,sinistre:N,~lugubre:N,macabre:N,inquiétant,angoissant,~peureux,apeuré,effrayé,terrifié,affolé:V,paniqué,inquiet,~anxieux,angoissé,~nerveux:V,tendu,crispé,~timide:S,méfiant:R,soupçonneux:R,~honteux,penaud,gêné,~lâche,poltron,froussard,trouillard,pleurnichard,geignard,susceptible,irascible,buté,borné,entêté,~obstiné,envieux,~avide:g,~aigre,acerbe,~âpre:Y,~rude:Y,~sévère,~strict,austère,~hostile:C,agressif:C,belliqueux:C,querelleur:C,chamailleur,contrarié,dépité,désespéré,accablé,abattu,découragé,morne:S
t agacer,énerver,irriter,exaspérer,excéder,contrarier,embêter,ennuyer,importuner,harceler,tourmenter,tracasser,inquiéter,alarmer,affoler,effrayer,terrifier,épouvanter,terroriser,menacer:C,intimider,réprimander,blâmer,accuser,frapper:C,rosser,cogner:CV,blesser:CD,vexer,offenser,humilier,mépriser,dédaigner,détester,jalouser,envier,redouter,craindre,fuir:V,éviter:R,chagriner,attrister,peiner,désoler,navrer,décevoir,affliger,accabler,décourager,déprimer,miner:Z,troubler,bouleverser,choquer,scandaliser,révolter,indigner,outrer,horrifier,paralyser:S,figer:S
i pleurer,enrager,fulminer,tempêter,larmoyer,souffrir:D,flageoler,chanceler:D,paniquer:V,reculer:C,détaler:V,déguerpir:V,capituler:C,étouffer,maugréer,grommeler,écumer,sévir
R|ruse et vol|L2g2N2J2y1
m voleur,pirate:CM,bandit:C,brigand:C,filou,escroc=ɛskʁo,fripon,coquin,malin,faussaire,contrebandier:r,pickpocket=pikpɔkɛt,chapardeur,maraudeur,resquilleur,arnaqueur,imposteur,charlatan:y,bonimenteur:q,baratineur:q,flatteur,hypocrite,fourbe,roublard,finaud,mouchard,délateur,limier:a,geôlier,prisonnier,bagnard,forçat,fugitif:V,évadé:V,fuyard:V,mensonge,traquenard,appât:M,leurre,stratagème,subterfuge,artifice,complot,bobard,bluff=blœf:J,alibi,prétexte,camouflage:F,larcin,cambriolage,rapt,enlèvement,chantage,recel,indice,fouineur,fureteur,curieux,indiscret,voyeur,guetteur
f astuce:O,fourberie,roublardise,finesse:GY,manigance,magouille,combine,arnaque,escroquerie,supercherie,tromperie,duperie,tricherie,esquive:V,embuscade:C,trappe,souricière:a,nasse:M,mystification,imposture,simagrée,mascarade:P,rapine,maraude,razzia:C,contrebande,fraude,traîtrise,délation,calomnie:q,médisance:q,intrigue,conspiration,machination,évasion:CV,planque,enquête,filature,empreinte,loupe:O,cachotterie,confidence,curiosité,indiscrétion,dupe,victime,proie:a,échappatoire,échelle:O,contrefaçon,imitation
a ~sournois,futé,finaud,roublard,fourbe,~perfide,hypocrite,menteur,voleur,chapardeur,fripon,coquin,narquois,moqueur,railleur,ironique,sarcastique,malicieux,astucieux,ingénieux:O,~subtil,fin:GY,~furtif:V,~secret,caché,camouflé,louche,suspect,douteux,véreux,malhonnête,déloyal,~traître,truqué,pipé,trafiqué,contrefait,frelaté,clandestin:N,~illégal,illicite,interdit,défendu,indiscret,fouineur,doucereux,enjôleur,flatteur,retors,madré,matois,crédule,~naïf,dupe,candide
t voler,chiper,cacher,tromper,duper,berner,rouler:VY,leurrer,piéger,arnaquer,escroquer,filouter,gruger,flouer,embobiner,enjôler,amadouer,trahir,dénoncer,moucharder,cafarder,espionner,épier,guetter,surveiller,filer,fouiller:Z,dérober,subtiliser,chaparder,barboter,piller:C,dévaliser,cambrioler,détrousser,escamoter:A,dissimuler,camoufler,truquer,trafiquer:O,falsifier,feindre,simuler,prétendre,nier,celer,enfouir:Z,enterrer:Z,planquer,déjouer,détourner,enlever,kidnapper,séquestrer,ligoter:C,bâillonner,crocheter,forcer,fracturer,zieuter:l
i mentir,ruser,fouiner,fureter,farfouiller,comploter:C,conspirer,magouiller,intriguer,resquiller,frauder,marauder,braconner:F,louvoyer:M,biaiser,tergiverser:S,finasser
V|vitesse et mouvement|J3r3w1C1x1
m zigzag:Y,bond,essor,lévrier:a,turbo,réacteur,ressort:OY,tournis,soubresaut=subʁəso,spasme:D,réflexe,mouvement,déplacement,jaillissement,rebond,heurt,dynamisme,tonus=tɔnys:D,zèle,empressement,dérapage,piqué:w,dépassement,marathonien,messager,éclaireur:C,cascadeur:AC,patineur:I,skieur:I,surfeur=sœʁfœʁ:M,parachutiste:w
f flèche:CY,ruée,galopade,chevauchée:Ca,envolée,échappée,dégringolade,agitation,frénésie,effervescence,fougue:C,vigueur:G,énergie:G,vitalité,rapidité,vélocité,célérité,promptitude,précipitation,accélération,impulsion,secousse,saccade,trépidation,hélice:O,turbine:O,torpille:CM,roquette:C,catapulte:C,fronde:C,débandade:C,ruade:a,volée,giclée,embardée:r,chiquenaude,pichenette,gambade,cavale:R,trotte
a fougueux,~prompt,~preste,~alerte,véloce,fulgurant,foudroyant,supersonique,expéditif,~hâtif,précipité,pressant,agité,remuant,frétillant,sautillant,bondissant,virevoltant,tourbillonnant,trépidant,frénétique,effréné,déchaîné,impétueux,énergique,dynamique,tonique:D,vigoureux:DG,~actif,affairé,empressé,impatient,~fébrile:D,électrique:Ol,mobile,mouvant,volant,roulant,galopant,filant,fuyant,~soudain,~subit,~brusque,saccadé,instantané,immédiat,éclair/éclair,express/express
t propulser,catapulter,accélérer,activer,agiter,remuer,balancer,ballotter,brandir:C,happer,saisir,distancer,poursuivre,pourchasser:C,talonner,enjamber,sauter,dévaler:Z,gravir:Z,escalader:Z,percuter,heurter,culbuter,basculer,éjecter,expulser,tourner,retourner:Z,cingler
i chavirer,chuter,tourner:O,foncer:C,fuser,surgir,déferler,débouler,dégringoler:Z,tomber,rebondir:Y,ricocher,pivoter,serpenter,remuer,bouger,piétiner,cavaler,décamper,accourir,palpiter:H,tressauter,cahoter:r,osciller,vaciller:D
S|lenteur et calme|N3H1T2e1d1
m calme,bercement,balancement,flottement,promeneur,flâneur,paresseux:a,fainéant,lambin,traînard,tortillard:r,ralenti,yoga,massage:D,farniente,havre,ermite,sage,philosophe:E,équilibre,ordre,soin:D,doigté=dwate,délassement,marasme
f quiétude,sérénité,tranquillité,lenteur,paresse,flemme,indolence,nonchalance,mollesse:Y,langueur,flânerie,détente,relaxation,méditation,contemplation,balancelle,plaine:Z,oisiveté,monotonie,pesanteur,inertie=inɛʁsi,immobilité,stagnation=stagnasjɔ̃,prudence,modération,sobriété,discrétion,pudeur,modestie,carpe:M,ouate:Y
a mou:Y,~tranquille,~calme,placide,~posé,pondéré,patient,~prudent,immobile,figé,inerte,statique,stable,~fixe,alangui,languissant,nonchalant,indolent,flemmard,mollasson,lambin,traînard,sédentaire,désœuvré,~pensif,songeur,absent,détendu,relaxé,reposé,apaisé,rassuré,zen=zɛn/zen,cool/cool=kul,ouaté:Y,~modéré,mesuré,réservé,effacé,soumis,monotone,routinier,ennuyeux,plat:YZ,flasque:Y,avachi,affalé,vautré,allongé,assis,retardataire,pesant:G,gourd,humble:h,seul/seule
t poser,déposer,reposer,détendre,relaxer,ralentir,freiner,arrêter,stopper,suspendre:O,immobiliser,fixer:O,ménager,soigner:D,observer,regarder,lisser:Y,allonger:G,installer:O,caler
i lambiner,traînasser,lézarder:x,croupir:K,végéter:v,languir,souffler,buller,glander,pantoufler
O|outils et bricolage|m3d2c1Y2Z1
m clou,écrou,marteau,tournevis=tuʁnəvis,rabot,maillet,étau,levier,treuil,palan,piton,boulon,rivet,engrenage,rouage,piston,outillage,échafaudage,escabeau,niveau,mètre,mastic,ciment:Z,goudron:Y,câble,grillage,gond,décapsuleur,canif,sécateur:j,plantoir:j,rouet:ty,fuseau:t,microscope:E,gadget=gadʒɛt,bidule,machin,truc,engin,appareil,mécanisme,système,dispositif,bricoleur,inventeur:E,réparateur:m,rafistolage,bricolage,montage,assemblage,réglage,graissage,ponçage,sciage,perçage,rabotage,soudage,usinage,joint,tampon,pédalier,dérailleur:J,cliquet,cran:C,ergot,taquet,tenon,goujon,tourillon,madrier:F,chevron,tasseau,liteau,contreplaqué,placage,aggloméré,parpaing:Z,moellon=mwalɔ̃:Z
f scie,tenaille,vis,hache:C,truelle,perceuse,ponceuse,meule,enclume,massue:C,masse:G,cognée,serpe,cisaille,vrille,chignole,pointe:Y,chaîne,courroie,poulie,manivelle,grue:G,pelleteuse:G,bétonnière,machine,mécanique,valve,soupape,vanne,pile,prise,rallonge,équerre,soudure,charnière,targette,tringle,goupille,clavette,bielle,invention,réparation,rustine:r,latte,solive,tôle:Y,ferraille:KY,bidouille,débrouille
a bricoleur,pratique,~utile,~solide:GYZ,robuste:DG,vissé,cloué,collé,soudé,rivé,réparé,rafistolé,mécanique,automatique,pointu:Y,aiguisé,affûté,acéré:L,dentelé:Y,cranté,fileté,huilé,graissé,démonté,réglé,~précis
t visser,clouer,coller,poncer:Y,limer:Y,raboter,forger,souder,river,boulonner,dévisser,déclouer,décoller,démonter,monter,assembler,rafistoler,bricoler,retaper,rénover,restaurer,desserrer,redresser,marteler,enfoncer,graisser,huiler,affûter,aiguiser,creuser:YZ,forer:Z,pomper,actionner,manier,manipuler,bidouiller,brancher,raccorder,étayer,consolider,renforcer,mortaiser,enduire,cimenter,plâtrer:D,crépir
i coincer,gripper,fonctionner,marcher
Y|matières et formes|O2t2Z2k1l1
m fer,acier,plastique,caoutchouc=kautʃu,carton,papier,liège,ambre,granit=gʁanit:Z,gravier:Z,crin,molleton,nylon,chanvre,jute,osier,rotin,raphia,rond,carré,cercle,ovale,cube,cône,cylindre,losange,rectangle,angle,bord,creux:Z,grumeau:n,bloc:Z,fragment,brin:G,filament,relief,contour,poli,étain,plomb=plɔ̃:G,laiton,platine,chrome,aluminium=alyminjɔm,nickel,cirage,latex,vinyle,polystyrène,élastique,genre,côté,fond
f pierre:Z,brique:Z,argile:Z,terre:Z,mousseline,gaze,bure,fibre,trame,texture,matière,surface,forme:D,sphère,pique,arête,fente,strie,rainure,encoche,entaille,courbe,spirale,volute,ondulation,pyramide:GTZ,croix,barre,lamelle,plaque,carapace:a,limaille,sciure:F,glu,poix,fonte,rugosité,dureté,souplesse,raideur,épaisseur:G,rondeur,minceur:G,chose,façon,manière,sorte
a dur:Z,rond,creux:Z,droit,rugueux,rêche,râpeux,granuleux,grumeleux,duveteux,pelucheux,flexible,élastique,raide:Z,~rigide,~ferme,fragile:DG,friable,cassant,spongieux,poreux,collant,pâteux,huileux,~carré,ovale,triangulaire,rectangulaire,cubique,sphérique,conique,courbe,arrondi,bombé,renflé,pansu,creusé,bosselé,plissé,gaufré,strié,cannelé,ondulé,torsadé,tressé,noué,épais:G,mince:G,~large:G,~plein:G,dense:G,compact=kɔ̃pakt/compacte,~massif:GZ,brut:Z,ciré,laqué,métallique,pierreux:Z,sableux:Z,terreux:Z,argileux:Z,crayeux:Z,vitreux,plombé,étamé,chromé,nickelé
t aplatir,arrondir,strier,gaufrer,onduler,mouler,enrouler,dérouler,empiler,entasser,émietter,broyer:Z,pulvériser,durcir,ramollir,assouplir,épaissir,amincir:G,affiner,alléger,alourdir,dégonfler,comprimer,tasser
i mollir,rétrécir,coller
Z|terre et pierre|F2I2Y2r2j2
m caillou,rocher,mont,pic,sommet:G,précipice,abîme,canyon=kaɲɔn,coteau,vallon,talus,terril,tertre,monticule,mamelon,escarpement,éboulis,roc,silex=silɛks,grès,calcaire,schiste,basalte,quartz=kwaʁts,minerai,limon,humus=ymys,massif,chaînon,belvédère,panorama,surplomb=syʁplɔ̃,piolet:O,mousqueton:O,alpiniste:J,montagnard,spéléologue,géologue:E,fossé:C,filon,gisement,séisme:L,continent:G,pays:Q,territoire,lopin:j,dallage,muret,menhir:T,dolmen=dɔlmɛn:T,pierrier,isthme,promontoire
f montagne:G,roche,colline,butte,vallée,crête,pente,paroi,corniche,faille,crevasse:I,dalle,stèle,forteresse:C,tranchée:C,cavité,combe,moraine:I,savane:Ca,lande,garrigue:v,ascension:J,cordée,agate,obsidienne,stalagmite,concrétion,géode,strate,motte:j,glèbe:j,tourbe,tourbière:e,sablière,gravière
a rocheux,caillouteux,sablonneux,montagneux,escarpé,abrupt=abʁypt/abrupte,pentu,vallonné,accidenté,désertique,souterrain,~haut:G,élevé:G,vertigineux:L,inaccessible,minéral,fossile,terrestre,rupestre:A,alpin:I,montagnard,inébranlable:G,granitique,suisse
t déterrer,daller,empierrer,aplanir,niveler,remblayer,dynamiter:C,sonder:e,ébranler:L,fissurer,éroder:T
i bivouaquer:CN
G|taille et force|C2J2y1Z1a1
m mastodonte,hercule,malabar,séquoia=sekɔja:F,microbe:D,atome:E,rien,gabarit,format,calibre,pouvoir,empire,règne,orgueil,prestige,gigantisme,freluquet,minus=minys,poucet:y,lilliputien:y
f force,puissance,robustesse,grandeur,largeur,longueur,ampleur,étendue,envergure:o,stature,majesté,noblesse,fierté,vaillance:C,bravoure:C,audace:C,petitesse,maigreur,faiblesse,fragilité,pincée,lichette,bribe,parcelle,molécule:E
a +gros/grosse=gʁos,+grand,+petit,+vaste,+~énorme,+~immense,gigantesque,géant,colossal,titanesque,monumental,démesuré,imposant,majestueux,corpulent,obèse,puissant,herculéen,invincible:C,indomptable,~noble,glorieux:C,~suprême,impérial,souverain,infime,microscopique,lilliputien,nain,menu,frêle,chétif,maigrichon,malingre,rachitique,~faible:D,~délicat:D,~bas,ténu,riquiqui/riquiqui,rempli,comble
t grandir,agrandir,grossir,enfler,élargir,déployer,amplifier,augmenter,tripler,rapetisser,rétrécir,diminuer,amoindrir,écourter,surpasser,mater,maîtriser
i forcir,maigrir,culminer:Z
C|bataille et aventure|L3y2G2R2V2
m fusil,guerrier,général,colonel,sergent,caporal,mousquetaire,corsaire:M,flibustier:M,boucanier:M,rebelle,mutin,conquérant,envahisseur,barbare,samouraï=samuʁaj,gladiateur,archer,lancier,fantassin,adversaire,allié,camp:Q,fort,fortin,bastion,créneau,siège,assaut,combat,duel,canon,boulet,mousquet,pistolet,sabre,glaive,poignard,carquois,bouclier,plastron,étendard,drapeau,fanion,courage,panache,honneur,défi,abordage:M,sabordage:M,galion:M,vaisseau:M,explorateur:r,aventurier:r,trappeur:FQ,shérif,baroudeur,mercenaire,justicier,vengeur,sauvetage,renfort,secours,armistice:S,traité:E
f lance,arbalète,dague,rapière,hallebarde,cuirasse,guerre,mêlée,rixe,escarmouche,attaque,charge,riposte,défense,déroute,conquête,invasion,croisade:y,mission,sentinelle,armée,légion,horde,escouade,armada:M,cavalerie:a,garnison,barricade,cible,témérité,hardiesse,oriflamme,jungle:Fa,brousse:F,traque,capture,survie
a courageux,vaillant:D,~hardi,audacieux,intrépide,héroïque,guerrier,martial,militaire,armé,casqué,cuirassé,blindé,fortifié,assiégé,vaincu,victorieux,triomphant,conquérant,rebelle,mutin,insoumis,indompté,barbare,bagarreur,batailleur,aventureux,périlleux,dangereux,risqué,épique:y,chevaleresque:y,aguerri,endurci,balafré
t combattre,attaquer,transpercer,capturer,libérer,assiéger,envahir,bombarder,torpiller,couler,saborder,aborder,affronter,braver,provoquer,repousser,parer,désarmer,enchaîner,emprisonner,venger,découvrir,dégainer,décocher,armer,fortifier:D,rallier,mobiliser,enrôler
i batailler,guerroyer,riposter,résister,avancer,périr,succomber,survivre,patrouiller,parlementer:q`,
locutions:`souvent
sans cesse
sans souci
sitôt
aussitôt
sur-le-champ=syʁ lə ʃɑ̃
sous peu
çà et là
chaque soir
chaque jour
tout doucement
tout de suite=tu d sɥit
toujours
très tôt
trop tard
tant bien que mal=tɑ̃ bjɛ̃ kə mal
à tâtons=a tatɔ̃|a tɑtɔ̃
de bon cœur
partout
par-ci par-là=paʁ si paʁ la
pas à pas=pa z‿a pa|pɑ z‿a pɑ
jour et nuit
vite
beaucoup`,
prononciations:`monsieur=məsjø
messieurs=mesjø
femme=fam
femmes=fam
oignon=ɔɲɔ̃
second=səgɔ̃
seconde=səgɔ̃d
secondes=səgɔ̃d
est=ɛ
et=e
fils=fis
œil=œj
yeux=jø
pays=pei
paysan=peizɑ̃
paysanne=peizan
abbaye=abei
août=ut
automne=otɔn
examen=ɛgzamɛ̃
solennel=sɔlanɛl
ennemi=ɛnmi
ennemie=ɛnmi
hier=ijɛʁ
clef=kle
cerf=sɛʁ
nerf=nɛʁ
gentil=ʒɑ̃ti
outil=uti
fusil=fyzi
sourcil=suʁsi
persil=pɛʁsi
nombril=nɔ̃bʁi
chenil=ʃəni
fournil=fuʁni
ville=vil
mille=mil
tranquille=tʁɑ̃kil
village=vilaʒ
million=miljɔ̃
milliard=miljaʁ
oui=wi
ouest=wɛst
un=œ̃
eu=y
eue=y
eus=y
eues=y
tous=tus
plus=ply
os=ɔs
ours=uʁs
bus=bys
as=ɑs
sens=sɑ̃s
six=sis
dix=dis
huit=ɥit
sept=sɛt
vingt=vɛ̃
cinq=sɛ̃k
but=byt
net=nɛt
chut=ʃyt
zut=zyt
brut=bʁyt
fat=fat
mat=mat
dot=dɔt
est=ɛ
œufs=ø
bœufs=bø
aquarium=akwaʁjɔm
album=albɔm
maximum=maksimɔm
minimum=minimɔm
forum=fɔʁɔm
club=klœb
sandwich=sɑ̃dwitʃ
parking=paʁkiŋ
cactus=kaktys
virus=viʁys
bonus=bɔnys
campus=kɑ̃pys
atlas=atlas
hélas=elas
tennis=tenis
maïs=mais
oasis=ɔazis
iris=iʁis
lys=lis
vis=vis
jadis=ʒadis
mars=maʁs
mœurs=mœʁ
gars=ga
fusils=fyzi
outils=uti
cap=kap
slip=slip
stop=stɔp
grog=gʁɔg
gang=gɑ̃g
zigzag=zigzag
donc=dɔ̃k
blanc=blɑ̃
banc=bɑ̃
franc=fʁɑ̃
flanc=flɑ̃
tabac=taba
estomac=ɛstɔma
porc=pɔʁ
caoutchouc=kautʃu
croc=kʁo
escroc=ɛskʁo
accroc=akʁo
broc=bʁo
clerc=klɛʁ
respect=ʁɛspɛ
aspect=aspɛ
suspect=syspɛ
instinct=ɛ̃stɛ̃
distinct=distɛ̃
exact=ɛgzakt
tact=takt
contact=kɔ̃takt
intact=ɛ̃takt
abject=abʒɛkt
direct=diʁɛkt
correct=kɔʁɛkt
strict=stʁikt
district=distʁikt
verdict=vɛʁdikt
rapt=ʁapt
concept=kɔ̃sɛpt
sept=sɛt
compte=kɔ̃t
comptes=kɔ̃t
dompter=dɔ̃te
sculpter=skylte
baptême=batɛm
condamner=kɔ̃dane
automnal=otɔnal
amen=amɛn
pollen=pɔlɛn
abdomen=abdɔmɛn
spécimen=spesimɛn
lichen=likɛn
gluten=glytɛn
hymen=imɛn
dolmen=dɔlmɛn
orchestre=ɔʁkɛstʁ
chorale=kɔʁal
chœur=kœʁ
écho=eko
chaos=kao
psychologie=psikɔlɔʒi
technique=tɛknik
yacht=jɔt
jazz=dʒaz
gaz=gaz
fez=fɛz
merguez=mɛʁgɛz
quiz=kwiz
week-end=wikɛnd
whisky=wiski
wagon=vagɔ̃
taon=tɑ̃
paon=pɑ̃
faon=fɑ̃
poêle=pwal
moelle=mwal
moelleux=mwalø
fœtus=fetys
œsophage=ezɔfaʒ
femmelette=famlɛt
solennité=sɔlanite
hennir=aniʁ
dessus=dəsy
dessous=dəsu
ressembler=ʁəsɑ̃ble
ressentir=ʁəsɑ̃tiʁ
resserrer=ʁəseʁe
ressource=ʁəsuʁs
ressort=ʁəsɔʁ
ressortir=ʁəsɔʁtiʁ
ressusciter=ʁesysite
cueillir=kœjiʁ
orgueil=ɔʁgœj
accueil=akœj
recueil=ʁəkœj
cercueil=sɛʁkœj
écueil=ekœj
aiguille=egɥij
aiguiser=egize
linguiste=lɛ̃gɥist
ambiguïté=ɑ̃bigɥite
aiguë=egy
ambiguë=ɑ̃bigy
arguer=aʁgɥe
équateur=ekwatœʁ
quatuor=kwatɥɔʁ
square=skwaʁ
aquatique=akwatik
juin=ʒɥɛ̃
huile=ɥil
quiche=kiʃ
shampooing=ʃɑ̃pwɛ̃
zoo=zo
alcool=alkɔl
coopérer=kɔɔpeʁe
cool=kul
football=futbol
baby=bebi
hobby=ɔbi
rugby=ʁygbi
city=siti
curry=kyʁi
jury=ʒyʁi
poney=pɔnɛ
hockey=ɔkɛ
jockey=ʒɔkɛ
volley=vɔlɛ
golf=gɔlf
sport=spɔʁ
short=ʃɔʁt
boxer=bɔkse
gens=ʒɑ̃
ail=aj
ex=ɛks
deuxième=døzjɛm
sixième=sizjɛm
dixième=dizjɛm
soixante=swasɑ̃t
bruxelles=bʁysɛl
auxerre=osɛʁ
exprès=ɛkspʁɛ
express=ɛkspʁɛs
ananas=anana
cassis=kasis
mas=ma
lis=lis
tamis=tami
gratis=gʁatis
laps=laps
biceps=bisɛps
mœurs=mœʁ
ours=uʁs
fœhn=føn
asthme=asm
isthme=ism
schéma=ʃema
schizophrène=skizɔfʁɛn
orchidée=ɔʁkide
archéologie=aʁkeɔlɔʒi
chlore=klɔʁ
chrétien=kʁetjɛ̃
christ=kʁist
gaiment=gemɑ̃`,
sons:`s ʃ = sifflante, chuintante
z ʒ = zézaiement, jeu
s z = sourde, sonore
ʃ ʒ = les deux chuintantes
t d = dentales
p b = bilabiales
k g = vélaires
f v = labiodentales
ʁ l = r et l
ʁ = r seul
p t k = occlusives sourdes
y u = u et ou
i y = i et u
e ɛ = é et è
o ɔ = o fermé, o ouvert
ø œ = eu fermé, eu ouvert
ɑ̃ ɔ̃ = an et on
ɛ̃ ɑ̃ = in et an
ɥ w = ui et oi`,
formants:`# Renforts : d'office sur tous les noms et adjectifs. Le dernier terme sert à gloser un mot savant (grande douleur).
archi- = renfort, renfort, extrême
super- = renfort, renfort, superbe
mini- = réduction, renfort, petit
maxi- = agrandissement, renfort, grand
# Intensifs : comme les renforts, mais à la demande seulement (onglet Mots, morphèmes choisis d'un poème).
hyper- = excès, intensif, excessif
hypo- = insuffisance, intensif, insuffisant
ultra- = extrême, intensif, extrême
méga- = énormité, intensif, énorme
# Formants généraux, à la demande : ce catalogue ne les donne d'office à aucun champ.
-omanie = passion, f, o
-omane = passionné, m, o
-ocratie = pouvoir, f, o
-ocrate = partisan du pouvoir, m, o
-ivore = mangeur, m, e
-icide = destruction, m, e
bio- = vie
géo- = terre
éco- = milieu`,
racines:`ailur = le chat
cyn = le chien
hipp = le cheval
ornith = l'oiseau
entom = l'insecte
myrméc = la fourmi
ophi = le serpent
zo = l'animal
dendr = l'arbre
anth = la fleur
myc = le champignon
xyl = le bois
lith = la pierre
gé = la terre
héli = le soleil
sélén = la lune
astr = l'étoile
thalass = la mer
potam = le fleuve
nyct = la nuit
hypn = le sommeil
onir = le rêve
bibli = le livre
gynéc = la femme
andr = l'homme
péd = l'enfant
dém = le peuple
phon = la voix
mél = le chant
clept = le vol
claustr = l'enfermement
acr = la hauteur
nécr = le mort`,
tournures:``},
{id:'fr_QC',nom:'Français du Québec',note:"Mots, locutions et jeux de sons propres au Québec. Ses lignes ne servent qu'à la variante du Québec.",variante:'qc',champs:'',verbe:'être',
lexique:`Q|Québec|I3F2e1P1n1
m harfang:Io,traversier:M,portage:r,draveur:em,habitant:j,rigodon,aréna:J,nordet,fjord=fjɔʁd:M,fleurdelisé,joual:q,sacre:L,parlure:q,cipaille:n,cretons:n
f courtepointe:Nt,boucane:x,bordée:I,guédille:n
a|
m carcajou:Q,chevreuil:F,orignal:FQ,caribou:IQ,siffleux,suisse:F,pitou:H,minou:H,écureux:F,ouaouaron:Qe
f mouffette:KQ
o|
m pic-bois:F
f outarde:Qw
i|
m maringouin:L
e|
f sloche:I,gadoue:IK
F|
m cabanon:d,chalet:IQd
f épinette:Q,cabane à sucre:Qs
n|
m pâté chinois=pate ʃinwa|pɑte ʃinwa:Q,chiard,beigne:s
f poutine:Q,tourtière:Q,bine,binerie:u,cantine:Ecu
s|
m sirop d'érable:FQ,suçon
f tire:IQ,crème glacée:I
c|
m poêle:dx
f chaudière:Ox
d|
f galerie:u,catalogne:Qt,bécosse:K
u|
m dépanneur:Qg,cégep=seʒɛp:EQ,dépotoir:K
f tabagie:g
r|
m char:P,bazou:K,toboggan:IJQ
f motoneige:IQ
t|
f tuque:IQ,gougoune:x,guenille=gənij:K
B|
f débarbouillette
K|
m cossin:O,gugusse
f patente:O,bébelle:J
a magané,débiscaillé,croche,mêlé=mele/mêlée=mele:R
t maganer
h|
m chum=t͡ʃɔm:H,flo,niaiseux
f blonde:H,chicane:CQ,jasette:Qq
a smatte:H,tannant:L,niaiseux,téteux:R,bébête,tata/tata,épais:GY
t achaler:L,niaiser,gosser:L,chicaner:C
i placoter:q,chialer:L
m|
m boss=bɔs
f job=d͡ʒɔb
t patenter:O,bizouner:O,zigonner:O,taponner
i zigonner,bretter:S
g|
m magasinage
f piasse,cenne
t magasiner
z|
m violoneux:Qm,câlleur:m
f turlute:Q,bombarde,podorythmie
q|
m placotage
a chicaneux:C
i sacrer:L
w|
f poudrerie:IQ
x|
a chaudasse:b
I|
m banc de neige=bɑ̃ d nɛʒ:Q
a frette
i pelleter
J|
t pitcher,catcher,garrocher:V
E|
m courriel:V,cellulaire:q
A|
a quétaine:t,flyé=flaje/flyée=flaje:P
H|
a tiguidou/tiguidou,écœurant:G
L|
a pogné:S,gossant
i capoter:V
R|
t checker
S|
a plate:L
i niaiser:P
C|
t pogner
W|
m pourriel,clavardage,égoportrait
f baladodiffusion,infonuagique
t texter
i clavarder`,
locutions:`pantoute
astheure
icitte
en masse
à matin
drette là
tantôt
de même
en titi
pas pire=pa piʁ|pɑ piʁ
en tabarnouche
à soir
tout le temps=tu l tɑ̃
en simonaque
ben raide=bɛ̃ ʁɛd`,
prononciations:`checker=ʃɛk>t͡ʃɛk
pitcher=pitʃ>pit͡ʃ
catcher=katʃ>kat͡ʃ`,
sons:`t t͡s = t et ts
d d͡z = d et dz
t͡s d͡z = tsi et dzu
s t͡s = s et ts
z d͡z = z et dz
i ɪ = i tendu, i relâché
y ʏ = u tendu, u relâché
u ʊ = ou tendu, ou relâché
a ɑ = patte et pâle
ʃ t͡ʃ = ch et tch
ɛ aɛ̯ = mettre et fête
ɔ ɑɔ̯ = botte et bord
œ aœ̯ = neuf et cœur
ɔ oʊ̯ = botte et rose
ɪ iː = vite et cuir
a aː = patte et plage`,
formants:``,
racines:``,
tournures:``},
{id:'med',nom:'Médecine',note:"Soins, anatomie, formants et racines du vocabulaire médical. Ses formants vont d'office aux noms de ses champs et du corps.",variante:'',champs:'p D k',verbe:'avoir',
lexique:`D|soins et santé|k3B2m2L1S1
m médecin,guérisseur:y,rebouteux:y,malade,patient,blessé,convalescent,mal,bobo,virus=viʁys,vaccin,cachet,comprimé,remède,médicament,pansement,sparadrap,bandage,stéthoscope,scalpel,bistouri,brancard,dispensaire,cabinet,régime,furoncle,abcès=apsɛ,torticolis,lumbago,rhumatisme,cataplasme,sérum,antidote,poison:R,venin:a,diagnostic=djagnɔstik,symptôme=sɛ̃ptom,traitement,rétablissement,herboriste:v,apothicaire:y,carabin,brancardier,ambulancier:r,secouriste:C,sauveteur:M
f angine,rougeole,varicelle,coqueluche,colique,nausée,migraine,coupure,écorchure,entorse,foulure,fracture,courbature,maladie,épidémie,contagion,guérison,convalescence,pilule,gélule,compresse,béquille,civière,infirmerie,ordonnance,consultation,opération,radio,analyse,doctoresse,diète,cure,ventouse,attelle,minerve,prothèse,dentition,carie,indigestion:n,allergie,démangeaison,urticaire,jaunisse,anémie,vitamine
a malade,souffrant,grippé,blessé,éclopé,estropié,contagieux,guéri,rétabli,~sain,dispos,convalescent,patraque,barbouillé,nauséeux,douloureux,endolori,courbaturé,~médical,pansé,plâtré,vacciné,allergique,souffreteux,~maladif
t guérir,panser,bander,opérer,ausculter,examiner,vacciner,ranimer,réanimer,prescrire,traiter,contaminer,infecter,empoisonner,affaiblir
i dépérir,récupérer,cicatriser,enfler,gonfler,vomir:K,hoqueter,renifler,flancher
p|médecine et anatomie|D4k3B1m1L1
m anesthésiste,cardiologue,neurologue,radiologue,urologue,pneumologue,dermatologue,pédiatre,psychiatre=psikjatʁ,ostéopathe,urgentiste,cathéter=katetɛʁ,garrot,drain,stimulateur,défibrillateur,respirateur,tensiomètre,otoscope,endoscope,forceps=fɔʁsɛps,anticorps,antigène,antibiotique,anesthésique,analgésique,antiseptique=ɑ̃tisɛptik,anticoagulant,placebo=plasebo,suppositoire,collyre,plasma,globule,neurone,ligament,cartilage,ménisque,tibia,péroné,fémur,humérus=ymeʁys,radius=ʁadjys,cubitus=kybitys,sternum,sacrum,coccyx=kɔksis,thorax,abdomen,œsophage,pharynx=faʁɛ̃ks,larynx=laʁɛ̃ks,pancréas=pɑ̃kʁeas,intestin,côlon,rectum,duodénum,utérus=yteʁys,ovaire,testicule,ganglion,kyste,polype,nodule,ulcère,œdème,hématome,eczéma=ɛgzema,psoriasis=psɔʁjazis,zona,herpès=ɛʁpɛs,tétanos=tetanɔs,choléra=kɔleʁa,typhus=tifys,scorbut=skɔʁbyt,diabète,cancer=kɑ̃sɛʁ,infarctus=ɛ̃faʁktys,anévrisme,caillot,coma,trauma,syndrome,bacille=basil,parasite,staphylocoque,streptocoque,bilan,dépistage,frottis,prélèvement,greffon,myocarde,péricarde,diaphragme,sphincter=sfɛ̃ktɛʁ,capillaire=kapilɛʁ,embryon,fœtus,placenta=plasɛ̃ta,chromosome,gène,génome,cortex,cervelet,bulbe,ventricule,asthme,ictère,botulisme,traumatisme,pontage
f chirurgie,anesthésie,perfusion,transfusion,injection,seringue,sonde,suture,biopsie,autopsie,ponction,dialyse,greffe,amputation,radiographie,échographie=ekɔgʁafi,endoscopie,coloscopie,chimiothérapie,pénicilline=penisilin,morphine,cortisone,insuline,aspirine,pipette,artère,aorte,carotide,clavicule,omoplate,rétine,cornée,trachée,plèvre,vésicule,thyroïde,amygdale,glande,hormone,enzyme,cellule,bactérie,tumeur,métastase,lésion,ecchymose,cloque,gangrène,septicémie=sɛptisemi,pneumonie,bronchite,sinusite,otite,laryngite,gastrite,hépatite,cystite,arthrite,arthrose,sciatique,tendinite,méningite,appendicite=apɛ̃disit,conjonctivite,cataracte,myopie,scoliose,sclérose,thrombose,phlébite,embolie,leucémie,hémorragie,hémophilie,épilepsie,paralysie,amnésie,névralgie,névrose,psychose=psikoz,démence,variole,lèpre,gale,malaria,tuberculose,cirrhose,luxation,élongation,commotion,syncope,apnée,tachycardie=takikaʁdi,arythmie,hypertension,tension,prostate,bronche,membrane,muqueuse,synapse,hernie,fistule,dose,posologie,infection,inflammation,contusion,ablation,rééducation,rémission,rechute,quarantaine,salmonelle,scarlatine,rubéole,diphtérie,polio,insuffisance,occlusion,intoxication
a chirurgical,cardiaque,pulmonaire,rénal,hépatique,gastrique,intestinal,musculaire,cérébral,crânien,dentaire,cutané,veineux,artériel,sanguin,lymphatique,bénin,infectieux,viral,bactérien,stérile,septique=sɛptik,anémique,diabétique,cancéreux,comateux,paralysé,amputé,perfusé,anesthésié,inflammatoire,respiratoire,urinaire,génétique,congénital,toxique,vertébral,lombaire,cervical,thoracique,abdominal,buccal,nasal,oculaire,auditif,vasculaire,hormonal,immunitaire,vénéneux,purulent,tuméfié,enflé,enkysté,sclérosé,nécrosé,infecté,discal,néphrétique,coronarien,typhoïde,épinier,biliaire,plantaire,facial,esthétique,local,opératoire,artificiel,alimentaire
t anesthésier,amputer,suturer,perfuser,transfuser,injecter,inoculer,stériliser,dépister,drainer,inciser,immuniser,hospitaliser,intuber,ponctionner,biopsier,irradier
i suppurer,délirer,convulser,agoniser,métastaser,rechuter`,
locutions:``,
prononciations:``,
sons:``,
formants:`-ite = inflammation, f, e
-ose = affection, f, o
-ectomie = ablation, f, e
-oplastie = réparation, f, o
-otomie = incision, f, o
-algie = douleur, f, o
-opathie = maladie, f, o
-ome = tumeur, m, o
-ologie = science, f, o
-ologue = spécialiste, m, o
-oscopie = examen, f, o
-oscope = instrument d'examen, m, o
-othérapie = soin, f, o
-ophobie = peur, f, o
-ophobe = ennemi, m, o
-ophilie = amour, f, o
-ophile = ami, m, o
cardio- = cœur
neuro- = nerf
gastro- = estomac
dermo- = peau
hémo- = sang
ostéo- = os`,
racines:`céphal = la tête
encéphal = le cerveau
cardi = le cœur
gastr = l'estomac
hépat = le foie
néphr = le rein
dermat = la peau
osté = l'os
arthr = l'articulation
rhin = le nez
ot = l'oreille
ophtalm = l'œil
odont = la dent
stomat = la bouche
gloss = la langue
pneum = le poumon
hémat = le sang
my = le muscle
névr = le nerf
pod = le pied
dactyl = le doigt
gon = le genou
phléb = la veine
laryng = la gorge
entér = l'intestin
cyst = la vessie
crâni = le crâne
thorac = la poitrine
myél = la moelle
spondyl = la vertèbre
adén = la glande
lip = la graisse
tox = le poison`,
tournures:`f sclérose en plaques
m infarctus du myocarde
m arrêt cardiaque
f crise cardiaque
f rupture d'anévrisme
m accident vasculaire cérébral
f tension artérielle
f hypertension artérielle
f insuffisance rénale
f insuffisance cardiaque
f embolie pulmonaire
f fracture du fémur
f fracture du crâne
f entorse de la cheville
f luxation de l'épaule
f hernie discale
m tour de rein
f tendinite du coude
m syndrome du canal carpien
f rage de dents
f carie dentaire
m abcès dentaire
f angine de poitrine
f crise de foie
f crise d'épilepsie
m coup de chaleur
m coup de soleil
m coup de froid
m rhume des foins
m rhume de cerveau
f grippe intestinale
f intoxication alimentaire
f occlusion intestinale
m calcul rénal
f colique néphrétique
f infection urinaire
f cirrhose du foie
m ulcère à l'estomac
m cancer du poumon
f tumeur au cerveau
f commotion cérébrale
m traumatisme crânien
f paralysie faciale
f fièvre jaune
f fièvre typhoïde
f maladie du sommeil
f piqûre de moustique
f morsure de vipère
m point de suture
m point de côté
f prise de sang
m groupe sanguin
m globule rouge
m globule blanc
f moelle épinière
f moelle osseuse
f colonne vertébrale
f cage thoracique
f boîte crânienne
m nerf sciatique
m nerf optique
f glande thyroïde
f vésicule biliaire
f corde vocale
f rotule du genou
f voûte plantaire
m œil au beurre noir
f jambe de bois
f perte de connaissance
m mal de tête
m mal de dos
m mal de gorge
m mal de ventre
m lavage d'estomac
m massage cardiaque
f salle d'attente
f salle d'opération
m bloc opératoire
f table d'opération
m lit d'hôpital
f trousse de secours
f boîte à pharmacie
f feuille de soins
m carnet de santé
m certificat médical
f visite médicale
m arrêt de travail
f ordonnance du médecin
f piqûre de rappel
m rappel de vaccin
f chair de poule
f greffe du cœur
m pontage coronarien
f anesthésie locale
f anesthésie générale
f chirurgie esthétique
f poussée de fièvre
f poussée dentaire
f dent de sagesse
f dent de lait
f allergie au pollen
f crise d'urticaire
m bouton de fièvre
f verrue plantaire
m ongle incarné
f cheville foulée
m bras cassé
f jambe cassée
f minerve cervicale
f prothèse de hanche
m stimulateur cardiaque
m respirateur artificiel
f poche de glace
f pastille pour la gorge
m cachet d'aspirine
f pince à épiler
m thermomètre médical
f tisane de tilleul
m claquage musculaire
f déchirure musculaire
m souffle au cœur
f tache de naissance
m rhumatisme articulaire
f crampe d'estomac
f fracture du tibia
f rupture du ménisque
f infection du larynx
m kyste de l'ovaire`},
{id:'meca',nom:'Mécanique',note:"Mécanique, électricité, mesure. Ses formants vont d'office aux noms de son champ et des outils.",variante:'',champs:'X O',verbe:'être',
lexique:`X|mécanique et électricité|O4m2Y2r2x1
m gaz=gaz|gɑz,carburateur,alternateur,démarreur,embrayage,pignon,roulement,vilebrequin,châssis,vérin,compresseur,rotor,stator,aimant,circuit,fusible,disjoncteur,interrupteur,transistor=tʁɑ̃zistɔʁ,condensateur,transformateur,générateur,onduleur,cordon,connecteur,capteur,thermostat,voltage,ampère,volt=vɔlt,watt,ohm,radar,sonar,propulseur,gyroscope,manomètre,oscilloscope,multimètre,pylône,alliage,laminoir,carter=kaʁtɛʁ,culbuteur,injecteur,différentiel,amortisseur,cardan,axe,moyeu,coussinet,filetage,taraud,foret,mandrin,prototype,brevet,module,composant,silicium,électron,proton,neutron,photon,voltmètre,ampèremètre,variateur,régulateur,détecteur,émetteur,récepteur,amplificateur,siphon,raccord,manchon,compteur,voyant,bornier,échappement,atterrissage,allumage
f tuyère,durite,culasse,transmission,suspension,carrosserie,dynamo,résistance,diode,électrode,fréquence,fraiseuse,meuleuse,foreuse,centrale,éolienne,tuyauterie,plomberie,électricité,vidange,avarie,surchauffe,surtension,cosse,gaine,phase,alimentation,capacité,inductance,impédance,molette,jauge,came,soufflerie,cuve,presse,nacelle,distribution,percussion,réaction
a électronique,hydraulique,pneumatique,magnétique,thermique,technique,industriel,étanche,calibré,isolé,branché,boulonné,câblé,usiné,lubrifié,rotatif,coaxial,analogique,nucléaire,articulé,galvanisé,inoxydable,isolant,portatif,défectueux,fonctionnel,cruciforme,électrogène,parabolique,optique,spatial,circulaire,alternatif,continu,détaché
t débrancher,câbler,riveter,usiner,fraiser,aléser,calibrer,lubrifier,purger,vidanger,déboulonner,dépanner,embrayer,débrayer,alimenter,recharger,tarauder
i surchauffer,disjoncter`,
locutions:``,
prononciations:``,
sons:``,
formants:`-omètre = mesure, m, o
-ométrie = science de la mesure, f, o
électro- = électricité
hydro- = eau
thermo- = chaleur
turbo- = turbine
aéro- = air
moto- = moteur
pyro- = feu
cryo- = froid`,
racines:`hydr = l'eau
therm = la chaleur
aér = l'air
pyr = le feu
cry = le froid
cin = le mouvement
dynam = la force
bar = la pression
gyr = la rotation
aném = le vent
hygr = l'humidité
sism = la secousse
magnét = l'aimant
sidér = le fer
mécan = la machine`,
tournures:`m joint de culasse
f turbine à gaz
m bec de gaz
m gaz d'échappement
m masque à gaz
m arbre à cames
f courroie de distribution
f boîte de vitesses
m pot d'échappement
m tuyau d'échappement
m frein à main
m frein à disque
m levier de vitesse
f pédale d'embrayage
f pompe à essence
f pompe à chaleur
f pompe à vélo
f chambre à air
f roue de secours
f clé à molette
f clé à pipe
f clé anglaise
m tournevis cruciforme
f scie sauteuse
f scie circulaire
f perceuse à percussion
f meuleuse d'angle
m fer à souder
m poste à souder
m marteau piqueur
m pied de biche
m pied à coulisse
m niveau à bulle
m fil à plomb
m mètre ruban
m étau d'établi
f pince à dénuder
f pince coupante
f boîte à outils
f caisse à outils
f vis sans fin
f vis à bois
m écrou papillon
m boulon de roue
m roulement à billes
m ressort à lames
m moteur à explosion
m moteur à réaction
m moteur électrique
f machine à vapeur
f machine à coudre
f machine à laver
f centrale nucléaire
f centrale électrique
m réacteur nucléaire
m panneau solaire
f ligne à haute tension
m câble électrique
m fil électrique
f prise de terre
f prise de courant
m court-circuit
f panne de courant
f panne sèche
f boîte à fusibles
m tableau électrique
m disjoncteur différentiel
m compteur électrique
m groupe électrogène
f batterie de secours
f pile électrique
f lampe à souder
f lampe de poche
f clé de contact
m poste de radio
f chaîne de montage
m tapis roulant
m pont roulant
m chariot élévateur
m bras articulé
f onde de choc
m champ magnétique
m courant alternatif
m courant continu
f haute tension
m train d'atterrissage
f boîte noire
f hélice de bateau
f fusée à étages
f navette spatiale
m bouclier thermique
f soudure à l'arc
m fer à repasser
m tube à essai
f pompe hydraulique
m vérin hydraulique
f presse hydraulique
m marteau pneumatique
m filtre à huile
m filtre à air
f vidange d'huile
f bougie d'allumage
m liquide de frein
f plaquette de frein
f ceinture de sécurité
f roue dentée
m cran d'arrêt
f goupille de sécurité
f soupape de sûreté
m robinet d'arrêt
m tuyau d'arrosage
m plan de travail
m banc d'essai
m cahier des charges
m mode d'emploi
f notice de montage
m bureau d'études
m brevet d'invention
f pièce de rechange
f pièce détachée
f clé à cliquet
f clé plate
m câble de frein
f chaîne de vélo
f boîte de dérivation
m pignon de chaîne
m carter d'huile`},
{id:'techno',nom:'Techno',note:"Informatique, réseaux, appareils. Ses formants vont d'office aux noms de son champ.",variante:'',champs:'W',verbe:'être',
lexique:`W|informatique et réseaux|X4E2m2J1A1
m réseau,routeur,processeur,ordinateur,clavier,logiciel,algorithme,pixel,octet,fichier,bogue,modem=mɔdɛm,curseur,affichage,navigateur,courriel,script=skʁipt,lien,site,forum,dossier,répertoire,onglet,signet,pointeur,drone=dʁon,flux,débit,protocole,cache,registre,terminal,microphone,tableur,internaute,identifiant,avatar,pseudonyme,tutoriel,didacticiel,progiciel,compilateur,antivirus=ɑ̃tiviʁys,hameçonnage,chiffrement,codage,cryptage,paramètre,téléchargement,mégaoctet,gigaoctet,mégapixel,moniteur,scanneur,portable,clic,correctif,hébergeur,décodeur,encodeur,chargeur,adaptateur,commutateur,émulateur,simulateur,calculateur,microprocesseur,texto,blogue,wiki,émoji,téléphone,écran,serveur,disque,programme,code,robot,virus,pirate,satellite,menu,bouton,raccourci,profil,lecteur,graveur,écouteur,greffon
f imprimante,informatique,robotique,donnée,interface,application,sauvegarde,tablette,messagerie,connexion,session,version,requête,fonction,balise,archive,icône,cybersécurité,cryptographie,télémétrie,bureautique,domotique,programmation,compilation,simulation,numérisation,compression,résolution,configuration,installation,extension,notification,synchronisation,authentification,plateforme,matrice,grappe,syntaxe,cartouche,émoticône,vidéo,corbeille,webcam=wɛbkam,mémoire,puce,carte,console,manette,page,pile,commande,antenne,fibre,faille,passerelle,toile,capture,boucle,trame
a binaire,robotisé,informatisé,programmable,compatible,tactile,~virtuel,connecté,sécurisé,crypté,chiffré,compressé,piraté,automatisé,interactif,synchrone,modulaire,récursif,itératif,algorithmique,cybernétique,paramétrable,configurable,exécutable,téléchargeable,incompatible,obsolète,bogué,saturé,redondant,fiable,évolutif,numérique,mobile,artificiel
t programmer,coder,compiler,formater,numériser,télécharger,connecter,configurer,paramétrer,synchroniser,crypter,chiffrer,décrypter,compresser,décompresser,sauvegarder,archiver,pirater,scanner,encoder,décoder,déboguer,redémarrer,réinitialiser,téléverser,indexer,émuler,automatiser,informatiser,robotiser,virtualiser
i boguer,cliquer`,
locutions:``,
prononciations:``,
sons:``,
formants:`-ographe = tracé, m, o
-ographie = description, f, o
-ophone = appareil sonore, m, o
-othèque = collection, f, o
micro- = petitesse
macro- = grandeur
nano- = infime
télé- = distance
cyber- = réseau
robo- = robot
radio- = onde
photo- = lumière`,
racines:`phot = la lumière
crypt = le secret
icon = l'image
disc = le disque
cart = la carte
vidé = la vidéo
lud = le jeu
typ = le caractère
stér = le relief
log = le discours`,
tournures:`m circuit imprimé
f carte mère
f carte graphique
m disque dur
f mémoire vive
f souris sans fil
m clavier sans fil
m écran tactile
f fibre optique
f bande passante
m mot de passe
f base de données
m code source
m système d'exploitation
m logiciel libre
f mise à jour
f mise en veille
f mise à niveau
m bogue d'affichage
m réseau sans fil
f antenne parabolique
f imprimante à jet d'encre
f tête de lecture
m nom de domaine
f adresse de courriel
f pièce jointe
f boîte de réception
m courrier indésirable
m moteur de recherche
f page d'accueil
f barre de recherche
f barre des tâches
m menu déroulant
f case à cocher
m bouton de commande
f fenêtre de dialogue
m fond d'écran
m économiseur d'écran
f capture d'écran
m raccourci clavier
f touche de fonction
m pavé numérique
f clé de chiffrement
f clé de sécurité
m jeton d'accès
m compte d'utilisateur
m nom d'utilisateur
m droit d'accès
m point d'accès
f borne sans fil
f carte réseau
f carte son
f carte mémoire
m disque de sauvegarde
f copie de sauvegarde
m fichier de configuration
m fichier temporaire
m dossier partagé
f ligne de commande
f invite de commande
m langage de programmation
m langage machine
m code machine
m code à barres
m lecteur de code
m lecteur de disque
m graveur de disque
f tête d'impression
f cartouche d'encre
f file d'attente
f pile d'appels
f boucle sans fin
f variable globale
f base de registre
f table de routage
f feuille de calcul
f feuille de style
m traitement de texte
m tableau de bord
f salle des serveurs
f ferme de serveurs
m centre de données
m entrepôt de données
m flux de données
m débit de données
f perte de données
f fuite de données
m vol de données
m paquet de données
f banque d'images
f réalité virtuelle
f réalité augmentée
f intelligence artificielle
m apprentissage machine
m réseau de neurones
m bras robotisé
f maison connectée
f montre connectée
m objet connecté
m téléphone portable
m ordinateur portable
m ordinateur de bureau
f console de jeu
f manette de jeu
m jeu vidéo
m casque d'écoute
f antenne relais
m satellite de communication
m signal sans fil
f onde radio
m câble réseau
f prise réseau
m port série
f puce électronique
m processeur graphique
f unité centrale
f mémoire cache
f mémoire tampon
f zone tampon
m virus informatique
m logiciel espion
m logiciel malveillant
f panne de réseau
m temps de réponse
m temps de chargement
m taux de transfert
f vitesse de connexion
f mise en ligne
f mise en page
f mise en réseau
f mise en cache
f mise en mémoire
f saisie de données
f signature numérique
f empreinte numérique
f identité numérique
f tablette tactile
f dalle tactile
m stylet tactile`},
{id:'ornitho',nom:'Ornithologie',note:"Espèces d'Europe, du Québec et d'ailleurs, cris, plumage, vie des oiseaux et pratique de l'observation ; familles et ordres en racines savantes. Ses formants vont d'office aux noms de son champ et des oiseaux.",variante:'',champs:'o f',verbe:'être',
lexique:`# Espèces et cris : ils rejoignent le champ des oiseaux du socle.
o|
m albatros=albatʁos:M,pétrel:M,puffin:M,fulmar:M,océanite:M,cormoran:M,macareux:M,guillemot=gijmo:M,mergule:M,labbe:M,gorfou:I,grèbe:e,plongeon:e,huard:eQ,butor:e,bihoreau:e,crabier:e,ibis=ibis:e,tantale,marabout,jabiru,tadorne:e,colvert:e,souchet:e,pilet:e,garrot:e,harle:e,eider=edɛʁ:MI,fuligule:e,morillon:e,milouin:e,milan,gypaète,balbuzard:e,circaète,pygargue:M,autour,hobereau,gerfaut:I,émerillon,élanion,condor:Z,urubu,caracara,harfang:IQ,faisan=fəzɑ̃:F,tétras:F,lagopède:I,francolin,hocco,courlis=kuʁli:e,vanneau:j,pluvier:e,gravelot:M,bécasseau:M,tournepierre:M,huîtrier:M,combattant,phalarope:M,râle:e,biset:u,pigeonneau,tourtereau:H
m ara,cacatoès=kakatɔɛs,lori,loriquet,kakapo,touraco,coliou,engoulevent:N,guêpier,rollier,torcol:F,pic:F,calao,quetzal=kɛtzal,trogon,loriot:F,mainate:q,freux:j,choucas:u,crave:Z,chocard:Z,grimpereau:F,tichodrome=tikɔdʁom:Z,troglodyte:F,cincle:e,pouillot:F,traquet,tarier,monticole:Z,mauvis,accenteur,pipit=pipit,cochevis,jaseur:q,friquet,verdier,tarin,sizerin:I,bouvreuil,bruant,ortolan:n,proyer,venturon:Z,durbec:IQ,roselin,émeu,nandou,casoar,kiwi,tinamou,phaéton:M,anhinga:e,jacana:e,kagou,agami,hoazin=oazɛ̃,ménure,paradisier,tisserin,bengali=bɛ̃gali,padda,souimanga,méliphage,tangara
m oriole:Q,carouge:Q,quiscale=kɥiskal:Q,goglu:Q,viréo:Q,pioui=piwi:Q,junco=ʒɔ̃ko:Q,mésangeai:QF,moqueur:Q,plectrophane:I,tohi:Q,passerin:Q,coulicou:Q,moucherolle:Q,perdreau,cailleteau=kajto,faisandeau=fəzɑ̃do,dindonneau:j,pintadeau:j,aiglon,fauconneau,oison:j,corbillat,merleau,hirondeau,jars:j,piaf:u,pierrot:u,volatile,rapace:C,passereau,échassier:e,palmipède:e,limicole:e,gallinacé:j,charognard,hivernant:I,nicheur,migrateur:r
f sterne:M,sarcelle:e,bernache:e,macreuse:M,harelde:MI,nette:e,ouette,crécerelle,hulotte:N,effraie:N,chevêche:N,chevêchette:N,nyctale:NQ,orfraie:N,bondrée,gélinotte:F,bartavelle:Z,outarde,canepetière,grue:e,foulque:e,marouette:e,gallinule:e,échasse:e,avocette:M,barge:M,maubèche:M,guifette:e,bécassine:e,perruche,conure,corneille:N,sittelle:F,rousserolle:e,locustelle,bouscarle:e,cisticole,litorne,draine,niverolle:IZ,panure:e,rémiz=ʁemiz:e,frégate:M,spatule:e,ombrette,paruline:Q,sturnelle:Q,aigrette:e,lavandière:e,farlouse,calandre,palombe:F,oiselle,paonne=pan,faisane=fəzan,merlette,pigeonne,serine,volaille:j,avifaune
t cajoler:q,jargonner:q,brailler:q
i cacaber:q,carcailler:q,courcailler:q,margoter:q,grisoller:q,turluter:q,tirelirer:q,crouler:q,cancaner:q,nasiller:q,chuinter:q,hululer:qN,ululer:qN,craqueter:q,claqueter:q,glottorer:q,caracouler:q,croasser:q,crailler:q,grailler:q,coucouler:q,trompeter:qz,drenser:q,glouglouter:q,pisoter:q,criailler:q,zinzinuler:q,frigotter:q,glapir:q,babiller:q,cacarder:q,flûter:qz,titiner:q,chucheter:q,jaser:q,jacasser:q,ramager:q,gringotter:q,quiritter:q,triller:qz,piauler:q,glatir:q,butir:q,pupuler:q,trisser:q,boubouler:qN,coqueriquer:q,crételer:q
# Le champ de l'ornithologie : le corps de l'oiseau, sa vie, ceux qui l'observent.
f|ornithologie|o5q2F2w2e1E1
m ornithologue,oiseleur,fauconnier,autoursier,aviculteur,colombophile,bagueur,observateur,naturaliste,affût,nichoir,abreuvoir,reposoir,dortoir,observatoire,baguage,recensement,comptage,inventaire,atlas,carnet:E,croquis:A,trépied,télescope,appeau,leurre:R,chaperon,bréchet,jabot,gésier,croupion,tarse,ergot,éperon,calamus=kalamys,rachis=ʁaʃis,vexille=vɛksil,camail=kamaj,plastron,capuchon,sourcil,culmen=kylmɛn,barbillon,lore,sternum,cloaque,œuf,embryon,juvénile,immature
m chant:z,gazouillis:q,ramage:q,pépiement:q,roucoulement:q,sifflement:q,trille:z,essor:V,piqué:V,battement,atterrissage,nourrissage,lissage,accouplement,cantonnement,territoire,hivernage:I,estivage,passage:r,couloir,erratisme,grégarisme,dimorphisme,mimétisme,plumet
f ornithologie,aviculture,fauconnerie,volerie,colombophilie,oisellerie,observation,identification,migration:r,nidification,couvaison,incubation,éclosion,ponte,mue,parade:P,pariade,becquée:n,envolée:V,volée:V,halte:r,escale:r,colonie,héronnière,aire,cavité,loge,mangeoire,jumelle,lunette,bague,penne,rémige,rectrice,tectrice,scapulaire,barbe,barbule,hampe,caroncule,crête,serre:C,griffe,patte,palmure,mandibule,narine,cire,nuque,calotte,moustache,bavette,gorge,poitrine,queue,envergure,silhouette,livrée,coquille,pelote,fiente:K,proie:C,espèce,sous-espèce=suzɛspɛs,population,syrinx=siʁɛ̃ks
a nicheur,sédentaire,erratique,grégaire,diurne,nocturne:N,crépusculaire:N,granivore,insectivore,piscivore,frugivore,nectarivore,charognard,plongeur:e,percheur,coureur:V,grimpeur,palmé,crochu,effilé,fourchu,tacheté,moucheté,strié,barré,rayé,bigarré,bariolé,chamarré,irisé:l,cendré,mordoré:l,ébouriffé,hérissé,duveteux,emplumé,aigretté,masqué,casqué,couronné,nidicole,nidifuge,pélagique:M,côtier:M,forestier:F,palustre:e,rupestre:Z,arboricole:F,cavernicole,ovipare,mélodieux:z,strident:q,flûté:z,grinçant:q,nasillard:q,babillard:q,jacasseur:q,farouche,craintif:L,endémique,menacé,protégé,bagué,ornithologique,aviaire,avicole,aquatique:e,terrestre,aérien:w
t baguer,becqueter,déplumer,lisser:B,dénicher:R,appâter,empailler,naturaliser,recenser,observer,guetter,pister,épier,identifier,répertorier,gaver:n,apprivoiser:H,relâcher,effaroucher:L,encager,leurrer:R,imiter,chaperonner,affaiter,régurgiter,survoler:w
i nidifier,migrer:r,hiverner:I,estiver,muer,parader:P,plonger:e,barboter:e,patauger:e,jucher,papillonner,tournoyer:V,virevolter:V,sautiller,trottiner,glaner`,
locutions:`à tire-d'aile
à vol d'oiseau
d'un coup d'aile
à plein gosier
du bout du bec
dès l'aube
au crépuscule
en plein vol
en piqué
en vol plané
en rase-mottes
en formation serrée
par volées
de nid en nid
comme un pinson
à gorge déployée
à la becquée
à perte de vue
au ras de l'eau
au fil du vent
contre le vent
au petit matin`,
prononciations:`cul=ky
aulne=on
aulnes=on
flancs=flɑ̃
jonc=ʒɔ̃
joncs=ʒɔ̃
fitis=fitis`,
sons:`k ʁ = corbeau et corneille : croa, craille
k u = coucou
ʁ u k = roucoulement du pigeon
g l u = glouglou du dindon
t ʁ i = trilles et trissements
p i = pépiement, piaillement
z i n = zinzinulement de la mésange
y l = hululement de la chouette
b u = bouboulement du hibou
k a = caquet de la poule, cancan du canard
k w ɛ̃ = coin-coin
k ɔ t = cot cot codet
ʒ a k = jacassement de la pie
s i f l = sifflement du merle
g ʁ i = grisollement de l'alouette
t y ʁ l = turlutement de l'alouette
p y = pupulement de la huppe
k ɥ i = cuicui
p j u = piou-piou du poussin
t i = titinement de la mésange`,
formants:`# Classement : familles en -idé, ordres en -iforme (corvidé, passériforme).
-idé = famille, m, e
-iforme = forme, m, e
-omorphe = apparence, m, o
# Science, goût, élevage. Ceux que d'autres catalogues ont déjà sont repris pour aller d'office aux oiseaux.
-ologie = science, f, o
-ologue = spécialiste, m, o
-ophile = ami, m, o
-ophilie = amour, f, o
-omancie = divination, f, o
-iculture = élevage, f, e
-iculteur = éleveur, m, e
-ivore = mangeur, m, e
# Mœurs : nidicole, nidifuge.
-icole = habitant, m, e
-ifuge = fuyard, m, e
# Corps : la tête, l'aile, le bec, le pied (ornithorynque, récurvirostre).
-océphale = tête, m, o
-optère = aile, m, o
-orynque = bec, m, o
-irostre = bec, m, e
-opode = pied, m, o
# Couleurs du plumage, en tête de mot.
leuco- = blanc
mélano- = noir
érythro- = rouge
cyano- = bleu
xantho- = jaune`,
racines:`ornith = l'oiseau
av = l'oiseau
ptér = l'aile
ptil = la plume
rostr = le bec
rhamph = le bec
ov = l'œuf
nid = le nid
loph = la huppe
pyg = le croupion
# Familles et ordres : la racine du nom savant, le sens en nom courant.
corv = le corbeau
garrul = le geai
anat = le canard
ansér = l'oie
cygn = le cygne
merg = le harle
strig = la chouette
bubon = le hibou
tyton = l'effraie
aquil = l'aigle
falcon = le faucon
accipitr = l'épervier
vultur = le vautour
milv = le milan
butéon = la buse
circ = le busard
pandion = le balbuzard
colomb = le pigeon
turtur = la tourterelle
psittac = le perroquet
cucul = le coucou
pic = le pic
alaud = l'alouette
hirundin = l'hirondelle
turd = la grive
mérul = le merle
luscini = le rossignol
sylvi = la fauvette
par = la mésange
sitt = la sittelle
certhi = le grimpereau
régul = le roitelet
troglodyt = le troglodyte
sturn = l'étourneau
oriol = le loriot
passér = le moineau
carduél = le chardonneret
pyrrhul = le bouvreuil
embériz = le bruant
lani = la pie-grièche
apod = le martinet
caprimulg = l'engoulevent
upup = la huppe
mérop = le guêpier
alcédin = le martin-pêcheur
gall = le coq
phasian = le faisan
perdic = la perdrix
coturnic = la caille
numid = la pintade
méléagr = le dindon
pavon = le paon
struthion = l'autruche
casuar = le casoar
aptéryg = le kiwi
sphénisc = le manchot
diomédé = l'albatros
procellar = le pétrel
phalacrocorac = le cormoran
pélécan = le pélican
frégat = la frégate
ciconi = la cigogne
ardé = le héron
botaur = le butor
phénicoptér = le flamant
podicipéd = le grèbe
gavi = le plongeon
lar = le goéland
stern = la sterne
alc = le pingouin
fratercul = le macareux
scolopac = la bécasse
vanell = le vanneau
numéni = le courlis
calidr = le bécasseau
récurvirostr = l'avocette
gru = la grue
rall = le râle
fulic = la foulque
otid = l'outarde
ramphast = le toucan
bucérot = le calao`,
tournures:`m rouge-gorge familier
m rouge-queue noir
m rouge-queue à front blanc
m martin-pêcheur
m pic épeiche
m pic vert
m pic noir
m pic mar
m pic épeichette
m pic flamboyant
m pic mineur
m pic chevelu
m grand pic
m grand corbeau
m grand cormoran
m grand tétras
m grand héron
m grand harle
m grand chevalier
m grand-duc
m petit-duc
m petit garrot
m petit pingouin
m petit fuligule
m petit chevalier
m hibou moyen-duc
m hibou des marais
m faucon pèlerin
m faucon crécerelle
m faucon hobereau
m faucon émerillon
m aigle royal
m aigle botté
m pygargue à queue blanche
m pygargue à tête blanche
m balbuzard pêcheur
m milan royal
m milan noir
m busard cendré
m busard des roseaux
m vautour fauve
m vautour moine
m gypaète barbu
m urubu à tête rouge
m héron cendré
m héron pourpré
m héron garde-bœufs
m butor étoilé
m bihoreau gris
m cygne tuberculé
m cygne chanteur
m canard colvert
m canard souchet
m canard pilet
m canard siffleur
m canard chipeau
m canard branchu
m fuligule morillon
m fuligule milouin
m garrot à œil d'or
m harle huppé
m harle bièvre
m eider à duvet
m plongeon huard
m plongeon catmarin
m grèbe huppé
m grèbe castagneux
m macareux moine
m pingouin torda
m goéland argenté
m goéland marin
m goéland brun
m goéland à bec cerclé
m huîtrier pie
m pluvier doré
m pluvier argenté
m pluvier kildir
m vanneau huppé
m bécasseau variable
m bécasseau sanderling
m chevalier gambette
m chevalier guignette
m chevalier cul-blanc
m courlis cendré
m courlis corlieu
m combattant varié
m tournepierre à collier
m râle d'eau
m râle des genêts
m pigeon ramier
m pigeon biset
m pigeon voyageur
m coucou gris
m martinet noir
m martinet à ventre blanc
m torcol fourmilier
m geai des chênes
m geai bleu
m choucas des tours
m corbeau freux
m casse-noix moucheté
m étourneau sansonnet
m moineau domestique
m moineau friquet
m pinson des arbres
m pinson du nord
m chardonneret élégant
m chardonneret jaune
m tarin des aulnes
m sizerin flammé
m bouvreuil pivoine
m gros-bec casse-noyaux
m bec-croisé des sapins
m bruant jaune
m bruant zizi
m bruant proyer
m bruant des roseaux
m bruant des neiges
m bruant à gorge blanche
m bruant chanteur
m roitelet huppé
m roitelet triple-bandeau
m roitelet à couronne rubis
m troglodyte mignon
m accenteur mouchet
m pipit farlouse
m pipit des arbres
m traquet motteux
m tarier pâtre
m tarier des prés
m merle noir
m merle à plastron
m rossignol philomèle
m gobe-mouche gris
m gobe-mouche noir
m pouillot véloce
m pouillot fitis
m pouillot siffleur
m grimpereau des jardins
m grimpereau des bois
m tichodrome échelette
m cincle plongeur
m jaseur boréal
m harfang des neiges
m lagopède des saules
m lagopède alpin
m tétras lyre
m dindon sauvage
m colibri à gorge rubis
m cardinal rouge
m cardinal à poitrine rose
m carouge à épaulettes
m quiscale bronzé
m vacher à tête brune
m goglu des prés
m tangara écarlate
m junco ardoisé
m tohi à flancs roux
m moqueur chat
m moqueur roux
m moqueur polyglotte
m viréo aux yeux rouges
m tyran tritri
m moucherolle phébi
m manchot empereur
m manchot royal
m gorfou sauteur
m albatros hurleur
m flamant rose
m ibis sacré
m ibis chauve
m ara bleu
m cacatoès à huppe jaune
m perroquet gris
m toucan toco
m calao bicorne
m oiseau-lyre
m oiseau-mouche
m oiseau de paradis
m oiseau de proie
m oiseau de nuit
m oiseau de mer
m oiseau chanteur
m oiseau migrateur
m chant du coq
m nid de pie
m nid d'hirondelle
m œuf de caille
m coup d'aile
m coup de bec
m battement d'ailes
m vol plané
m vol stationnaire
m vol en piqué
m vol nuptial
m couloir de migration
m chant territorial
m cri d'alarme
m cri de contact
m bec crochu
m bec en spatule
m plumage nuptial
m poste de chant
f mésange charbonnière
f mésange bleue
f mésange à longue queue
f mésange huppée
f mésange noire
f mésange nonnette
f mésange boréale
f mésange à tête noire
f mésange à tête brune
f mésange bicolore
f chouette hulotte
f chouette effraie
f chouette chevêche
f chouette rayée
f chouette lapone
f chouette épervière
f petite nyctale
f pie bavarde
f pie-grièche écorcheur
f pie-grièche grise
f corneille noire
f corneille mantelée
f hirondelle rustique
f hirondelle de fenêtre
f hirondelle de rivage
f hirondelle bicolore
f hirondelle à front blanc
f hirondelle noire
f bergeronnette grise
f bergeronnette des ruisseaux
f bergeronnette printanière
f alouette des champs
f alouette lulu
f alouette hausse-col
f fauvette à tête noire
f fauvette des jardins
f fauvette grisette
f fauvette babillarde
f fauvette pitchou
f grive musicienne
f grive draine
f grive mauvis
f grive litorne
f grive solitaire
f grive à dos olive
f sittelle torchepot
f sittelle à poitrine rousse
f sittelle à poitrine blanche
f linotte mélodieuse
f tourterelle des bois
f tourterelle turque
f tourterelle triste
f perdrix grise
f perdrix rouge
f perdrix bartavelle
f caille des blés
f gélinotte huppée
f gélinotte des bois
f bécasse des bois
f bécassine des marais
f bécassine sourde
f barge à queue noire
f barge rousse
f avocette élégante
f échasse blanche
f cigogne blanche
f cigogne noire
f grue cendrée
f spatule blanche
f aigrette garzette
f grande aigrette
f oie cendrée
f oie des neiges
f oie des moissons
f oie rieuse
f bernache cravant
f bernache nonnette
f sarcelle d'hiver
f sarcelle d'été
f sarcelle à ailes bleues
f macreuse noire
f macreuse brune
f macreuse à front blanc
f nette rousse
f foulque macroule
f gallinule poule-d'eau
f poule d'eau
f mouette rieuse
f mouette tridactyle
f mouette pygmée
f sterne pierregarin
f sterne arctique
f sterne caugek
f guifette noire
f buse variable
f buse pattue
f buse à queue rousse
f bondrée apivore
f paruline jaune
f paruline à croupion jaune
f paruline à gorge noire
f paruline flamboyante
f paruline masquée
f paruline couronnée
f paruline à tête cendrée
f paruline rayée
f paruline tigrée
f paruline bleue
f paruline des pins
f paruline noir et blanc
f sturnelle des prés
f perruche ondulée
f perruche à collier
f frégate superbe
f outarde canepetière
f outarde barbue
f huppe fasciée
f rémiz penduline
f panure à moustaches
f niverolle alpine
f harelde kakawi
f harelde boréale
f locustelle tachetée
f rousserolle effarvatte
f rousserolle turdoïde
f lusciniole à moustaches
f cisticole des joncs
f plume de paon
f plume d'oie
f queue de pie
f aile de corbeau
f patte d'oie
f serre de rapace
f aire de l'aigle
f volée de moineaux
f nuée d'étourneaux
f bande de corbeaux
f parade nuptiale
f pelote de réjection
f halte migratoire
f longue-vue
f paire de jumelles
f bague à la patte
f cabane à oiseaux
f boule de graisse`},
{id:'ortho',nom:'Diction et orthophonie',note:"Vocabulaire de la parole et de la voix, jeux de sons rangés par type d'exercice, tournures des virelangues classiques. Outil d'entraînement à la prononciation : ni bilan ni conseil clinique. Ses formants vont d'office aux noms de son champ et des bruits et voix.",variante:'',champs:'U q',verbe:'être',
lexique:`# Le champ de la parole : les organes, les sons, les défauts de prononciation, l'art de dire.
U|parole et diction|q5k2z2E2A2D1
m son,phonème,graphème,timbre,débit,souffle,ton,accent,rythme,larynx=laʁɛ̃ks,pharynx=faʁɛ̃ks,palais,diaphragme,bégaiement,zézaiement,zozotement,chuintement,sigmatisme,rhotacisme,lambdacisme,schlintement=ʃlɛ̃tmɑ̃,nasillement=nazijmɑ̃,bredouillement,balbutiement=balbysimɑ̃,bafouillage,cafouillage,lapsus=lapsys,exercice,virelangue,trompe-oreille,discours,monologue,dialogue,murmure,chuchotement,soupir,bâillement,claquement,gargarisme,raclement,hoquet,hiatus=jatys,enchaînement,voisement,orthophoniste,logopède,phoniatre,phonéticien,linguiste,orateur,tribun,récitant,crieur,bonimenteur,diseur,souffleur,babil,trac,aplomb=aplɔ̃
f voix,parole,langue,lèvre,mâchoire,bouche,glotte,luette,épiglotte,trachée,respiration,inspiration,expiration,phonation,articulation,diction,élocution,prononciation,intonation,prosodie,voyelle,consonne,syllabe,liaison,élision,assonance,allitération,paronomase,occlusive,fricative,sifflante,chuintante,nasale,dentale,labiale,vélaire,palatale,orthophonie,logopédie,phonologie,phonie,rééducation,répétition,vocalise,ritournelle,harangue,plaidoirie,récitation,rhétorique,éloquence,faconde,volubilité,verve,contrepèterie
a sourd,sonore,voisé,oral,nasal,labial,dental,vélaire,palatal,uvulaire,occlusif,fricatif,sifflant,chuintant,vibrant,muet,aphone,enroué,rauque,éraillé,volubile,loquace,éloquent,disert,articulé,inarticulé,audible,inaudible,intelligible,inintelligible,imprononçable,prononçable,phonétique,vocal,verbal,guttural,chuchoté,murmuré,saccadé,haché,fluide,monocorde,chantant,traînant,zézayant,bègue,~distinct
t articuler,prononcer,énoncer,épeler,scander,marteler,détacher,enchaîner,répéter,réciter,déclamer,murmurer,marmonner,grommeler,bredouiller,ânonner,baragouiner,souffler,débiter,rabâcher,ressasser,seriner,proférer,clamer,vocaliser,nasaliser,mâcher,écorcher,estropier
i bégayer,zézayer,zozoter,bavarder,papoter,parler,pérorer,palabrer,radoter,chuchoter,bafouiller,bâiller,respirer,haleter,tousser,toussoter,hoqueter,grasseyer,cafouiller,fourcher
# Mots des virelangues classiques absents du socle, chacun dans son champ.
y|
m archiduc
f archiduchesse
t|
m caraco,caracul,tulle
f vareuse
O|
m concasseur
h|
f tatie,excuse
m|
m capucin,masseur,chausseur
C|
m gradé
i|
m cricri
R|
m assassin
b|
f boisson`,
locutions:`à voix haute
à voix basse
à mi-voix
à pleine voix
à tue-tête
d'une seule voix
d'une traite
d'un seul souffle
sans reprendre son souffle
sans bafouiller
sans accroc=sɑ̃ z‿akʁo
sans hésiter=sɑ̃ z‿ezite
du bout des lèvres
syllabe par syllabe
mot à mot=mo t‿a mo
mot pour mot
en articulant=ɑ̃ n‿aʁtikylɑ̃
en chuchotant
en cadence
en rythme
trois fois de suite
dix fois de suite=di fwa də sɥit
le plus vite possible
bouche fermée
les dents serrées`,
prononciations:`archisèche=aʁʃisɛʃ
archisèches=aʁʃisɛʃ`,
sons:`# Un son seul, à répéter.
s = s seul
z = z seul
ʃ = ch seul
ʒ = j seul
l = l seul
k = k seul
g = g seul
f = f seul
v = v seul
t = t seul
d = d seul
# Lieu d'articulation : de l'avant vers l'arrière.
t k = t et k
d g = d et g
f s = f et s
v z = v et z
m n = m et n
n ɲ = n et gn
l j = l et yod
l n = l et n
t s = t et s
# Mode d'articulation : occlusive ou fricative, orale ou nasale.
b v = b et v
p f = p et f
b m = b et m
d n = d et n
# Séries.
f s ʃ = fricatives sourdes
v z ʒ = fricatives sonores
b d g = occlusives sonores
p t k b d g = toutes les occlusives
s z ʃ ʒ = sifflantes et chuintantes
m n ɲ = nasales
j w ɥ = les trois semi-voyelles
# Groupes de consonnes : les mots qui portent les deux sons.
t ʁ = t et r
d ʁ = d et r
p ʁ = p et r
b ʁ = b et r
p l = p et l
b l = b et l
k l = k et l
s t = s et t
k s = k et s
s p = s et p
# Voyelles : orale ou nasale, fermée ou ouverte, avant ou arrière.
a ɑ̃ = a et an
o ɔ̃ = o et on
ɛ ɛ̃ = è et in
ɛ̃ œ̃ = in et un
ɑ̃ ɔ̃ ɛ̃ = les trois nasales
i e = i et é
i y u = i, u et ou
ø y = eu et u
ø o = eu et o
u o = ou et o
y ɥ = u et ui
u w = ou et oi`,
formants:`# L'usage et ceux qui le soignent : orthophonie, orthophoniste, logopédie, logopède, glossolalie, logorrhée.
-ie = usage, f, e
-iste = praticien, m, e
-opédie = rééducation, f, o
-opède = rééducateur, m, o
-olalie = parler, f, o
-orrhée = flot, f, o
-ologie = science, f, o
-ologue = spécialiste, m, o
-ophobie = peur, f, o
-ophobe = ennemi, m, o
# Unités et défauts : phonème, graphème ; rhotacisme, lambdacisme ; mutisme, sigmatisme.
-ème = unité, m, e
-acisme = défaut de prononciation, m, o
-isme = état, m, e
# En tête de mot : orthophonie, dysphonie, euphonie, cacophonie, homophonie, polyphonie, monotonie,
# bradylalie, palilalie, paraphasie, idiolalie, rhinolalie.
ortho- = correct
dys- = troublé
eu- = harmonieux
caco- = mauvais
homo- = semblable
poly- = multiple
mono- = unique
brady- = lent
pali- = répété
para- = voisin
idio- = propre
rhino- = nasal`,
racines:`phon = le son
log = la parole
lal = le babil
phas = le langage
arthr = l'articulation
voc = la voix
ton = le ton
labi = la lèvre
palat = le palais
vél = le voile du palais
uvul = la luette
glott = la glotte
pharyng = le pharynx
bucc = la bouche
spir = le souffle
phrasé = la phrase
lex = le mot
graph = la lettre
morph = la forme
sém = le sens
syllab = la syllabe
psell = le bègue
mut = le muet
# Les défauts de prononciation portent le nom grec de la lettre.
rhot = le son r
lambd = le son l
sigmat = le son s
gamm = le son g
kapp = le son k
delt = le son d
bêt = le son b
iot = le yod
myt = le son m`,
tournures:`m petit pot de beurre
m gros gras grand grain d'orge
m gros grain d'orge
m chasseur sachant chasser
m chausseur sachant chausser
m chien de chasseur
m cyprès scié
m toit très étroit
m pruneau cru
m pruneau cuit
m panier à piano
m papier à piano
m thé contre la toux
m dindon dodu
m dos de dindon
m ver vert
m verre vert
m chat chassé
m chat attaché
m chat chanteur
m chaton soyeux
m sachet sec
m sachet de jacinthes
m fruit frais
m fruit frit
m fruit cuit
m fruit cru
m poisson sans boisson
m dragon gradé
m gradé dragon
m gros rat gris
m grand rat gris
m gros rat grillé
m gros trou rond
m gros trou creux
m gros crapaud gris
m fisc fixe
m concasseur de cacao
m caraco kaki
m coquet caraco kaki
m col de caracul
m pêcheur pécheur
m pauvre petit pêcheur
m petit poisson
m tas de riz
m tas de rats
m tas de riz tentant
m tas de rats tentés
m riz cuit
m généreux déjeuner
m général dégénéré
m saucisson sec
m saucisson suisse
m carton gênant
m mur à mûres
m mur usé
m mur murant
m mur murmurant
m trou de rat
m trou au toit
m soin sans succès
m coq coquet
m sang de l'assassin
m ange songeur
m plein plat de blé pilé
m plat de blé pilé
m blé pilé
m banc peint blanc
m pain blanc
m frère masseur
m évadé de la vallée
m livre dans le lit
m vieux vêtement velouté
m verre de vin vieux
m vieux vin
m tonton tondu
m taxi attaqué
m tutu de tulle
m chant chuchoté
m touchant chant
m cricri de la crique
m cri cru
m cri critique
m gros bras gras
m bon gros bras gras blanc
m point d'articulation
m lieu d'articulation
m mode d'articulation
m voile du palais
m palais mou
m palais dur
m dos de la langue
m bout de la langue
m appareil phonatoire
m souffle court
m coup de glotte
m cheveu sur la langue
m chat dans la gorge
m mot d'esprit
m mot à mot
m jeu de mots
m exercice de diction
m exercice de souffle
m groupe de consonnes
m son voisé
m son sourd
m son muet
m accent tonique
m accent circonflexe
m accent grave
m accent aigu
m débit de parole
m tour de parole
m trou de mémoire
m trac du comédien
m crayon entre les dents
m bouchon entre les dents
m virelangue classique
f chaussette de l'archiduchesse
f chaussette archisèche
f chemise de l'archiduchesse
f chemise sèche
f scie à cyprès
f scie à saucisses
f saucisse sciée
f saucisse sèche
f saucisse si sèche
f tortue têtue
f tortue trotteuse
f tortue à triste tête
f triste tête
f toux tenace
f jacinthe sèche
f exquise excuse
f excuse exquise
f boisson sans poison
f taxe fixe
f taxe excessive
f cocotte coquette
f douche douce
f mûre mûre
f bête noire
f baignoire noire
f truite cuite
f truite crue
f petite truite cuite
f lettre lue
f grosse graisse grasse
f belle bavette beige
f roue sur la rue
f chanson du chat
f chouette chaussure
f laitue naissante
f coque craquante
f patte de rat
f latte ôtée
f poche plate
f plate poche
f veste de velours
f grosse cloche
f fête futile
f tante dans la tente
f tente de tante
f jolie rose jaune
f pauvre pieuvre
f fièvre de pieuvre
f grosse grappe de groseilles
f chaise sèche
f pierre qui roule
f pointe de la langue
f cavité buccale
f fosse nasale
f caisse de résonance
f voix de tête
f voix de poitrine
f voix de gorge
f voix blanche
f voix cassée
f voix rauque
f extinction de voix
f langue de bois
f langue bien pendue
f consonne sourde
f consonne sonore
f consonne occlusive
f voyelle nasale
f voyelle orale
f voyelle ouverte
f voyelle fermée
f semi-voyelle
f paire minimale
f prise de parole
f bouche en cœur
f phrase piège`}];

const SECTIONS=['lexique','locutions','prononciations','sons','formants','racines','tournures'];
// Familles des procédés réguliers : un formant de catalogue ne peut pas en reprendre le nom.
const FIXES=new Set('pluriel féminin re dé pré sur en in verbe age ement ation eur oir able ment eux esque ien ité esse issime âtre ier erie dim'.split(' '));
const LETTRE='a-zàâäéèêëîïôöûüùçœæ',MOT=new RegExp(`^[${LETTRE}][${LETTRE}' -]*$`),FORMANT=new RegExp(`^[${LETTRE}]{2,14}$`);
// lire : fond les catalogues actifs en un seul jeu de données. Ce qui est illisible est écarté et noté dans rapport
// ({cat, section, ligne, msg, grave}), sans arrêter le moteur : grave marque une entrée perdue, le reste est un avis.
function lire(CATS){
  const D={cats:[],champs:[],lex:[],ADV:[],ADVQ:[],EXC:{},VX:[],PR:{fr:[],qc:[]},RENF:[],SAVS:{},SAVP:{},RAC:{},TOUR:{},rapport:[]};
  const lignes=s=>String(s==null?'':s).split('\n').map((x,i)=>[x.trim(),i+1]).filter(([x])=>x&&x[0]!=='#');
  const inv={fr:new Set([...INV.fr.c,...INV.fr.v].map(x=>x[0])),qc:new Set([...INV.qc.c,...INV.qc.v].map(x=>x[0]))};
  // Sons d'une transcription : ceux de France pour une entrée commune, ceux des deux variantes pour une variante imposée.
  // Une prononciation hors règle admet aussi le ŋ des emprunts (parking).
  const sonsOK=(p,large)=>{const t=toks(String(p||''));return t.length>0&&t.every(x=>inv.fr.has(x)||(large&&inv.qc.has(x))||(large===2&&x==='ŋ'))};
  const vus=new Set,codes=new Set,cats=[],genres=new Map,tvu=new Set;
  for(const c of Array.isArray(CATS)?CATS:[]){
    const id=String(c&&c.id||'').trim(),pris=vus.has(id);
    if(!/^[A-Za-z][A-Za-z0-9_]{0,23}$/.test(id)||pris||id==='tech'){D.rapport.push({cat:id,section:'',ligne:0,grave:true,msg:pris?'identifiant déjà pris : catalogue ignoré':'identifiant invalide (une lettre, puis lettres sans accent, chiffres ou _, 24 signes au plus) : catalogue ignoré'});continue}
    vus.add(id);cats.push([id,c]);
  }
  // Premier passage : les champs définis, pour qu'un catalogue reprenne le champ d'un autre quel que soit l'ordre.
  const HEAD=/^(\p{L})\|([^|]*)(?:\|(.*))?$/u;
  for(const [id,c] of cats)for(const [l,n] of lignes(c.lexique)){
    const m=l.match(HEAD);if(!m||!m[2].trim())continue;
    if(codes.has(m[1])){D.rapport.push({cat:id,section:'lexique',ligne:n,grave:false,msg:`champ ${m[1]} déjà défini : ses mots le rejoignent`});continue}
    codes.add(m[1]);D.champs.push({c:m[1],nom:m[2].trim(),liens:(m[3]||'').match(/\p{L}[1-9]/gu)||[]});
  }
  for(const f of D.champs)f.liens=f.liens.filter(x=>codes.has(x[0])&&x[0]!==f.c);
  for(const [id,c] of cats){
    const q=c.variante==='qc',v=q?'qc':'fr',note=(section,ligne,msg,grave)=>D.rapport.push({cat:id,section,ligne,msg,grave:!!grave});
    D.cats.push({id,nom:String(c.nom||id).trim()||id,note:String(c.note||'').trim(),variante:q?'qc':'',champs:(String(c.champs||'').match(/\p{L}/gu)||[]).filter(x=>codes.has(x)),verbe:c.verbe==='avoir'?'avoir':'être'});
    const S=D.SAVS[id]=[],P=D.SAVP[id]=[],R=D.RAC[id]=[],T=[];
    let cur;
    for(const [l,n] of lignes(c.lexique)){
      const h=l.match(HEAD);
      if(h){cur=codes.has(h[1])?h[1]:null;if(!cur)note('lexique',n,`champ ${h[1]} inconnu (catalogue absent ou inactif ?) : ses mots sont ignorés`);continue}
      const m=l.match(/^([mfati])(q?)\s+(.+)$/);
      if(!m||cur===undefined){note('lexique',n,m?'mots sans champ : une ligne « code|nom|liens » doit les précéder':'ligne illisible : attendu « code|nom|liens », ou « m », « f », « a », « t », « i » suivi de mots',true);continue}
      if(!cur)continue;
      const bons=[];
      for(const it of m[3].split(',').map(x=>x.trim()).filter(Boolean)){
        const e=it.match(/^([+~]*)([^=/:|]+)(?:=([^/:|]+)(?:\|([^/:|]+))?)?(?:\/([^=/:|]+)(?:=([^/:|]+))?)?(?::(\p{L}+))?$/u);
        if(!e||!MOT.test(e[2])||(e[5]&&!MOT.test(e[5]))||((e[1]||e[5])&&m[1]!=='a'))note('lexique',n,`entrée illisible : ${it}`,true);
        else if((e[3]&&!sonsOK(e[3],q||m[2]))||(e[4]&&!sonsOK(e[4],1))||(e[6]&&!sonsOK(e[6],q||m[2])))note('lexique',n,`son hors de l'inventaire : ${it}`,true);
        else bons.push(it);
      }
      if(bons.length)D.lex.push({c:cur,k:m[1],q:q||!!m[2],items:bons});
    }
    for(const [l,n] of lignes(c.locutions)){
      const m=l.match(/^([^=|]+?)(?:=([^|]+)(?:\|(.+))?)?$/);
      if(!m||!MOT.test(m[1])||(m[2]&&!sonsOK(m[2],q))||(m[3]&&!sonsOK(m[3],1))){note('locutions',n,`locution illisible, ou son hors de l'inventaire : ${l}`,true);continue}
      (q?D.ADVQ:D.ADV).push(l);
    }
    for(const [l,n] of lignes(c.prononciations)){
      const m=l.match(/^([^=>]+)=([^=>]+)(?:>([^=>]+))?$/),t=m?m[1].trim():'';
      if(!m||!MOT.test(t)||!sonsOK(m[2],2)||(m[3]&&!sonsOK(m[3],2))){note('prononciations',n,`ligne illisible, ou son hors de l'inventaire : ${l} ; attendu « mot=API » ou « verbe=son>son »`,true);continue}
      if(m[3])D.VX.push([t,m[2].trim(),m[3].trim()]);else D.EXC[t]=m[2].trim();
    }
    for(const [l,n] of lignes(c.sons)){
      const i=l.indexOf('='),k=i<0?'':l.slice(0,i).trim().replace(/\s+/g,' '),d=i<0?'':l.slice(i+1).trim(),t=k?k.split(' '):[];
      if(!d||!t.length||t.length>6||!t.every(x=>toks(x).length===1&&inv[v].has(toks(x)[0]))){note('sons',n,`jeu de sons illisible, ou son hors de l'inventaire ${q?'du Québec':'de France'} : ${l} ; attendu « s ʃ = sifflante, chuintante »`,true);continue}
      if(D.PR[v].some(x=>x[0]===k))note('sons',n,`jeu de sons déjà présent : ${k}`);else D.PR[v].push([k,d,id]);
    }
    for(const [l,n] of lignes(c.formants)){
      const m=l.match(/^(-?)([^\s=-]+)(-?)\s*=\s*(.+)$/),a=m?m[4].split(',').map(x=>x.trim()):[],f=m?m[2]:'',g=m&&m[1]?'s':a[1]==='renfort'||a[1]==='intensif'?'r':'p';
      if(!m||!!m[1]===!!m[3]||!FORMANT.test(f)||!a[0]||(g==='p'&&a.length>1)||(g==='s'&&((a[1]&&!/^[mf]$/.test(a[1]))||(a[2]&&!/^[eo]$/.test(a[2])))))
        {note('formants',n,`formant illisible : ${l} ; attendu « -ite = inflammation, f, e », « cardio- = cœur » ou « maxi- = agrandissement, renfort, grand »`,true);continue}
      if(FIXES.has(f)||(genres.has(f)&&genres.get(f)!==g)){note('formants',n,FIXES.has(f)?`${f} est déjà un procédé régulier du moteur`:`${f} existe déjà sous une autre forme (préfixe, suffixe ou renfort)`,true);continue}
      if([...S,...P].some(x=>x[0]===f)||(g==='r'&&genres.has(f))){note('formants',n,`formant déjà présent : ${f}`);continue}
      genres.set(f,g);
      if(g==='s')S.push([f,a[0],a[1]==='m'?'m':'f',a[2]||(/^[eéèiy]/.test(f)?'e':'o')]);
      else if(g==='r')D.RENF.push({id:f,sens:a[0],adj:a[2]||'',office:a[1]==='renfort',cat:id});
      else P.push([f,a[0]]);
    }
    for(const [l,n] of lignes(c.racines)){
      const m=l.match(/^([^\s=]+)\s*=\s*(.+)$/),sens=m?m[2].trim().replace(/\s+/g,' '):'';
      if(!m||!FORMANT.test(m[1])||!MOT.test(sens)){note('racines',n,`racine illisible : ${l} ; attendu « céphal = la tête »`,true);continue}
      if(R.some(x=>x.id===m[1])){note('racines',n,`racine déjà présente : ${m[1]}`);continue}
      R.push({id:m[1],sens,nom:sens.replace(/^(?:les? |la |l')/,'')});
    }
    for(const [l,n] of lignes(c.tournures)){
      const m=l.match(/^([mf])\s+(.+)$/),t=m?m[2].replace(/\s+/g,' '):'';
      if(!m||!MOT.test(t)){note('tournures',n,`tournure illisible : ${l} ; attendu « f sclérose en plaques »`,true);continue}
      if(tvu.has(t)){note('tournures',n,`tournure déjà présente : ${t}`);continue}
      tvu.add(t);T.push({g:m[1],t});
    }
    if(T.length)D.TOUR[id]=T;
  }
  return D;
}
// fabrique : un moteur complet sur un jeu de catalogues. Le moteur livré est fabrique(LIVRES) ; VL.creer en bâtit un autre.
// ---------- permaliens ----------
// Un permalien est le fragment de l'adresse : #<onglet>?pl=1&app=<version>&cat=<empreinte>&<clé>=<valeur>&…&sig=<empreinte>.
// Rien n'en part vers un serveur. MANIFESTE déclare chaque réglage de la page, une ligne par réglage ; il sert à écrire le
// lien, à le relire et à juger la compatibilité dans les deux sens, clé par clé et non d'après l'ordre des versions :
//   le lien avec l'App : toute clé du lien doit être au manifeste (sinon inconnue, ou retirée si RETIRES la nomme), et sa
//     valeur dans le domaine que le moteur en place lui donne (variante, catalogues actifs) ;
//   l'App avec le lien : toute clé du manifeste doit être dans le lien ; une clé absente prend sa valeur neutre (abs, sinon d).
// Ce qui est compatible s'applique, le reste donne un avis. Règles pour faire évoluer le manifeste (voir AGENTS.md) :
//   nouveau réglage : une ligne de plus, avec depuis et, s'il change le tirage, abs = la valeur qui rend l'ancien tirage ;
//   réglage renommé : la ligne garde l'ancienne clé dans ex ; valeur renommée : vx {ancienne: nouvelle} ;
//   réglage retiré : sa ligne passe dans RETIRES ; une clé ne resert jamais pour un autre sens.
// Champs d'une ligne : k clé du lien ; o onglet ; nom affiché dans les avis ; t type (ent, choix, texte, sons, jeux, liste,
// mots) ; d valeur de départ ; e chemin dans l'état gardé par la page (absent : la page lie la clé elle-même) ;
// c:1 composition de l'onglet (écrite pour l'onglet ouvert seulement) ; dom domaine (liste fixe ou nom d'un domaine du
// moteur) ; min, max ; lmax longueur d'un texte ; nmax taille d'une liste.
let SIGL=null;
const PL_FORMAT=1,PL_ONGLETS=['vir','mots','parasynthetiques','poemes','catalogues'];
const MANIFESTE=[
  {k:'var',o:'vir',nom:'Variante',t:'choix',dom:['fr','qc'],d:'fr',e:'v'},
  {k:'jeux',o:'vir',nom:'Jeux de sons',t:'jeux',d:['s ʃ'],e:'sel'},
  {k:'sons',o:'vir',nom:'Sons du tableau',t:'sons',d:[],e:'cust'},
  {k:'props',o:'vir',nom:'Propositions',t:'ent',min:1,d:1,e:'props'},
  {k:'orn',o:'vir',nom:'Ornements',t:'ent',min:0,d:1,e:'orn'},
  {k:'den',o:'vir',nom:'Densité',t:'ent',min:1,d:3,e:'den'},
  {k:'art',o:'vir',nom:'Articulation',t:'ent',min:0,max:100,d:30,e:'art'},
  {k:'ecarts',o:'vir',nom:'Écarts',t:'choix',dom:['fins','grands'],d:'fins',e:'ec'},
  {k:'rig',o:'vir',nom:'Rigueur',t:'ent',min:0,max:100,d:30,e:'rig'},
  {k:'paro',o:'vir',nom:'Paronymes',t:'ent',min:0,max:100,d:100,e:'par'},
  {k:'amas',o:'vir',nom:'Amas et jonctions',t:'ent',min:0,max:100,d:0,e:'ama'},
  {k:'voy',o:'vir',nom:'Voyelles tournantes',t:'ent',min:0,max:100,d:0,e:'voy'},
  {k:'inv',o:'vir',nom:'Mots inventés',t:'ent',min:0,max:100,d:20,e:'inv'},
  {k:'sens',o:'vir',nom:'Sens',t:'ent',min:0,max:100,d:60,e:'sens'},
  {k:'enf',o:'vir',nom:'Enfilades',t:'ent',min:0,max:100,d:25,e:'enf'},
  {k:'theme',o:'vir',nom:'Thème',t:'choix',dom:'themes',d:'',e:'theme'},
  {k:'voix',o:'vir',nom:'Voix',t:'texte',lmax:120,d:'',e:'voice'},
  {k:'debit',o:'vir',nom:'Vitesse de lecture',t:'choix',dom:['0.7','0.95','1.3'],d:'0.95',e:'rate'},
  {k:'germe',o:'vir',nom:'Germe',t:'ent',min:1,max:999999,c:1},
  {k:'sujet',o:'mots',nom:'Genre du sujet',t:'choix',dom:['m','f'],d:'m'},
  {k:'scat',o:'mots',nom:'Catalogue du mot savant',t:'choix',dom:'scat',d:''},
  {k:'sren',o:'mots',nom:'Renfort du mot savant',t:'choix',dom:'sren',d:''},
  {k:'srac',o:'mots',nom:'Racine du mot savant',t:'choix',dom:'srac',d:''},
  {k:'ssuf',o:'mots',nom:'Suffixe du mot savant',t:'choix',dom:'ssuf',d:''},
  {k:'mot',o:'mots',nom:'Mot',t:'texte',lmax:80,c:1},
  {k:'mcat',o:'mots',nom:'Nature du mot',t:'choix',dom:['','n','adj'],c:1},
  {k:'mgenre',o:'mots',nom:'Genre du mot',t:'choix',dom:['','m','f'],c:1},
  {k:'pbase',o:'parasynthetiques',nom:'Base',t:'choix',dom:'pbases',vx:{tech:'meca'},d:'mots',e:'pa.base'},
  {k:'pchamp',o:'parasynthetiques',nom:'Champ de sens',t:'choix',dom:'champs',d:'',e:'pa.champ'},
  {k:'ppre',o:'parasynthetiques',nom:'Préfixe',t:'choix',dom:'prefixes',d:'auto',e:'pa.pre'},
  {k:'pen',o:'parasynthetiques',nom:'en-…-er',t:'choix',dom:['auto','1','0'],d:'auto',e:'pa.en'},
  {k:'plien',o:'parasynthetiques',nom:'Lien',t:'choix',dom:'liens',d:'auto',e:'pa.lien'},
  {k:'ppron',o:'parasynthetiques',nom:'Pronom',t:'choix',dom:'pronoms',d:'auto',e:'pa.pronom'},
  {k:'pverbe',o:'parasynthetiques',nom:'Verbe de la première phrase',t:'choix',dom:'verbes',d:'auto',e:'pa.verbe'},
  {k:'pquest',o:'parasynthetiques',nom:'Question',t:'choix',dom:'questions',d:'auto',e:'pa.question'},
  {k:'ptemps',o:'parasynthetiques',nom:'Temps',t:'choix',dom:'temps',d:'auto',e:'pa.temps'},
  {k:'pgerme',o:'parasynthetiques',nom:'Germe du parasynthétique',t:'ent',min:1,max:999999,c:1},
  {k:'tadjs',o:'parasynthetiques',nom:'Adjectifs',t:'liste',nmax:6,lmax:40,c:1},
  {k:'tnom',o:'parasynthetiques',nom:'Nom',t:'texte',lmax:80,c:1},
  {k:'tcomp',o:'parasynthetiques',nom:'Complément',t:'texte',lmax:80,c:1},
  {k:'ttour',o:'parasynthetiques',nom:'Tournure',t:'texte',lmax:120,c:1},
  {k:'tgenre',o:'parasynthetiques',nom:'Genre de la base',t:'choix',dom:['m','f'],c:1},
  {k:'forme',o:'poemes',nom:'Forme',t:'choix',dom:'formes',d:'libre',e:'pf'},
  {k:'metre',o:'poemes',nom:'Mètre',t:'ent',dom:'metres',d:0,e:'pm'},
  {k:'compte',o:'poemes',nom:'Compte des syllabes',t:'choix',dom:['','classique','oral'],d:'',e:'pc'},
  {k:'ptheme',o:'poemes',nom:'Thème du poème',t:'choix',dom:'pthemes',d:'',e:'pth'},
  {k:'places',o:'poemes',nom:'Mots à placer',t:'mots',nmax:12,lmax:80,d:[],e:'pw'},
  {k:'pinv',o:'poemes',nom:'Mots inventés du poème',t:'ent',min:0,max:100,d:20,e:'pin'},
  {k:'morph',o:'poemes',nom:'Morphèmes et formants',t:'liste',dom:'morphemes',nmax:400,d:[],e:'pmo'},
  {k:'syll',o:'poemes',nom:'Syllabes de chaque vers',t:'texte',lmax:80,d:'',e:'pms'},
  {k:'rimes',o:'poemes',nom:'Rimes',t:'texte',lmax:80,d:'',e:'pmr'},
  {k:'texte',o:'poemes',nom:'Poème',t:'texte',lmax:6000,c:1,e:'pt'},
];
// Réglages retirés : {k, en: version du retrait, nom}. Le lien qui en porte un reçoit un avis qui le dit, au lieu de « inconnu ».
const RETIRES=[];
const PLE={
  // Empreinte courte d'un texte (FNV-1a sur 32 bits, en base 36) : elle dit si deux tirages sont le même, rien de plus.
  empreinte(s){let h=0x811c9dc5;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)}return (h>>>0).toString(36).padStart(7,'0')},
  // Dans une valeur, seuls les lettres et chiffres ASCII, - et _ restent tels quels ; l'espace devient +. Le point, la
  // virgule et le tilde sont donc libres pour séparer les sons d'un jeu, les éléments d'une liste et les champs d'un mot.
  // encp laisse le point, pour une version ou une valeur d'une liste fixe (1.13.0, 0.95) : rien n'y sépare par un point.
  enc:s=>encodeURIComponent(String(s)).replace(/[!'()*~.]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase()).replace(/%20/g,'+'),
  encp:s=>PLE.enc(s).replace(/%2E/g,'.'),
  dec(s){try{return decodeURIComponent(String(s).replace(/\+/g,' '))}catch(e){return null}},
  cmpv(a,b){const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0},
};
// Fabrique un lecteur-écrivain sur un manifeste et des domaines. domaines(nom, variante) rend la liste des valeurs admises.
function plCodec(manifeste,retires,domaines,version,catSig){
  const {empreinte,enc,encp,dec,cmpv}=PLE,parK=new Map,parEx=new Map;
  for(const m of manifeste){if(parK.has(m.k)||parEx.has(m.k))throw new Error('permalien : clé en double, '+m.k);parK.set(m.k,m);for(const x of m.ex||[]){if(parK.has(x)||parEx.has(x))throw new Error('permalien : clé en double, '+x);parEx.set(x,m)}}
  for(const r of retires)if(parK.has(r.k)||parEx.has(r.k))throw new Error('permalien : clé retirée encore au manifeste, '+r.k);
  const dom=(m,v)=>Array.isArray(m.dom)?m.dom:m.dom?domaines(m.dom,v):null;
  const propre=(s,lmax)=>{s=String(s).replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,' ');return s.length>lmax?[s.slice(0,lmax),true]:[s,false]};
  const son=(x,v)=>{const n=N(x);return domaines('sons',v).find(p=>N(p)===n)};
  const neutre=m=>{const x='abs' in m?m.abs:m.d;return Array.isArray(x)?x.map(y=>y&&typeof y==='object'?{...y}:y):x};
  // Écriture d'une valeur selon son type.
  function ecr(m,x){
    switch(m.t){
      case 'ent':return String(Math.floor(+x)||0);
      case 'choix':return encp(x==null?'':x);
      case 'texte':return enc(x==null?'':x);
      case 'sons':return (x||[]).map(enc).join('.');
      case 'jeux':return (x||[]).map(k=>String(k).split(' ').filter(Boolean).map(enc).join('.')).join(',');
      case 'liste':return (x||[]).map(enc).join(',');
      case 'mots':return (x||[]).map(w=>typeof w==='string'?enc(w):w&&w.pre?[w.t,'p',w.pre.t,w.pre.p,w.base].map(y=>enc(y==null?'':y)).join('~'):[w.t,w.cat||'',w.genre||''].map(enc).join('~')).join(',');
    }
    return '';
  }
  // Lecture d'une valeur : {v} si elle s'applique, {ko:raison} sinon ; note dit ce qui a été écarté ou ajusté.
  function lit(m,brut,v){
    const D=dom(m,v),un=s=>{const x=dec(s);return x===null?null:x.normalize('NFC')},du=x=>D.find(d=>String(d).normalize('NFC')===x);
    switch(m.t){
      case 'ent':{
        if(!/^-?\d{1,9}$/.test(brut))return {ko:'ce n\'est pas un nombre entier'};
        let n=+brut;if(D)return D.includes(n)?{v:n}:{ko:'valeur inconnue ici'};
        if(m.min!==undefined&&n<m.min)return {v:m.min,note:`ramené à ${m.min}`};
        if(m.max!==undefined&&n>m.max)return {v:m.max,note:`ramené à ${m.max}`};
        return {v:n}}
      case 'choix':{
        let x=un(brut);if(x===null)return {ko:'valeur illisible'};
        if(m.vx&&Object.prototype.hasOwnProperty.call(m.vx,x))x=m.vx[x];
        const h=du(x);return h!==undefined?{v:h}:{ko:'valeur inconnue ici'}}
      case 'texte':{
        const x=dec(brut);if(x===null)return {ko:'texte illisible'};
        const[t,coupe]=propre(x,m.lmax||200);return coupe?{v:t,note:`coupé à ${m.lmax||200} caractères`}:{v:t}}
      case 'sons':{
        const ok=[],ko=[];for(const b of brut.split('.').filter(Boolean)){const x=un(b),p=x===null?undefined:son(x,v);if(p===undefined)ko.push(x===null?b:x);else if(!ok.includes(p))ok.push(p)}
        return ko.length?{v:ok,note:`${ko.length>1?'sons absents':'son absent'} de cette variante : ${ko.join(' ')}`}:{v:ok}}
      case 'jeux':{
        const P=domaines('jeux',v),ok=[],ko=[];
        for(const g of brut.split(',').filter(Boolean)){const ps=g.split('.').filter(Boolean).map(un),k=ps.some(x=>x===null)?null:ps.map(N).join(' '),hit=k===null?undefined:P.find(x=>N(x)===k);
          if(hit===undefined)ko.push(ps.map(x=>x===null?'?':x).join(' '));else if(!ok.includes(hit))ok.push(hit)}
        return ko.length?{v:ok,note:`${ko.length>1?'jeux de sons absents':'jeu de sons absent'} des catalogues actifs : ${ko.map(x=>'/'+x+'/').join(', ')}`}:{v:ok}}
      case 'liste':{
        const ok=[],ko=[];let trop=false;
        for(const b of brut.split(',').filter(Boolean)){let x=un(b);const h=x!==null&&D?du(x):x;if(x===null||h===undefined||(!D&&x.length>(m.lmax||80))){ko.push(x===null?b:x);continue}x=D?h:propre(x,m.lmax||80)[0];if(ok.includes(x))continue;if(ok.length>=(m.nmax||50)){trop=true;continue}ok.push(x)}
        const n=[];if(ko.length)n.push(`${ko.length>1?'éléments inconnus':'élément inconnu'} ici : ${ko.slice(0,8).join(', ')}${ko.length>8?'…':''}`);if(trop)n.push(`liste coupée à ${m.nmax||50}`);
        return n.length?{v:ok,note:n.join(' ; ')}:{v:ok}}
      case 'mots':{
        const ok=[],lm=m.lmax||80;let ko=0,trop=false;const CAT=['','n','adj','v','adv'],G=['','m','f'],court=x=>typeof x==='string'&&x.length>0&&x.length<=lm&&!/[\u0000-\u001f]/.test(x);
        for(const b of brut.split(',').filter(Boolean)){
          const f=b.split('~').map(un);let w=null;
          if(f.length===1&&court(f[0]))w=f[0];
          else if(f.length===3&&court(f[0])&&CAT.includes(f[1])&&G.includes(f[2]))w={t:f[0],cat:f[1],genre:f[2]};
          else if(f.length===5&&f[1]==='p'&&court(f[0])&&court(f[2])&&court(f[3])&&court(f[4]))w={t:f[0],pre:{t:f[2],p:f[3]},base:f[4]};
          if(!w){ko++;continue}
          const t=typeof w==='string'?w:w.t;if(ok.some(y=>(typeof y==='string'?y:y.t)===t))continue;
          if(ok.length>=(m.nmax||12)){trop=true;continue}ok.push(w)}
        const n=[];if(ko)n.push(`${ko} ${ko>1?'mots illisibles écartés':'mot illisible écarté'}`);if(trop)n.push(`liste coupée à ${m.nmax||12}`);
        return n.length?{v:ok,note:n.join(' ; ')}:{v:ok}}
    }
    return {ko:'type inconnu'};
  }
  // Fragment de l'adresse pour un état {clé: valeur}. Les réglages y sont tous, dans l'ordre du manifeste ; la composition
  // (c:1) seulement si l'état la donne. sig, l'empreinte de la composition (0 s'il n'y en a pas), ferme toujours le lien :
  // il finit ainsi sur une lettre ou un chiffre, qu'aucune messagerie ne détache de l'adresse.
  function ecrire(etat,o={}){
    const tab=PL_ONGLETS.includes(o.onglet)?o.onglet:'vir',q=['pl='+PL_FORMAT,'app='+encp(version),'cat='+enc(catSig)];
    for(const m of manifeste){const x=etat?etat[m.k]:undefined;if(m.c){if(x===undefined||x===null||m.o!==tab)continue;q.push(m.k+'='+ecr(m,x))}else q.push(m.k+'='+ecr(m,x===undefined?m.d:x))}
    q.push('sig='+enc(o.sig||'0'));
    return '#'+tab+'?'+q.join('&');
  }
  const liste=a=>a.length>1?a.slice(0,-1).join(', ')+' et '+a[a.length-1]:a[0]||'';
  // Lecture d'un fragment. Sans « ? », c'est un simple nom d'onglet (lien:false). Sinon : etat a une valeur pour chaque
  // réglage du manifeste (celle du lien si elle est compatible, la valeur neutre sinon), compo la composition lue, avis
  // la liste des réserves, {code, cles, msg}, dans les deux sens de la compatibilité.
  function lire(frag){
    let s=String(frag||'');if(s[0]==='#')s=s.slice(1);
    const i=s.indexOf('?'),nomT=dec(i<0?s:s.slice(0,i))||'',R={lien:i>=0,onglet:PL_ONGLETS.includes(nomT)?nomT:'vir',etat:{},compo:{},avis:[],format:null,app:null,cat:null,sig:null};
    if(i<0)return R;
    const A=(code,cles,msg)=>R.avis.push({code,cles,msg});
    if(nomT&&!PL_ONGLETS.includes(nomT))A('onglet',[],`Onglet « ${nomT} » inconnu de cette version : le lien s'ouvre sur Virelangues.`);
    const brut=new Map,doubles=[],illis=[];
    for(const part of s.slice(i+1).split('&')){if(!part)continue;const j=part.indexOf('='),k=dec(j<0?part:part.slice(0,j));if(k===null||!k){illis.push(part.slice(0,24));continue}if(brut.has(k)){doubles.push(k);continue}brut.set(k,j<0?'':part.slice(j+1))}
    if(illis.length)A('illisible',[],`${illis.length>1?'Morceaux illisibles ignorés':'Morceau illisible ignoré'} : ${illis.join(', ')}.`);
    if(doubles.length)A('double',doubles,`${doubles.length>1?'Clés répétées':'Clé répétée'} dans le lien (${liste(doubles)}) : la première valeur compte.`);
    const meta=k=>{const x=brut.has(k)?dec(brut.get(k)):null;brut.delete(k);return x===null?null:x.slice(0,40)};
    const pl=meta('pl');R.app=meta('app');R.cat=meta('cat');R.sig=meta('sig');if(R.sig==='0')R.sig=null;R.format=pl===null?null:/^\d{1,4}$/.test(pl)?+pl:NaN;
    if(R.app!==null&&!/^\d+\.\d+\.\d+$/.test(R.app))R.app=null;
    const de=R.app?`, écrit par la version ${R.app},`:'';
    if(R.format!==null&&R.format!==PL_FORMAT)A('format',[],`Ce lien${de} suit le format de permalien ${pl}, cette page lit le format ${PL_FORMAT} : il est relu au mieux.`);
    // Le lien avec l'App : chaque clé du lien est cherchée au manifeste, sous son nom, un ancien nom, ou parmi les réglages retirés.
    const vu=new Map,inconnues=[],retirees=[];
    for(const [k,b] of brut){
      const m=parK.get(k)||parEx.get(k);
      if(m){if(vu.has(m)){doubles.push(k);continue}vu.set(m,b);continue}
      const r=retires.find(x=>x.k===k);if(r)retirees.push(r);else inconnues.push(k);
    }
    if(inconnues.length){const n=inconnues.length>1,plus=R.app&&cmpv(R.app,version)>0;
      A('inconnu',inconnues,`${n?'Réglages inconnus':'Réglage inconnu'} de cette version (${version}) : ${liste(inconnues)}. ${plus?`Le lien vient d'une version plus récente (${R.app}) ; `:''}${n?(plus?'ils sont ignorés':'Ils sont ignorés'):(plus?'il est ignoré':'Il est ignoré')}.`)}
    for(const r of retirees)A('retire',[r.k],`Le réglage « ${r.nom||r.k} » a été retiré${r.en?' à la version '+r.en:''} : il est ignoré.`);
    // La variante d'abord : les sons, les jeux de sons et les thèmes en dépendent.
    const mv=parK.get('var');let v='fr';
    const absents=[],ajoutes=[];
    const passe=m=>{
      if(!vu.has(m)){if(m.c)return;R.etat[m.k]=neutre(m);(R.app&&m.depuis&&cmpv(m.depuis,R.app)>0?ajoutes:absents).push(m);return}
      if(m.c&&m.o!==R.onglet){A('valeur',[m.k],`« ${m.nom} » ne va pas avec l'onglet du lien : ignoré.`);return}
      const r=lit(m,vu.get(m),v);
      if(r.ko!==undefined){let b=dec(vu.get(m));b=b===null?vu.get(m):b;A('valeur',[m.k],`« ${m.nom} » : « ${b.length>40?b.slice(0,40)+'…':b} » ne s'applique pas (${r.ko})${m.c?'':' ; valeur de départ gardée'}.`);if(!m.c)R.etat[m.k]=neutre(m);return}
      if(r.note)A('partiel',[m.k],`« ${m.nom} » : ${r.note}.`);
      if(m.c)R.compo[m.k]=r.v;else R.etat[m.k]=r.v;
    };
    if(mv){passe(mv);v=R.etat[mv.k]==='qc'?'qc':'fr'}
    for(const m of manifeste)if(m!==mv)passe(m);
    // L'App avec le lien : ce que la page règle et que le lien ne dit pas.
    if(ajoutes.length)A('absent',ajoutes.map(m=>m.k),`Le lien${de} ne connaît pas ${ajoutes.length>1?'les réglages ajoutés':'le réglage ajouté'} depuis (${liste(ajoutes.map(m=>m.nom))}) : valeur neutre.`);
    if(absents.length)A('absent',absents.map(m=>m.k),`Le lien${de} ne dit rien ${absents.length>1?'de '+absents.length+' réglages':'d\'un réglage'} de cette page (${liste(absents.slice(0,6).map(m=>m.nom))}${absents.length>6?'…':''}) : valeur de départ.`);
    if(R.cat!==null&&R.cat!==catSig)A('catalogues',[],R.cat==='0'?'Le lien a été écrit avec les catalogues livrés, et cette page tourne sur tes catalogues modifiés : le tirage peut différer.':catSig==='0'?'Le lien a été écrit avec des catalogues modifiés, que le lien ne transporte pas : cette page tourne sur les catalogues livrés, et le tirage peut différer.':'Le lien a été écrit avec d\'autres catalogues modifiés que les tiens : le tirage peut différer.');
    return R;
  }
  const defauts=()=>Object.fromEntries(manifeste.filter(m=>!m.c).map(m=>[m.k,neutre({d:m.d})]));
  return {FORMAT:PL_FORMAT,ONGLETS:[...PL_ONGLETS],MANIFESTE:manifeste.map(m=>({...m})),RETIRES:retires.map(r=>({...r})),version,cat:catSig,ecrire,lire,defauts,empreinte,domaine:(k,v)=>{const m=parK.get(k),D=m?dom(m,v==='qc'?'qc':'fr'):null;return D?[...D]:null},
    // Le même lecteur-écrivain sur un autre manifeste : sert aux tests à jouer une version d'avant ou d'après.
    avec:(o={})=>plCodec(o.manifeste||manifeste,o.retires||retires,o.domaines||domaines,o.version||version,o.cat||catSig)};
}

function fabrique(CATS){
const D=lire(CATS);

// ===== Morphologie : graphie → API, conjugaison, flexion, dérivation, parasynthétiques =====
// Aucune liste de formes : des racines (modèles du 3e groupe, exceptions) et des règles. Couverture mesurée par tools/couverture.js.
const M=(()=>{
// ---------- graphie → API ----------
const VL = 'aeiouyàâäéèêëîïôöûüùœæ';
const isVL = c => !!c && VL.includes(c);
const FRONT = 'eiyéèêëîï';
const inF = ch => !!ch && FRONT.includes(ch);
// Mots dont la prononciation échappe aux règles (racines, pas formes fléchies) : graphie=API.
const EXC = D.EXC;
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
  if (!opt.schwa) p = elide(p);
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
const HASP = /^h(?:a(?:[iïcgnspuv]|r(?!mo)|l(?!lu|tèr|ein)|m(?!eç))|â|eurt|i(?:bou|ss|c$|d|ér)|on[tg]|ur|ou|ér(?:os$|on|i[sc])|u[aeé]|oq|upp|utt|ul[ou]|ubl|umer|ord|ott|ob|occ|oaz|eau|enn|och|ock|omar|éler|ê)/;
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
// Un mot conjugué : graphie et API, avec préfixe figé (parasynthétiques).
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
    t += w.t + (nx ? w.j || ' ' : ''); p += w.p + (nx ? ' ' : '');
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
// opt.modes, opt.temps : listes de noms qui bornent le tableau aux modes et aux temps voulus (tirage des phrases).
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
    if (opt.modes && !opt.modes.includes(mode)) continue;
    const rows = [];
    for (const [name, tense, comp] of tenses) {
      if (opt.temps && !opt.temps.includes(name)) continue;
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
// Renforts et intensifs : D.RENF, des catalogues. Un renfort (archi-, super-, mini-, maxi-) va d'office à tout nom et à tout
// adjectif ; un intensif (hyper-, hypo-) ne vient qu'à la demande, avec les formants de son catalogue.
const RENF = D.RENF, RENFORT = RENF.map(r => r.id);
// Formants savants, par catalogue. Un nom ne les prend qu'à la demande : opt.savant vaut true (tous les catalogues),
// l'identifiant d'un catalogue ('med', 'meca', 'techno') ou une liste d'identifiants ; 'tech', de la 1.8, vaut meca et techno.
// Suffixe : famille, sens, genre, puis la lettre qui décide du radical ('e' devant e ou i, 'o' devant a ou o : c et g gardent leur son).
// Préfixe : famille, sens. Un préfixe en -o perd son o devant une voyelle (hydravion).
// Racine : {id, sens, nom}. Le nom du sens reçoit en plus les mots bâtis sur la racine (tête : céphalalgie, céphalite).
const SAVS = D.SAVS, SAVP = D.SAVP, RACS = D.RAC;
const SAVSF = [...new Set(Object.values(SAVS).flat().map(x => x[0]))], SAVPF = [...new Set(Object.values(SAVP).flat().map(x => x[0]))];
const SAVANTS = {}; for (const d in SAVS) if (SAVS[d].length || SAVP[d].length) SAVANTS[d] = [...SAVS[d].map(([id, sens]) => ({ id, nom: '-' + id, sens })), ...SAVP[d].map(([id, sens]) => ({ id, nom: id + '-', sens }))];
const domaines = s => !s ? [] : s === true ? Object.keys(SAVS) : [].concat(s).flatMap(d => d === 'tech' ? ['meca', 'techno'] : [d]).filter(d => SAVS[d]);
// Racine et suffixe : un seul i à la jointure (cardi + ite, cardite) ; le reste se suit tel quel (zo + ologie, zoologie).
const joint = (r, f) => /i$/.test(r) && f[0] === 'i' ? r + f.slice(1) : r + f;
// Un formant savant ne s'empile qu'avec ceux de ses catalogues (cardio- et -ite, électro- et -omètre) et avec les renforts d'office.
const catsDe = f => Object.keys(SAVS).filter(d => SAVS[d].some(x => x[0] === f) || SAVP[d].some(x => x[0] === f)), OFFICE = RENF.filter(r => r.office).map(r => r.id);
const SUITE = { dim: ['verbe', 'en', 'eux', ...RENFORT], adj: ['ment', ...RENFORT], able: ['ment', 'in', 'ité', ...RENFORT] };
function derive(word, opt = {}) {
  const w = String(word).toLowerCase().trim(), out = [], chain = opt.chaine || [], last = chain[chain.length - 1];
  const isV = /(?:er|ir|re|oir)$/.test(w) && simple(w) && (opt.cat === 'v' || !opt.cat && /(?:er|ir|oir|dre|tre|ire|uire|aire|oire)$/.test(w));
  const c = isV ? 'v' : opt.cat === 'adj' ? 'adj' : 'n';
  const suite = !last || c === 'v' ? null : SAVPF.includes(last) ? [...catsDe(last).flatMap(d => SAVS[d].map(x => x[0])), ...OFFICE] : SAVSF.includes(last) ? [...catsDe(last).flatMap(d => SAVP[d].map(x => x[0])), ...OFFICE] : RENFORT.includes(last) ? (c === 'adj' ? ['ment', ...RENFORT] : RENFORT) : last === 'dim' ? SUITE.dim : c === 'n' ? RENFORT : last === 'able' ? SUITE.able : SUITE.adj;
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
  const doms = domaines(opt.savant);
  // Un intensif ne s'empile pas : il ne vient qu'au mot de départ.
  for (const r of RENF) if (r.office || doms.includes(r.cat) && !chain.length) add(cn, r.id, r.sens + ' en ' + r.id + '-', r.id + w, gn);
  // Formants savants : rotule, rotulite, rotulectomie, cardiorotule ; piston, pistonnomètre, hydropiston.
  if (c === 'n') {
    for (const d of doms) {
      for (const [f, sens, gs, li] of SAVS[d]) {
        const r = li === 'e' ? be : bo, fin = f[0] === 'o' && /o$/.test(r) ? f.slice(1) : f;
        add('nom', f, sens + ' en -' + f, w.endsWith(f.replace(/^o/, '')) || (f[0] === 'i' && /i$/.test(r)) ? null : r + fin, gs);
      }
      for (const [f, sens] of SAVP[d]) add('nom', f, sens + ' en ' + f + '-', w.startsWith(f) ? null : (/o$/.test(f) && /^[aeiouyàâéèêîôûœ]/.test(w) ? f.slice(0, -1) : f) + w, g);
    }
    // Racines savantes du mot : tête, céphalalgie, céphalite ; cerveau, encéphalite.
    for (const d of doms) for (const R of RACS[d]) if (R.nom === w) for (const e of doms) for (const [f, sens, gs] of SAVS[e]) { const n = out.length; add('nom', f, sens + ' en -' + f + ', sur ' + R.id + '-', joint(R.id, f), gs); if (out.length > n) out[n].rac = R.id; }
  }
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
    // Un mot bâti sur une racine savante (céphalite) ne prend plus que les renforts d'office (maxicéphalite).
    for (const e of derive(d.t, { cat: catOf(d), genre: d.g, chaine: [...chain, d.f], savant: d.rac ? false : opt.savant })) {
      if (e.f === 'pluriel' || e.f === 'féminin' || seen.has(e.t)) continue;
      seen.add(e.t); out.push({ ...e, proc: d.proc + ', puis ' + e.proc, via: d.t, fs: [d.f, e.f] });
    }
  }
  return out;
}
// ---------- parasynthétiques ----------
// Un parasynthétique naît d'un préfixe et d'un suffixe ajoutés d'un coup à une base : dératiser, embarquer.
// Ici la base est un groupe nominal entier, agglutiné : des adjectifs, un nom et son complément, ou une tournure
// toute faite (« sclérose en plaques »). Le dernier mot prend la terminaison -er, ce qui précède se fige en préfixe,
// et le tout se conjugue, sur le modèle de « Quand te dégrosgrasgrandgraindorgeras-tu ? ».
// L : lexique {NM, NF, ADJ:[{m,f}]} aux entrées {t, p, ph} ; T : sons visés ; R : tirage pseudo-aléatoire.
// opt.termes ajuste un à un les termes de la formule, après le tirage : base ('mots' ou 'tournure'), domaine
// ('med' ou 'tech'), adjs, nom, genre, lien, comp, tournure, pre, en, pronom, verbe, question, temps. Le résultat rend
// les termes retenus (termes), pour qu'une page les montre et les laisse changer.
// opt.tirage : les listes {NM, NF, ADJ} où le germe tire ses mots (un champ de sens, par exemple) ; L sert toujours à lire.
const VOWI = /^[aeiouyàâéèêëîïôûœh]/;
// Mots-outils d'un groupe nominal : prononciation, élision, liaison.
const OUTILS = { de: { p: 'də', el: "d'", pe: 'd' }, du: { p: 'dy' }, des: { p: 'de', lz: 'dez‿' }, 'à': { p: 'a' }, au: { p: 'o' }, aux: { p: 'o', lz: 'oz‿' },
  en: { p: 'ɑ̃', lz: 'ɑ̃n‿' }, le: { p: 'lə', el: "l'", pe: 'l' }, la: { p: 'la', el: "l'", pe: 'l' }, les: { p: 'le', lz: 'lez‿' }, sans: { p: 'sɑ̃', lz: 'sɑ̃z‿' },
  sur: { p: 'syʁ' }, sous: { p: 'su', lz: 'suz‿' }, par: { p: 'paʁ' }, pour: { p: 'puʁ' }, avec: { p: 'avɛk' }, contre: { p: 'kɔ̃tʁ' }, entre: { p: 'ɑ̃tʁ' },
  chez: { p: 'ʃe', lz: 'ʃez‿' }, dans: { p: 'dɑ̃', lz: 'dɑ̃z‿' }, et: { p: 'e' } };
// Le pluriel d'une tournure s'arrête au premier de ces mots : des scléroses en plaques.
const ARRET = new Set('de du des à au aux en sans sur sous par pour avec contre entre chez dans'.split(' '));
const LIENS = ['de', 'à', 'en', 'sans', 'sur', 'pour', 'contre', ''];
// Sujet : personne, puis sujet de la question qui lui répond (je, tu ; nous, vous).
const SUJETS = { je: [0, 'tu'], tu: [1, 'je'], il: [2, 'il'], elle: [2, 'elle'], on: [2, 'on'], nous: [3, 'vous'], vous: [4, 'nous'], ils: [5, 'ils'], elles: [5, 'elles'] };
const SUJP = { je: ['ʒə', 'ʒ'], tu: ['ty'], il: ['il'], elle: ['ɛl'], on: ['ɔ̃', 'ɔ̃n‿'], nous: ['nu', 'nuz‿'], vous: ['vu', 'vuz‿'], ils: ['il', 'ilz‿'], elles: ['ɛl', 'ɛlz‿'] };
const SUJI = { je: 'ʒə', tu: 'ty', il: 'til', elle: 'tɛl', on: 'tɔ̃', nous: 'nu', vous: 'vu', ils: 'til', elles: 'tɛl' };
// Préfixe : forme et son devant consonne, puis devant voyelle.
const PREFIXES = { 'dé': ['dé', 'de', 'dés', 'dez'], 'dés': ['dés', 'dez', 'dés', 'dez'], re: ['re', 'ʁə', 'ré', 'ʁe'], sur: ['sur', 'syʁ', 'sur', 'syʁ'], 'pré': ['pré', 'pʁe', 'pré', 'pʁe'], '': ['', '', '', ''] };
// Question, sa prononciation, puis le lien de la réponse : « Quand… ? — … quand tous les … se seront … ».
// Dernier champ : 'subj' (se soient), 'rel' (avec tous les … qui se seront …), 'si' (question sans mot, se sont).
const QUESTIONS = [['quand', 'kɑ̃', 'quand', 'kɑ̃'], ['comment', 'kɔmɑ̃', 'comme', 'kɔm'], ['pourquoi', 'puʁkwa', 'parce que', 'paʁs kə'], ['où', 'u', 'là où', 'la u'],
  ['combien de fois', 'kɔ̃bjɛ̃ də fwa', 'autant de fois que', 'otɑ̃ də fwa kə'], ['à quelle heure', 'a kɛl œʁ', "à l'heure où", 'a lœʁ u'], ['quel jour', 'kɛl ʒuʁ', 'le jour où', 'lə ʒuʁ u'],
  ["jusqu'à quand", 'ʒyska kɑ̃', "jusqu'à ce que", 'ʒyska sə kə', 'subj'], ['dans combien de temps', 'dɑ̃ kɔ̃bjɛ̃ də tɑ̃', 'dès que', 'dɛ kə'],
  ['avec qui', 'avɛk ki', 'avec', 'avɛk', 'rel'], ['pour qui', 'puʁ ki', 'pour', 'puʁ', 'rel'], ['', '', 'si', 'si', 'si']];
// Temps de la question et de la réponse : formes simples (pc : passé composé), puis l'auxiliaire qui marque
// l'antériorité dans la réponse (« quand tous les … se seront … »), après « si », et après « jusqu'à ce que ».
const AUXQ = { sont: ['sɔ̃', 'sɔ̃t‿'], seront: ['səʁɔ̃', 'səʁɔ̃t‿'], 'étaient': ['etɛ', 'etɛt‿'], furent: ['fyʁ', 'fyʁt‿'], seraient: ['səʁɛ', 'səʁɛt‿'], soient: ['swa', 'swat‿'], fussent: ['fys', 'fyst‿'] };
const TEMPSQ = { futur: ['fut', 'seront', 'sont', 'soient'], 'présent': ['pres', 'sont', 'sont', 'soient'], imparfait: ['impf', 'étaient', 'étaient', 'soient'], 'passé simple': ['ps', 'furent', 'étaient', 'fussent'],
  'passé composé': ['pc', 'sont', 'sont', 'soient'], conditionnel: ['cond', 'seraient', 'étaient', 'soient'] };
// Accord du participe avec le sujet, au passé composé : masculin singulier, masculin pluriel, féminin singulier, féminin pluriel.
const ACCORD = { je: 0, tu: 0, il: 0, elle: 2, on: 0, nous: 1, vous: 1, ils: 1, elles: 3 };
// Tournures toutes faites, médicales et techniques : genre puis groupe nominal.
const LISTES = D.TOUR;
const FORMULE = { pronoms: Object.keys(SUJETS), questions: QUESTIONS.map(q => q[0]), prefixes: Object.keys(PREFIXES), liens: LIENS, verbes: ['être', 'avoir'], temps: Object.keys(TEMPSQ), tournures: Object.fromEntries(Object.keys(LISTES).map(d => [d, LISTES[d].map(x => x.t)])) };
const nettoie = s => String(s == null ? '' : s).toLowerCase().replace(/[’`]/g, "'").replace(/[^a-zàâäéèêëîïôöûüùçœæ' -]/g, ' ').replace(/\s+/g, ' ').trim();
function parasynthetique(L, T, R, opt = {}) {
  const U = opt.termes || {};
  const sc = e => { let n = 0; for (const x of e.ph) if (T.has(x)) n++; return n + (T.has(e.ph[0]) ? 2 : 0) + R() * 0.9; };
  const best = (arr, k, ok = () => true) => arr.filter(ok).map(e => [sc(e.m || e), e]).sort((a, b) => b[0] - a[0]).slice(0, k).map(x => x[1]);
  // Tirage : toujours le même pour un germe, que des termes soient ajustés ou non.
  const g0 = R() < .5 ? 'm' : 'f', TL = opt.tirage || L;
  const nouns = g0 === 'm' ? TL.NM : TL.NF, oneWord = e => !/[\s'-]/.test(e.t);
  const head0 = best(nouns, 1, oneWord)[0];
  const tail0 = best([...TL.NM, ...TL.NF], 1, e => oneWord(e) && e !== head0 && !/(?:er|ir)$/.test(e.t))[0];
  const na = opt.adj || 3;
  const pool = best(TL.ADJ, 8, a => oneWord(a.m) && oneWord(a.f));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const adjs0 = pool.slice(0, na);
  // Mots du lexique ou mots libres : prononciation, genre, singulier.
  const adjDe = t => L.ADJ.find(a => a.m.t === t || a.f.t === t);
  const genreNom = t => L.NF.some(e => e.t === t) ? 'f' : L.NM.some(e => e.t === t) ? 'm' : null;
  const lex = t => { const e = L.NF.find(x => x.t === t) || L.NM.find(x => x.t === t); if (e) return e.p; const a = adjDe(t); return a ? (a.m.t === t ? a.m : a.f).p : null; };
  const sing = t => lex(t) !== null ? t : /[sx]$/.test(t) && lex(t.slice(0, -1)) !== null ? t.slice(0, -1) : /aux$/.test(t) && lex(t.slice(0, -3) + 'al') !== null ? t.slice(0, -3) + 'al' : /(?:[^aeiouys]|e)s$/.test(t) && t.length > 3 ? t.slice(0, -1) : t;
  const apiDe = t => { let p = lex(t); if (p === null && /[sx]$/.test(t)) p = lex(t.slice(0, -1)); return p === null ? g2p(t) : p; };
  const mot = e => ({ t: e.t, p: e.p, j: ' ' });
  const lire = s => {
    const out = [];
    for (const bloc of nettoie(s).replace(/(^|[\s-])([dl])'/g, "$1$2' ").split(' ')) {
      const parts = bloc.split('-').filter(Boolean);
      parts.forEach((x, k) => {
        const j = k < parts.length - 1 ? '-' : ' ', o = x === "d'" ? 'de' : x === "l'" ? 'le' : OUTILS[x] ? x : null, t = x.replace(/'/g, '');
        if (o) out.push({ t: o, ...OUTILS[o], outil: 1, j }); else if (t) out.push({ t, p: apiDe(t), j });
      });
    }
    return out;
  };
  const tour = U.base === 'tournure', MF = x => x === 'm' || x === 'f';
  let ws, np, g, adjs = [], head, tail, lien = '', domaine = LISTES[U.domaine] ? U.domaine : U.domaine === 'tech' && LISTES.meca ? 'meca' : Object.keys(LISTES)[0] || '', tournure = '', nom = '', comp = '';
  if (tour) {
    let txt = nettoie(U.tournure), ge = null;
    if (!txt) {
      if (!domaine) return null;
      const ph = opt.ph || (p => [...p]), note = x => { const s = ph(lire(x.t).map(w => w.p).join('')); return s.filter(y => T.has(y)).length + (T.has(s[0]) ? 2 : 0) + R() * 0.9; };
      const x = LISTES[domaine].map(x => [note(x), x]).sort((a, b) => b[0] - a[0])[0][1]; txt = x.t; ge = x.g;
    } else for (const d in LISTES) { const x = LISTES[d].find(x => x.t === txt); if (x) { ge = x.g; domaine = d; } }
    ws = lire(txt); if (!ws.length) return null;
    np = ws.findIndex(w => w.outil && ARRET.has(w.t)); if (np < 0) np = ws.length;
    g = MF(U.genre) ? U.genre : ge || genreNom(ws[0].t) || genreDe(ws[0].t);
    tournure = txt; head = ws[0]; tail = ws[ws.length - 1];
  } else {
    const hs = U.nom !== undefined && lire(U.nom).length ? lire(U.nom) : [mot(head0)], libre = hs[0].t !== head0.t;
    g = MF(U.genre) ? U.genre : libre ? genreNom(hs[0].t) || genreDe(hs[0].t) : g0;
    adjs = Array.isArray(U.adjs) ? U.adjs.flatMap(a => lire(a)).slice(0, 6).map(w => { const a = adjDe(w.t); return a ? mot(a[g] || a.m) : w; }) : adjs0.map(a => mot(a[g] || a.m));
    const cs = U.comp !== undefined ? lire(U.comp) : [mot(tail0)];
    lien = U.lien === undefined ? 'de' : LIENS.includes(U.lien) ? U.lien : '';
    ws = [...adjs, ...hs, ...(cs.length && lien ? [{ t: lien, ...OUTILS[lien], outil: 1, j: ' ' }] : []), ...cs];
    np = adjs.length + hs.length; const k = ws.findIndex(w => w.outil && ARRET.has(w.t)); if (k >= 0 && k < np) np = k;
    head = hs[0]; tail = cs.length ? cs[cs.length - 1] : hs[hs.length - 1];
    nom = hs.map((w, i) => w.t + (i < hs.length - 1 ? w.j : '')).join(''); comp = U.comp !== undefined ? nettoie(U.comp) : tail0.t;
  }
  // Agglutination : le dernier mot, au singulier, donne le verbe ; les autres se soudent devant lui.
  // Un participe épithète rend son verbe (bras cassé, se casser), un infinitif reste tel quel (fer à souder).
  const der = ws[ws.length - 1], avant = ws[ws.length - 2];
  let racine = sing(der.t), inf;
  if (/ée?$/.test(racine) && avant && !avant.outil && (tour || !genreNom(racine)) && simple(racine.replace(/ée?$/, 'er'))) inf = racine.replace(/ée?$/, 'er');
  else {
    const cat = genreNom(racine) ? 'n' : adjDe(racine) ? 'adj' : 'n';
    // Un nom en -ée garde un seul e devant -er (bouée, bouéer, comme créer).
    inf = /ée$/.test(racine) ? racine.slice(0, -1) + 'er' : cat === 'n' && /iel$/.test(racine) ? racine + 'ler' : verbe(racine, cat);
    if (!inf) inf = racine;
  }
  if (!simple(inf)) inf = simple(racine + 'er') ? racine + 'er' : null;
  if (!inf) return null;
  const colle = (w, nx) => {
    const v = vInit(nx.t);
    if (w.el && v) return { t: w.el.slice(0, -1), p: w.pe };
    if (w.lz && v) return { t: w.t, p: w.lz.replace('‿', '') };
    return { t: v && /(?:[bdfhj-np-tv-xz]|[gq]u)e$/.test(w.t) ? w.t.slice(0, -1) : w.t, p: w.p };
  };
  const corps = ws.slice(0, -1).map((w, i) => colle(w, ws[i + 1])), prem = ws.length > 1 ? ws[0].t : inf;
  const en = (U.en === undefined ? tour : U.en) ? (/^[bmp]/.test(prem) ? { t: 'em', p: 'ɑ̃' } : vInit(prem) ? { t: 'en', p: 'ɑ̃n' } : { t: 'en', p: 'ɑ̃' }) : null;
  // dé- devient dés- devant une voyelle, sauf devant en- (déen…) ; re- devient ré- devant toute voyelle.
  const pk = Object.prototype.hasOwnProperty.call(PREFIXES, U.pre) ? U.pre : 'dé', px = PREFIXES[pk];
  const voy = en ? pk === 're' : pk === 're' ? vInit(prem) : VOWI.test(prem);
  const pre = { t: px[voy ? 2 : 0] + (en ? en.t : '') + corps.map(c => c.t).join(''), p: NFD(px[voy ? 3 : 1] + (en ? en.p : '') + corps.map(c => c.p).join('')) };
  const C = conjugue(inf, { pre, genre: g });
  if (!C) return null;
  const Tv = simple(inf), form = (tense, i) => W(Tv, tense, i, pre);
  // Les trois phrases : le sujet affirme, la question lui répond à l'autre personne, puis il promet.
  const sk = SUJETS[U.pronom] ? U.pronom : 'je', [si, miroir] = SUJETS[sk], sj = SUJETS[miroir][0];
  const vb = U.verbe === 'avoir' || U.verbe === 'être' ? U.verbe : tour && (D.cats.find(x => x.id === domaine) || {}).verbe === 'avoir' ? 'avoir' : 'être';
  const Q = QUESTIONS.find(q => q[0] === U.question) || QUESTIONS[0];
  const sujet = k => { const [a, b] = SUJP[k]; return k === 'je' ? { t: 'je', p: a, el: "j'", pe: b } : { t: k, p: a, lz: b || null }; };
  const pl = (e, k) => { if (k >= np) return e; const t = pluriel(e.t); return { ...e, t, p: t === e.t || t === e.t + 's' || t === e.t + 'x' ? e.p : NFD(g2p(t)) }; };
  const plw = ws.map(pl), plur = vb === 'être' && si >= 3;
  const cop = W(vb === 'avoir' ? AV : ET, 'pres', si), lzc = { suis: 'z', est: 't', sont: 't', ont: 't' }[cop.t]; if (lzc) cop.lz = cop.p + lzc + '‿';
  const det = plur ? (adjs.length ? { t: 'de', p: 'də', el: "d'", pe: 'd' } : { t: 'des', p: 'de', lz: 'dez‿' }) : g === 'f' ? { t: 'une', p: 'yn' } : { t: 'un', p: 'œ̃', lz: 'œ̃n‿' };
  const les = { t: 'les', p: 'le', lz: 'lez‿' }, tous = g === 'f' ? { t: 'toutes', p: 'tut', lz: 'tutz‿' } : { t: 'tous', p: 'tu' };
  // Temps : la question et la réponse au temps choisi ; l'auxiliaire de la fin marque ce qui a dû se passer avant.
  let tk = Object.prototype.hasOwnProperty.call(TEMPSQ, U.temps) ? U.temps : 'futur';
  if (tk !== 'passé composé' && !(form(TEMPSQ[tk][0], sj) && form(TEMPSQ[tk][0], si))) tk = 'futur';
  const [tf, a1, a2, a3] = TEMPSQ[tk], an = Q[4] === 'subj' ? a3 : Q[4] === 'si' ? a2 : a1, aux = { t: an, p: AUXQ[an][0], lz: AUXQ[an][1] };
  const ppl = PP(Tv, g === 'f' ? 3 : 1, pre), fin = [{ t: 'se', p: 'sə', el: "s'", pe: 's' }, aux, ppl];
  const cap = (f, s) => ({ t: f.t.charAt(0).toUpperCase() + f.t.slice(1) + s, p: f.p });
  const etre = i => { const e = W(ET, 'pres', i), l = { suis: 'z', est: 't', sont: 't' }[e.t]; if (l) e.lz = e.p + l + '‿'; return e; };
  // Inversion du sujet : -t- après a ou e à la 3e personne, é devant « je » au présent (déplaqué-je).
  const inverse = f => {
    const je = miroir === 'je' && /e$/.test(f.t), t = je ? f.t.slice(0, -1) + 'é' : f.t;
    return { t: t + (/[ae]$/.test(t) && /^(?:il|elle|on)$/.test(miroir) ? '-t-' : '-') + miroir, p: f.p + (je ? 'ɛ' : '') + ' ' + SUJI[miroir] };
  };
  const pc = tk === 'passé composé';
  const s1 = phrase([sujet(sk), cop, det, ...(plur ? plw : ws)]);
  const s2 = phrase([Q[0] ? { t: Q[0], p: Q[1] } : null, refl(sj), inverse(pc ? W(ET, 'pres', sj) : form(tf, sj)), pc ? PP(Tv, ACCORD[miroir], pre) : null]);
  const s3 = phrase([sujet(sk), refl(si), ...(pc ? [etre(si), PP(Tv, ACCORD[sk], pre)] : [form(tf, si)]), { t: Q[2], p: Q[3] }, tous, les, ...plw, ...(Q[4] === 'rel' ? [{ t: 'qui', p: 'ki' }] : []), ...fin]);
  return { mot: { t: C.inf, p: C.modes[4].temps[0].formes[0].p }, inf: C.inf, pre, verbe: inf, base: { adjs, head, tail, genre: g, mots: ws.map(w => w.t) }, conj: C,
    phrases: [cap(s1, '.'), cap(s2, ' ?'), cap(s3, '.')],
    termes: { base: tour ? 'tournure' : 'mots', domaine, adjs: adjs.map(e => e.t), nom, genre: g, lien, comp, tournure, pre: pk, en: !!en, pronom: sk, verbe: vb, question: Q[0], temps: tk } };
}
const HASPI = /^h(?:a(?:[iïcgnspuv]|r(?!mo)|l(?!lu|tèr|ein)|m(?!eç))|â|eurt|i(?:bou|ss|c$|d|ér)|on[tg]|ur|ou|ér(?:os$|on|i[sc])|u[aeé]|oq|upp|utt|ul[ou]|ubl|umer|ord|ott|ob|occ|oaz|eau|enn|och|ock|omar|éler|ê)/;

return {g2p,api,simple,conjugue,derive,combine,catOf,pluriel,feminin,adverbe,verbe,parasynthetique,FORMULE,SAVANTS,genreDe,joint,hasp:t=>HASPI.test(t)};
})();
// ===== Lexique : des racines, pas des formes =====
// Chaque entrée est une graphie de base : nom au singulier, adjectif au masculin, verbe à l'infinitif.
// Féminins, pluriels, conjugaisons, adverbes en -ment, dérivés et transcriptions viennent des règles de M.
// « mot=API » : prononciation que les règles ne trouvent pas ; « |API » : variante du Québec imposée.
// Adjectifs : « + » se place devant le nom, « ~ » a un adverbe en -ment usuel, « m/f » féminin irrégulier.
const R={ADV:D.ADV.join(),ADVQ:D.ADVQ.join()};
const PRON=new Map,PRONQ=new Map;
const rd=s=>s.split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const i=x.indexOf('=');if(i<0)return x;const t=x.slice(0,i),[p,ov]=x.slice(i+1).split('|');PRON.set(t,N(p));if(ov)PRONQ.set(t,N(ov));return t});
for(const t in D.EXC)PRON.set(t,N(D.EXC[t]));
const VX=new Map(D.VX.map(([t,a,b])=>[t,[N(a),N(b)]]));
for(const[t,[a,b]]of VX)PRON.set(t,N(M.g2p(t)).replace(a,b));
const pron=t=>PRON.get(t)||N(t.split(' ').map(w=>M.g2p(w)).join(' '));
const W=t=>Object.assign(E(t,pron(t),PRONQ.get(t)),{ov:PRONQ.get(t)});
// Forme fléchie : la prononciation de la base tient tant que la graphie ne fait qu'ajouter s ou x.
const FL=(e,t)=>t===e.t?e:(t===e.t+'s'||t===e.t+'x')&&!PRON.has(t)?Object.assign(E(t,e.p,e.ov),{ov:e.ov}):W(t);
const radj=s=>s.split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const fl=x.match(/^[+~]*/)[0];x=x.slice(fl.length);const[m,f]=x.split('/'),mt=rd(m)[0],ft=f?rd(f)[0]:M.feminin(mt);return {pre:fl.includes('+'),adv:fl.includes('~'),m:W(mt),f:W(ft)}});
const rv=(s,tr)=>rd(s).filter(t=>M.simple(t)).map(t=>Object.assign(W(t),{inf:t,tr}));
const uniq=a=>{const s=new Set;return a.filter(e=>{const k=e.t;if(s.has(k))return false;s.add(k);return true})};
const advOf=A=>A.filter(a=>a.adv).map(a=>W(M.adverbe(a.m.t)));
// Lecture des champs : les racines par catégorie et, pour chaque graphie, son champ et ses champs secondaires.
const CHAMPS=[],SEMR=new Map,RL={NM:[],NF:[],ADJ:[],VT:[],VI:[],NMQ:[],NFQ:[],ADJQ:[],VTQ:[],VIQ:[]};
{const K={m:'NM',f:'NF',a:'ADJ',t:'VT',i:'VI'},ix={},vu={};
 for(const f of D.champs)ix[f.c]=CHAMPS.push({c:f.c,nom:f.nom,liens:f.liens})-1;
 for(const f of CHAMPS)f.liens=f.liens.map(x=>[ix[x[0]],+x[1]/10]);
 for(const l of D.lex){
  const c=ix[l.c],k=K[l.k]+(l.q?'Q':''),a=RL[k],S=vu[k]||(vu[k]=new Set);
  for(const it of l.items){
   const m=it.match(/^(.*?)(?::(\p{L}+))?$/u),ts=m[1].replace(/^[+~]*/,'').split('/').map(x=>x.split('=')[0]);
   // Un mot repris (autre champ, autre catalogue) n'entre qu'une fois dans sa liste : il y gagne un champ secondaire.
   if(!S.has(ts[0])){S.add(ts[0]);a.push(m[1])}
   let r=SEMR.get(ts[0]);if(!r)r={h:c,s:new Set};else if(r.h!==c)r.s.add(c);
   if(m[2])for(const t of m[2])if(ix[t]!==undefined&&ix[t]!==r.h)r.s.add(ix[t]);
   for(const t of ts)SEMR.set(t,r)}}}
// ===== Micro base vectorielle : le sens des mots =====
// Un mot est un vecteur sur les axes des champs : 1 sur son champ, SEC sur ses champs secondaires, puis diffusion
// vers les champs liés (LK). La proximité de deux mots est le cosinus de leurs vecteurs. Rien d'appris : tout se lit
// dans le lexique ci-dessus. Un mot dérivé hérite du vecteur de sa racine.
const NCH=CHAMPS.length,SEC=.6;
const LK=CHAMPS.map((f,i)=>{const r=new Float32Array(NCH);r[i]=1;return r});
CHAMPS.forEach((f,i)=>{for(const[j,w]of f.liens){LK[i][j]=Math.max(LK[i][j],w);LK[j][i]=Math.max(LK[j][i],w)}});
const LK2=LK.map(a=>{const r=new Float32Array(NCH);for(let j=0;j<NCH;j++){let t=0;for(let k=0;k<NCH;k++)t+=a[k]*LK[k][j];r[j]=t}return r});
// Forme creuse [champ, poids, …] : seuls les champs du mot, avec des poids tels que le vecteur diffusé soit de norme 1.
const creux=r=>{if(r.v)return r.v;const a=[r.h,1];for(const j of r.s)a.push(j,SEC);let n=0;for(let i=0;i<a.length;i+=2)for(let j=0;j<a.length;j+=2)n+=a[i+1]*a[j+1]*LK2[a[i]][a[j]];n=Math.sqrt(n);for(let i=1;i<a.length;i+=2)a[i]/=n;return r.v=a};
const dense=sv=>{const d=new Float32Array(NCH);for(let i=0;i<sv.length;i+=2){const r=LK[sv[i]],w=sv[i+1];for(let j=0;j<NCH;j++)d[j]+=w*r[j]}return d};
const svOf=t=>{const r=SEMR.get(t);return r?creux(r):undefined};
const avecSens=e=>Object.assign(e,{sv:svOf(e.inf||e.t)});
const sensAdj=A=>A.map(a=>{const sv=svOf(a.m.t);a.sv=a.m.sv=a.f.sv=sv;if(!SEMR.has(a.f.t))SEMR.set(a.f.t,SEMR.get(a.m.t));return a});
const NM=rd(RL.NM.join()).map(W).map(avecSens),NF=rd(RL.NF.join()).map(W).map(avecSens),ADJ=sensAdj(radj(RL.ADJ.join())),VT=rv(RL.VT.join(),1).map(avecSens),VI=rv(RL.VI.join(),0).map(avecSens),ADV=[...rd(R.ADV).map(W),...advOf(ADJ)];
const NMQ=rd(RL.NMQ.join()).map(W).map(avecSens),NFQ=rd(RL.NFQ.join()).map(W).map(avecSens),ADJQ=sensAdj(radj(RL.ADJQ.join())),VTQ=rv(RL.VTQ.join(),1).map(avecSens),VIQ=rv(RL.VIQ.join(),0).map(avecSens),ADVQ=[...rd(R.ADVQ).map(W),...advOf(ADJQ)];
const LX={fr:{NM,NF,ADJP:ADJ.filter(a=>a.pre),ADJN:ADJ.filter(a=>!a.pre),VT,VI,ADV},
 qc:{NM:uniq([...NM,...NMQ]),NF:uniq([...NF,...NFQ]),ADJP:ADJ.filter(a=>a.pre),ADJN:[...ADJ.filter(a=>!a.pre&&!ADJQ.some(b=>b.m.t===a.m.t)),...ADJQ],VT:uniq([...VT,...VTQ]),VI:uniq([...VI,...VIQ]),ADV:uniq([...ADV,...ADVQ])}};
// Un jeu de catalogues trop pauvre ne donne pas de moteur : la page garde alors le précédent.
for(const [k,n,nom] of [['NM',20,'noms masculins'],['NF',20,'noms féminins'],['ADJN',20,'adjectifs placés après le nom'],['ADJP',3,'adjectifs placés devant le nom (+)'],['VT',10,'verbes transitifs'],['VI',10,'verbes intransitifs'],['ADV',3,'locutions ou adjectifs à adverbe (~)']])
  if(LX.fr[k].length<n)throw new Error(`catalogues trop pauvres : ${LX.fr[k].length} ${nom}, il en faut au moins ${n}`);
if(CHAMPS.length<2||!D.PR.fr.length)throw new Error('catalogues trop pauvres : il faut au moins deux champs de sens et un jeu de sons');
const PREPS=`sur=syʁ,sous=su~z,dans=dɑ̃~z,avec=avɛk,sans=sɑ̃~z,vers=vɛʁ,pour=puʁ,chez=ʃe~z,contre=kɔ̃tʁ,derrière=dɛʁjɛʁ,devant=dəvɑ̃,près de=pʁɛ də~de,loin de=lwɛ̃ də~de,autour de=otuʁ də~de,à côté de=a kote də~de`.split(',').map(x=>{const[a,b]=x.split('~');const e=list(a)[0];if(b==='de')e.de=1;else if(b)e.lz=b;return e});
const DE=Object.assign(E('de','də'),{de:1});
const CJ={et:E('et','e'),mais:E('mais','mɛ'),puis:E('puis','pɥi'),si:E('si','si'),alors:E('alors','alɔʁ'),car:E('car','kaʁ')};
const LINK=['et','mais','puis','alors','car'];
const dt=(t,p,vt,vp,lz)=>({...E(t,p),vt,vp:vp&&N(vp),lz});
const DET={m:[dt('le','lə',"l'",'l'),dt('un','œ̃','un','œ̃n','n'),dt('ce','sə','cet','sɛt'),dt('mon','mɔ̃','mon','mɔ̃n','n'),dt('son','sɔ̃','son','sɔ̃n','n'),dt('ton','tɔ̃','ton','tɔ̃n','n'),dt('chaque','ʃak')],
 f:[dt('la','la',"l'",'l'),dt('une','yn'),dt('cette','sɛt'),dt('ma','ma','mon','mɔ̃n','n'),dt('sa','sa','son','sɔ̃n','n'),dt('ta','ta','ton','tɔ̃n','n'),dt('chaque','ʃak')],
 p:[dt('les','le','les','lez','z'),dt('des','de','des','dez','z'),dt('ces','se','ces','sez','z'),dt('mes','me','mes','mez','z'),dt('ses','se','ses','sez','z'),dt('tes','te','tes','tez','z')]};

const nasq=k=>toks(k).map(s=>NAS[s]||s);
const PR={fr:D.PR.fr,qc:[...D.PR.qc,...D.PR.fr.map(([k,d,c])=>[nasq(k).join(' '),d,c])]};
const PRESETS={};for(const v in PR)PRESETS[v]=PR[v].map(([t,d,cat])=>({t:toks(t),d,k:toks(t).join(' '),cat}));
const ALLV={};for(const v of ['fr','qc']){const L=LX[v];ALLV[v]=uniq([...L.NM,...L.NF,...[...L.ADJN,...L.ADJP].flatMap(a=>a.m.t===a.f.t?[a.m]:[a.m,a.f]),...L.VT,...L.VI,...L.ADV])}
const count=(p,v)=>ALLV[v].filter(e=>(v==='qc'?e.phq:e.ph).includes(p)).length;
// Retour vers la France : une voyelle longue ou une diphtongue redevient sa voyelle de base.
const BASE=Object.fromEntries([['aɛ̯','ɛ'],['ɑʊ̯','ɑ'],['ɑɔ̯','ɔ'],['oʊ̯','o'],['øʏ̯','ø'],['aœ̯','œ'],['ẽɪ̯̃','ẽ'],['õʊ̯̃','õ'],['œ̃ʏ̯̃','œ̃']].map(([a,b])=>[N(a),N(b)]));
const mapVar=(p,to)=>{if(to==='qc')return NAS[p]||p;p=BASE[p]||p.replace(/ː$/,'');const r=Object.entries(NAS).find(([a,b])=>b===p);return r?r[0]:p};

// ===== Articulation : où et comment chaque son se fait dans la bouche =====
// Consonnes : lieu de 0 (les deux lèvres) à 6 (luette), mode, voisement, lèvres arrondies.
// Voyelles : hauteur de 0 (fermée) à 3 (ouverte), lieu 0 avant, 1 centre, 2 arrière, lèvres arrondies, nasale, relâchée.
// Une voyelle longue ou une diphtongue du Québec prend les traits de son premier élément, plus sa durée (1 longue,
// 2 diphtongue, avec sa voyelle d'arrivée). Ces traits vont avec les inventaires de sons : ils restent dans le code, pas dans les catalogues.
const LIEUX=['les deux lèvres','lèvre et dents','pointe de la langue','lame de la langue','palais','voile du palais','luette'];
const MODES={occ:'occlusive',aff:'affriquée',fri:'fricative',nas:'nasale',liq:'liquide',gli:'semi-voyelle'},HAUTEURS=['fermée','mi-fermée','mi-ouverte','ouverte'],AVANT=['avant','centrale','arrière'];
const ARTC={},ARTV={},ARTX=new Map;
for(const s of 'p 0 occ 0,b 0 occ 1,t 2 occ 0,d 2 occ 1,k 5 occ 0,g 5 occ 1,f 1 fri 0,v 1 fri 1,s 2 fri 0,z 2 fri 1,ʃ 3 fri 0 1,ʒ 3 fri 1 1,m 0 nas 1,n 2 nas 1,ɲ 4 nas 1,ʁ 6 liq 1,l 2 liq 1,j 4 gli 1,w 5 gli 1 1,ɥ 4 gli 1 1,t͡s 2 aff 0,d͡z 2 aff 1,t͡ʃ 3 aff 0 1,d͡ʒ 3 aff 1 1'.split(',')){const [p,l,m,x,r]=s.split(' ');ARTC[N(p)]={c:1,l:+l,m,x:+x,r:+(r||0)}}
for(const s of 'i 0 0 0,y 0 0 1,u 0 2 1,e 1 0 0,ø 1 0 1,o 1 2 1,ɛ 2 0 0,œ 2 0 1,ɔ 2 2 1,a 3 0 0,ɑ 3 2 0,ə 2 1 1,ɪ 0 0 0 0 1,ʏ 0 0 1 0 1,ʊ 0 2 1 0 1,ɑ̃ 3 2 0 1,ɔ̃ 2 2 1 1,ɛ̃ 2 0 0 1,œ̃ 2 0 1 1,ã 3 0 0 1,ẽ 1 0 0 1,õ 1 2 1 1'.split(',')){const [p,h,l,r,n,t]=s.split(' ');ARTV[N(p)]={c:0,h:+h,l:+l,r:+r,n:+(n||0),t:+(t||0),d:0}}
// Traits d'un son, ou rien pour un son hors table.
function trait(p){
  let f=ARTX.get(p);if(f!==undefined)return f;
  const brut=p;p=N(p);f=ARTC[p]||ARTV[p]||null;
  if(!f){const dur=p.includes('\u032f')?2:p.endsWith('ː')?1:0,un=p[0]+(p[1]==='\u0303'?p[1]:''),b=dur&&ARTV[un];if(b)f=dur===2?{...b,d:2,z:p.slice(un.length)}:{...b,d:1}}
  ARTX.set(p,f);if(brut!==p)ARTX.set(brut,f);return f}
// Nombre de traits qui séparent deux sons : 0 pour le même son, 9 entre une consonne et une voyelle. Deux consonnes se
// distinguent par le lieu, le mode et le voisement (et l'arrondi des lèvres entre semi-voyelles) ; deux voyelles par la
// hauteur (un ou deux crans), le lieu, l'arrondi, la nasalité, le relâchement, la durée et, entre deux diphtongues,
// la voyelle d'arrivée.
function ecart(a,b){
  const x=trait(a),y=trait(b);if(!x||!y||x.c!==y.c)return 9;
  if(x.c)return (x.l!==y.l)+(x.m!==y.m)+(x.x!==y.x)+(x.m==='gli'&&y.m==='gli'&&x.r!==y.r);
  return Math.min(2,Math.abs(x.h-y.h))+(x.l!==y.l)+(x.r!==y.r)+(x.n!==y.n)+(x.t!==y.t)+(x.d!==y.d)+(x.d===2&&y.d===2&&x.z!==y.z)}
// Risque de confusion entre deux sons qui se suivent à la même place de syllabe : maximal à un trait d'écart
// (s et ʃ, y et u, t et k), moindre à deux, nul pour le même son ou pour deux sons sans rapport.
function confusion(a,b){
  const e=ecart(a,b);if(e===1){const x=trait(a),y=trait(b);return x.c&&Math.abs(x.l-y.l)>1?.8:1}
  return e===2?.4:0}
// Trajet de la bouche d'un son au suivant, de 0 à 1 : distance entre les lieux et mouvement des lèvres pour deux
// consonnes ; hauteur, lieu et lèvres pour deux voyelles (a puis ou : 1).
function trajet(a,b){
  const x=trait(a),y=trait(b);if(!x||!y||x.c!==y.c)return 0;
  if(x.c)return Math.min(1,Math.abs(x.l-y.l)/5+(x.r!==y.r?.2:0));
  return (Math.abs(x.h-y.h)/3+Math.abs(x.l-y.l)/2+(x.r!==y.r?1:0))/3}
// Description d'un son en clair, pour la page.
function decrit(p){
  const f=trait(p);if(!f)return '';
  if(f.c)return `${MODES[f.m]} ${f.x?'voisée':'sourde'}, ${LIEUX[f.l]}${f.r?', lèvres arrondies':''}`;
  return `voyelle ${HAUTEURS[f.h]} ${AVANT[f.l]}, lèvres ${f.r?'arrondies':'étirées'}${f.n?', nasale':''}${f.t?', relâchée':''}${f.d===1?', longue':f.d===2?', diphtonguée':''}`}
// Syllabes d'une suite de sons dite d'un seul souffle : {o attaque, n noyau, c coda}. L'attaque prend le plus de
// consonnes possible : une consonne, précédée d'une occlusive ou d'une fricative si c'est une liquide (tʁ, pl, mais
// ni tl ni dl), suivie de semi-voyelles (pj, tʁw, fʁɥ) ; le reste ferme la syllabe d'avant. Les consonnes d'avant la
// première voyelle vont à son attaque, celles d'après la dernière à sa coda. Sans voyelle : une seule attaque, sans noyau.
const OBS=new Set(['occ','fri','aff']);
function syllabes(ph){
  const nu=[],md=i=>{const f=ARTC[ph[i]];return f?f.m:''};
  for(let i=0;i<ph.length;i++)if(VOW.has(ph[i]))nu.push(i);
  if(!nu.length)return ph.length?[{o:ph.slice(),n:'',c:[]}]:[];
  const S=[];let d=0;
  for(let j=0;j<nu.length;j++){
    const k=nu[j],nx=j+1<nu.length?nu[j+1]:ph.length;let a=nx;
    if(j+1<nu.length){
      while(a-1>k&&md(a-1)==='gli')a--;
      if(a-1>k){if(md(a-1)==='liq'&&a-2>k&&OBS.has(md(a-2))&&!(ph[a-1]==='l'&&(ph[a-2]==='t'||ph[a-2]==='d')))a-=2;else if(a===nx||md(a-1)!=='gli')a--}
    }
    S.push({o:ph.slice(d,k),n:ph[k],c:ph.slice(k+1,a)});d=a}
  return S}
// Sons à un trait d'écart des sons donnés, dans l'inventaire de la variante : de quoi élargir un jeu de sons.
function proches(sons,v='fr'){
  const q=v==='qc'?'qc':'fr',S=new Set((sons||[]).map(N)),out=[];
  for(const [p] of [...INV[q].c,...INV[q].v])if(!S.has(p)){const de=[...S].filter(s=>ecart(s,p)===1);if(de.length)out.push({p,de})}
  return out}
// ===== Enchaînement articulatoire (réglage art) =====
// Sons en jeu : les sons visés, ou tout l'inventaire quand rien n'est visé. A.K donne ce que vaut le passage d'un son
// en jeu à un autre : le risque de confusion (écarts fins) ou le trajet de la bouche (grands trajets). Deux sons du
// même groupe valent au moins 0,5 : la personne les a mis ensemble pour les opposer.
function jeu(G,T,I,grand){
  const J=T.size?[...T]:[...I],n=J.length,ix=new Map(J.map((p,i)=>[p,i])),K=new Float32Array(n*n),ens=G.map(g=>new Set(g));
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    if(i===j)continue;const a=J[i],b=J[j],x=trait(a),y=trait(b);if(!x||!y||x.c!==y.c)continue;
    let k=grand?trajet(a,b):confusion(a,b);if(k<.5&&ens.some(s=>s.has(a)&&s.has(b)))k=.5;K[i*n+j]=k}
  const cv=c=>[...T].some(p=>{const f=trait(p);return f&&f.c===c});
  return {J,n,ix,K,grand,fv:T.size?1:.5,tous:!T.size,vc:cv(1),vv:cv(0),fp:0,fm:0,fo:0,fig:false,jc:{}}}
// Ce que vaut une paire de sons en jeu qui se suivent sur la même ligne (attaques et codas, ou noyaux), à gap syllabes
// l'une de l'autre : entier dans la même syllabe ou la syllabe voisine, moitié avec une syllabe entre les deux, rien
// au-delà. Une coda compte moitié. Le même son derrière les deux (même voyelle après deux attaques, même attaque
// devant deux voyelles) ajoute 30 % : c'est là que la langue fourche le plus.
const PRES=[1,1,.5],MEME=1.3;
const paire=(A,a,b,gap)=>{const k=A.K[a.p*A.n+b.p];return k&&gap<3?k*PRES[gap]*Math.min(a.w,b.w)*(a.v&&a.v===b.v?MEME:1):0};
// Profil d'un mot dit seul : h, ses sons en jeu pesés par leur place (tête d'attaque 1, reste de l'attaque 0,7,
// noyau 1, coda 0,5) ; int, ce que valent ses paires internes (« sachant », « sèche ») ; son premier et son dernier
// événement sur chaque ligne (fc, lc : consonnes ; fv, lv : voyelles), avec le rang de leur syllabe.
function profil(A,ph){
  const S=syllabes(ph),ns=S.length,ix=A.ix;let h=0,int=0,fc=null,pc=null,fv=null,pv=null;
  for(let i=0;i<ns;i++){
    const s=S[i];let t=-1,c=-1;
    for(const p of s.o){const q=ix.get(p);if(q!==undefined){if(t<0){t=q;h++}else h+=.7}}
    for(const p of s.c){const q=ix.get(p);if(q!==undefined){if(c<0)c=q;h+=.5}}
    const q=s.n?ix.get(s.n):undefined;
    if(t>=0){const e={p:t,s:i,w:1,v:s.n};if(pc)int+=paire(A,pc,e,i-pc.s);else fc=e;pc=e}
    if(q!==undefined){h++;const e={p:q,s:i,w:1,v:s.o[0]||''};if(pv)int+=A.fv*paire(A,pv,e,i-pv.s);else fv=e;pv=e}
    if(c>=0){const e={p:c,s:i,w:.5,v:''};if(pc)int+=paire(A,pc,e,i-pc.s);else fc=e;pc=e}}
  const r={h,int,ns,len:ph.length,fc,lc:pc,fv,lv:pv};
  // Figures de diction : le mot garde ses sons et ses syllabes, et ce que valent ses amas et ses voyelles tournantes.
  if(A.fig){r.ph=ph;r.S=S;r.am=A.fm?amasMot(A,S):0;r.vo=A.fo?tourneMot(A,S):0}
  return r}
// Dernier événement de chaque ligne à la fin d'un mot, vu du mot suivant : g, syllabes entre lui et la fin.
const fin=p=>({c:p.lc&&{p:p.lc.p,w:p.lc.w,v:p.lc.v,g:p.ns-1-p.lc.s},v:p.lv&&{p:p.lv.p,w:1,v:p.lv.v,g:p.ns-1-p.lv.s}});
// Le contexte L, une fois le mot de profil p posé à sa suite.
const apres=(L,p)=>{
  const f=fin(p),loin=e=>e&&e.g+p.ns<2?{...e,g:e.g+p.ns}:null,r={c:f.c||loin(L&&L.c),v:f.v||loin(L&&L.v)};
  if(p.S){const w=L&&L.w||[];r.w=p.len>2?[p.ph,...w].slice(0,3):w;r.z=p.len?p.ph[p.len-1]:L&&L.z;r.S=[...(L&&L.S||[]),...p.S].slice(-3)}
  return r};
// Contexte à gauche du mot à tirer : dernier événement de chaque ligne dans ce qui est déjà posé (x.pile, les suites
// de mots en construction, de gauche à droite), sans remonter au-delà d'une pause ni de deux syllabes.
function gauche(x){
  const A=x.A,buf=[],P=x.pile;
  fini:for(let i=P.length-1;i>=0;i--)for(let j=P[i].length-1;j>=0;j--){
    const k=P[i][j];if(k.punct){if(k.p==='|')break fini;continue}
    for(let m=k.ph.length-1;m>=0;m--)buf.push(k.ph[m]);if(buf.length>=12)break fini}
  if(!buf.length)return null;
  const S=syllabes(buf.reverse()),ns=S.length;let c=null,v=null;
  // Figures de diction : w, les trois derniers mots d'au moins trois sons (le plus récent d'abord) ; z, le dernier son posé ;
  // S, les trois dernières syllabes.
  let w=null,z=null;
  if(A.fig){w=[];mots:for(let i=P.length-1;i>=0;i--)for(let j=P[i].length-1;j>=0;j--){
    const k=P[i][j];if(k.punct){if(k.p==='|')break mots;continue}
    if(!k.ph.length)continue;if(z===null)z=k.ph[k.ph.length-1];if(k.ph.length>2){w.push(k.ph);if(w.length>2)break mots}}}
  for(let i=ns-1;i>=0&&i>=ns-2&&!(c&&v);i--){
    const s=S[i],g=ns-1-i;
    if(!c){for(const p of s.c){const q=A.ix.get(p);if(q!==undefined){c={p:q,w:.5,v:'',g};break}}
      if(!c)for(const p of s.o){const q=A.ix.get(p);if(q!==undefined){c={p:q,w:1,v:s.n,g};break}}}
    if(!v&&s.n){const q=A.ix.get(s.n);if(q!==undefined)v={p:q,w:1,v:s.o[0]||'',g}}}
  return A.fig?{c,v,w,z,S:S.slice(-3)}:c||v?{c,v}:null}
// Ce que gagne un mot de profil p à venir après le contexte L et avant le mot de profil R : les paires qu'il forme
// avec ses voisins. Le même son répété de près, lui, coûte un peu : il repose la bouche.
const REDITE=.25;
function lie(A,L,p,R){
  let s=0;
  if(L){
    if(L.c&&p.fc){const g=L.c.g+1+p.fc.s;s+=L.c.p===p.fc.p?(g<2?-REDITE:0):paire(A,L.c,p.fc,g)}
    if(L.v&&p.fv){const g=L.v.g+1+p.fv.s;if(L.v.p!==p.fv.p)s+=A.fv*paire(A,L.v,p.fv,g)}}
  if(R){
    if(p.lc&&R.fc){const g=p.ns-p.lc.s+R.fc.s;s+=p.lc.p===R.fc.p?(g<2?-REDITE:0):paire(A,p.lc,R.fc,g)}
    if(p.lv&&R.fv){const g=p.ns-p.lv.s+R.fv.s;if(p.lv.p!==R.fv.p)s+=A.fv*paire(A,p.lv,R.fv,g)}}
  return s}
// Mesure d'une phrase entière, souffle par souffle (les mots s'enchaînent entre deux pauses) : somme des paires
// serrées, nombre de syllabes, nombre d'alternances serrées. Une alternance qui suit un son doublé (s ʃ ʃ s) compte
// moitié plus : le motif croisé piège davantage que l'aller-retour régulier.
const CROISE=1.5;
function articule(A,t){
  let a=0,ns=0,alt=0,buf=[];
  const vide=()=>{
    const S=syllabes(buf);buf=[];ns+=S.length;let pc=null,pv=null,dc=0;
    const cons=e=>{if(pc){const g=e.s-pc.s;if(pc.p===e.p){if(g<2)dc=1}else{const k=paire(A,pc,e,g);if(k){a+=k*(dc?CROISE:1);if(g<2&&k>=.4)alt++}dc=0}}pc=e};
    for(let i=0;i<S.length;i++){
      const s=S[i];let h=-1,c=-1;
      for(const p of s.o){const q=A.ix.get(p);if(q!==undefined){h=q;break}}
      for(const p of s.c){const q=A.ix.get(p);if(q!==undefined){c=q;break}}
      const q=s.n?A.ix.get(s.n):undefined;
      if(h>=0)cons({p:h,s:i,w:1,v:s.n});
      if(q!==undefined){const e={p:q,s:i,w:1,v:s.o[0]||''};if(pv&&pv.p!==q){const k=A.fv*paire(A,pv,e,i-pv.s);a+=k;if(i-pv.s<2&&k>=.4)alt++}pv=e}
      if(c>=0)cons({p:c,s:i,w:.5,v:''})}};
  for(const k of t){if(k.punct){if(k.p==='|')vide()}else for(const p of k.ph)buf.push(p)}
  vide();return {a,ns,alt}}
// Mesure articulatoire d'une suite de mots, pour la page et les tests : sons visés (ou aucun : tout l'inventaire),
// variante, écarts fins ou grands trajets. art : valeur des paires serrées par syllabe.
function mesure(tokens,{groups=[],v='fr',ecarts='fins'}={}){
  const G=groups.map(g=>g.map(N)).filter(g=>g.length),q=v==='qc'?'qc':'fr',I=new Set([...INV[q].c,...INV[q].v].map(x=>x[0]));
  const A=jeu(G,new Set(G.flat()),I,ecarts==='grands'),m=articule(A,tokens),f=figures(A,tokens);
  return {art:m.ns?m.a/m.ns:0,syl:m.ns,alt:m.alt,par:f.par,jon:f.jon,ama:f.ama,voy:f.voy,...tenuePhrase(groupesTenus(G,q),tokens)}}
// ===== Figures de diction (réglages paronymes, amas, voyelles) =====
// Paronymes : deux mots à un son près (« souchet » et « sachet », « cru » et « cri »). 0,7 pour un son remplacé, plus
// selon le risque de confusion entre les deux sons ; 0,6 pour un son ajouté ou retiré. Rien en deçà de trois sons,
// ni pour deux mots identiques à l'oreille.
function paro(a,b){
  const la=a.length,lb=b.length;if(la<3||lb<3)return 0;
  if(la===lb){let d=-1;for(let i=0;i<la;i++)if(a[i]!==b[i]){if(d>=0)return 0;d=i}return d<0?0:.7+.3*confusion(a[d],b[d])}
  if(la-lb!==1&&lb-la!==1)return 0;
  const g=la>lb?a:b,c=la>lb?b:a,n=c.length;let i=0;while(i<n&&g[i]===c[i])i++;
  for(;i<n;i++)if(g[i+1]!==c[i])return 0;
  return .6}
// Jonction : rencontre de deux consonnes entre deux mots (« seize sous », « sèche chose »). 1 à un trait d'écart (0,8 si
// les lieux ne se touchent pas), 0,6 pour la même consonne redoublée, 0,5 à deux traits, 0,15 sinon. Avec des sons
// visés, la rencontre compte entière si les deux consonnes sont visées, 0,7 pour une seule, 0,3 pour aucune.
function jonc(A,a,b){
  const m=A.jc[a]||(A.jc[a]={});let r=m[b];if(r!==undefined)return r;
  const x=ARTC[a],y=ARTC[b];
  if(!x||!y)r=0;
  else{const e=a===b?0:ecart(a,b),k=e===0?.6:e===1?(Math.abs(x.l-y.l)>1?.8:1):e===2?.5:.15;
    r=k*(A.tous?1:[.3,.7,1][(A.ix.has(a)?1:0)+(A.ix.has(b)?1:0)])}
  return m[b]=r}
// Amas : deux attaques de syllabes voisines dont l'une au moins a plusieurs consonnes. 1 pour la même tête sous deux
// formes (tr puis t, cr puis cui), 0,6 pour une autre consonne commune (tr puis cr, gr puis r), 0,3 pour le même amas
// redit, 0,2 pour deux amas sans rapport. Avec des sons visés, 30 % seulement si aucune consonne des deux n'est visée.
function amas2(A,a,b){
  const la=a.length,lb=b.length;if(!la||!lb||(la<2&&lb<2))return 0;
  let k;
  if(la===lb&&a.every((p,i)=>p===b[i]))k=.3;else if(a[0]===b[0])k=1;else if(a.some(p=>b.includes(p)))k=.6;else if(la>1&&lb>1)k=.2;else return 0;
  return k*(A.tous||a.some(p=>A.ix.has(p))||b.some(p=>A.ix.has(p))?1:.3)}
// Ce que valent les amas d'un mot dit seul : 0,3 par attaque à plusieurs consonnes, 0,15 par coda, plus ses paires d'attaques.
function amasMot(A,S){
  let s=0;
  for(let i=0;i<S.length;i++){const o=S[i].o;if(o.length>1)s+=.3*(A.tous||o.some(p=>A.ix.has(p))?1:.3);if(S[i].c.length>1)s+=.15;if(i)s+=amas2(A,S[i-1].o,o)}
  return Math.min(2,s)}
// Voyelles tournantes : la même consonne en tête de deux syllabes qui se suivent, devant deux voyelles différentes
// (« ton thé t'a-t-il ôté ta toux »). De 0,4 à 1 selon le trajet d'une voyelle à l'autre ; un quart de plus si la
// voyelle n'a pas servi sous cette consonne dans les syllabes d'avant (C, trois au plus) ; moitié s'il y a une syllabe
// entre les deux. Avec des consonnes visées, la tête doit en être une (sinon 20 %) ; avec des voyelles visées, les
// deux voyelles aussi (sinon moitié).
function tourne(A,C,s){
  const h=s.o[0],n=C.length;if(!h||!s.n||!n)return 0;
  let p=C[n-1],g=1;if(p.o[0]!==h){if(n<2||C[n-2].o[0]!==h)return 0;p=C[n-2];g=.5}
  if(!p.n||p.n===s.n)return 0;
  let k=(.4+.6*trajet(p.n,s.n))*g;
  if(!C.some(q=>q.o[0]===h&&q.n===s.n))k*=1.25;
  if(!A.tous){if(A.vc&&!A.ix.has(h))k*=.2;if(A.vv&&!(A.ix.has(p.n)&&A.ix.has(s.n)))k*=.5}
  return k}
function tourneMot(A,S){let s=0;for(let i=1;i<S.length;i++)s+=tourne(A,S.slice(Math.max(0,i-3),i),S[i]);return Math.min(2,s)}
// Ce que gagne un mot de profil p, par les figures demandées, à venir après le contexte L et avant le mot de profil R.
// Un paronyme compte d'après le plus proche des trois derniers mots (RANGS), et d'après la part de sons visés du mot :
// sans elle, un paronyme sans aucun son visé chasserait les mots qui en portent.
// Une paire de paronymes déjà faite dans la phrase (« chaque chasse… chaque chasse ») ne vaut plus que 20 %, au tirage
// comme au compte : sans ce frein, le déterminant et son paronyme reviennent en boucle.
const PARO=3,VOISIN=1.2,JONC=1.4,AMAS=1,AMAS_MOT=.5,TOURNE=1,RANGS=[1,.8,.6],PAIRE_REDITE=.2;
const cleP=(a,b)=>{const x=a.join(''),y=b.join('');return x<y?x+'|'+y:y+'|'+x};
// Le mot de sons ph vient d'être tiré entre L et R : ses paires de paronymes sont notées pour la phrase en cours (x.pp).
function note(x,ph,L,R){
  if(ph.length<3)return;
  if(L&&L.w)for(const w of L.w)if(paro(w,ph))x.pp.add(cleP(w,ph));
  if(R&&R.ph&&R.len>2&&paro(ph,R.ph))x.pp.add(cleP(ph,R.ph))}
const part=(A,p)=>A.tous?1:.25+.75*Math.min(1,p.h/2);
// Nombre de paronymes de chaque mot dans sa propre liste (phs : les sons de chaque mot), compté une fois par liste et
// par variante : un mot qui a des voisins à un son près (« sachet » : souchet, cachet, sachant) laisse au mot suivant
// une chance d'en être un. Les homophones ne comptent pas.
const VOIS=new WeakMap;
function nbParo(arr,cle,phs){
  let c=VOIS.get(arr);if(!c)VOIS.set(arr,c={});if(c[cle])return c[cle];
  const n=phs.length,nv=c[cle]=new Float32Array(n),cles=new Array(n),mots=new Map,sub=new Map;
  for(let i=0;i<n;i++)if(phs[i].length>2){const k=cles[i]=phs[i].join(' ');mots.set(k,0)}
  for(const k of mots.keys()){const ph=k.split(' ');for(let j=0;j<ph.length;j++){const t=ph[j];ph[j]='_';const q=ph.join(' ');sub.set(q,(sub.get(q)||0)+1);ph[j]=t}}
  for(const k of [...mots.keys()]){
    const ph=k.split(' ');let v=0;
    for(let j=0;j<ph.length;j++){const t=ph[j];ph[j]='_';v+=sub.get(ph.join(' '))-1;ph[j]=t}
    if(ph.length>3){const vu=new Set;for(let j=0;j<ph.length;j++){const d=ph.filter((_,i)=>i!==j).join(' ');if(!vu.has(d)&&mots.has(d)){vu.add(d);v++;mots.set(d,mots.get(d)+1)}}}
    mots.set(k,mots.get(k)+v)}
  for(let i=0;i<n;i++)if(cles[i])nv[i]=mots.get(cles[i]);
  return nv}
function figure(A,L,p,R,pp){
  let s=0;const S=p.S,n=S.length;
  if(L){
    if(A.fp&&L.w&&p.len>2){let k=0;for(let i=0;i<L.w.length;i++){let q=paro(L.w[i],p.ph)*RANGS[i];if(q&&pp.size&&pp.has(cleP(L.w[i],p.ph)))q*=PAIRE_REDITE;if(q>k)k=q}if(k)s+=A.fp*PARO*k*part(A,p)}
    if(A.fm){if(L.z&&p.len)s+=A.fm*JONC*jonc(A,L.z,p.ph[0]);if(n&&L.S&&L.S.length)s+=A.fm*AMAS*amas2(A,L.S[L.S.length-1].o,S[0].o)}
    if(A.fo&&n&&L.S)s+=A.fo*TOURNE*tourne(A,L.S,S[0])}
  if(R&&R.S){
    if(A.fp&&p.len>2&&R.len>2){let k=paro(p.ph,R.ph);if(k&&pp.size&&pp.has(cleP(p.ph,R.ph)))k*=PAIRE_REDITE;if(k)s+=A.fp*PARO*k*part(A,p)}
    if(A.fm){if(p.len&&R.len)s+=A.fm*JONC*jonc(A,p.ph[p.len-1],R.ph[0]);if(n&&R.S.length)s+=A.fm*AMAS*amas2(A,S[n-1].o,R.S[0].o)}
    if(A.fo&&n&&R.S.length)s+=A.fo*TOURNE*tourne(A,S.slice(-3),R.S[0])}
  return s}
// Figures d'une phrase entière, souffle par souffle : nombre de paronymes voisins, de jonctions (0,5 et plus), de paires
// d'amas (0,6 et plus) et de voyelles tournantes (0,5 et plus), et leurs valeurs cumulées (vp, vm, vo).
function figures(A,t){
  let par=0,jon=0,ama=0,voy=0,vp=0,vm=0,vo=0,ns=0,buf=[],W=[],z=null;const vus=new Set;
  const vide=()=>{
    const S=syllabes(buf);buf=[];W=[];z=null;ns+=S.length;
    for(let i=1;i<S.length;i++){
      const a=amas2(A,S[i-1].o,S[i].o);if(a){vm+=a;if(a>=.6)ama++}
      const o=tourne(A,S.slice(Math.max(0,i-3),i),S[i]);if(o){vo+=o;if(o>=.5)voy++}}};
  for(const k of t){
    if(k.punct){if(k.p==='|')vide();continue}
    const ph=k.ph;if(!ph.length)continue;
    if(z){const j=jonc(A,z,ph[0]);if(j){vm+=j;if(j>=.5)jon++}}z=ph[ph.length-1];
    if(ph.length>2){
      let b=0,bk=null,neuf=false;
      for(let i=0;i<W.length;i++){let q=paro(W[i],ph)*RANGS[i];if(!q)continue;const cle=cleP(W[i],ph),n=!vus.has(cle);if(!n)q*=PAIRE_REDITE;if(q>b){b=q;bk=cle;neuf=n}}
      if(b){vp+=b;if(neuf){par++;vus.add(bk)}}
      W.unshift(ph);if(W.length>3)W.pop()}
    for(const p of ph)buf.push(p)}
  vide();return {par,jon,ama,voy,vp,vm,vo,ns}}
// ===== Tenue des groupes choisis (réglage rigueur) =====
// Chaque jeu de sons choisi est un groupe à tenir. Niveau de tenue d'un mot pour un groupe : 0 aucun de ses sons ;
// 1 présent (un de ses sons) ; 2 ensemble (deux sons distincts du groupe dans le mot) ; 3 voisins (deux sons distincts
// séparés d'un son au plus : « sachet » pour s et ʃ) ; 4 soudés (deux sons distincts qui se suivent, dans l'ordre où le
// groupe les nomme : « tr » pour t et ʁ, pas « rt »). Un groupe d'un seul son ne dépasse pas 1.
const TENUES=['aucun','présent','ensemble','voisins','soudés'],MINL=6;
// ix : rang de chaque son dans le groupe.
function niveau(ix,ph){
  let nv=0,pi=-9,pr=-1;
  for(let i=0;i<ph.length;i++){const r=ix.get(ph[i]);if(r===undefined)continue;
    if(pr>=0&&pr!==r){const d=i-pi;if(d===1&&pr<r)return 4;nv=d<=2?3:nv<2?2:nv}
    else if(!nv)nv=1;
    pi=i;pr=r}
  return nv}
// Niveau qu'une liste peut tenir : le plus haut que MINL mots au moins atteignent ; à défaut, 1 si un mot porte un son
// du groupe, sinon 0.
function tenable(ix,arr,ph){const c=[0,0,0,0,0];for(const e of arr){const n=niveau(ix,ph(e));for(let l=1;l<=n;l++)c[l]++}for(let l=4;l>1;l--)if(c[l]>=MINL)return l;return c[1]?1:0}
// Plancher d'un groupe dans une variante : le niveau que tiennent à la fois les noms, les verbes et les adjectifs
// postposés, aux deux genres. C'est ce que la rigueur garantit à 100 % pour chaque nom, adjectif, verbe et adverbe.
const PLANCHER={};
function plancher(v,g){
  const k=v+'|'+g.join(' ');let r=PLANCHER[k];
  if(r===undefined){const L=LX[v],q=v==='qc',ix=new Map(g.map((p,i)=>[p,i])),ph=e=>q?e.phq:e.ph;
    r=PLANCHER[k]=Math.min(tenable(ix,L.NM,ph),tenable(ix,L.NF,ph),tenable(ix,L.VT,ph),tenable(ix,L.VI,ph),tenable(ix,L.ADJN,a=>ph(a.m)),tenable(ix,L.ADJN,a=>ph(a.f)))}
  return r}
// Groupes à tenir d'une génération : rang des sons et plancher de chacun (30 au plus, pour tenir dans un masque).
const groupesTenus=(G,v)=>G.slice(0,30).map(g=>({ix:new Map(g.map((p,i)=>[p,i])),fl:plancher(v,g)}));
// Masque des groupes qu'un mot tient au niveau demandé (rq, un niveau par groupe ; 0 : groupe hors de portée).
const tenu=(TG,rq,ph)=>{let m=0;for(let i=0;i<TG.length;i++)if(rq[i]&&niveau(TG[i].ix,ph)>=rq[i])m|=1<<i;return m};
// Tenue d'une phrase : mots pleins (noms, adjectifs, verbes, adverbes), ceux qui tiennent un groupe à son plancher (ten),
// meilleur niveau de chaque mot plein (niv, de 0 à 4), groupes tenus au moins une fois (grp) sur ceux qui peuvent l'être (grps).
function tenuePhrase(TG,t){
  let pl=0,ten=0,cm=0,grp=0,grps=0;const niv=[0,0,0,0,0];
  for(const k of t){if(!k.plein&&!k.verbe)continue;pl++;let m=0,b=0;
    for(let i=0;i<TG.length;i++){const n=niveau(TG[i].ix,k.ph);if(n>b)b=n;if(TG[i].fl&&n>=TG[i].fl)m|=1<<i}
    niv[b]++;if(m){ten++;cm|=m}}
  for(let i=0;i<TG.length;i++)if(TG[i].fl){grps++;if(cm>>i&1)grp++}
  return {pl,ten,niv,grp,grps}}
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const tk=(x,e,sT=' ',sP=' ')=>{const p=x.q?(e.pq||QC(e.p,e.t)):e.p,ph=toks(p);const k={t:e.t,p,ph,v0:e.v0!==undefined?e.v0:ELI.has(toks(e.p)[0]),sT,sP};if(e.d)k.d=e.d;return k};
const P=(x,e)=>x.q?e.phq:e.ph;
// Mot plein (nom, adjectif, adverbe, gérondif) : marqué pour le compte de la tenue. Les verbes portent déjà « verbe ».
const tkp=(x,e)=>{const k=tk(x,e);k.plein=1;return k};
// Contexte de sens d'une phrase en cours : x.a additionne les formes creuses du thème et des mots déjà tirés ;
// x.g en est le vecteur diffusé et normalisé, recalculé seulement quand x.a a changé.
function cosX(x,sv){
  if(x.gd){const a=x.a,g=x.g;let n=0;for(let i=0;i<NCH;i++){const r=LK2[i];let t=0;for(let j=0;j<NCH;j++)t+=r[j]*a[j];g[i]=t;n+=t*a[i]}n=Math.sqrt(n)||1;for(let i=0;i<NCH;i++)g[i]/=n;x.gd=0}
  let t=0;for(let i=0;i<sv.length;i+=2)t+=sv[i+1]*x.g[sv[i]];return t}
// Un mot plein vient d'être tiré : on note sa cohérence avec le contexte, puis il rejoint le contexte.
const sens=(x,e)=>{const sv=e.sv;if(!x.s||!sv)return;x.co+=cosX(x,sv);x.cn++;for(let i=0;i<sv.length;i+=2)x.a[sv[i]]+=sv[i+1];x.gd=1};
// Poids (logarithme) d'un candidat : sons visés, proximité de sens avec le contexte, pénalité de répétition.
// Avec le réglage art (x.lam de 0 à 1), le compte brut des sons visés cède la place à leur part dans le mot et à leur
// place dans la syllabe (h, voir profil) : « chat » passe devant « architecture ». S'y ajoutent les paires internes du mot.
const RATIO=1.3,PART=2.2,INTERNE=.3;
const lph=(x,ph,pf)=>{let c=0;const m=new Set;for(const p of ph)if(x.T.has(p)){c++;m.add(p)}let b=1;if(m.size>1)for(const g of x.G)if(g.length>1&&g.filter(p=>m.has(p)).length>1)b*=1.6;
  const A=x.A;let v;
  if(!x.lam)v=x.k*Math.log(1+c)+Math.log(Math.min(b,6));
  else{if(!pf)pf=profil(A,ph);const h=pf.h;v=x.k*((1-x.lam)*Math.log(1+c)+x.lam*RATIO*Math.log(1+h)*Math.min(1,PART*h/(pf.len||1)))+Math.log(Math.min(b,6))+x.ka*INTERNE*Math.min(2,pf.int)}
  // Figures de diction : les amas du mot et ses voyelles tournantes.
  if(A.fig&&(A.fm||A.fo)){if(!pf)pf=profil(A,ph);v+=A.fm*AMAS_MOT*pf.am+A.fo*TOURNE*pf.vo}
  return v};
const tireI=(x,n,ls,mx)=>{let tot=0;for(let i=0;i<n;i++)tot+=ls[i]=Math.exp(ls[i]-mx);let r=x.R()*tot;for(let i=0;i<n;i++){r-=ls[i];if(r<=0)return i}return n-1};
const tire=(x,arr,ls,mx)=>arr[tireI(x,arr.length,ls,mx)];
// Nouveau tirage sur des poids déjà passés à l'exponentielle (après tireI), les mots écartés ayant un poids nul ; -1 s'il n'en reste pas.
const retire=(x,n,ls)=>{let tot=0,d=-1;for(let i=0;i<n;i++)tot+=ls[i];if(!(tot>0))return -1;let r=x.R()*tot;for(let i=0;i<n;i++){if(!ls[i])continue;d=i;r-=ls[i];if(r<=0)return i}return d};
// Petites listes (déterminants, prépositions, mots de liaison) : la clé de répétition est une chaîne.
// L, R : avec le réglage art, contexte à gauche (par défaut : ce qui est déjà posé) et profil du mot de droite s'il est connu.
function pick(x,arr,ph,key,L,R){
  const n=arr.length,ls=new Float64Array(n),ka=x.ka,kc=x.kc,A=x.A;let mx=-Infinity;
  if(kc&&L===undefined)L=gauche(x);
  for(let i=0;i<n;i++){const pa=ph(arr[i]),pf=kc?profil(A,pa):null;let v=lph(x,pa,pf);if(kc&&(L||R)){if(ka)v+=ka*lie(A,L,pf,R);if(A.fig)v+=figure(A,L,pf,R,x.pp)}const k=key&&key(arr[i]),u=k?x.used.get(k)||0:0;if(u)v-=u*(k[0]==='#'?.7:3+x.k*1.5+ka*REPRISE);ls[i]=v;if(v>mx)mx=v}
  const a=tire(x,arr,ls,mx);if(A.fp)note(x,ph(a),L,R);return a}
const use=(x,k)=>x.used.set(k,(x.used.get(k)||0)+1);
// Mots pleins : le poids des sons est calculé une fois par liste et par génération (x.pw), le sens est un produit
// scalaire creux avec le contexte, la répétition est marquée sur l'entrée (x.id : phrase candidate en cours).
// sel : 'm' ou 'f' pour une liste d'adjectifs, sinon rien. FAM : frein aux mots d'une même racine dans la phrase
// (roublard, roublardesse, enroublarder), marqué sur la racine (ro).
const FAM=2.5;
// L, R : comme pour pick. Les profils des mots sont calculés une fois par liste et par génération, comme les poids.
const REPRISE=2,FAMILLE=.6,TETE=4;
// m-ième plus grande valeur d'un tableau de poids.
// Rigueur (x.rg, de 0 à 1) : cette part des mots pleins est tirée parmi les seuls mots qui tiennent un groupe choisi.
// Le tour strict est réparti régulièrement (x.acc) : à 50 %, un mot plein sur deux ; à 100 %, tous. Le niveau demandé à
// une liste est le plus haut qu'elle peut tenir (tenable), jamais sous le plancher du groupe ; pour une liste de mots
// inventés, c'est celui de la liste de racines (base), et on revient aux racines si aucun mot inventé ne tient.
// tenues : pour chaque mot d'une liste, masque des groupes tenus au niveau de la liste (m, nh mots) et au plancher (f, nf mots).
// COUV : prime, dans un tour strict, au mot qui tient un groupe que la phrase ne tient pas encore.
const COUV=2;
function tenues(x,arr,sel,base){
  let c=x.pw.get(arr);if(!c)x.pw.set(arr,c={});const k=(sel||'e')+'t';let t=c[k];if(t)return t;
  const TG=x.TG,ph=sel?a=>P(x,a[sel]):a=>P(x,a);let cb=x.pw.get(base);if(!cb)x.pw.set(base,cb={});
  const kr=(sel||'e')+'r',rq=cb[kr]||(cb[kr]=TG.map(g=>g.fl?Math.max(g.fl,tenable(g.ix,base,ph)):0));
  const n=arr.length,m=new Int32Array(n),f=new Int32Array(n);let nh=0,nf=0;
  for(let i=0;i<n;i++){const p=ph(arr[i]);if(f[i]=tenu(TG,x.FL,p)){nf++;if(m[i]=tenu(TG,rq,p))nh++}}
  return c[k]={m,nh,f,nf}}
// Un mot (une forme fléchie) tient-il un groupe à son plancher ?
const tient=(x,e)=>tenu(x.TG,x.FL,P(x,e))!==0;
// À 100 % de rigueur, un mot facultatif (adjectif antéposé, adverbe) est laissé de côté si sa liste n'a aucun mot qui tienne.
const tenant=(x,arr,sel)=>x.rg<1||tenues(x,arr,sel,arr).nf>0;
const rang=(ls,n,m)=>{const t=new Float64Array(m).fill(-Infinity);for(let i=0;i<n;i++){const v=ls[i];if(v>t[0]){let j=0;while(j+1<m&&t[j+1]<v){t[j]=t[j+1];j++}t[j]=v}}return t[0]};
// base : liste de racines dont arr dérive (mots inventés). ok : dans un tour strict, test de la forme qui sera posée
// (pluriel, verbe conjugué) ; un mot qui le manque est retiré du tirage, et la réponse est gardée pour la génération
// (ok.k : clé du test ; 1 tient, 2 non). Si aucun mot ne passe, le tirage se fait sans le test.
// x.ls : le dernier mot vient-il d'un tour strict ?
function mots(x,arr,sel,L,R,base,ok){
  // st : tour strict. lv : 2, les mots au niveau de la liste ; 1, à défaut, ceux au plancher du groupe.
  let st=0,tn=null,lv=2;
  if(x.rg){x.ls=0;tn=tenues(x,arr,sel,base||arr);x.acc+=x.rg;
    if(x.acc>=1){if(!tn.nh&&base&&base!==arr){const tb=tenues(x,base,sel,base);if(tb.nh){arr=base;tn=tb}}
      if(tn.nf){st=1;x.acc-=1;if(!tn.nh)lv=1}else x.acc=1}}
  const n=arr.length,ls=new Float64Array(n),s=x.s,ka=x.ka,kc=x.kc,A=x.A,pen=3+x.k*1.5+ka*REPRISE,id=x.id;let mx,ia=0;
  let c=x.pw.get(arr);if(!c)x.pw.set(arr,c={});let b=c[sel||'e'],pf=null;
  if(kc){pf=c[(sel||'e')+'p']||(c[(sel||'e')+'p']=arr.map(a=>profil(A,P(x,sel?a[sel]:a))));if(L===undefined)L=gauche(x)}
  if(!b){b=c[sel||'e']=new Float64Array(n);for(let i=0;i<n;i++)b[i]=lph(x,P(x,sel?arr[i][sel]:arr[i]),pf&&pf[i]);
    if(A.fp){const nv=nbParo(arr,(sel||'e')+(x.q?'q':'f'),pf.map(p=>p.ph));for(let i=0;i<n;i++)if(nv[i])b[i]+=A.fp*VOISIN*Math.min(1,nv[i]/2)*part(A,pf[i])}}
  if(s&&x.gd)cosX(x,[]);const g=x.g,oc=st&&ok?c[(sel||'e')+ok.k]||(c[(sel||'e')+ok.k]=new Int8Array(n)):null;
  // Hors tour strict, la boucle ne passe qu'une fois. Dans un tour strict, si aucun mot ne reste (aucun au niveau de
  // la liste ne passe le test ok), elle repart au plancher, puis sans contrainte.
  for(;;){
    mx=-Infinity;const tm=st?(lv===2?tn.m:tn.f):null;
    for(let i=0;i<n;i++){
      const a=arr[i],e=sel?a[sel]:a,sv=a.sv;let v=b[i];
      if(tm){const m=tm[i];if(!m||oc&&oc[i]===2){ls[i]=-Infinity;continue}if(m&~x.cm)v+=COUV}
      if(kc&&(L||R)){if(ka)v+=ka*lie(A,L,pf[i],R);if(A.fig)v+=figure(A,L,pf[i],R,x.pp)}
      if(s&&sv){let t=0;for(let j=0;j<sv.length;j+=2)t+=sv[j+1]*g[sv[j]];v+=s*t}
      if(e.ui===id)v-=e.uc*pen;
      const o=e.ro||(sel?a.m:e);if(o.ri===id)v-=o.rc*(FAM+ka*FAMILLE);
      ls[i]=v;if(v>mx)mx=v}
    if(st&&mx===-Infinity){if(lv===2)lv=1;else st=0;continue}
    // Palier : avec le réglage art ou une figure, les mots de tête sont mis à égalité (jusqu'à 1 + TETE mots à 100 % d'articulation, une figure comptant moitié), pour
    // que le même mot ne gagne pas à chaque germe (« pickpocket » sur /p t k/).
    if(kc){const m=1+Math.round(TETE*x.pal);if(m>1&&n>m){const cap=rang(ls,n,m);if(cap>-Infinity){for(let i=0;i<n;i++)if(ls[i]>cap)ls[i]=cap;mx=cap}}}
    ia=tireI(x,n,ls,mx);
    if(st&&oc){let j=ia;for(;;){if(!oc[j])oc[j]=ok(arr[j])?1:2;if(oc[j]===1)break;ls[j]=0;j=retire(x,n,ls);if(j<0)break}
      if(j<0){if(lv===2)lv=1;else st=0;continue}ia=j}
    break}
  if(tn){x.cm|=tn.f[ia];x.ls=st}
  const a=arr[ia],e=sel?a[sel]:a,o=e.ro||(sel?a.m:e);
  if(A.fp)note(x,P(x,e),L,R);
  if(e.ui===id)e.uc++;else{e.ui=id;e.uc=1}
  if(o.ri===id)o.rc++;else{o.ri=id;o.rc=1}
  sens(x,a);return a}
function dform(x,d,next){if(next.v0&&d.vt){const el=d.vt.endsWith("'");return tk(x,E(d.vt,d.vp),el?'':' ',el?'':(d.lz?'‿':' '))}return tk(x,d)}
const COMMA=()=>({t:',',p:'',ph:[],punct:1}),PIPE=()=>({t:',',p:'|',ph:[],punct:1});
// ===== Mots tirés des racines par les règles : dérivés, souvent inventés =====
// Calculés racine par racine, à la demande, et gardés en cache. Un mot dont un son sort de l'inventaire est écarté.
const DER={},DERX={},RENFORTS=new Set(D.RENF.map(r=>r.id));
// Formants savants : d'office, ils ne servent qu'aux noms dont le champ principal est médical (médecine, corps, soins)
// ou technique (mécanique, outils). Ailleurs, il faut les demander (onglet Mots, morphèmes choisis d'un poème).
const SAVF=new Set([...Object.values(M.SAVANTS).flat().map(m=>m.id),...D.RENF.filter(r=>!r.office).map(r=>r.id)]),SAVCH={};
for(const c of D.cats)if(M.SAVANTS[c.id]||D.RAC[c.id].length)for(const x of c.champs)(SAVCH[x]||(SAVCH[x]=[])).push(c.id);
const savDe=t=>{const r=SEMR.get(t);return r?SAVCH[CHAMPS[r.h].c]:undefined};
const dopt=r=>r.c==='n'?{cat:'n',genre:r.g,savant:r.sav}:{cat:r.c};
const hiatus=ph=>ph.some((p,i)=>i&&VOW.has(p)&&VOW.has(ph[i-1]));
// Les racines d'une variante qui se prêtent à la dérivation : mots simples, avec leur catégorie.
function racines(v){
  const L=LX[v],one=t=>!/[\s'-]/.test(t),r=[];
  for(const [k,g] of [['NM','m'],['NF','f']])for(const n of L[k])if(one(n.t))r.push({e:n,c:'n',g,t:n.t,sv:n.sv,sav:savDe(n.t)});
  for(const a of [...L.ADJP,...L.ADJN])if(one(a.m.t))r.push({e:a.m,a,c:'adj',t:a.m.t,sv:a.sv});
  for(const e of uniq([...L.VT,...L.VI]))r.push({e,c:'v',t:e.inf,sv:e.sv});
  return r;
}
const dx=v=>DERX[v]||(DERX[v]={inv:new Set([...INV[v].c,...INV[v].v].map(x=>x[0])),base:new Set(ALLV[v].map(e=>e.t)),un:new Map,plus:new Map,roots:racines(v)});
const adjRoots=v=>{const X=dx(v);return X.ra||(X.ra=X.roots.filter(r=>r.c==='adj'))};
// Range un dérivé {cat, t, g} : rend [liste, entrée], ou null s'il est écarté (son hors inventaire, hiatus).
// meta : d (1 dérivé, 2 dérivé de dérivé), fam (famille du procédé), r (racine d'origine), sv (sens, hérité de la racine).
function ranger(v,d,tr,meta){
  const X=dx(v),ok=e=>e.ph.length>1&&(v==='qc'?e.phq:e.ph).every(p=>X.inv.has(p))&&!hiatus(e.ph);
  if(d.cat==='adjectif'){const m=W(d.t),f=W(M.feminin(d.t));return ok(m)&&ok(f)?['ADJ',{pre:false,m:Object.assign(m,meta),f:Object.assign(f,meta),...meta}]:null}
  if(d.cat==='verbe'&&!M.simple(d.t))return null;
  const e=W(d.t);if(!ok(e))return null;
  if(d.cat==='nom'){const g=d.g||M.genreDe(d.t);return [g==='f'?'NF':'NM',Object.assign(e,meta,{g})]}
  if(d.cat==='adverbe')return ['ADV',Object.assign(e,meta)];
  return [tr?'VT':'VI',Object.assign(e,{inf:d.t,tr},meta)];
}
const trans=(d,from)=>from?from.tr:/^e[nm]/.test(d.f)||/^e[nm]/.test(d.t)?1:0;
// Les dérivés d'une racine : [liste, entrée] pour chaque mot gardé. garde=false : calcul sans mise en cache.
function un(v,r,garde=true){
  const X=dx(v);let o=X.un.get(r);if(o)return o;o=[];const vu=new Set;
  for(const d of M.derive(r.t,dopt(r))){
    if(d.f==='pluriel'||d.f==='féminin'||X.base.has(d.t)||vu.has(d.t)||(d.cat==='adverbe'&&r.a&&r.a.adv))continue;
    const k=ranger(v,d,d.cat==='verbe'?trans(d,r.c==='v'?r.e:null):0,{d:1,fam:d.f,r:r.t,ro:r.e,sv:r.sv,sav:r.sav});
    if(k){vu.add(d.t);if(k[0]==='ADJ')vu.add(k[1].f.t);o.push(k)}
  }
  if(garde)X.un.set(r,o);return o;
}
// Les mots à formant savant d'un nom qui n'en reçoit pas d'office, ou ceux de l'autre domaine : calculés à la demande
// (un poème dont les morphèmes choisis comptent un formant savant), gardés en cache.
function savants(v,r){
  const X=dx(v),C=X.sav||(X.sav=new Map);let o=C.get(r);if(o)return o;o=[];
  if(r.c==='n'){const deja=new Set(un(v,r).map(k=>k[1].t));
    for(const d of M.derive(r.t,{cat:'n',genre:r.g,savant:true})){
      if(!SAVF.has(d.f)||X.base.has(d.t)||deja.has(d.t))continue;
      const k=ranger(v,d,0,{d:1,fam:d.f,r:r.t,ro:r.e,sv:r.sv,sav:true});if(k)o.push(k)}}
  C.set(r,o);return o;
}
// Tous les dérivés d'une variante, sans doublon d'une racine à l'autre. Long : la génération ne s'en sert pas.
function derives(v){
  if(DER[v])return DER[v];
  const X=dx(v),seen=new Set(X.base),D={NM:[],NF:[],ADJ:[],VT:[],VI:[],ADV:[]};
  for(const r of X.roots)for(const [k,e] of un(v,r,false)){const t=e.m?e.m.t:e.t;if(seen.has(t))continue;seen.add(t);if(e.m)seen.add(e.f.t);D[k].push(e)}
  return DER[v]=D;
}
// Compte les dérivés par tranches de ms millisecondes, sans rien garder : rend {n, fini}. La page avance ainsi sans se figer.
function compte(v,ms){
  const X=dx(v),c=X.c||(X.c={i:0,n:0,seen:new Set(X.base)}),t0=Date.now();
  while(c.i<X.roots.length&&(ms===Infinity||Date.now()-t0<ms))for(const [,e] of un(v,X.roots[c.i++],false)){const t=e.m?e.m.t:e.t;if(c.seen.has(t))continue;c.seen.add(t);if(e.m)c.seen.add(e.f.t);c.n++}
  return {n:c.n,fini:c.i>=X.roots.length};
}
// Combinaisons de combinaisons : les dérivés d'un dérivé (redouaner → redédouaner, chaton → chatonner),
// calculés à la demande et gardés en cache. Rend les entrées rangées par liste. Les renforts (archi-, super-, mini-)
// restent hors de ce tirage : empilés, ils noieraient les autres procédés.
// tous : toutes les graphies que les règles tirent des racines, gardées ou non. Un dérivé de dérivé qui retombe sur l'une
// d'elles est écarté. Calcul unique par variante, sans prononciation, donc bref.
function tous(v){
  const X=dx(v);if(X.tous)return X.tous;const S=X.tous=new Set(X.base);
  for(const r of X.roots)for(const d of M.derive(r.t,dopt(r))){S.add(d.t);if(d.cat==='adjectif')S.add(M.feminin(d.t))}
  return S;
}
function plus(v,e){
  const X=dx(v);let r=X.plus.get(e);if(r)return r;r={};
  const t=e.m?e.m.t:e.t,src=e.inf?e:null,S=tous(v);
  for(const d of M.derive(t,{cat:e.m?'adj':e.inf?'v':'n',genre:e.g,chaine:[e.fam],savant:e.sav})){
    if(d.f==='pluriel'||d.f==='féminin'||RENFORTS.has(d.f)||S.has(d.t))continue;
    const k=ranger(v,d,d.cat==='verbe'?trans(d,src):0,{d:2,fam:d.f,r:e.r,ro:e.ro,via:t,sv:e.sv,sav:e.sav});
    if(k&&!(k[0]==='ADJ'&&S.has(k[1].f.t)))(r[k[0]]||(r[k[0]]=[])).push(k[1]);
  }
  X.plus.set(e,r);return r;
}
// Conjugaison des verbes du lexique, à la 3e personne, gardée en cache.
const CONJ=new Map,TEMPS=[['présent',.55],['imparfait',.15],['futur simple',.15],['passé composé',.15]];
const CMODES=['Indicatif','Participe'],CTEMPS=TEMPS.map(t=>t[0]);
const conj=(e,g)=>{const key=e.inf+'|'+g;let c=CONJ.get(key);if(c===undefined){c=M.conjugue(e.inf,{genre:g,modes:CMODES,temps:CTEMPS});CONJ.set(key,c)}return c};
const forme=(x,e,o,cut)=>{const vx=VX.get(e.inf),ip=N(cut?o.p.replace(/^(?:il|ɛl)(?:z‿| )/,''):o.p),k=E(cut?o.t.replace(/^(?:il|elle)s? /,''):o.t,vx?ip.replace(vx[0],vx[1]):ip);return (x.q?k.phq:k.ph).every(p=>x.I.has(p))?k:null};
function vform(x,e,pl,g){
  let r=x.R(),tm='présent';for(const[t,w]of TEMPS){if(r<w){tm=t;break}r-=w}
  const c=conj(e,g),form=t=>{const f=c&&c.modes[0].temps.find(r=>r.temps===t),o=f&&f.formes[pl?5:2];return o?forme(x,e,o,1):null};
  let f=form(tm)||form('présent')||e;
  // Tour strict : si la forme tirée défait le groupe (« mettre » tient « tr », « met » non), un autre temps qui le tient.
  if(x.ls&&!tient(x,f))for(const [t] of TEMPS){const h=form(t);if(h&&tient(x,h)){f=h;break}}
  return f;
}
// Dans un tour strict, un verbe n'est gardé que si l'une de ses formes à poser tient un groupe.
const vtient=(x,pl,g)=>Object.assign(e=>{const c=conj(e,g);let n=0;for(const [t] of TEMPS){const f=c&&c.modes[0].temps.find(r=>r.temps===t),o=f&&f.formes[pl?5:2],k=o?forme(x,e,o,1):null;if(k){n++;if(tient(x,k))return true}}return !n&&tient(x,e)},{k:'v'+(pl?1:0)+g});
// Participe présent (« chantant »), pour le gérondif.
function ppres(x,e,g){const c=conj(e,g),m=c&&c.modes.find(m=>m.mode==='Participe'),f=m&&m.temps.find(r=>r.temps==='présent'),o=f&&f.formes[0];return o?forme(x,e,o,0):null}
// Tirage dans les mots inventés (dérivés) avec la probabilité x.inv, sinon dans les racines. Un échantillon de racines,
// pris au hasard puis trié par les sons visés et le sens, donne ses dérivés de la liste demandée.
// Une part PROFOND de ces tirages va un cran plus loin : les dérivés de ces racines donnent leurs propres dérivés.
// Une génération tire d'abord RAC racines (x.dp), prises au hasard puis triées par les sons visés et le sens ;
// leurs dérivés servent à toutes les phrases candidates.
const PROFOND=.3,SOURCES={NM:'vvvvva',NF:'vvvvva',ADJ:'vvvvva',ADV:'aaaaaa',VT:'vvvvnn',VI:'vvvvnn'},ECH=200,RAC=32,FOND=8;
function semis(x){
  const X=dx(x.v),ra=adjRoots(x.v),c=[],w=[],vu=new Set,D={NM:[],NF:[],ADJ:[],VT:[],VI:[],ADV:[]};let tot=0;
  if(x.s&&x.gd)cosX(x,[]);
  for(let i=0;i<ECH;i++){const rs=i%4?X.roots:ra,r=rs[Math.floor(x.R()*rs.length)],sv=r.sv;let v=lph(x,P(x,r.e));if(x.s&&sv)for(let j=0;j<sv.length;j+=2)v+=x.s*sv[j+1]*x.g[sv[j]];c.push(r);tot+=w[i]=Math.exp(v)}
  for(let n=0;n<RAC;n++){let u=x.R()*tot,i=0;while(i<ECH-1&&(u-=w[i])>0)i++;const r=c[i];if(vu.has(r))continue;vu.add(r);for(const [K,e] of un(x.v,r))D[K].push(e)}
  D.v=[...D.VT,...D.VI];D.n=[...D.NM,...D.NF].filter(e=>e.fam==='dim');D.a=D.ADJ.filter(e=>!RENFORTS.has(e.fam));
  return D;
}
function pool(x,k,base){
  if(!x.inv||x.R()>=x.inv)return base;
  const deep=x.R()<PROFOND,D=x.dp.d||(x.dp.d=semis(x));
  if(!deep)return D[k].length?D[k]:base;
  let out=x.dp[k];
  if(!out){out=x.dp[k]=[];for(let i=0;i<FOND;i++){const S=D[SOURCES[k][Math.floor(x.R()*6)]],p=S.length&&plus(x.v,S[Math.floor(x.R()*S.length)])[k];if(p)out.push(...p)}}
  return out.length?out:D[k].length?D[k]:base;
}
const plu=e=>{const f=FL(e,M.pluriel(e.t));return e.d&&f!==e?Object.assign(f,{d:e.d}):f};
// Mots de liaison des tournures hors enfilade.
const QUI=E('qui','ki'),QUE=dt('que','kə',"qu'",'k'),COMME=E('comme','kɔm'),EN=Object.assign(E('en','ɑ̃'),{lz:'n'});
const CMP=list('plus=ply,moins=mwɛ̃,aussi=osi'),INT=list('très=tʁɛ,trop=tʁo,si=si,bien=bjɛ̃,fort=fɔʁ,assez=ase');
const PINF=[E('pour','puʁ'),Object.assign(E('sans','sɑ̃'),{lz:'z'}),...list('avant de=avɑ̃ də,afin de=afɛ̃ də,à force de=a fɔʁs də').map(e=>Object.assign(e,{de:1}))];
const SUB=[dt('quand','kɑ̃','quand','kɑ̃t','t'),dt('lorsque','lɔʁskə',"lorsqu'",'lɔʁsk'),dt('dès que','dɛ kə',"dès qu'",'dɛ k'),dt('tandis que','tɑ̃di kə',"tandis qu'",'tɑ̃di k'),dt('pendant que','pɑ̃dɑ̃ kə',"pendant qu'",'pɑ̃dɑ̃ k'),dt('parce que','paʁs kə',"parce qu'",'paʁs k'),dt('puisque','pɥiskə',"puisqu'",'pɥisk')];
const mot1=(x,L,G,D)=>{const e=pick(x,L,e=>P(x,e),e=>'p'+e.t,G,D);use(x,'p'+e.t);return e};
const verbe=(x,tr,pl,g)=>{const K=tr?'VT':'VI';return mots(x,pool(x,K,x.L[K]),'',undefined,undefined,x.L[K],x.rg&&g?vtient(x,pl,g):undefined)};
// Groupe nominal. nu : sans complément (ni « de + nom », ni relative), pour borner la longueur.
function NP(x,dep=0,nu=0){
  // Avec le réglage art : le nom est tiré d'après ce qui précède le groupe (L0), l'adjectif antéposé et le déterminant
  // d'après ce même contexte et le mot qui les suit, les adjectifs postposés d'après le mot qui les précède (Lp).
  const o=x.o,L=x.L,g=x.R()<.5?'m':'f',K=g==='m'?'NM':'NF',ka=x.kc,A=x.A,L0=ka?gauche(x):null;
  let n=mots(x,pool(x,K,L[K]),'',L0,undefined,L[K]);const sn=x.ls;
  // Tour strict : pas de pluriel s'il défait le groupe (« journal », « journaux »).
  let pl=x.R()<.25&&!/[\s'-]/.test(n.t);if(pl){const f=plu(n);if(sn&&!tient(x,f))pl=false;else n=f}
  const okp=x.rg&&pl?Object.assign(a=>tient(x,plu(a[g])),{k:'o'}):undefined;
  const pn=ka?profil(A,P(x,n)):null;let pre=null,Lp=ka?apres(L0,pn):null;
  if(!n.v0&&x.R()<Math.min(.5,.08+.1*o)&&(!x.rg||tenant(x,L.ADJP,g))){pre=mots(x,L.ADJP,g,L0,pn,undefined,okp)}
  const pa=.15+.2*o,posts=[];let na=Math.floor(pa)+(x.R()<pa%1?1:0),fort=null;
  // hors enfilade : un seul adjectif, parfois renforcé (« très sec »), au lieu de « sec, chaud et gris »
  if(na>1&&x.R()>=x.e){na=1;if(x.R()<.5){fort=mot1(x,INT,Lp);if(ka)Lp=apres(Lp,profil(A,P(x,fort)))}}
  for(let i=0;i<na;i++){const a=mots(x,pool(x,'ADJ',L.ADJN),g,Lp,undefined,L.ADJN,okp);posts.push(pl?plu(a[g]):a[g]);if(ka)Lp=apres(Lp,profil(A,P(x,a[g])))}
  const first=pre?(pl?plu(pre[g]):pre[g]):n;
  const d=pick(x,pl?DET.p:DET[g],dd=>dform(x,dd,first).ph,dd=>'#'+dd.t,L0,ka?(pre?profil(A,P(x,first)):pn):null);use(x,'#'+d.t);
  const out=[dform(x,d,first)];
  if(pre)out.push(tkp(x,first));
  out.push(tkp(x,n));
  posts.forEach((a,i)=>{if(i>0)out.push(i===posts.length-1?tk(x,CJ.et):COMMA());else if(fort)out.push(tk(x,fort));out.push(tkp(x,a))});
  if(!nu&&o>0&&x.R()<o/(o+2+dep)){
    x.pile.push(out);let ad;
    if(x.R()<x.e){x.pile.push([tk(x,DE)]);ad=joinPrep(x,DE,NP(x,dep+1));x.pile.pop()}else ad=suite(x,g,pl,dep);
    x.pile.pop();out.push(...ad)}
  return Object.assign(out,{pl,g});
}
// Hors enfilade, après un nom : une relative (« qui ronfle »), une comparaison (« plus sec qu'un saucisson », « comme un loir »).
function suite(x,g,pl,dep){
  // x.pile : chaque mot posé y entre aussitôt, pour que le mot suivant soit tiré d'après lui (réglage art).
  const r=x.R(),out=[];x.pile.push(out);
  if(r<.5){out.push(tk(x,QUI));const tr=dep<1&&x.R()<.5,v=verbe(x,tr,pl,g);out.push({...tk(x,vform(x,v,pl,g)),verbe:1,pl});if(tr)out.push(...NP(x,dep+1,1))}
  else if(r<.8){const c=mot1(x,CMP);out.push(tk(x,c));const a=mots(x,pool(x,'ADJ',x.L.ADJN),g,undefined,undefined,x.L.ADJN,x.rg&&pl?Object.assign(a=>tient(x,plu(a[g])),{k:'o'}):undefined);out.push(tkp(x,pl?plu(a[g]):a[g]),tk(x,QUE));const np=NP(x,dep+1,1);out[2]=dform(x,QUE,np[0]);out.push(...np)}
  else{out.push(tk(x,COMME));out.push(...NP(x,dep+1,1))}
  x.pile.pop();return out;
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
const one=(x,L,base)=>tkp(x,mots(x,L,'',undefined,undefined,base));
const PP=x=>{const pr=pick(x,PREPS,e=>P(x,e),e=>'p'+e.t);x.pile.push([tk(x,pr)]);const np=NP(x);x.pile.pop();return joinPrep(x,pr,np)};
// Hors enfilade, après le verbe : une comparaison (« comme un loir »), un but ou une manière à l'infinitif
// (« pour sécher ses chaussettes », « sans souffler »), un gérondif (« en chantant »), ou le complément habituel.
function compl(x,g){
  const r=x.R();
  if(r<.25){const c=[tk(x,COMME)];x.pile.push(c);c.push(...NP(x,1,1));x.pile.pop();return c}
  if(r<.4)return PP(x);
  const tr=x.R()<.5,v=verbe(x,tr),sv=x.ls;let obj=[];if(tr){x.pile.push([tk(x,v)]);obj=NP(x,1,1);x.pile.pop()}
  if(r>=.75){const p=ppres(x,v,g);if(p&&(!sv||tient(x,p)))return [...joinPrep(x,EN,[tkp(x,p)]),...obj]}
  return [...joinPrep(x,mot1(x,PINF,undefined,x.kc?profil(x.A,P(x,v)):null),[{...tk(x,v),verbe:1}]),...obj];
}
function clause(x){
  const o=x.o,t=NP(x);x.pile.push(t);const tr=x.R()<.6,v=verbe(x,tr,t.pl,t.g);
  t.push({...tk(x,vform(x,v,t.pl,t.g)),verbe:1,pl:t.pl});if(tr)t.push(...NP(x));
  const npp=Math.floor(o/2)+(x.R()<(o%2?.55:.3)?1:0);for(let i=0;i<npp;i++)t.push(...(x.R()<x.e?PP(x):compl(x,t.g)));
  if(x.R()<Math.min(.85,.25+.15*o)&&(!x.rg||tenant(x,x.L.ADV)))t.push(one(x,pool(x,'ADV',x.L.ADV),x.L.ADV));
  x.pile.pop();return t;
}
// Les propositions s'enchaînent par « et, mais, puis… » (enfilade) ou par une subordination (« quand, dès que, parce que… »).
function sentence(x,n){
  const out=[];x.pile=[out];const si=n>=2&&x.R()<.35,tete=si?(x.R()<x.e?CJ.si:mot1(x,SUB)):null;
  for(let i=0;i<n;i++){
    if(i>0)out.push(PIPE());
    const lien=i===0?tete:i===1&&si?null:x.R()<x.e?CJ[LINK[Math.floor(x.R()*LINK.length)]]:mot1(x,SUB);
    x.pile.push(lien?[tk(x,lien)]:[]);const c=clause(x);x.pile.pop();
    if(lien)out.push(lien.vt?dform(x,lien,c[0]):tk(x,lien));
    out.push(...c);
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
// Champs assez fournis pour servir de thème tiré au hasard, par variante.
const THEMES={};for(const v of ['fr','qc']){const n=new Array(NCH).fill(0);for(const e of [...LX[v].NM,...LX[v].NF])if(e.sv)n[SEMR.get(e.t).h]++;THEMES[v]=n.map((c,i)=>c>=30?i:-1).filter(i=>i>=0)}
let NID=0;
const POIDS_ART=1.5,POIDS_FIG=1.5,POIDS_PARO=3,POIDS_TENUE=3,POIDS_COUV=1;
const SMAX=9,TH=1.5,pct=(n,d)=>Math.max(0,Math.min(100,n===undefined||n===null||isNaN(+n)?d:+n))/100;
// sens : poids du sens dans le tirage (0 : aucun). theme : code d'un champ, '' pour un champ au hasard, '-' pour aucun.
// art : poids de l'articulation, de 0 (le tirage d'avant, à l'identique) à 100. Chaque mot est alors pesé par la part
// et la place de ses sons visés, et tiré d'après le dernier son posé : un son voisin du précédent, dans la syllabe
// d'à côté, de préférence devant la même voyelle. ecarts : 'fins' (sons à un trait d'écart : s et ʃ, y et u) ou
// 'grands' (grands trajets de la bouche : p puis k, a puis ou). Sans son visé, tous les sons de l'inventaire jouent.
// enf : part des enfilades (« de… de… », « a, b et c », « et, mais, puis… ») ; le reste va aux relatives,
// comparaisons, infinitifs, gérondifs et subordonnées.
// rigueur : de 0 (rien) à 100 (strict). Cette part des noms, adjectifs, verbes et adverbes est tirée parmi les seuls mots
// qui tiennent un groupe choisi (voir « Tenue des groupes choisis ») ; à 100, tous, les mots outils restant libres.
// Entre les phrases candidates, seul le manque compte : une phrase dont la part de mots tenus reste sous la rigueur
// demandée est pénalisée (POIDS_TENUE), sans prime au-delà ; une prime va aux groupes tenus au moins une fois (POIDS_COUV).
function gen({groups=[],props=1,orn=1,den=3,inv=20,seed=1,v='fr',sens=60,theme='',enf=25,art=0,ecarts='fins',paronymes=0,amas=0,voyelles=0,rigueur=0}){
  inv=pct(inv,0);props=Math.max(1,Math.floor(props)||1);orn=Math.max(0,Math.floor(orn)||0);den=Math.max(1,+den||1);
  const R=rng(seed),G=groups.map(g=>g.map(N)).filter(g=>g.length),T=new Set(G.flat()),q=v==='qc',vv=q?'qc':'fr',I=new Set([...INV[vv].c,...INV[vv].v].map(x=>x[0]));
  const s=pct(sens,60)*SMAX,e=pct(enf,25),pw=new Map,dp={},lam=pct(art,0),A=jeu(G,T,I,ecarts==='grands'),ka=lam*(2+.35*den);
  // Figures de diction : chacune de 0 à 100, à la même échelle que l'articulation.
  const fp=pct(paronymes,0),fm=pct(amas,0),fo=pct(voyelles,0);{const q=(2+.35*den)/Math.sqrt(((fp>0)+(fm>0)+(fo>0))||1);A.fp=fp*q;A.fm=fm*q;A.fo=fo*q}A.fig=!!(fp||fm||fo);
  const TG=groupesTenus(G,vv),FL=TG.map(g=>g.fl),rg=FL.some(f=>f)?pct(rigueur,0):0;
  let ti=s?CHAMPS.findIndex(f=>f.c===theme):-1;if(s&&ti<0&&theme!=='-'){const th=THEMES[vv];ti=th[Math.floor(R()*th.length)]}
  const est=props*(4+3*orn)*(1+orn/3),C=Math.max(4,Math.min(80,Math.round(1500/est)));
  let best=null;
  for(let i=0;i<C;i++){
    const x={R,T,G,q,v:vv,L:LX[vv],inv,I,k:T.size?.6*den**1.3:0,used:new Map,o:orn,s,e,pw,dp,lam,A,ka,kc:ka||A.fig,pal:Math.max(lam,.5*Math.max(fp,fm,fo)),pp:new Set,pile:[],id:++NID,rg,TG,FL,acc:rg?R():0,cm:0,ls:0,a:new Float32Array(NCH),g:new Float32Array(NCH),gd:0,co:0,cn:0};
    if(ti>=0){x.a[ti]=TH;x.gd=1}
    let t=sentence(x,props);if(q)t=fixQC(t);
    const sc=score(t,G,T);
    if(x.cn){sc.sem=x.co/x.cn;sc.s+=.3*s/SMAX*sc.sem}
    if(lam){const m=articule(A,t);sc.art=m.ns?m.a/m.ns:0;sc.syl=m.ns;sc.alt=m.alt;sc.s+=lam*POIDS_ART*sc.art}
    if(A.fig){const f=figures(A,t);sc.par=f.par;sc.jon=f.jon;sc.ama=f.ama;sc.voy=f.voy;sc.s+=POIDS_FIG*(fp*POIDS_PARO*f.vp+fm*f.vm+fo*f.vo)/(f.ns||1)}
    if(rg){const m=tenuePhrase(TG,t);Object.assign(sc,m);sc.s+=POIDS_COUV*rg*(m.grps?m.grp/m.grps:0)-POIDS_TENUE*Math.max(0,rg-(m.pl?m.ten/m.pl:1))}
    if(!best||sc.s>best.sc.s)best={t,sc};
  }
  if(!lam){const m=articule(A,best.t);best.sc.art=m.ns?m.a/m.ns:0;best.sc.syl=m.ns;best.sc.alt=m.alt}
  if(!A.fig){const f=figures(A,best.t);best.sc.par=f.par;best.sc.jon=f.jon;best.sc.ama=f.ama;best.sc.voy=f.voy}
  if(!rg)Object.assign(best.sc,tenuePhrase(TG,best.t));
  const t=best.t;t[0]={...t[0],t:t[0].t.charAt(0).toUpperCase()+t[0].t.slice(1)};
  return {tokens:t,score:best.sc,theme:ti>=0?{c:CHAMPS[ti].c,nom:CHAMPS[ti].nom}:null,...flat(t)};
}
function flat(t){let text='',ipa='';t.forEach((k,i)=>{const pv=t[i-1];if(k.punct){text+=k.t;if(k.p)ipa+=' '+k.p;return}if(pv){text+=pv.punct?' ':pv.sT;ipa+=pv.punct?' ':pv.sP}text+=k.t;ipa+=k.p});return {text:text+'.',ipa}}
// Nombre de racines du lexique, et nombre de mots que les règles en tirent (calculé à la demande).
const LEXN={};for(const v of ['fr','qc']){const L=LX[v];LEXN[v]=L.NM.length+L.NF.length+L.ADJP.length+L.ADJN.length+uniq([...L.VT,...L.VI]).length+L.ADV.length}
const nDerives=v=>compte(v,Infinity).n;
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
// ===== Mots savants : renfort, racines et suffixe des catalogues =====
// Les pièces qu'offrent les catalogues actifs, chacune avec son catalogue : renforts (et intensifs), préfixes, racines,
// suffixes. Une pièce reprise par deux catalogues ne compte qu'une fois.
const une=a=>a.filter((x,i)=>a.findIndex(y=>y.id===x.id)===i);
const PIECES={renforts:D.RENF.map(r=>({id:r.id,sens:r.sens,adj:r.adj,office:r.office,cat:r.cat})),
  prefixes:une(D.cats.flatMap(c=>D.SAVP[c.id].map(([id,sens])=>({id,sens,cat:c.id})))),
  racines:une(D.cats.flatMap(c=>D.RAC[c.id].map(r=>({...r,cat:c.id})))),
  suffixes:une(D.cats.flatMap(c=>D.SAVS[c.id].map(([id,sens,g])=>({id,sens,g,cat:c.id}))))};
const sansAccent=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC');
const genreNom=w=>{const k=LEXI.fr.get(w);return k&&k.cat==='n'?k.g:M.genreDe(w)};
// « la tête » : de la tête ; « le cerveau » : du cerveau ; un nom sans article prend celui de son genre.
const duSens=s=>/^le /.test(s)?'du '+s.slice(3):/^les /.test(s)?'des '+s.slice(4):/^(?:la |l')/.test(s)?'de '+s:/^[aeiouyàâéèêîôûœ]/.test(s)||(/^h/.test(s)&&!M.hasp(s))?"de l'"+s:genreNom(s)==='f'?'de la '+s:'du '+s;
// Glose d'un mot savant : l'adjectif du renfort, accordé, le sens du suffixe (ou le mot de base), puis les racines.
// maxi + encéphal + ite : grande inflammation du cerveau.
function glose(rens,pres,racs,suf,base){
  const tete=suf?suf.sens:base,g=genreNom(tete.split(' ')[0]);
  const adjs=rens.map(r=>r.adj?(g==='f'?M.feminin(r.adj):r.adj):r.sens);
  return [...adjs,tete,suf&&base?duSens(base):'',racs.map(r=>duSens(r.sens)).join(' et ')].filter(Boolean).join(' ')+(pres.length?' ('+pres.map(p=>p.sens).join(', ')+')':'');
}
const piece=(x,role)=>({t:role==='suffixe'?'-'+x.id:role==='mot'?x.id:x.id+'-',role,sens:x.sens,cat:x.cat||''});
// Décomposition d'un mot savant : des renforts et des préfixes, puis des racines liées par o et un suffixe
// (maxiencéphalite), ou un mot du lexique, avec ou sans suffixe (maxichat, rotulite). Rend {parts, sens}, ou null.
// Une lettre écrite sans accent vaut la lettre accentuée de la pièce (encephal pour encéphal) ; un accent écrit doit être
// celui de la pièce (vérité n'est pas ver + -ite). Un mot du lexique (connu) n'est décomposé qu'en racines et suffixe
// (otite), ou en renfort ou préfixe devant un mot du lexique d'au moins quatre lettres qui partage un de ses champs
// (hypertension, microprocesseur) : visite n'est pas vis + -ite, ni robotique robo- + tique.
let SANS=null;
const colle=(w,i,p)=>{if(i+p.length>w.length)return false;for(let k=0;k<p.length;k++){const a=w[i+k],b=p[k];if(a!==b&&a!==sansAccent(b))return false}return true};
const pareil=(ecrit,vrai)=>ecrit.length===vrai.length&&colle(ecrit,0,vrai);
function decompose(word,{connu=false}={}){
  const w=String(word||'').toLowerCase().trim().normalize('NFC');if(!/^[a-zàâäéèêëîïôöûüùçœæ]{5,40}$/.test(w))return null;
  const avec=(a,k)=>a.map(x=>({...x,k})).sort((a,b)=>b.id.length-a.id.length);
  const tetes=[...avec(PIECES.renforts,'renfort'),...avec(PIECES.prefixes,'préfixe')].sort((a,b)=>b.id.length-a.id.length),racs=avec(PIECES.racines,'racine'),sufs=avec(PIECES.suffixes,'suffixe');
  if(!SANS){SANS=new Map;for(const [t,k] of LEXI.fr)if(k.cat==='n'&&!/[\s'-]/.test(t)){const c=sansAccent(t);if(!SANS.has(c))SANS.set(c,[]);SANS.get(c).push({id:t,g:k.g})}}
  const lex=s=>(SANS.get(sansAccent(s))||[]).find(b=>pareil(s,b.id));
  if(lex(w))connu=true;
  const corps=(i,n)=>{
    for(const r of racs){
      if(!colle(w,i,r.id))continue;const j=i+r.id.length,reste=w.length-j;
      for(const f of sufs){if(reste===f.id.length&&colle(w,j,f.id))return [{...r,s:r.id},{...f,s:f.id}];if(/i$/.test(r.id)&&f.id[0]==='i'&&reste===f.id.length-1&&colle(w,j,f.id.slice(1)))return [{...r,s:r.id},{...f,s:f.id.slice(1)}]}
      if(n<3){const k=/o$/.test(r.id)?j:w[j]==='o'?j+1:-1,c=k>0?corps(k,n+1):null;if(c)return [{...r,s:r.id+(k>j?'o':'')},...c]}
    }
    return null;
  };
  // Mot du lexique d'au moins quatre lettres sous un suffixe : la dérivation régulière doit redonner le mot (rotule, rotulite).
  const sousSuffixe=i=>{
    for(const f of sufs)for(const fin of f.id[0]==='o'?[f.id,f.id.slice(1)]:[f.id]){
      const n=w.length-fin.length;if(n-i<3||!colle(w,n,fin))continue;
      const s=w.slice(i,n),vus=new Set;
      for(const c of [s,s+'e',s.replace(/(.)\1$/,'$1'),s.replace(/qu$/,'c'),s.replace(/gu$/,'g'),s.replace(/el$/,'eau'),s.slice(0,-1),s+'o'])for(const b of SANS.get(sansAccent(c))||[]){
        if(vus.has(b.id)||b.id.length<4)continue;vus.add(b.id);
        const d=M.derive(b.id,{cat:'n',genre:b.g,savant:true}).find(d=>d.f===f.id&&pareil(w.slice(i),d.t));if(d)return [{...b,k:'mot',sens:b.id,s:d.t},{...f,s:''}];
      }
    }
    return null;
  };
  const voisin=b=>{const a=champsDe(w,'fr').map(x=>x.c);return champsDe(b,'fr').some(x=>a.includes(x.c))};
  const essai=(i,heads)=>{
    const c=corps(i,1)||(!connu&&sousSuffixe(i));if(c)return [...heads,...c];
    if(heads.length){const s=w.slice(i),b=lex(s);if(b&&(!connu||(s.length>3&&voisin(b.id))))return [...heads,{...b,k:'mot',sens:b.id,s:b.id}]}
    if(heads.length<3)for(const h of tetes){
      if(heads.some(x=>x.id===h.id))continue;
      // Un préfixe en -o perd son o devant une voyelle (hydravion).
      for(const s of h.k==='préfixe'&&/o$/.test(h.id)&&/[aeiouyàâéèêîôûœ]/.test(w[i+h.id.length-1]||'')?[h.id,h.id.slice(0,-1)]:[h.id]){if(!colle(w,i,s)||w.length-i-s.length<3)continue;const r=essai(i+s.length,[...heads,{...h,s}]);if(r)return r}
    }
    return null;
  };
  const P=essai(0,[]);if(!P)return null;
  const de=k=>P.filter(x=>x.k===k),suf=de('suffixe')[0]||null,base=de('mot')[0];
  // t : le mot avec les accents de ses pièces (maxiencephalite, maxiencéphalite), ou tel qu'écrit si les pièces ne le recouvrent pas.
  const vrai=P.map(x=>x.s).join('');
  return {t:pareil(w,vrai)?vrai:w,parts:P.map(x=>piece(x,x.k)),sens:glose(de('renfort'),de('préfixe'),de('racine'),suf,base?base.id:'')};
}
// Mot savant composé, reproductible par germe : un renfort ou non, une ou deux racines, un suffixe, sur le modèle de
// maxi + encéphal + ite. Parmi 48 tirages, celui qui porte le plus de sons visés. termes fixe les pièces une à une :
// catalogue (identifiant, pour y prendre racines et suffixes), renfort (identifiant, ou '' pour s'en passer),
// racines (liste d'identifiants, trois au plus), suffixe. Rend null si les catalogues actifs n'ont ni racine ni suffixe.
function savant({groups=[],seed=1,v='fr',termes}={}){
  const vv=v==='qc'?'qc':'fr',U=termes||{},R=rng(seed),T=new Set(groups.flat().map(N));
  const cat=D.cats.some(c=>c.id===U.catalogue)?U.catalogue:'',dans=a=>{const b=cat?a.filter(x=>x.cat===cat):a;return b.length?b:a};
  const RA=dans(PIECES.racines),SU=dans(PIECES.suffixes),RE=PIECES.renforts;if(!RA.length||!SU.length)return null;
  const tire=a=>a[Math.floor(R()*a.length)];
  const fR=Array.isArray(U.racines)?U.racines.map(id=>PIECES.racines.find(r=>r.id===id)).filter(Boolean).slice(0,3):[];
  const fS=PIECES.suffixes.find(s=>s.id===U.suffixe)||null,fN=RE.find(r=>r.id===U.renfort)||null;
  let best=null;
  for(let i=0;i<48;i++){
    const deux=R()<.3,r1=tire(RA),r2=tire(RA),s=tire(SU),avec=R()<.6,re=RE.length?tire(RE):null,alea=R();
    const racs=fR.length?fR:deux&&r2!==r1?[r1,r2]:[r1],suf=fS||s,ren=U.renfort===''?null:fN||(avec?re:null);
    const t=(ren?ren.id:'')+racs.map((r,k)=>k<racs.length-1?r.id+(/o$/.test(r.id)?'':'o'):M.joint(r.id,suf.id)).join(''),p=ipa(t,vv),ph=toks(p);
    let sc=alea*.9;for(const x of ph)if(T.has(x))sc++;if(T.has(ph[0]))sc+=2;
    if(!best||sc>best.sc)best={sc,t,p,racs,suf,ren};
  }
  const {t,p,racs,suf,ren}=best;
  return {t,p,genre:suf.g,sens:glose(ren?[ren]:[],[],racs,suf,''),parts:[...(ren?[piece(ren,'renfort')]:[]),...racs.map(r=>piece(r,'racine')),piece(suf,'suffixe')],
    termes:{catalogue:cat,renfort:ren?ren.id:'',racines:racs.map(r=>r.id),suffixe:suf.id},seed};
}
// Un mot, existant ou inventé : sa prononciation, sa conjugaison s'il est verbe, les mots qu'on en tire,
// puis les mots tirés de ceux-ci (combos). sens : ses champs et ses voisins dans la base vectorielle, s'il y est.
// savant : ses pièces et sa glose, s'il se laisse décomposer en renfort, racines et suffixe.
const sensDe=(t,v)=>{const T=table(v);return T.ix.has(t)?{champs:champsDe(t,v),voisins:voisins(t,{v,k:12})}:null};
function mot(word,{v='fr',cat,genre,sujet}={}){
  const t=String(word||'').toLowerCase().trim().replace(/’/g,"'");if(!t)return null;
  const k=LEXI[v].get(t);cat=cat||(k?k.cat:null);genre=genre||(k?k.g:null);
  const verb=!cat&&/^(?:se\s+|s')?[a-zàâäéèêëîïôöûüùçœæ]+(?:er|ir|ïr|re|oir)$/.test(t)&&!(k&&k.cat)&&M.simple(t.replace(/^(?:se\s+|s')/,''));
  if(verb){const c=M.conjugue(t,{genre:sujet}),b=t.replace(/^(?:se\s+|s')/,'');return {t,p:ipa(b,v),cat:'verbe',connu:table(v).ix.has(b),sens:sensDe(b,v),conj:qcConj(c,v),derives:M.derive(t.replace(/^(?:se\s+|s')/,''),{cat:'v'}).map(d=>({...d,p:ipa(d.t,v)})),combos:combos(t.replace(/^(?:se\s+|s')/,''),{cat:'v'},v)}}
  cat=cat||'n';
  // Un mot savant écrit sans ses accents est lu, décliné et prononcé avec (maxiencephalite, maxiencéphalite) ; ecrit garde la saisie.
  const sv=cat==='n'?decompose(t,{connu:!!k}):null;
  if(sv&&!k&&sv.t!==t)return {...mot(sv.t,{v,cat,genre,sujet}),ecrit:t};
  genre=genre||M.genreDe(t);
  return {t,p:ipa(t,v),cat:cat==='adj'?'adjectif':'nom',genre,connu:!!k,sens:sensDe(t,v),savant:sv,derives:M.derive(t,{cat,genre,savant:true}).map(d=>({...d,p:ipa(d.t,v)})),combos:combos(t,{cat,genre,savant:true},v)};
}
// ===== Micro base vectorielle : l'interface =====
// Une table par variante : une ligne par mot du lexique (noms, adjectifs, verbes), les vecteurs denses rangés bout à
// bout dans un seul Float32Array (n × NCH). Chercher les voisins, c'est un produit scalaire par ligne : quelques
// milliers de lignes, aucune structure d'index nécessaire. La table est bâtie au premier appel.
const TABLE={};
function table(v){
  v=v==='qc'?'qc':'fr';if(TABLE[v])return TABLE[v];
  const L=LX[v],rows=[],ix=new Map,add=(t,cat,g,sv,alt)=>{if(!sv||ix.has(t))return;ix.set(t,rows.length);if(alt&&!ix.has(alt))ix.set(alt,rows.length);rows.push({t,cat,g,sv})};
  for(const e of L.NM)add(e.t,'nom','m',e.sv);for(const e of L.NF)add(e.t,'nom','f',e.sv);
  for(const a of [...L.ADJP,...L.ADJN])add(a.m.t,'adjectif',undefined,a.sv,a.f.t);
  for(const e of uniq([...L.VT,...L.VI]))add(e.inf,'verbe',undefined,e.sv);
  const m=new Float32Array(rows.length*NCH);rows.forEach((r,i)=>m.set(dense(r.sv),i*NCH));
  return TABLE[v]={rows,ix,m};
}
// Ramène une forme écrite à un mot de la table : la forme même, puis sans marque de pluriel ou de féminin, puis
// l'infinitif deviné d'une forme conjuguée. Simple heuristique, sans analyse : null si rien ne colle.
const ELIS=/^(?:[ldjmtsnc]|qu|lorsqu|puisqu|jusqu)['’]/;
const VIDES=new Set('pas or est sur son ton car mais par vers sous sans dans pour avec chez puis donc elle elles nous vous ils leur leurs tout tous toute toutes cette ces des les une aux'.split(' '));
function lemme(w,v){
  const T=table(v),t=String(w||'').toLowerCase().replace(/’/g,"'").replace(ELIS,'').replace(/[^a-zàâäéèêëîïôöûüùçœæ' -]/g,'').trim();
  if(t.length<3||VIDES.has(t))return null;if(T.ix.has(t))return T.rows[T.ix.get(t)].t;
  const est=(x,cat)=>{const i=x!==t&&x.length>2?T.ix.get(x):undefined;return i!==undefined&&(!cat||T.rows[i].cat===cat)?T.rows[i].t:null};
  for(const x of [t.replace(/s$|x$/,''),t.replace(/aux$/,'al'),t.replace(/es?$/,''),t.replace(/euse$/,'eux'),t.replace(/ive$/,'if'),t.replace(/([nlst])\1e$/,'$1'),t.replace(/ère$/,'er'),t.replace(/trice$/,'teur'),t.replace(/euse$/,'eur')]){const r=est(x);if(r!==null)return r}
  if(t.length>3)for(const x of [t.replace(/e?s?$/,'')+'r',t.replace(/(?:es|ent|ons|ez|ais|ait|aient|a|era|eront|é|ée|és|ées|ant)$/,'er'),t.replace(/(?:is|it|issent|issait|issaient|ira|iront|issant|ie|ies)$/,'ir'),
    t.replace(/(?:s|t|ent|ait|aient|u|ue|us|ues|ant)$/,'re')]){const r=est(x,'verbe');if(r!==null)return r}
  return null;
}
const norme=d=>{let n=0;for(let i=0;i<NCH;i++)n+=d[i]*d[i];if(!n)return null;n=Math.sqrt(n);for(let i=0;i<NCH;i++)d[i]/=n;return d};
// Vecteur d'une requête : un vecteur déjà fait, {champ: code}, un mot, ou un texte libre (somme des mots reconnus).
function vec(q,v){
  if(q instanceof Float32Array)return q;
  if(q&&typeof q==='object'){const i=CHAMPS.findIndex(f=>f.c===q.champ);return i<0?null:norme(Float32Array.from(LK[i]))}
  const T=table(v),d=new Float32Array(NCH);let n=0;
  for(const w of String(q||'').split(/[\s,;.!?:«»()"…]+|-(?=\p{L})/u)){const l=lemme(w,v);if(l===null)continue;const o=T.ix.get(l)*NCH;for(let j=0;j<NCH;j++)d[j]+=T.m[o+j];n++}
  return n?norme(d):null;
}
// Proximité de deux requêtes, de 0 à 1 ; null si l'une des deux n'a pas de sens connu.
const sim=(a,b,v)=>{const x=vec(a,v),y=vec(b,v);if(!x||!y)return null;let t=0;for(let i=0;i<NCH;i++)t+=x[i]*y[i];return t};
// Les k mots les plus proches d'une requête. cat : 'nom', 'adjectif' ou 'verbe'. sauf : graphies à écarter.
// À proximité égale, l'ordre du lexique tranche : le résultat est stable.
function voisins(q,{v='fr',k=12,cat,sauf}={}){
  const x=vec(q,v);if(!x)return [];
  const T=table(v),n=T.rows.length,sc=new Float32Array(n),id=[],no=new Set(sauf||[]);
  if(typeof q==='string'){const l=lemme(q,v);if(l!==null&&!/\s/.test(q.trim()))no.add(l)}
  for(let i=0,o=0;i<n;i++,o+=NCH){const r=T.rows[i];if((cat&&r.cat!==cat)||no.has(r.t))continue;let t=0;for(let j=0;j<NCH;j++)t+=x[j]*T.m[o+j];sc[i]=t;id.push(i)}
  id.sort((a,b)=>sc[b]-sc[a]||a-b);
  return id.slice(0,k).map(i=>({t:T.rows[i].t,cat:T.rows[i].cat,genre:T.rows[i].g,s:Math.round(sc[i]*1000)/1000}));
}
// Champs d'un mot : le sien d'abord, puis ses champs secondaires.
const champsDe=(t,v)=>{const l=lemme(t,v),r=l!==null&&SEMR.get(l);return r?[r.h,...r.s].map(i=>({c:CHAMPS[i].c,nom:CHAMPS[i].nom})):[]};
const sem={champs:CHAMPS.map(f=>({c:f.c,nom:f.nom})),themes:v=>THEMES[v==='qc'?'qc':'fr'].map(i=>CHAMPS[i].c),taille:v=>table(v).rows.length,axes:NCH,lemme,vec,sim,voisins,champsDe};
// ===== Poèmes : prononciation du texte tapé, syllabes, rimes, formes, suggestions =====
// Un seul compteur mesure le vers tapé et le vers proposé : une proposition est d'abord écrite, puis mesurée comme
// le reste. Compte classique : un e muet compte devant consonne, s'élide devant voyelle, tombe en fin de vers ;
// synérèse partout (« lion » vaut une syllabe). Compte oral : les voyelles prononcées, rien d'autre.
// La rime se juge sur la prononciation de France, de la dernière voyelle à la fin du mot.
const poeme=(()=>{
const GRAM=new Map(`le=lə,la=la,les=le,un=œ̃,une=yn,des=de,du=dy,de=də,au=o,aux=o,à=a,et=e,est=ɛ,es=ɛ,ou=u,où=u,en=ɑ̃,dans=dɑ̃,sur=syʁ,sous=su,par=paʁ,pour=puʁ,avec=avɛk,sans=sɑ̃,chez=ʃe,vers=vɛʁ,que=kə,qui=ki,quoi=kwa,quand=kɑ̃,comme=kɔm,si=si,ne=nə,pas=pa,plus=ply,je=ʒə,tu=ty,il=il,elle=ɛl,on=ɔ̃,nous=nu,vous=vu,ils=il,elles=ɛl,me=mə,te=tə,se=sə,ce=sə,cet=sɛt,cette=sɛt,ces=se,mon=mɔ̃,ton=tɔ̃,son=sɔ̃,ma=ma,ta=ta,sa=sa,mes=me,tes=te,ses=se,notre=nɔtʁ,votre=vɔtʁ,nos=no,vos=vo,leur=lœʁ,leurs=lœʁ,mais=mɛ,donc=dɔ̃k,or=ɔʁ,ni=ni,car=kaʁ,y=i,a=a,as=a,ai=e,ont=ɔ̃,sont=sɔ̃,suis=sɥi,sommes=sɔm,êtes=ɛt,était=etɛ,étaient=etɛ,été=ete,être=ɛtʁ,avoir=avwaʁ,avait=avɛ,avaient=avɛ,fait=fɛ,font=fɔ̃,va=va,vont=vɔ̃,vais=vɛ,tout=tu,tous=tu,toute=tut,toutes=tut,très=tʁɛ,bien=bjɛ̃,trop=tʁo,peu=pø,moins=mwɛ̃,aussi=osi,puis=pɥi,alors=alɔʁ,lorsque=lɔʁskə,puisque=pɥiskə,jusque=ʒyskə,parce=paʁs,chaque=ʃak,quel=kɛl,quelle=kɛl,quels=kɛl,quelles=kɛl,dont=dɔ̃,ô=o,oh=o,ah=a,hélas=elas,moi=mwa,toi=twa,soi=swa,lui=lɥi,eux=ø,rien=ʁjɛ̃,jamais=ʒamɛ,toujours=tuʒuʁ,encore=ɑ̃kɔʁ,déjà=deʒa,ici=isi,là=la,loin=lwɛ̃,près=pʁɛ,entre=ɑ̃tʁ,contre=kɔ̃tʁ,depuis=dəpɥi,pendant=pɑ̃dɑ̃,tandis=tɑ̃di,dès=dɛ,sera=səʁa,seront=səʁɔ̃,aura=oʁa,auront=oʁɔ̃,peut=pø,peuvent=pœv,veut=vø,veulent=vœl,doit=dwa,doivent=dwav,sait=sɛ,savent=sav,voit=vwa,voient=vwa,dit=di,disent=diz,vient=vjɛ̃,viennent=vjɛn,tient=tjɛ̃,tiennent=tjɛn,prend=pʁɑ̃,prennent=pʁɛn,met=mɛ,mettent=mɛt,hier=jɛʁ,demain=dəmɛ̃,ainsi=ɛ̃si,pourtant=puʁtɑ̃,parfois=paʁfwa,souvent=suvɑ̃,même=mɛm,autre=otʁ,autres=otʁ,cent=sɑ̃,mille=mil,deux=dø,trois=tʁwa,temps=tɑ̃,fils=fis,monsieur=məsjø,femme=fam,pays=pei,aujourd'hui=oʒuʁdɥi,quelqu'un=kɛlkœ̃,quelque=kɛlk,quelques=kɛlk,plusieurs=plyzjœʁ,parmi=paʁmi,derrière=dɛʁjɛʁ,devant=dəvɑ̃,ceci=səsi,cela=səla,ça=sa,voici=vwasi,voilà=vwala,oui=wi,non=nɔ̃,seul=sœl,seule=sœl`.split(',').map(x=>{const i=x.indexOf('=');return [x.slice(0,i),N(x.slice(i+1))]}));
const PELI={l:'l',d:'d',j:'ʒ',m:'m',t:'t',s:'s',n:'n',c:'s',qu:'k',lorsqu:'lɔʁsk',puisqu:'pɥisk',jusqu:'ʒysk'};
const LT='a-zàâäéèêëîïôöûüùçœæ',MOTS=new RegExp(`[${LT}]+(?:['-][${LT}]+)*'?`,'g'),AMOT=new RegExp(`[${LT}]`,'i');
const CLIT=/-(?:je|tu|ils?|elles?|on|nous|vous|ce|les?|la|moi|toi|lui|leur|y|en|t)(?=-|$)/g;
// Les mots d'un vers. Un pronom accroché au verbe par un trait d'union est un mot à part, marqué d'un tiret.
const decoupe=s=>{const out=[];for(const w of String(s).toLowerCase().replace(/[’ʼ]/g,"'").match(MOTS)||[]){let i=w.search(CLIT);if(i<1){out.push(w);continue}out.push(w.slice(0,i));for(const c of w.slice(i+1).split('-'))out.push('-'+c)}return out};
const voy=ph=>{let n=0;for(const p of ph)if(VOW.has(p))n++;return n};
const rn=p=>p==='ɑ'?'a':p==='œ̃'?'ɛ̃':p;
const sons=p=>toks(N(p)).filter(x=>x!=='‿'&&x!=='|');
const cleDe=ph=>{let i=ph.length-1;while(i>0&&!VOW.has(ph[i]))i--;return ph.slice(i).map(rn).join('')};
// Mesure d'un mot : n voyelles prononcées, ni e muets intérieurs (samedi), fe e muet final (1 : -e, élidable ;
// 2 : -es ou -ent, jamais élidé), v0 début vocalique (h aspiré exclu), k clé de rime.
function prosodie(t,p){
  const ph=sons(p),n=voy(ph),last=ph[ph.length-1],s=t.replace(/'$/,'');
  let ni=0;if(/e/.test(s.slice(1,-1)))ni=Math.max(0,voy(sons(M.g2p(s,{schwa:1})))-voy(sons(M.g2p(s))));
  const end=/ent$/.test(s)&&last!=='ɑ̃'?2:/es$/.test(s)?2:/e$/.test(s)?1:0;
  return {t,p:N(p),ph,n,ni,fe:end&&n&&!VOW.has(last)?end:0,v0:ph.length>0&&ELI.has(ph[0])&&!M.hasp(s),k:n?cleDe(ph):''};
}
// Index d'une variante, bâti au premier poème : toutes les formes fléchies du lexique (noms et adjectifs au
// singulier et au pluriel, adverbes, infinitifs), rangées par graphie, par ligne de la table vectorielle et par rime.
const PIX={};
function pidx(v){
  v=v==='qc'?'qc':'fr';if(PIX[v])return PIX[v];
  const L=LX[v],T=table(v),w=new Map,F=[],byRow=T.rows.map(()=>[]),inf=new Map,yb=[],mw=/[\s-]/;
  const reg=(t,p,ph,c,g,pl,root,x)=>{const row=T.ix.get(root),f=Object.assign({t,p,ph:ph||sons(p),c,g,pl,r:root,row},x);F.push(f);if(row!==undefined)byRow[row].push(f);else if(c==='y')yb.push(f);if(!w.has(t))w.set(t,f);return f};
  const pl1=(t,p)=>{const t2=M.pluriel(t);return t2===t?null:[t2,PRON.get(t2)||(t2===t+'s'||t2===t+'x'?p:N(M.g2p(t2)))]};
  for(const[g,A]of[['m',L.NM],['f',L.NF]])for(const e of A){if(mw.test(e.t))continue;const q=pl1(e.t,e.p);reg(e.t,e.p,e.ph,'n',g,0,e.t,q?undefined:{inv:1});if(q)reg(q[0],q[1],null,'n',g,1,e.t)}
  const ar=new Map;
  for(const a of [...L.ADJP,...L.ADJN]){const r=a.m.t,ep=a.m.t===a.f.t,x={pre:a.pre?1:0};if(mw.test(r)||mw.test(a.f.t))continue;if(a.adv)ar.set(M.adverbe(r),r);
    for(const[g,e]of ep?[['e',a.m]]:[['m',a.m],['f',a.f]]){const q=pl1(e.t,e.p);reg(e.t,e.p,e.ph,'a',g,0,r,q?x:{...x,inv:1});if(q)reg(q[0],q[1],null,'a',g,1,r,x)}}
  for(const e of L.ADV)reg(e.t,e.p,e.ph,'y',undefined,0,ar.get(e.t)||e.t);
  for(const e of uniq([...L.VT,...L.VI])){if(mw.test(e.inf))continue;inf.set(e.inf,reg(e.inf,e.p,e.ph,'i',undefined,0,e.inf,{tr:e.tr,e}))}
  const rk=new Map;for(const f of F){if(mw.test(f.t))continue;const k=f.k=cleDe(f.ph);let a=rk.get(k);if(!a)rk.set(k,a=[]);a.push(f)}
  return PIX[v]={v,T,w,F,byRow,inf,yb,rk,c:new Map,x:new Map,vf:new Map,der:new Map,ders:new Map,nw:new Map,ninf:new Map,hl:new Map,nx:new Set,pi:new Map};
}
const pro=f=>f.pr||(f.pr=prosodie(f.t,f.p));
// Formes conjuguées d'un verbe, sans le pronom : six personnes au présent, à l'imparfait et au futur, troisièmes
// personnes au passé composé. Les formes d'un seul mot sont retenues avec leur prononciation, pour le compteur.
const PRO_T=/^(?:j'|je |tu |il |elle |on |nous |vous |ils |elles )/,PRO_P=/^(?:ʒə |ʒ|ty |il |ɛl |ɔ̃n‿|ɔ̃ |nuz‿|nu |vuz‿|vu |ilz‿|ɛlz‿)/;
function vformes(I,f){
  const vk=f.vk||f.t;let a=I.vf.get(vk);if(a)return a;a=[];const c=f.pre?M.conjugue(f.e.inf,{genre:'m',modes:CMODES,temps:CTEMPS,pre:f.pre}):conj(f.e,'m'),vx=VX.get(f.t);
  if(c)for(const r of c.modes[0].temps){const tm=CTEMPS.indexOf(r.temps);if(tm<0)continue;
    r.formes.forEach((o,pers)=>{if(!o||tm===3&&pers!==2&&pers!==5)return;
      const t=o.t.replace(PRO_T,''),p0=N(o.p).replace(PRO_P,''),p=vx?p0.replace(vx[0],vx[1]):p0,ph=sons(p);
      if(!/^[a-zàâäéèêëîïôöûüùçœæ' -]+$/.test(t))return;
      a.push({t,p,c:'v',pers,pl:pers>2?1:0,tm,tr:f.tr,r:f.r,row:f.row,neo:f.neo,ch:f.ch,bo:f.bo,fam:f.fam,fs:f.fs,pron:f.pron,k:cleDe(ph),inf:f.t});
      // Le compteur lit chaque forme d'un seul mot avec la prononciation de la conjugaison ; d'un verbe pronominal ou
      // d'un parasynthétique, c'est le dernier mot de la forme (« se dégrosgrasdorge »).
      const note=(w,pw)=>{const x=Object.assign(prosodie(w,pw),{src:{c:'v',tr:f.tr,r:f.r,pl:pers>2?1:0}});
        if(/ent$/.test(w)&&pers===5&&!I.x.has(w+'|6')){I.x.set(w+'|6',x);I.c.delete(w+'|6')}if(!I.w.has(w)&&!GRAM.has(w)&&!I.x.has(w)){I.x.set(w,x);I.c.delete(w)}};
      if(!/\s/.test(t))note(t,p);else if(f.pron){const i=t.lastIndexOf(' '),j=p.lastIndexOf(' ');if(j>=0)note(t.slice(i+1),p.slice(j+1))}})}
  I.vf.set(vk,a);return a;
}
// ---------- mots inventés : morphèmes, mots hors lexique, parasynthétiques ----------
// Les familles de procédés des règles de dérivation, offertes au choix. Sans choix, toutes servent sauf les renforts.
const MORPHEMES=[['re','re-','répétition'],['dé','dé-','contraire'],['pré','pré-','avance'],['sur','sur-','excès'],['en','en-…-er','verbe'],['in','in-…-able','contraire'],
  ['verbe','-er','verbe'],['age','-age','action'],['ement','-ement','action'],['ation','-ation','action'],
  ['eur','-eur, -euse','agent'],['oir','-oir','outil'],['able','-able','possibilité'],['ment','-ment','manière'],['eux','-eux','qualité'],['esque','-esque','manière'],['ien','-ien','relation'],
  ['ité','-ité','qualité'],['esse','-esse','qualité'],['issime','-issime','superlatif'],['âtre','-âtre','nuance'],['ier','-ier','métier'],['erie','-erie','collectif'],['dim','-et, -ette, -on','diminutif']].map(([id,nom,sens])=>({id,nom,sens}))
  .concat(D.RENF.filter(r=>r.office).map(r=>({id:r.id,nom:r.id+'-',sens:r.sens})))
  // Formants des catalogues : savant porte l'identifiant du catalogue ; un formant repris par deux catalogues ne compte qu'une fois.
  .concat(D.RENF.filter(r=>!r.office).map(r=>({id:r.id,nom:r.id+'-',sens:r.sens,savant:r.cat})),Object.keys(M.SAVANTS).flatMap(d=>M.SAVANTS[d].map(m=>({...m,savant:d}))))
  .filter((m,i,a)=>a.findIndex(x=>x.id===m.id)===i);
const FAMS=new Set(MORPHEMES.map(m=>m.id)),LETTRES=new RegExp(`^[${LT}]+$`);
const famsDe=o=>{const a=(Array.isArray(o.morphemes)?o.morphemes:[]).filter(x=>FAMS.has(x));return a.length?new Set(a):null};
// Mots choisis : une graphie, ou {t, cat: 'n' | 'adj' | 'v' | 'adv', genre} pour un mot venu de l'onglet Mots,
// ou {t, pre: {t, p}, base} pour un parasynthétique (préfixe figé et verbe de queue).
const motsDe=o=>(Array.isArray(o.mots)?o.mots:[]).map(m=>typeof m==='string'?{t:m}:m&&typeof m.t==='string'?m:null).filter(Boolean)
  .map(m=>({...m,t:m.t.toLowerCase().replace(/[’ʼ]/g,"'").replace(/\s+/g,' ').trim()})).filter(m=>m.t).slice(0,24);
// Un mot inventé rejoint le registre de lecture : le compteur et la grammaire le reconnaissent ensuite dans le texte.
const noter=(I,f)=>{if(!I.w.has(f.t)&&!GRAM.has(f.t)&&!I.nw.has(f.t)){I.nw.set(f.t,f);I.c.delete(f.t);I.c.delete(f.t+'|6')}if(f.c==='i'&&!I.inf.has(f.t)&&!I.ninf.has(f.t))I.ninf.set(f.t,f);return f};
// Formes d'un mot rangé par les règles (liste et entrée, comme les rend ranger) : singulier et pluriel, masculin et
// féminin, adverbe, infinitif. x : ce que toutes ses formes portent (racine, ligne de la table, familles).
function formes(I,K,e,x){
  const out=[],mk=(t,p,c,g,pl,y)=>{const ph=sons(p),f=Object.assign({t,p:N(p),ph,c,g,pl,k:cleDe(ph),neo:1,fam:e.fam},x,y);out.push(noter(I,f))};
  const nb=(t,p,c,g,y)=>{const t2=M.pluriel(t);if(t2===t){mk(t,p,c,g,0,{...y,inv:1});return}mk(t,p,c,g,0,y);mk(t2,t2===t+'s'||t2===t+'x'?p:M.g2p(t2),c,g,1,y)};
  if(K==='ADJ'){if(e.m.t===e.f.t)nb(e.m.t,e.m.p,'a','e',{pre:0});else{nb(e.m.t,e.m.p,'a','m',{pre:0});nb(e.f.t,e.f.p,'a','f',{pre:0})}}
  else if(K==='NM'||K==='NF')nb(e.t,e.p,'n',K==='NF'?'f':'m');
  else if(K==='ADV')mk(e.t,e.p,'y',undefined,0);
  else mk(e.t,e.p,'i',undefined,0,{tr:e.tr,e:{inf:e.t}});
  return out;
}
const unMot=e=>!/[\s'-]/.test(e.m?e.m.t+e.f.t:e.t);
// Les mots inventés d'une racine du lexique (ligne de la table) : une liste de formes par mot tiré, gardée en cache.
// Ce sont les dérivés du générateur de virelangues : mêmes règles, mêmes mots écartés.
// sav : en plus, les mots à formant savant que la racine ne reçoit pas d'office (voir savants).
function inventes(I,row,sav){
  const C=sav?I.ders:I.der;let a=C.get(row);if(a)return a;a=sav?[...inventes(I,row)]:[];
  const X=dx(I.v),r=I.T.rows[row],B=X.parT||(X.parT=new Map(X.roots.map(q=>[q.t+'|'+q.c,q]))),q=B.get(r.t+'|'+{nom:'n',adjectif:'adj',verbe:'v'}[r.cat]);
  if(q)for(const [K,e] of sav?savants(I.v,q):un(I.v,q)){if(!unMot(e))continue;const F=formes(I,K,e,{r:r.t,row});F.src=e;a.push(F)}
  C.set(row,a);return a;
}
// Combinaisons de combinaisons d'un mot inventé (redouaner → redédouaner) : fs garde les deux familles empilées.
function empile(I,F){
  if(F.deux)return F.deux;const out=F.deux=[],e=F.src,P2=plus(I.v,e);
  for(const K in P2)for(const e2 of P2[K])if(unMot(e2))out.push(formes(I,K,e2,{r:F[0].r,row:F[0].row,fs:[e.fam,e2.fam]}));
  return out;
}
// Pistes d'un mot inconnu : les lignes de la table dont il peut être tiré (la sienne, celle de sa racine devinée,
// celles des mots qui restent une fois ôtés ses préfixes, son suffixe ou sa terminaison), des plus proches aux plus
// lointaines, et les infinitifs dont il peut être une forme conjuguée.
const PREF=new RegExp('^(?:'+[...D.RENF.map(r=>r.id),'sur','pré','dés','dé','ré','re','en','em','in','im','il','ir',...Object.values(D.SAVP).flat().map(x=>/o$/.test(x[0])?x[0]+'?':x[0])].sort((a,b)=>b.length-a.length).join('|')+')(?=.{3})');
const SUFF=[[/(?:age|ement|ation|eur|euse|oir|able)$/,['er','ir','re','e','']],[/(?:eux|euse|esque|ien|ienne|ité|esse|issime|âtre|ier|ière|erie|ette|ine|ment|et|on|ot|er)$/,['','e']],...(Object.values(D.SAVS).flat().length?[[new RegExp('(?:'+Object.values(D.SAVS).flat().map(x=>x[0].replace(/^o/,'o?')).sort((a,b)=>b.length-a.length).join('|')+')$'),['','e']]]:[])];
const VFIN=[[/(?:es?|ent|ons|ez|ais|ait|aient|as?|era|eront|é|ée|és|ées|ant)$/,'er'],[/(?:is|it|issent|issait|issaient|ira|iront|issant|ie?s?)$/,'ir'],[/(?:s|t|ent|ait|aient|ra|ront|us?|ues?|ant|ds?)$/,'re']];
function pistes(I,t){
  let c=I.pi.get(t);if(c)return c;
  const T=I.T,rows=[],infs=[],vus=new Set([t]),file=[t],add=x=>{if(x.length>2&&!vus.has(x)&&file.length<48){vus.add(x);file.push(x)}},row=i=>{if(i!==undefined&&!rows.includes(i))rows.push(i)};
  for(let q=0;q<file.length;q++){const x=file[q];
    row(T.ix.get(x));const l=lemme(x,I.v);if(l!==null)row(T.ix.get(l));
    if(!q){if(/(?:er|ir|re)$/.test(x)&&M.simple(x))infs.push(x);for(const [re,fin] of VFIN){const y=x.replace(re,fin);if(y!==x&&M.simple(y)){infs.push(y);add(y)}}add(x.replace(/[sx]$/,''));add(x.replace(/aux$/,'al'))}
    for(const [re,fins] of SUFF){const b=x.replace(re,'');if(b!==x&&b.length>1)for(const y of new Set([b,b.replace(/(.)\1$/,'$1'),b.replace(/qu$/,'c'),b.replace(/ç$/,'c'),b.replace(/ge$/,'g')]))for(const fin of fins)add(y+fin)}
    const y=x.replace(PREF,'');if(y!==x)add(y)}
  c={rows:rows.slice(0,6),infs};if(I.pi.size>4000)I.pi.clear();I.pi.set(t,c);return c;
}
const origine=(I,t)=>{const k=I.nw.get(t);return k&&k.row!==undefined?k.row:pistes(I,t).rows[0]};
// Reconnaît un mot inconnu du lexique : un mot que les règles tirent d'une racine (dédouanage, redédouaner), ou une
// forme conjuguée d'un verbe inventé (redédouanent). Le résultat ne dépend que du mot : deux lectures du même texte
// comptent pareil, quoi qu'on ait suggéré entre-temps.
function connu(I,t){
  const f=I.nw.get(t);if(f||I.nx.has(t))return f;
  const {rows,infs}=pistes(I,t),la=()=>I.nw.has(t)||infs.some(x=>I.ninf.has(x));
  for(const r of rows){inventes(I,r);if(la())break}
  if(!la())for(const r of rows){for(const F of inventes(I,r))empile(I,F);if(la())break}
  if(!la())for(const r of rows){inventes(I,r,true);if(la())break}
  // Un préfixe de plus sur un verbe reconnu fait encore un verbe (dédouaner, redédouaner), quelle que soit la profondeur.
  for(const x of infs)if(!I.ninf.has(x)&&!I.inf.has(x)&&!I.nw.has(x)&&!I.w.has(x))for(let y=x,i=0;i<3;i++){const z=y.replace(PREF,'');if(z===y)break;y=z;const b=I.inf.get(y)||I.ninf.get(y);if(!b)continue;
    const p=N(M.g2p(x)),ph=sons(p);noter(I,{t:x,p,ph,c:'i',g:undefined,pl:0,k:cleDe(ph),tr:b.tr,e:{inf:x},r:b.r,row:b.row,neo:1});break}
  for(const x of infs){const g=I.ninf.get(x);if(g)vformes(I,g)}
  const k=I.nw.get(t);if(!k){if(I.nx.size>6000)I.nx.clear();I.nx.add(t)}return k;
}
// Un mot choisi hors lexique, inventé ou venu de l'onglet Mots : ses formes (nom et adjectif fléchis, verbe à
// conjuguer, adverbe) et les mots que les règles en tirent. Un parasynthétique est un verbe pronominal à préfixe figé.
function hors(I,m){
  const key=[m.t,m.cat||'',m.genre||'',m.pre?m.pre.t+'/'+m.pre.p+'/'+m.base:''].join('|');let h=I.hl.get(key);if(h)return h;
  h={formes:[],tires:[],row:undefined,cat:'',para:false};I.hl.set(key,h);if(I.hl.size>400)I.hl.clear();
  const pm=m.t.match(/^(?:se |s')(.+)$/),t=pm?pm[1]:m.t;if(!LETTRES.test(t)||t.length>90)return h;
  const para=m.pre&&typeof m.pre.t==='string'&&typeof m.pre.p==='string'&&typeof m.base==='string'&&LETTRES.test(m.pre.t)&&m.pre.t+m.base===t&&M.simple(m.base)?{t:m.pre.t,p:N(m.pre.p)}:null;
  const su=I.nw.get(t);let cat=para||pm?'v':['n','adj','v','adv'].includes(m.cat)?m.cat:su?{n:'n',a:'adj',i:'v',y:'adv'}[su.c]:'';
  if(cat==='v'&&!para&&!M.simple(t))cat=pm?'x':'';
  if(cat==='x')return h;
  if(!cat)cat=/(?:er|ir|ïr|re|oir)$/.test(t)&&M.simple(t)?'v':/(?:able|eux|esque|ien|issime|âtre|ique)$/.test(t)?'adj':/ment$/.test(t)&&(/(?:am|em)ment$/.test(t)||(I.w.get(t.slice(0,-4))||{}).c==='a')?'adv':'n';
  const row=h.row=origine(I,para?m.base:t),x={r:t,row,ch:1,bo:.6},g2=w=>N(M.g2p(w)),g=m.genre==='f'||m.genre==='m'?m.genre:su&&su.c==='n'?su.g:M.genreDe(t);
  h.cat=cat;h.para=!!para;
  if(cat==='v'){
    const pron=!!pm,rv=row!==undefined&&I.T.rows[row].cat==='verbe'?I.inf.get(I.T.rows[row].t):null;
    const f=noter(I,{t,p:para?para.p+g2(m.base):g2(t),c:'i',g:undefined,pl:0,tr:pron?0:rv?rv.tr:2,e:{inf:(pron?'se ':'')+(para?m.base:t)},pron,pre:para||undefined,vk:pron?'se '+t:undefined,...x});
    f.ph=sons(f.p);f.k=cleDe(f.ph);h.formes.push(f);vformes(I,f);
  }else if(cat==='adj'){const fe=M.feminin(t);h.formes=formes(I,'ADJ',{m:{t,p:g2(t)},f:{t:fe,p:fe===t?g2(t):g2(fe)}},x)}
  else if(cat==='adv')h.formes=formes(I,'ADV',{t,p:g2(t)},x);
  else h.formes=formes(I,g==='f'?'NF':'NM',{t,p:g2(t)},x);
  if(!para&&!pm&&cat!=='adv')for(const d of M.derive(t,{cat,genre:g,savant:true})){
    if(d.f==='pluriel'||d.f==='féminin'||I.w.has(d.t))continue;
    const k=ranger(I.v,d,d.cat==='verbe'?2:0,{d:1,fam:d.f,r:t});if(k&&unMot(k[1]))h.tires.push(formes(I,k[0],k[1],{r:t,row,bo:.25}))}
  return h;
}
// Lemme du lexique d'un mot choisi, ou null s'il est hors lexique (inventé, pronominal, parasynthétique).
const lexDe=(I,m)=>m.pre||/^(?:se |s')/.test(m.t)?null:lemme(m.t,I.v);
// Nature d'un mot choisi, pour l'étiquette de la page : {t, lexique, cat, para}.
function nature(m,v){
  const I=pidx(v),q=motsDe({mots:[m]})[0];if(!q)return null;
  const l=lexDe(I,q);if(l!==null)return {t:q.t,lexique:true,cat:I.T.rows[I.T.ix.get(l)].cat,para:false};
  const h=hors(I,q);return {t:q.t,lexique:false,cat:{n:'nom',adj:'adjectif',v:'verbe',adv:'adverbe'}[h.cat]||'',para:h.para};
}
// ---------- lecture d'un vers ----------
const SUJ6=new Set(['ils','elles']),PLEINS=new Set(['temps','fils','femme','pays','monsieur']);
function verbal(I,t){
  const s=t.slice(0,-3);if(s.length<2)return false;
  for(const x of [s,s.replace(/è([^è]*)$/,'e$1'),s.replace(/è([^è]*)$/,'é$1'),s.replace(/(ll|tt|nn)$/,m=>m[0]),s.replace(/oi$/,'oy'),s.replace(/ui$/,'uy')])
    if(I.inf.has(x+'er')||I.inf.has(x+'re')||I.inf.has(x+'ir'))return true;
  return /iss$/.test(s)&&I.inf.has(s.slice(0,-3)+'ir');
}
const apresPluriel=(I,prev)=>{if(prev==='se'||prev==="s'")return true;const f=I.w.get(prev);return !!f&&(f.c==='n'||f.c==='a')&&f.pl===1};
// Un mot tel qu'il est écrit : mots-outils, lexique, formes conjuguées déjà vues, élision, puis règles. Le -ent
// d'un verbe est muet : après « ils » ou « elles », ou si le mot se ramène à un infinitif connu.
function lire(I,t,prev){
  if(t.length>3&&t[0]!=='-'&&!GRAM.has(t)&&!I.w.has(t)&&!I.x.has(t)&&!I.x.has(t+'|6')&&LETTRES.test(t))connu(I,t);
  const p6=/[^a]ent$/.test(t)&&!GRAM.has(t)&&(SUJ6.has(prev)||!I.w.has(t)&&(I.x.has(t+'|6')||verbal(I,t)||prev!==undefined&&apresPluriel(I,prev))),key=p6?t+'|6':t;
  let f=I.x.get(key)||I.c.get(key);if(f)return f;
  if(t[0]==='-'){const b=t.slice(1);if(b==='je'||b==='ce'||b==='t'){const p=b==='je'?'ʒ':b[0];return {t,p,ph:[p],n:0,ni:0,fe:b==='t'?0:1,v0:false,k:''}}return lire(I,b,prev)}
  const m=t.match(/^([a-z]+)'(.+)$/);let src;
  if(GRAM.has(t)){f=prosodie(t,GRAM.get(t));if(PLEINS.has(t)&&I.w.has(t))f.src=I.w.get(t)}
  else if(!p6&&(src=I.w.get(t)||I.nw.get(t)))f={...pro(src),src};
  else if(m&&PELI[m[1]]){const r=lire(I,m[2],prev),pre=PELI[m[1]];f={...r,t,p:pre+r.p,ph:[...sons(pre),...r.ph],v0:false,el:m[1]+"'"}}
  else if(/^[a-z]+'$/.test(t)&&PELI[t.slice(0,-1)])f=prosodie(t,PELI[t.slice(0,-1)]);
  else f=prosodie(t,M.g2p(t.replace(/'/g,''),p6?{p6:1}:{}));
  if(I.c.size>20000)I.c.clear();
  I.c.set(key,f);return f;
}
const ligne=(I,s)=>{const ts=decoupe(s),W=[];for(let i=0;i<ts.length;i++)W.push(lire(I,ts[i],ts[i-1]));return W};
// Compte d'un vers. cum : le compte après chaque mot, négatif si sa dernière syllabe comptée est un e muet.
function mesure(Wd,oral){
  let n=0;const cum=[];
  for(let i=0;i<Wd.length;i++){const f=Wd[i],nx=Wd[i+1];let k=f.n,e=0;
    if(!oral){k+=f.ni;if(nx&&(f.fe===2||f.fe===1&&!nx.v0)){k++;e=1}}
    n+=k;cum.push(e?-n:n)}
  return {n,cum};
}
const dernier=Wd=>{let j=Wd.length-1;while(j>0&&!Wd[j].n)j--;return Wd[j]};
// Racine du mot de la rime : deux formes d'un même mot (astre, astres) ne font pas une rime.
const racine=f=>f.src&&(f.src.r||f.src.t)||f.t.replace(/^[a-z]+'/,'');
const commun=(a,b)=>{let n=0;while(n<a.length&&n<b.length&&rn(a[a.length-1-n])===rn(b[b.length-1-n]))n++;return n};
// ---------- formes ----------
const FORMES=[{id:'libre',nom:'Forme libre',ouvert:1},{id:'haiku',nom:'Haïku',syl:[5,7,5],oral:1},{id:'tanka',nom:'Tanka',syl:[5,7,5,7,7],oral:1},
  {id:'distique',nom:'Distique',schema:'AA'},{id:'croise',nom:'Quatrain à rimes croisées',schema:'ABAB'},{id:'embrasse',nom:'Quatrain à rimes embrassées',schema:'ABBA'},
  {id:'plates',nom:'Rimes plates',schema:'AABB',ouvert:1},{id:'alexandrins',nom:'Alexandrins à rimes plates',schema:'AABB',ouvert:1,metre:12},
  {id:'tierce',nom:'Tierce rime',ouvert:1,r:i=>(i%3===1?1:0)+Math.floor(i/3),str:3},{id:'sonnet',nom:'Sonnet',schema:'ABBA ABBA CCD EED',metre:12},{id:'mesure',nom:'Sur mesure'}];
const METRES=[[0,'Libre'],[12,'Alexandrin'],[10,'Décasyllabe'],[8,'Octosyllabe'],[7,'Heptasyllabe'],[6,'Hexasyllabe'],[5,'Pentasyllabe'],[4,'Tétrasyllabe']];
// Trame d'un poème : pour chaque vers, n syllabes visées (0 : libre), r lettre de rime ('' : aucune), br début de strophe.
function trame(o,nv){
  const f=FORMES.find(x=>x.id===o.forme)||FORMES[0];let syl=f.syl,sch=f.schema||'',ouvert=f.ouvert;
  if(f.id==='mesure'){syl=(String(o.syllabes||'').match(/\d+/g)||[]).map(Number).filter(n=>n>0&&n<25);if(!syl.length)syl=null;sch=String(o.schema||'').toUpperCase().replace(/[^A-Z ]/g,'').trim();ouvert=!sch&&!syl}
  const metre=syl?0:o.metre===undefined||o.metre===null||o.metre===''?f.metre||0:Math.max(0,Math.min(24,+o.metre||0));
  const grp=sch?sch.split(/\s+/):[],lt=grp.join(''),nd=new Set(lt).size,deb=new Set;let k=0;for(const g of grp){deb.add(k);k+=g.length}
  const fixe=ouvert?0:lt.length||(syl?syl.length:0),total=fixe||nv+1,P=[];
  for(let i=0;i<total;i++){let r='';
    if(f.r)r=String.fromCharCode(65+f.r(i)%26);
    else if(lt){const c=Math.floor(i/lt.length),ch=lt.charCodeAt(i%lt.length)-65;r=String.fromCharCode(65+(ch+c*nd)%26)}
    P.push({n:syl?syl[i%syl.length]:metre,r,br:i>0&&(f.str?i%f.str===0:lt?deb.has(i%lt.length)&&(grp.length>1||i%lt.length===0&&ouvert):false)})}
  return {f,P,fixe,metre,oral:o.compte?o.compte==='oral':!!f.oral};
}
// Analyse d'un texte : une entrée par ligne tapée ; i numéro du vers (−1 : ligne vide), n syllabes, cible, ok,
// lettre et état de la rime ('' première de sa lettre, ok, meme : même mot, non), riche : sons communs en fin de
// mot, cesure (alexandrin : coupe après la sixième syllabe), fem : fin en e muet.
function analyse(o={}){
  const I=pidx(o.v);for(const m of motsDe(o))if(lexDe(I,m)===null)hors(I,m);
  const L=String(o.texte||'').split('\n').map(t=>({t,i:-1})),V=L.filter(l=>AMOT.test(l.t));V.forEach((l,i)=>l.i=i);
  const tr=trame(o,V.length),ref=new Map;
  for(const l of V){const Wd=ligne(I,l.t),m=mesure(Wd,tr.oral),sp=tr.P[l.i]||{n:0,r:''},lw=dernier(Wd);
    Object.assign(l,{n:m.n,cible:sp.n,ok:sp.n?m.n===sp.n:null,trop:tr.fixe>0&&l.i>=tr.fixe,mots:Wd.map(f=>({t:f.t,p:f.p})),fem:lw.fe>0,cle:lw.k,fin:racine(lw),mot:lw.t,lettre:sp.r,rime:'',riche:0,cesure:sp.n===12?m.cum.slice(0,-1).includes(6):null,br:!!sp.br});
    Object.defineProperty(l,'ph',{value:lw.ph,enumerable:false});
    if(sp.r&&l.cle){const r=ref.get(sp.r);if(!r)ref.set(sp.r,l);else if(r.cle===l.cle){l.rime=r.fin===l.fin?'meme':'ok';l.riche=commun(r.ph,l.ph)}else l.rime='non'}}
  if(!tr.P.some(p=>p.r)){const nb=new Map;for(const l of V)if(l.cle)nb.set(l.cle,(nb.get(l.cle)||0)+1);const lt=new Map;
    for(const l of V)if(nb.get(l.cle)>1){if(!lt.has(l.cle))lt.set(l.cle,String.fromCharCode(97+lt.size%26));l.lettre=lt.get(l.cle)}}
  const faux=V.filter(l=>l.ok===false||l.rime==='non'||l.trop).length;
  return {v:I.v,forme:tr.f.id,oral:tr.oral,metre:tr.metre,fixe:tr.fixe,vers:V.length,lignes:L,trame:tr.P.map(p=>({...p})),complet:tr.fixe>0&&V.length>=tr.fixe,faux};
}
// ---------- grammaire de poche ----------
const DETS={le:{g:'m',pl:0,cv:'c'},la:{g:'f',pl:0,cv:'c'},"l'":{g:'',pl:0,cv:'v'},les:{g:'',pl:1},des:{g:'',pl:1},ces:{g:'',pl:1},mes:{g:'',pl:1},tes:{g:'',pl:1},ses:{g:'',pl:1},nos:{g:'',pl:1},vos:{g:'',pl:1},leurs:{g:'',pl:1},aux:{g:'',pl:1},quelques:{g:'',pl:1},plusieurs:{g:'',pl:1},
  un:{g:'m',pl:0},une:{g:'f',pl:0},ce:{g:'m',pl:0,cv:'c'},cet:{g:'m',pl:0,cv:'v'},cette:{g:'f',pl:0},mon:{g:'m',pl:0,fv:1},ton:{g:'m',pl:0,fv:1},son:{g:'m',pl:0,fv:1},ma:{g:'f',pl:0,cv:'c'},ta:{g:'f',pl:0,cv:'c'},sa:{g:'f',pl:0,cv:'c'},
  notre:{g:'',pl:0},votre:{g:'',pl:0},leur:{g:'',pl:0},chaque:{g:'',pl:0},du:{g:'m',pl:0,cv:'c'},au:{g:'m',pl:0,cv:'c'}};
const PREPX=new Set('sur sous dans avec sans vers pour chez contre derrière devant par entre parmi depuis pendant dès'.split(' '));
const SUJ={je:0,tu:1,il:2,elle:2,on:2,nous:3,vous:4,ils:5,elles:5},CONJ_=new Set('et ou mais puis car comme quand lorsque si où donc or ni que'.split(' '));
const ETRE={est:0,sont:1,était:0,étaient:1,sera:0,seront:1,semble:0,semblent:1,devient:0,deviennent:1,reste:0,restent:1};
const LOC=['dans','sur','sous','vers','sans','avec','contre','devant','près de','loin de','autour de','à','par','pour'];
const POS=['m','t','s'];
// Déterminant d'un nom : 0 défini, 1 indéfini, 2 démonstratif, 3 à 5 possessifs.
const detT=(k,g,pl,v0)=>k===0?(pl?'les ':v0?"l'":g==='m'?'le ':'la '):k===1?(pl?'des ':g==='m'?'un ':'une '):k===2?(pl?'ces ':g==='m'?(v0?'cet ':'ce '):'cette '):pl?POS[k-3]+'es ':g==='m'||v0?POS[k-3]+'on ':POS[k-3]+'a ';
const dk=R=>{const r=R();return r<.56?0:r<.86?1:r<.92?2:r<.94?3:r<.96?4:5};
const gn=(f,k)=>detT(k,f.g,f.pl,pro(f).v0)+f.t;
// Groupe prépositionnel, contractions comprises : du, des, d', au, aux.
function gp(pr,k,f){
  const v0=pro(f).v0,d=detT(k,f.g,f.pl,v0);
  if(/(?:^| )de$/.test(pr)){const b=pr.slice(0,-2);
    if(d==='le ')return b+'du '+f.t;if(d==='les ')return b+'des '+f.t;if(d==='des ')return b+(v0?"d'":'de ')+f.t;if(d[0]==='u')return b+"d'"+d+f.t}
  if(pr==='à'){if(d==='le ')return 'au '+f.t;if(d==='les ')return 'aux '+f.t}
  return pr+' '+d+f.t;
}
const okN=(f,D)=>(D.pl?f.pl||f.inv:!f.pl)&&(!D.g||f.g===D.g||D.fv&&f.g==='f'&&pro(f).v0)&&(D.fv&&f.g==='f'?pro(f).v0:D.cv==='c'?!pro(f).v0:D.cv==='v'?pro(f).v0:true);
const okA=(f,g,pl)=>(f.g==='e'||!g||f.g===g)&&(pl?f.pl||f.inv:!f.pl);
// Infinitif connu d'une forme conjuguée, par ses terminaisons régulières ; undefined sinon.
function verbeDe(I,t){
  if(t.length<3)return;
  for(const[re,fin] of [[/$/,'r'],[/(?:es?|ent|ons|ez|ais|ait|aient|as?|era|eront|é|ée|és|ées|ant)$/,'er'],[/(?:is|it|issent|issait|issaient|ira|iront|issant|ie?s?)$/,'ir'],[/(?:s|t|ent|ait|aient|ra|ront|us?|ues?|ant|ds?)$/,'re']]){
    const x=t.replace(re,fin),f=x!==t?I.inf.get(x)||I.ninf.get(x):undefined;if(f)return f}
}
// État du vers en cours : ce que le dernier mot laisse attendre, le dernier nom (accords) et le sujet.
function etat(S){
  const I=S.I;let st={s:'debut'},noun=null,subj=null,vu=0;
  for(const f of S.W0){const t=f.t,b=f.el?t.slice(f.el.length):t,src=f.src;
    if(!f.el&&DETS[t]){st={s:'det',d:DETS[t]};continue}
    if(/^[a-z]+'$/.test(t)){st=t==="l'"?{s:'det',d:DETS["l'"]}:t==="d'"?{s:'prep',pk:'dv'}:t==="j'"?{s:'suj',pers:0,v:1}:t==="qu'"?{s:'conj'}:{s:'suj',pers:subj&&subj.pl?5:2,v:1};continue}
    if(PREPX.has(t)){st={s:'prep',pk:'x'};continue}
    if(t==='de'){st={s:'prep',pk:'de'};continue}
    if(t==='à'){st={s:'prep',pk:'a'};continue}
    if(SUJ[t]!==undefined){subj={pl:SUJ[t]>2?1:0,g:/^elle/.test(t)?'f':'m'};st={s:'suj',pers:SUJ[t]};continue}
    if(t==='qui'){st={s:'suj',pers:noun&&noun.pl?5:2};if(noun)subj=noun;continue}
    if(ETRE[t]!==undefined&&!(src&&src.c==='n'&&st.s==='det')){vu=1;st={s:'etre'};continue}
    if(t==='ne'||t==='se'){st={s:'suj',pers:st.s==='suj'&&st.pers!==undefined?st.pers:subj&&subj.pl?5:2,se:t==='se'||st.se};continue}
    if(CONJ_.has(t)){st={s:'conj'};continue}
    if(t==='pas'||t==='plus'||t==='très'||t==='bien'||t==='trop')continue;
    if(src&&src.c==='n'&&(st.s==='nom'||st.s==='adj')&&!f.el){const vi=verbeDe(I,b);if(vi){vu=1;st={s:'verbe',tr:vi.tr};continue}}
    if(src&&src.c==='n'&&!(st.s==='suj')){noun={g:src.g,pl:src.pl||(src.inv&&st.s==='det'&&st.d.pl?1:0)};if(f.el==="l'"||st.s==='det'||st.s==='debut'||st.s==='conj'||st.s==='prep'||st.s==='verbe'||st.s==='adv'||st.s==='autre'){if(!subj&&!vu&&st.s!=='prep')subj=noun}st={s:'nom'};continue}
    if(src&&src.c==='a'){st=st.s==='det'&&src.pre?{s:'det',d:{g:st.d.g,pl:st.d.pl,fv:st.d.fv},adj:1}:st.s==='etre'||st.s==='nom'||st.s==='adj'?{s:'adj'}:{s:'adj'};continue}
    // Un mot inconnu prend la place que lui donne ce qui précède : nom après un déterminant, verbe après un sujet,
    // adjectif après « être ».
    if(!src&&!f.el&&st.s==='det'&&f.n){noun={g:st.d.g||M.genreDe(b),pl:st.d.pl?1:0};if(!subj&&!vu)subj=noun;st={s:'nom'};continue}
    if(!src&&st.s==='suj'&&f.n&&!verbeDe(I,b)){vu=1;st={s:'verbe',tr:2};continue}
    if(!src&&st.s==='etre'&&f.n){st={s:'adj'};continue}
    if(src&&src.c==='y'||/ment$/.test(b)&&!src){st={s:'adv',tr:st.tr};continue}
    if(src&&(src.c==='i'||src.c==='v')){vu=1;st={s:'verbe',tr:src.tr};continue}
    const vi=verbeDe(I,b);if(vi){vu=1;st={s:'verbe',tr:vi.tr};continue}
    if(t==='a'||t==='ont'||t==='avait'||t==='avaient'){vu=1;st={s:'verbe',tr:1};continue}
    st={s:'autre'}}
  return {...st,noun,subj,vu};
}
// ---------- préparation d'une suggestion ----------
// Le contexte de sens additionne le thème, les mots ou racines choisis et le texte déjà écrit ; chaque ligne de la
// table vectorielle reçoit sa proximité, relevée pour une racine choisie, abaissée pour un mot déjà employé.
function etude(o){
  const I=pidx(o.v),v=I.v,T=I.T,Mo=motsDe(o),H=[],ch=new Set;
  // Les mots choisis hors lexique sont rangés avant toute lecture : le compteur les lit comme ils se conjuguent.
  for(const m of Mo){const l=lexDe(I,m);if(l!==null)ch.add(l);else H.push(hors(I,m))}
  const txt=String(o.texte||''),src=txt.split('\n'),cur=src[src.length-1].replace(/\s+$/,''),A=analyse(o);
  let iv=0;for(let i=0;i<src.length-1;i++)if(AMOT.test(src[i]))iv++;
  const tr=trame(o,iv+1),sp=tr.P[iv];if(!sp)return {fini:true,A,iv};
  const W0=ligne(I,cur),n0=mesure(W0,tr.oral).n,deja=new Set;let cle='',modele='';
  if(sp.r)for(const l of A.lignes)if(l.i>=0&&l.i<iv&&l.lettre===sp.r&&l.cle){if(!cle){cle=l.cle;modele=l.mot}deja.add(l.fin)}
  const d=new Float32Array(NCH);let any=0;const add=(x,wt)=>{if(x){for(let j=0;j<NCH;j++)d[j]+=wt*x[j];any=1}};
  if(o.theme)add(vec({champ:o.theme},v),2);for(const m of Mo)add(vec(m.t,v),1.5);
  for(const h of H)if(h.row!==undefined)add(T.m.subarray(h.row*NCH,h.row*NCH+NCH),1.5);
  add(vec(txt,v),1);
  const cx=any?norme(d):null,rows=T.rows,nr=rows.length,b=new Float32Array(nr),R=rng(((o.seed|0)+1)*7919+iv*31+W0.length);
  const util=new Set,ecrits=new Set(decoupe(txt));for(const x of ecrits){const l=lemme(x,v);if(l!==null)util.add(l)}
  const idx={nom:[],adjectif:[],verbe:[]};
  for(let i=0,k=0;i<nr;i++,k+=NCH){let t=0;if(cx)for(let j=0;j<NCH;j++)t+=cx[j]*T.m[k+j];b[i]=t+(ch.has(rows[i].t)?.6:0)-(util.has(rows[i].t)?.7:0)+.12*R();idx[rows[i].cat].push(i)}
  // Part des mots inventés et morphèmes permis. Sans part donnée, choisir des morphèmes en ouvre une de 30 %.
  const fams=famsDe(o),part=o.inventes===undefined||o.inventes===null||o.inventes===''?(fams?.3:0):Math.max(0,Math.min(100,+o.inventes||0))/100;
  // Formants savants : d'office pour les racines médicales et techniques seulement ; choisis, pour toutes.
  const sav=!!fams&&[...fams].some(x=>SAVF.has(x)),inv=i=>inventes(I,i,sav);
  const okf=x=>fams?fams.has(x):!RENFORTS.has(x),okF=F=>{const f=F[0];return f.fs?okf(f.fs[0])&&okf(f.fs[1]):okf(f.fam)},sel=new Set;
  // Un mot inventé tiré au sort vaut sa racine et prend sa place à égalité, sans monter dans le classement : la part
  // demandée reste la part montrée. Tiré d'un mot choisi, il le suit ; déjà écrit, il passe loin.
  const val=f=>(f.ch?Math.max(.7,f.row!==undefined?b[f.row]:0):f.row!==undefined?b[f.row]:.05)+(f.bo||0)+(f.neo?(f.ch||sel.has(f.row)?0:-.15)-(ecrits.has(f.t)?.7:0):0),rang=f=>f.fs?2:f.neo?1:0,parVal=(x,y)=>val(y)-val(x)||rang(y)-rang(x),P={n:[],a:[],y:[],i:[]};
  const top=(cat,k)=>idx[cat].sort((x,y)=>b[y]-b[x]).slice(0,k),tops=[top('nom',240),top('adjectif',140),top('verbe',90)];
  for(const L of tops)for(const i of L)for(const f of I.byRow[i])P[f.c].push(f);
  P.y.push(...I.yb.filter(f=>!/[\s-]/.test(f.t)));
  const neo=[],mis=new Set,pousse=F=>{if(mis.has(F))return;mis.add(F);for(const f of F){P[f.c].push(f);neo.push(f)}};
  // Chaque racine proche du contexte donne, selon la part demandée, un de ses mots inventés ; une fois sur trois ou
  // presque, ce mot donne à son tour une combinaison de combinaisons.
  if(part>0)for(const L of tops)for(const i of L){if(R()>=part)continue;const D=inv(i).filter(okF);if(!D.length)continue;
    const F=D[Math.floor(R()*D.length)];sel.add(i);pousse(F);if(R()<PROFOND){const D2=empile(I,F).filter(okF);if(D2.length)pousse(D2[Math.floor(R()*D2.length)])}}
  // Une racine choisie donne tous ses mots inventés permis ; un mot choisi hors lexique, ses formes et ses dérivés.
  for(const t of ch){const i=T.ix.get(t);if(i!==undefined)for(const F of inv(i))if(okF(F))pousse(F)}
  for(const h of H){pousse(h.formes);for(const F of h.tires)if(okF(F)&&(sav||!SAVF.has(F[0].fam)))pousse(F)}
  for(const c in P)P[c].sort(parVal);
  // Les mots qui riment : ceux du lexique, les inventés retenus, tous ceux des racines tirées au sort, et, quand la
  // rime répond à un mot inventé, les mots de la même famille tirés des racines les plus proches du contexte.
  let rf=null;const rimes=c=>{if(!rf){rf={n:[],a:[],y:[],i:[]};const vus=new Set,met=f=>{if(f.k===cle&&!vus.has(f)){vus.add(f);rf[f.c].push(f)}};
    for(const f of I.rk.get(cle)||[])met(f);neo.forEach(met);
    for(const i of sel)for(const F of inv(i))if(okF(F))F.forEach(met);
    const mf=(I.nw.get(modele)||{}).fam;if(mf&&okf(mf))for(const [L,n] of [[tops[0],60],[tops[1],30],[tops[2],30]])for(const i of L.slice(0,n))for(const F of inv(i))if(F[0].fam===mf)F.forEach(met);
    for(const k in rf)rf[k].sort(parVal)}return rf[c]};
  return {I,v,o,A,tr,sp,iv,cur,W0,n0,cible:sp.n,cle,modele,deja,P,val,R,oral:tr.oral,rimes};
}
// Mesure du vers en cours, prolongé d'un texte.
function essai(S,t){
  const Wd=S.W0.slice(),ts=decoupe(t);let pv=S.W0.length?S.W0[S.W0.length-1].t:undefined;
  for(const x of ts){Wd.push(lire(S.I,x,pv));pv=x}
  const m=mesure(Wd,S.oral);return {n:m.n,cum:m.cum,der:dernier(Wd)};
}
const colle=(a,t)=>{a=String(a||'');if(!a||/\n$/.test(a))return a+t;const b=a.replace(/[ \t]+$/,'');return /['’]$/.test(b)||t[0]===','?b+t:b+' '+t};
// Options d'une case de la grammaire. fin : les têtes viennent des mots qui riment, et toutes les variantes de
// déterminant et de préposition sont essayées ; un : une seule option, tirée parmi les mieux placées.
// N, O groupe nominal · n nom nu après un déterminant · o nom après « de » ou « à » · A adjectif · a adjectif avant
// le nom · B et + adjectif · V, T, W verbe intransitif, transitif, l'un ou l'autre · R préposition + groupe ·
// G de + groupe · C comme + groupe · E et + groupe · Q qui + verbe · Y adverbe · I pour ou sans + infinitif.
function options(S,ty,cx,fin,un){
  const {I,R}=S,out=[],H=c=>fin?S.rimes(c):S.P[c];
  const tete=(L,ok)=>{if(!un)return ok?L.filter(ok):L;for(let q=0;q<8;q++){const f=L[Math.floor(Math.min(L.length,60)*Math.pow(R(),1.8))];if(f&&(!ok||ok(f)))return [f]}return []};
  const dets=()=>fin&&!un?[0,1,2,5]:[dk(R)],nomc=(f,sub)=>{const n={g:f.g,pl:f.pl?1:0};return {noun:n,subj:sub&&!cx.subj&&!cx.vu?n:cx.subj}};
  const lim=(L,n)=>un?L:L.slice(0,n);
  if(ty==='N'||ty==='O'||ty==='C'||ty==='E'){const pre=ty==='C'?'comme ':ty==='E'?'et ':'';
    for(const f of lim(tete(H('n')),fin?70:ty==='N'||ty==='O'?90:14))for(const k of dets())out.push({t:pre+gn(f,k),f,nx:nomc(f,ty==='N')})}
  else if(ty==='n'){const D=cx.d;for(const f of lim(tete(H('n'),f=>okN(f,D)),90))out.push({t:f.t,f,nx:nomc(f,1)})}
  else if(ty==='a'){const D=cx.d;for(const f of lim(tete(H('a'),f=>f.pre&&okA(f,D.g,D.pl)&&(D.cv==='c'?!pro(f).v0:D.cv==='v'?pro(f).v0:true)&&!/^(?:beau|nouveau|vieux|fou|mou)$/.test(f.t)),24))out.push({t:f.t,f,nx:{d:{g:D.g,pl:D.pl,fv:D.fv},s:'det'}})}
  else if(ty==='o'){const k0=cx.pk;
    for(const f of lim(tete(H('n')),fin?70:60)){const v0=pro(f).v0;
      if(k0==='dv'){if(v0&&!f.pl)out.push({t:f.t,f,nx:nomc(f)});else if(!f.pl)out.push({t:detT(1,f.g,0,v0)+f.t,f,nx:nomc(f)})}
      else{if(k0==='de'&&!v0)out.push({t:f.t,f,nx:nomc(f)});for(const k of fin&&!un?[0,2,5]:[R()<.6?0:R()<.5?2:5]){const d=detT(k,f.g,f.pl,v0);if(d!=='le '&&d!=='les ')out.push({t:d+f.t,f,nx:nomc(f)})}}}}
  else if(ty==='A'||ty==='B'){const n=ty==='A'&&cx.s==='etre'?cx.subj||cx.noun:cx.noun,pre=ty==='B'?'et ':'';
    for(const f of lim(tete(H('a'),f=>!f.pre&&okA(f,n?n.g:'m',n?n.pl:0)),fin?70:50))out.push({t:pre+f.t,f,nx:{}})}
  else if(ty==='V'||ty==='T'||ty==='W'||ty==='Q'){const sj=ty==='Q'?cx.noun:cx.subj||cx.noun,pers=ty!=='Q'&&cx.pers!==undefined?cx.pers:sj&&sj.pl?5:2,pre=ty==='Q'?'qui ':'';
    const vs=tete(S.P.i,ty==='V'||ty==='Q'?f=>!f.tr||f.tr===2:ty==='T'?f=>f.tr:null);
    for(const f of lim(vs,fin?90:ty==='Q'?16:60)){const fs=vformes(I,f).filter(x=>x.pers===pers&&!(x.pron&&cx.se)&&(!cx.v||/^[aeéèêiîoôuhy]/.test(x.t)===true)&&(cx.v||cx.pers!==0||!/^[aeéèêiîoôuhy]/.test(x.t)));
      if(fin&&!un){for(const x of fs)if(x.k===S.cle)out.push({t:pre+x.t,f:x,nx:{tr:f.tr,vu:1}})}
      else if(un){const r=R(),tm=r<.6?0:r<.8?1:r<.92?2:3,x=fs.find(x=>x.tm===tm)||fs[0];if(x)out.push({t:pre+x.t,f:x,nx:{tr:f.tr,vu:1}})}
      else for(const x of fs)out.push({t:pre+x.t,f:x,sc:S.val(f)-[0,.06,.08,.1][x.tm],nx:{tr:f.tr,vu:1}})}}
  else if(ty==='R'||ty==='G'){const prs=ty==='G'?['de']:LOC;
    for(const f of lim(tete(H('n')),fin?40:ty==='G'?24:36))for(const pr of fin&&!un?prs:[prs[Math.floor(R()*prs.length)]])for(const k of fin&&!un?[0,1,5]:[dk(R)])out.push({t:gp(pr,k,f),f,nx:nomc(f)})}
  else if(ty==='Y'){for(const f of lim(tete(H('y'),f=>!/[\s-]/.test(f.t)),fin?60:30))out.push({t:f.t,f,nx:{}})}
  else if(ty==='I'){for(const f of lim(tete(H('i')),fin?60:16))out.push({t:(R()<.6?'pour ':'sans ')+f.t,f,nx:{tr:f.tr,vu:1}})}
  for(const x of out)if(x.sc===undefined)x.sc=S.val(x.f);
  return out;
}
const TYPES={debut:'N R',conj:'N R',autre:'N R W',det:'n a',nom:'A W R G Q C E',adj:'W R B C',verbe:'Y R C I',adv:'R C',prep:'O',suj:'W',etre:'A'};
const OUTILS={debut:'le la les un une des il elle on dans sur sous quand comme et ô',conj:'le la les un une des il elle on',autre:'le la les un une et dans sur qui',det:'',nom:'qui et de du des comme dans sur sous sans vers est sont',
  adj:'et qui comme dans sur sous vers',verbe:'le la les un une des et comme dans sur sous vers sans',adv:'et comme dans sur sous vers',prep:'le la les un une des ce cette mon ma',suj:'ne',etre:'très si plus'};
const types=E=>{let t=(E.s==='prep'&&E.pk!=='x'?'o':TYPES[E.s]||'N R').split(' ');if(E.s==='verbe'||E.s==='adv'){if(E.tr)t=['O',...t]}if((E.s==='nom'||E.s==='adj')&&E.vu)t=t.filter(x=>x!=='W');return t};
// Suggestions pour la suite du vers en cours. fin : ce qui termine le vers à la mesure, et à la rime s'il y en a
// une ; suite : ce qui le prolonge sans le dépasser ; outils : mots-outils.
function suggere(o={}){
  const S=etude(o);if(S.fini)return {fini:true,vers:S.iv,total:S.A.fixe,fin:[],suite:[],outils:[]};
  const E_=etat(S),ts=types(E_),k=Object.assign({fin:10,suite:16,outils:10},o.k),C=[];
  for(const ty of ts)for(const x of options(S,ty,E_,false)){x.ty=ty;C.push(x)}
  if(S.cle&&S.cible)for(const ty of ts)for(const x of options(S,ty,E_,true)){x.ty=ty;C.push(x)}
  const fin=[],suite=[],vu=new Set;
  for(const x of C){if(vu.has(x.t))continue;vu.add(x.t);const m=essai(S,x.t);let sc=x.sc;
    if(S.cible){if(m.n>S.cible)continue;
      if(m.n===S.cible){if(S.cle){if(m.der.k!==S.cle)continue;if(S.deja.has(racine(m.der)))sc-=1}else if(S.sp.r)sc+=fournie(S.I,m.der.k)<besoinRime(S)?-.6:Math.min(.15,(S.I.rk.get(m.der.k)||[]).length/200);fin.push({t:x.t,n:m.n,sc,r:x.f.r,ty:x.ty,neo:!!x.f.neo,rg:x.f.fs?2:x.f.neo?1:0});continue}}
    suite.push({t:x.t,n:m.n,sc,r:x.f.r,ty:x.ty,neo:!!x.f.neo,rg:x.f.fs?2:x.f.neo?1:0})}
  // Les meilleures de chaque type de case à tour de rôle, une seule par racine : la liste reste variée.
  const tri=(L,n)=>{L.sort((a,b)=>b.sc-a.sc||b.rg-a.rg);const par=new Map;for(const x of L){let a=par.get(x.ty);if(!a)par.set(x.ty,a=[]);a.push(x)}
    const r=new Set,out=[],files=[...par.values()];for(let tour=0;out.length<n&&files.some(a=>a.length);tour++)for(const a of files){let x;while((x=a.shift())&&r.has(x.r));if(!x)continue;r.add(x.r);out.push({t:x.t,n:x.n,neo:x.neo});if(out.length>=n)break}return out};
  const outils=[];for(const t of (OUTILS[E_.s]||'').split(' ').filter(Boolean)){const m=essai(S,t);if(!S.cible||m.n<S.cible)outils.push({t,n:m.n})}
  return {fini:false,vers:S.iv+1,total:S.tr.fixe,cible:S.cible,n:S.n0,reste:S.cible?S.cible-S.n0:null,lettre:S.sp.r,cle:S.cle,modele:S.modele,strophe:!!(S.tr.P[S.iv+1]&&S.tr.P[S.iv+1].br),etat:E_.s,fin:tri(fin,k.fin),suite:tri(suite,k.suite),outils:outils.slice(0,k.outils)};
}
// Nombre de racines distinctes qui portent une rime, et nombre qu'il en faut pour tenir tous les vers d'une même lettre.
const fournie=(I,k)=>{const C=I.rn||(I.rn=new Map);let n=C.get(k);if(n===undefined){n=new Set((I.rk.get(k)||[]).map(racine)).size;C.set(k,n)}return n};
const besoinRime=S=>4+4*Math.min(4,S.tr.P.filter(p=>p.r===S.sp.r).length);
// ---------- vers entiers ----------
const POIDS={N:3,n:2,O:3,o:2.5,A:2.5,B:3.5,V:2.5,T:2.5,W:2.5,R:4,G:3.5,C:4,E:4,Q:3.5,Y:3,I:3.5,',':0};
const DEB='N V|N A V|N V R|N T O|N T O A|N A T O|N G V|N V C|N Q|N Q R|N A R|N G|N A|N E|R , N V|N V Y|N T O R|N G T O|N V R G|N A V R|N G A|N T O G|R , N T O|N A V C|N G V R';
const GAB={debut:DEB,conj:DEB,autre:DEB,det:'n|n V|n A|n A V|n V R|n T O|n G|n R|n Q|n G V|n A R|n T O A|n V C|n A T O|n G T O|n V R G',
  nom:'V|A|A V|V R|T O|T O A|G|G V|R|Q|Q R|V C|V Y|E|A R|T O R|G A|V R G|T O G|A T O|G T O|A V R',adj:'V|V R|T O|R|V Y|V C|B|T O A|V R G|R G|T O R|T O G',
  verbe:'R|Y|C|Y R|R G|R E|R A|I|Y C',verbet:'O|O A|O R|O G|O Q|O C|O A R|O G A|O R G',adv:'R|C|R G|R A',prep:'O|O A|O G|O Q|O , N V|O G A|O A G',prepo:'o|o A|o G|o Q|o A G',
  suj:'V|V R|T O|V Y|T O A|V C|T O R|V R G|T O G|V R A',etre:'A|A R|A C|A B|A R G'};
// Vers entiers : des gabarits de cases remplies de gauche à droite ; la dernière case est choisie parmi les mots
// qui tombent juste sur la mesure, et sur la rime attendue. Sans mesure imposée, la longueur est tirée au sort.
function vers(o={}){
  const S=etude(o);if(S.fini)return [];
  const E0=etat(S),R=S.R,k=o.k||4,res=new Map,fins=new Map;
  // Un vers qui ouvre une rime la choisit assez fournie pour les vers qui devront lui répondre.
  const besoin=!S.cle&&S.sp.r?besoinRime(S):0;
  const cle=E0.s==='prep'&&E0.pk!=='x'?'prepo':E0.s==='verbe'&&E0.tr?'verbet':E0.s;
  let G=(GAB[cle]||DEB).split('|').map(g=>g.split(' '));if((E0.s==='nom'||E0.s==='adj')&&E0.vu)G=G.filter(g=>!/[VTW]/.test(g[0]));if(!G.length)G=[['R'],['C'],['E']];
  const pds=G.map(g=>g.reduce((a,x)=>a+POIDS[x],0));
  const max=o.essais||400;
  for(let e=0;e<max&&res.size<k*3;e++){
    const cible=S.cible||S.n0+4+Math.floor(R()*5),reste=cible-S.n0;if(reste<1)break;
    let tot=0;const w=pds.map(p=>{const x=Math.exp(-Math.abs(p-reste)/1.2);tot+=x;return x});let r=R()*tot,gi=0;while(gi<w.length-1&&(r-=w[gi])>0)gi++;
    const g=G[gi];let cx={...E0},t='',sc=0,nb=0,ok=true,r0='';const rac=new Set;
    for(let j=0;j<g.length&&ok;j++){const ty=g[j];if(ty===','){t+=',';continue}
      const dern=j===g.length-1,add=x=>{if(!nb)r0=x.f.r;t=t?t+' '+x.t:x.t;cx={...cx,pers:undefined,v:undefined,...x.nx,s:x.nx.s||'x'};sc+=x.sc;nb++;if(rac.has(x.f.r))sc-=.6;rac.add(x.f.r)};
      if(!dern){let x;for(let q=0;q<4&&(!x||rac.has(x.f.r));q++)x=options(S,ty,cx,false,true)[0];if(!x||rac.has(x.f.r)){ok=false;break}add(x);if(essai(S,t).n>=cible)ok=false;continue}
      const L=options(S,ty,cx,!!(S.cle&&S.cible)),bons=[];
      for(const x of L){if(rac.has(x.f.r))continue;const tt=t?t+' '+x.t:x.t,m=essai(S,tt);if(m.n!==cible)continue;if(cible===12&&e<max*.6&&!m.cum.slice(0,-1).includes(6))continue;if(S.cle&&m.der.k!==S.cle)continue;if(S.cle&&S.deja.has(racine(m.der)))continue;if(besoin&&e<max*.8&&fournie(S.I,m.der.k)<besoin)continue;bons.push([x,m])}
      if(!bons.length){ok=false;break}
      const nf=y=>y[0].sc-.5*(fins.get(racine(y[1].der))||0);bons.sort((a,b)=>nf(b)-nf(a));const[x,m]=bons[Math.floor(Math.min(bons.length,12)*Math.pow(R(),1.6))];add(x);
      const ces=cible===12?m.cum.slice(0,-1).includes(6):null,full=colle(S.cur,t),rf=racine(m.der);
      if(!res.has(full)){fins.set(rf,(fins.get(rf)||0)+1);res.set(full,{rf,t,vers:full,n:m.n,cesure:ces,strophe:!!(S.tr.P[S.iv+1]&&S.tr.P[S.iv+1].br),r0,sc:sc/nb+(ces?.25:0)+Math.min(.1,nb*.02)})}}
  }
  // Les mieux notés, en évitant deux vers qui commencent ou finissent par la même racine.
  const tous_=[...res.values()].sort((a,b)=>b.sc-a.sc),pris=[],vus=new Set,vuf=new Set;
  for(const x of tous_)if(pris.length<k&&!vus.has(x.r0)&&!vuf.has(x.rf)){vus.add(x.r0);vuf.add(x.rf);pris.push(x)}
  for(const x of tous_)if(pris.length<k&&!pris.includes(x)&&!vuf.has(x.rf)){vuf.add(x.rf);pris.push(x)}
  for(const x of tous_)if(pris.length<k&&!pris.includes(x))pris.push(x);
  return pris.map(({sc,r0,rf,...x})=>x);
}
// ---------- parasynthétique de poème ----------
// Un parasynthétique composé avec les mots du contexte (thème, mots choisis, texte) : adjectifs et noms courts agglutinés,
// puis verbalisés. Parmi douze tirages, le premier assez court pour le vers. Rend ce qu'il faut pour le placer parmi
// les mots choisis : {t, pre, base}, et sa mesure n.
function compose(o={}){
  let S=etude({...o,inventes:0,morphemes:null});if(S.fini)S=etude({...o,texte:'',inventes:0,morphemes:null});
  const I=S.I,court=f=>f.row!==undefined&&!f.neo&&!f.pl&&!/[\s'-]/.test(f.t)&&pro(f).n<=2&&pro(f).n>0,N_=S.P.n.filter(court).slice(0,36),ad=[];
  for(const f of S.P.a){if(ad.length>=16)break;if(!court(f)||f.g==='f')continue;const fe=I.byRow[f.row].find(x=>x.c==='a'&&!x.pl&&(x.g==='f'||x.g==='e'));if(fe)ad.push({m:f,f:fe})}
  const X=LX[I.v];let L={NM:N_.filter(f=>f.g==='m'),NF:N_.filter(f=>f.g==='f'),ADJ:ad};
  if(L.NM.length<3||L.NF.length<3||ad.length<3)L={NM:X.NM,NF:X.NF,ADJ:[...X.ADJP,...X.ADJN]};
  const na=Math.max(1,Math.min(3,o.adj|0||1)),lim=S.cible?Math.max(5,S.cible-3):8;let best=null;
  for(let i=0;i<12;i++){const r=M.parasynthetique(L,new Set,rng(((o.seed|0)+1)*131+i),{adj:na}),n=prosodie(r.inf,r.mot.p).n;if(!M.simple(r.verbe))continue;
    const c={t:r.inf,p:N(r.mot.p),pre:{t:r.pre.t,p:N(r.pre.p)},base:r.verbe,n,parts:{adjs:r.base.adjs.map(e=>e.t),head:r.base.head.t,tail:r.base.tail.t}};
    if(n<=lim)return c;if(!best||n<best.n)best=c}
  return best;
}
return {FORMES:FORMES.map(f=>({id:f.id,nom:f.nom,metre:f.metre||0,fixe:!!f.syl,oral:!!f.oral})),METRES,MORPHEMES:MORPHEMES.map(m=>({...m})),analyse,suggere,vers,colle,parasynthetique:compose,nature,dire:(t,v)=>ligne(pidx(v),t).map(f=>f.p).join(' ')};
})();
// Parasynthétique reproductible par germe : adjectifs et noms choisis pour les sons visés, agglutinés puis conjugués.
// termes : les termes de la formule ajustés un à un (voir M.parasynthetique) ; le tirage du germe remplit les autres.
// Rend null si le dernier mot ne se laisse pas conjuguer.
// termes.champ : code d'un champ de sens (sem.champs). Le germe tire alors ses mots dans ce champ, complété au besoin
// par les mots qui en sont le plus proches, pour qu'il reste de quoi choisir par les sons.
const TIRAGES={};
function tirageDe(v,c){
  const ci=CHAMPS.findIndex(f=>f.c===c);if(ci<0)return null;
  const k=v+c;if(TIRAGES[k])return TIRAGES[k];
  const L=LX[v],un=t=>!/[\s'-]/.test(t),dans=t=>{const r=SEMR.get(t);return !!r&&(r.h===ci||r.s.has(ci))},prox=e=>e.sv?dense(e.sv)[ci]:0;
  const garni=(a,t,min)=>{const o=a.filter(e=>un(t(e))&&dans(t(e)));if(o.length>=min)return o;const s=new Set(o);return [...o,...a.filter(e=>un(t(e))&&!s.has(e)).map(e=>[prox(e),e]).sort((x,y)=>y[0]-x[0]).slice(0,min-o.length).map(x=>x[1])]};
  return TIRAGES[k]={NM:garni(L.NM,e=>e.t,12),NF:garni(L.NF,e=>e.t,12),ADJ:garni([...L.ADJP,...L.ADJN],a=>a.m.t,16)};
}
function parasynthetique({groups=[],seed=1,v='fr',adj=3,termes}={}){
  const vv=v==='qc'?'qc':'fr',L=LX[vv],T=new Set(groups.flat().map(N)),tirage=termes&&termes.champ?tirageDe(vv,termes.champ):null;
  const r=M.parasynthetique({NM:L.NM,NF:L.NF,ADJ:[...L.ADJP,...L.ADJN]},T,rng(seed),{adj,termes,tirage,ph:p=>toks(p)});
  return r&&{...r,termes:{...r.termes,champ:tirage?termes.champ:''},seed,mot:qcf(r.mot,v),conj:qcConj(r.conj,v),phrases:r.phrases.map(f=>qcf(f,v))};
}
const conjugue=(inf,o={})=>qcConj(M.conjugue(inf,o),o.v);

// Permaliens : les domaines viennent du moteur en place, donc des catalogues actifs. cat vaut '0' pour les catalogues
// livrés, sinon l'empreinte du jeu actif : le lien ne transporte pas les catalogues, il dit seulement s'ils ont changé.
const permalien=(()=>{
  const F=M.FORMULE,u=a=>[...new Set(a)],pc=()=>u([...PIECES.racines,...PIECES.suffixes].map(x=>x.cat));
  const DOM={
    sons:v=>[...INV[v].c,...INV[v].v].map(x=>x[0]),jeux:v=>PRESETS[v].map(p=>p.k),
    themes:v=>['','-',...sem.themes(v)],pthemes:v=>['',...sem.themes(v)],champs:()=>['',...sem.champs.map(f=>f.c)],
    pbases:()=>['mots',...Object.keys(F.tournures).filter(d=>F.tournures[d].length)],
    prefixes:()=>['auto',...F.prefixes],liens:()=>['auto',...F.liens],pronoms:()=>['auto',...F.pronoms],verbes:()=>['auto',...F.verbes],questions:()=>['auto',...F.questions],temps:()=>['auto',...F.temps],
    formes:()=>poeme.FORMES.map(f=>f.id),metres:()=>poeme.METRES.map(x=>x[0]),morphemes:()=>poeme.MORPHEMES.map(m=>m.id),
    scat:()=>['',...pc()],sren:()=>['?','',...PIECES.renforts.map(r=>r.id)],srac:()=>['',...PIECES.racines.map(r=>r.id)],ssuf:()=>['',...PIECES.suffixes.map(x=>x.id)],
  };
  const sig=PLE.empreinte(JSON.stringify(CATS.map(copie)));if(SIGL===null)SIGL=PLE.empreinte(JSON.stringify(LIVRES.map(copie)));
  return plCodec(MANIFESTE,RETIRES,(nom,v)=>DOM[nom](v==='qc'?'qc':'fr'),VERSION,sig===SIGL?'0':sig);
})();
return {VERSION,N,toks,segs,INV,PRESETS,count,gen,art:{trait:p=>{const f=trait(p);return f?{...f}:null},ecart,confusion,trajet,decrit,paronyme:(a,b)=>paro(a.map(N),b.map(N)),syllabes,proches,mesure,TENUES,tenue:(ph,g)=>niveau(new Map(g.map(N).map((p,i)=>[p,i])),ph.map(N)),exige:(g,v)=>plancher(v==='qc'?'qc':'fr',g.map(N))},LEXN,nDerives,compte,derives,sem,poeme,ALLV,DET,PREPS,mapVar,QC,ipa,mot,parasynthetique,FORMULE:M.FORMULE,conjugue,M,savant,decompose,permalien,
  PIECES:{renforts:PIECES.renforts.map(x=>({...x})),prefixes:PIECES.prefixes.map(x=>({...x})),racines:PIECES.racines.map(x=>({...x})),suffixes:PIECES.suffixes.map(x=>({...x}))},
  CATALOGUES:D.cats.map(c=>({...c,champs:[...c.champs]})),rapport:D.rapport.map(r=>({...r}))};
}
// Le moteur livré, et de quoi en bâtir un autre sur d'autres catalogues (onglet Catalogues de la page) :
// catalogues() rend une copie des catalogues livrés, creer(liste) un moteur complet sur la liste donnée (son rapport dit
// ce qui a été écarté ; une liste trop pauvre lève une erreur), valider(liste) le même contrôle sans garder le moteur.
const copie=c=>{const o={};for(const k of ['id','nom','note','variante','champs','verbe',...SECTIONS])o[k]=String(c&&c[k]!=null?c[k]:'');return o};
const pose=e=>Object.assign(e,{SECTIONS:[...SECTIONS],catalogues:()=>LIVRES.map(copie),creer:l=>pose(fabrique((Array.isArray(l)?l:[]).map(copie))),
  valider:l=>{try{const r=fabrique((Array.isArray(l)?l:[]).map(copie)).rapport;return {ok:!r.some(x=>x.grave),rapport:r}}catch(x){return {ok:false,rapport:[],erreur:String(x&&x.message||x)}}}});
return pose(fabrique(LIVRES));
});
