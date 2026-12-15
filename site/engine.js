// Moteur des virelangues : lexique API, règles de variante et génération.
// Ce fichier est la seule copie du moteur : la page le charge par <script src>, les tests par require.
// Aucune dépendance. Version semver des livraisons : voir AGENTS.md.
(function(root,factory){const VL=factory();if(typeof module==='object'&&module.exports)module.exports=VL;if(root)root.VL=VL})(typeof window!=='undefined'?window:null,()=>{
const VERSION='1.1.0';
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

const NM=list(`chat=ʃa,chien=ʃjɛ̃,chiot=ʃjo,chou=ʃu,chapeau=ʃapo,château=ʃato,chasseur=ʃasœʁ,chausson=ʃosɔ̃,chameau=ʃamo,champ=ʃɑ̃,chant=ʃɑ̃,cheval=ʃəval,chef=ʃɛf,chêne=ʃɛn,chocolat=ʃɔkɔla,chiffon=ʃifɔ̃,chouchou=ʃuʃu,sac=sak,sel=sɛl,sou=su,soleil=sɔlɛj,singe=sɛ̃ʒ,saucisson=sosisɔ̃,serpent=sɛʁpɑ̃,sifflet=siflɛ,souci=susi,sachet=saʃɛ,sapin=sapɛ̃,sabot=sabo,cerf=sɛʁ,citron=sitʁɔ̃,cygne=siɲ,seau=so,saut=so,sirop=siʁo,sorcier=sɔʁsje,savon=savɔ̃,salon=salɔ̃,soldat=sɔlda,sultan=syltɑ̃,sanglier=sɑ̃glije,serveur=sɛʁvœʁ,saule=sol,sol=sɔl,seuil=sœj,sushi=suʃi,sucre=sykʁ,sucrier=sykʁije,poisson=pwasɔ̃,pinson=pɛ̃sɔ̃,garçon=gaʁsɔ̃,glaçon=glasɔ̃,cuisinier=kɥizinje,zèbre=zɛbʁ,zéro=zeʁo,zigzag=zigzag,oiseau=wazo,lézard=lezaʁ,raisin=ʁɛzɛ̃,cousin=kuzɛ̃,voisin=vwazɛ̃,blouson=bluzɔ̃,gazon=gazɔ̃,buisson=bɥisɔ̃,gilet=ʒilɛ,jardin=ʒaʁdɛ̃,juge=ʒyʒ,jongleur=ʒɔ̃glœʁ,jambon=ʒɑ̃bɔ̃,journal=ʒuʁnal,geai=ʒɛ,genou=ʒənu,gendarme=ʒɑ̃daʁm,pigeon=piʒɔ̃,bijou=biʒu,fromage=fʁɔmaʒ,nuage=nɥaʒ,village=vilaʒ,plumage=plymaʒ,jus=ʒy,jeu=ʒø,ange=ɑ̃ʒ,tambour=tɑ̃buʁ,tapis=tapi,taureau=tɔʁo,tonton=tɔ̃tɔ̃,toit=twa,thé=te,tigre=tigʁ,tonnerre=tɔnɛʁ,trottoir=tʁɔtwaʁ,tatou=tatu,tracteur=tʁaktœʁ,trésor=tʁezɔʁ,tricot=tʁiko,train=tʁɛ̃,thon=tɔ̃,tonneau=tɔno,talon=talɔ̃,tutu=tyty,dindon=dɛ̃dɔ̃,dé=de,doigt=dwa,docteur=dɔktœʁ,dauphin=dofɛ̃,dragon=dʁagɔ̃,dos=do,papa=papa,pape=pap,pain=pɛ̃,panier=panje,papillon=papijɔ̃,pirate=piʁat,poivron=pwavʁɔ̃,pompier=pɔ̃pje,plombier=plɔ̃bje,poulet=pulɛ,poireau=pwaʁo,peuplier=pøplije,pneu=pnø,paon=pɑ̃,pot=po,port=pɔʁ,puits=pɥi,pou=pu,bateau=bato,bébé=bebe,boulanger=bulɑ̃ʒe,bonbon=bɔ̃bɔ̃,bouton=butɔ̃,buffet=byfɛ,bureau=byʁo,baron=baʁɔ̃,balai=balɛ,blaireau=blɛʁo,brochet=bʁɔʃɛ,broc=bʁo,bol=bɔl,bord=bɔʁ,bœuf=bœf,bus=bys,bruit=bʁɥi,caillou=kaju,canard=kanaʁ,coq=kɔk,crapaud=kʁapo,couteau=kuto,cadeau=kado,cou=ku,clou=klu,coucou=kuku,cœur=kœʁ,cuir=kɥiʁ,crabe=kʁab,cratère=kʁatɛʁ,crocodile=kʁɔkɔdil,gâteau=gato,gorille=gɔʁij,goûter=gute,grain=gʁɛ̃,gant=gɑ̃,grenier=gʁənje,grillon=gʁijɔ̃,gravier=gʁavje,fermier=fɛʁmje,facteur=faktœʁ,feu=fø,fil=fil,flocon=flɔkɔ̃,fauteuil=fotœj,fusil=fyzi,feutre=føtʁ,fruit=fʁɥi,veau=vo,vélo=velo,vent=vɑ̃,ver=vɛʁ,verre=vɛʁ,violon=vjɔlɔ̃,vautour=votuʁ,vœu=vø,loup=lu,lapin=lapɛ̃,lion=ljɔ̃,lit=li,renard=ʁənaʁ,rat=ʁa,roi=ʁwa,rocher=ʁɔʃe,ruisseau=ʁɥiso,moulin=mulɛ̃,mouton=mutɔ̃,melon=məlɔ̃,mur=myʁ,mot=mo,navet=navɛ,nain=nɛ̃,nœud=nø,écureuil=ekyʁœj,écrou=ekʁu,éléphant=elefɑ̃,épouvantail=epuvɑ̃taj,ours=uʁs,oursin=uʁsɛ̃,âne=an,élan=elɑ̃,oncle=ɔ̃kl,ogre=ɔgʁ,artichaut=aʁtiʃo,escargot=ɛskaʁgo,océan=ɔseɑ̃,os=ɔs,œuf=œf,aspirateur=aspiʁatœʁ,huissier=ɥisje,parfum=paʁfœ̃,lundi=lœ̃di,emprunt=ɑ̃pʁœ̃,embrun=ɑ̃bʁœ̃,agneau=aɲo,champignon=ʃɑ̃piɲɔ̃,peigne=pɛɲ,rossignol=ʁɔsiɲɔl`),NF=list(`chaussette=ʃosɛt,chaussure=ʃosyʁ,chanson=ʃɑ̃sɔ̃,chèvre=ʃɛvʁ,chaise=ʃɛz,chouette=ʃwɛt,cheminée=ʃəmine,chemise=ʃəmiz,chenille=ʃənij,chaîne=ʃɛn,chance=ʃɑ̃s,chose=ʃoz,souris=suʁi,saucisse=sosis,sauce=sos,serviette=sɛʁvjɛt,sirène=siʁɛn,cerise=səʁiz,cigale=sigal,soupe=sup,sœur=sœʁ,sorcière=sɔʁsjɛʁ,sardine=saʁdin,salade=salad,seiche=sɛʃ,sacoche=sakɔʃ,souche=suʃ,sauterelle=sotʁɛl,sucette=sysɛt,statue=staty,suie=sɥi,tasse=tas,tisane=tizan,tortue=tɔʁty,tarte=taʁt,tante=tɑ̃t,tomate=tɔmat,trompette=tʁɔ̃pɛt,toupie=tupi,trousse=tʁus,tresse=tʁɛs,truite=tʁɥit,tuile=tɥil,dinde=dɛ̃d,dent=dɑ̃,danse=dɑ̃s,douche=duʃ,dame=dam,dentelle=dɑ̃tɛl,dune=dyn,pomme=pɔm,poule=pul,plume=plym,pipe=pip,patate=patat,pie=pi,poupée=pupe,prune=pʁyn,puce=pys,plage=plaʒ,page=paʒ,pluie=plɥi,pelouse=pəluz,peur=pœʁ,bouche=buʃ,bouteille=butɛj,barbe=baʁb,baleine=balɛn,banane=banan,biche=biʃ,brosse=bʁɔs,bûche=byʃ,bougie=buʒi,bise=biz,brise=bʁiz,blouse=bluz,cage=kaʒ,cabane=kaban,carotte=kaʁɔt,cuillère=kɥijɛʁ,cuisine=kɥizin,cuisse=kɥis,crêpe=kʁɛp,corde=kɔʁd,queue=kø,gare=gaʁ,guêpe=gɛp,grenouille=gʁənuj,gazelle=gazɛl,gazette=gazɛt,girafe=ʒiʁaf,jupe=ʒyp,joue=ʒu,jument=ʒymɑ̃,gelée=ʒəle,jalousie=ʒaluzi,neige=nɛʒ,loge=lɔʒ,tige=tiʒ,zizanie=zizani,fusée=fyze,fourchette=fuʁʃɛt,fourmi=fuʁmi,fraise=fʁɛz,flûte=flyt,fée=fe,fête=fɛt,feuille=fœj,fleur=flœʁ,flamme=flam,ficelle=fisɛl,phrase=fʁaz,valise=valiz,vache=vaʃ,voiture=vwatyʁ,vipère=vipɛʁ,valse=vals,vapeur=vapœʁ,ventouse=vɑ̃tuz,louve=luv,lune=lyn,laine=lɛn,limace=limas,rose=ʁoz,roue=ʁu,reine=ʁɛn,ruche=ʁyʃ,rivière=ʁivjɛʁ,ruse=ʁyz,mouche=muʃ,mousse=mus,moustache=mustaʃ,marmite=maʁmit,musique=myzik,muse=myz,niche=niʃ,nuit=nɥi,noix=nwa,nouille=nuj,huître=ɥitʁ,autruche=otʁyʃ,araignée=aʁeɲe,abeille=abɛj,étoile=etwal,orange=ɔʁɑ̃ʒ,île=il,usine=yzin,écharpe=eʃaʁp,assiette=asjɛt,ombre=ɔ̃bʁ,ondée=ɔ̃de,oie=wa,montagne=mɔ̃taɲ,vigne=viɲ,ligne=liɲ,baignoire=bɛɲwaʁ,châtaigne=ʃatɛɲ`),ADJ=adj(`sec=sɛk/sèche=sɛʃ,frais=fʁɛ/fraîche=fʁɛʃ,blanc=blɑ̃/blanche=blɑ̃ʃ,sot=so/sotte=sɔt,chaud=ʃo/chaude=ʃod,chic=ʃik/chic,chauve=ʃov,chétif=ʃetif/chétive=ʃetiv,chiffonné=ʃifɔne/chiffonnée,séché=seʃe/séchée,fâché=faʃe/fâchée,enchanté=ɑ̃ʃɑ̃te/enchantée,ensorcelé=ɑ̃sɔʁsəle/ensorcelée,sérieux=seʁjø/sérieuse=seʁjøz,soucieux=susjø/soucieuse=susjøz,sage=saʒ,sourd=suʁ/sourde=suʁd,doux=du/douce=dus,roux=ʁu/rousse=ʁus,gris=gʁi/grise=gʁiz,gras=gʁa/grasse=gʁas,suisse=sɥis,sucré=sykʁe/sucrée,salé=sale/salée,jaune=ʒon,jaloux=ʒalu/jalouse=ʒaluz,joyeux=ʒwajø/joyeuse=ʒwajøz,gentil=ʒɑ̃ti/gentille=ʒɑ̃tij,joufflu=ʒufly/joufflue,juteux=ʒytø/juteuse=ʒytøz,rouge=ʁuʒ,rose=ʁoz,vert=vɛʁ/verte=vɛʁt,vif=vif/vive=viv,fou=fu/folle=fɔl,fier=fjɛʁ/fière,fin=fɛ̃/fine=fin,faux=fo/fausse=fos,fougueux=fugø/fougueuse=fugøz,tendre=tɑ̃dʁ,tordu=tɔʁdy/tordue,têtu=tety/têtue,tatillon=tatijɔ̃/tatillonne=tatijɔn,touffu=tufy/touffue,dodu=dody/dodue,doré=dɔʁe/dorée,droit=dʁwa/droite=dʁwat,dur=dyʁ/dure,pâle=pal,plat=pla/plate=plat,pressé=pʁese/pressée,poli=pɔli/polie,propre=pʁɔpʁ,pointu=pwɛ̃ty/pointue,pimpant=pɛ̃pɑ̃/pimpante=pɛ̃pɑ̃t,pataud=pato/pataude=patod,pur=pyʁ/pure,bavard=bavaʁ/bavarde=bavaʁd,blond=blɔ̃/blonde=blɔ̃d,brun=bʁœ̃/brune=bʁyn,bossu=bɔsy/bossue,barbu=baʁby/barbue,boudeur=budœʁ/boudeuse=budøz,bougon=bugɔ̃/bougonne=bugɔn,creux=kʁø/creuse=kʁøz,cru=kʁy/crue,cuit=kɥi/cuite=kɥit,court=kuʁ/courte=kuʁt,curieux=kyʁjø/curieuse=kyʁjøz,craintif=kʁɛ̃tif/craintive=kʁɛ̃tiv,crépu=kʁepy/crépue,gai=ge/gaie,gourmand=guʁmɑ̃/gourmande=guʁmɑ̃d,glacé=glase/glacée,grognon=gʁɔɲɔ̃/grognonne=gʁɔɲɔn,lent=lɑ̃/lente=lɑ̃t,lisse=lis,lourd=luʁ/lourde=luʁd,mou=mu/molle=mɔl,muet=mɥɛ/muette=mɥɛt,mûr=myʁ/mûre,nu=ny/nue,ronchon=ʁɔ̃ʃɔ̃/ronchonne=ʁɔ̃ʃɔn,rusé=ʁyze/rusée,rieur=ʁijœʁ/rieuse=ʁijøz,rond=ʁɔ̃/ronde=ʁɔ̃d,zélé=zele/zélée,zébré=zebʁe/zébrée,usé=yze/usée,velu=vəly/velue,vorace=vɔʁas,verni=vɛʁni/vernie,violet=vjɔlɛ/violette=vjɔlɛt,visqueux=viskø/visqueuse=viskøz,mignon=miɲɔ̃/mignonne=miɲɔn,humble=œ̃bl,défunt=defœ̃/défunte=defœ̃t,+gros=gʁo/grosse=gʁos,+grand=gʁɑ̃/grande=gʁɑ̃d,+petit=pəti/petite=pətit,+bon=bɔ̃/bonne=bɔn,+joli=ʒɔli/jolie`),VT=list(`cherche=ʃɛʁʃ,sèche=sɛʃ,suce=sys,suçote=sysɔt,sucre=sykʁ,saisit=sezi,chasse=ʃas,chausse=ʃos,chatouille=ʃatuj,chipe=ʃip,change=ʃɑ̃ʒ,chante=ʃɑ̃t,choisit=ʃwazi,casse=kas,coupe=kup,croque=kʁɔk,cache=kaʃ,cuisine=kɥizin,cueille=kœj,cuit=kɥi,gratte=gʁat,goûte=gut,grignote=gʁiɲɔt,garde=gaʁd,gobe=gɔb,gâche=gaʃ,gâte=gat,jette=ʒɛt,juge=ʒyʒ,gifle=ʒifl,tire=tiʁ,tond=tɔ̃,tâte=tat,touche=tuʃ,tresse=tʁɛs,tord=tɔʁ,trempe=tʁɑ̃p,taquine=takin,tapote=tapɔt,dévore=devɔʁ,dessine=desin,décoiffe=dekwaf,déchire=deʃiʁ,dépose=depoz,dorlote=dɔʁlɔt,pousse=pus,porte=pɔʁt,prend=pʁɑ̃,pique=pik,pince=pɛ̃s,pèse=pɛz,pêche=pɛʃ,pétrit=petʁi,plie=pli,bouscule=buskyl,brosse=bʁɔs,brode=bʁɔd,boit=bwa,bat=ba,fouette=fwɛt,froisse=fʁwas,ficelle=fisɛl,frotte=fʁɔt,frise=fʁiz,vole=vɔl,voit=vwa,vend=vɑ̃,visse=vis,vise=viz,lave=lav,lèche=lɛʃ,lance=lɑ̃s,range=ʁɑ̃ʒ,ronge=ʁɔ̃ʒ,rase=ʁaz,mange=mɑ̃ʒ,mord=mɔʁ,siffle=sifl,suit=sɥi,séduit=sedɥi,secoue=səku,salue=saly,soulève=sulɛv,souffle=sufl,saupoudre=sopudʁ,essuie=esɥi,astique=astik,attache=ataʃ,écrase=ekʁaz,épluche=eplyʃ,embrasse=ɑ̃bʁas,zieute=zjøt,peigne=pɛɲ,soigne=swaɲ,gagne=gaɲ,signe=siɲ`),VI=list(`chuchote=ʃyʃɔt,zézaie=zezɛ,siffle=sifl,sursaute=syʁsot,soupire=supiʁ,sanglote=sɑ̃glɔt,sautille=sotij,chancelle=ʃɑ̃sɛl,chavire=ʃaviʁ,chute=ʃyt,tousse=tus,tremble=tʁɑ̃bl,trotte=tʁɔt,tourne=tuʁn,trépigne=tʁepiɲ,tressaille=tʁesaj,danse=dɑ̃s,dort=dɔʁ,digère=diʒɛʁ,pleure=plœʁ,part=paʁ,pouffe=puf,bougonne=bugɔn,bâille=baj,bégaie=begɛ,boude=bud,grogne=gʁɔɲ,glisse=glis,galope=galɔp,gigote=ʒigɔt,jase=ʒaz,jubile=ʒybil,jongle=ʒɔ̃gl,file=fil,flâne=flan,frissonne=fʁisɔn,ronfle=ʁɔ̃fl,rougit=ʁuʒi,râle=ʁal,radote=ʁadɔt,ricane=ʁikan,rit=ʁi,roucoule=ʁukul,louche=luʃ,miaule=mjol,mijote=miʒɔt,nage=naʒ,crie=kʁi`),ADV=list(`souvent=suvɑ̃,sans cesse=sɑ̃ sɛs,sans souci=sɑ̃ susi,sagement=saʒmɑ̃,sèchement=sɛʃmɑ̃,sitôt=sito,aussitôt=osito,sur-le-champ=syʁ lə ʃɑ̃,sous peu=su pø,çà et là=sa e la,chaque soir=ʃak swaʁ,chaque jour=ʃak ʒuʁ,doucement=dusmɑ̃,tout doucement=tu dusmɑ̃,tout de suite=tu d sɥit,toujours=tuʒuʁ,très tôt=tʁɛ to,trop tard=tʁo taʁ,tranquillement=tʁɑ̃kilmɑ̃,tant bien que mal=tɑ̃ bjɛ̃ kə mal,à tâtons=a tatɔ̃|a tɑtɔ̃,de bon cœur=də bɔ̃ kœʁ,partout=paʁtu,par-ci par-là=paʁ si paʁ la,pas à pas=pa z‿a pa|pɑ z‿a pɑ,jour et nuit=ʒuʁ e nɥi,joyeusement=ʒwajøzmɑ̃,gentiment=ʒɑ̃timɑ̃,gaiement=gemɑ̃,fièrement=fjɛʁmɑ̃,follement=fɔlmɑ̃,vivement=vivmɑ̃,vite=vit,lentement=lɑ̃tmɑ̃,bruyamment=bʁɥijamɑ̃,sournoisement=suʁnwazmɑ̃,beaucoup=boku`);
const NMQ=list(`char=ʃaʁ,chum=t͡ʃɔm,dépanneur=depanœʁ,bleuet=bløɛ,maringouin=maʁɛ̃gwɛ̃,ouaouaron=wawaʁɔ̃,siffleux=siflø,suisse=sɥis,carcajou=kaʁkaʒu,chevreuil=ʃəvʁœj,orignal=ɔʁiɲal,caribou=kaʁibu,castor=kastɔʁ,pic-bois=pikbwa,cabanon=kabanɔ̃,chalet=ʃalɛ,banc de neige=bɑ̃ d nɛʒ,poêle=pwal,chandail=ʃɑ̃daj,bas=bɑ,soulier=sulje,cégep=seʒɛp,guichet=giʃɛ,cellulaire=selylɛʁ,courriel=kuʁjɛl,magasinage=magazinaʒ,pâté chinois=pate ʃinwa|pɑte ʃinwa,sirop d'érable=siʁo deʁabl,beigne=bɛɲ,bonhomme=bɔnɔm,gugusse=gygys,bazou=bazu,toutou=tutu,suçon=sysɔ̃,chiard=ʃjaʁ,dégât=dega,placotage=plakɔtaʒ,niaiseux=njɛzø,flo=flo,pitou=pitu,minou=minu,boss=bɔs,piton=pitɔ̃,cossin=kɔsɛ̃,traîneau=tʁɛno,toboggan=tɔbɔgɑ̃,dépotoir=depɔtwaʁ,tuyau=tɥijo,écureux=ekyʁø`);
const NFQ=list(`tuque=tyk,poutine=putin,tourtière=tuʁtjɛʁ,cabane à sucre=kaban a sykʁ,tire=tiʁ,bécosse=bekɔs,patente=patɑ̃t,bébelle=bebɛl,guenille=gənij,débarbouillette=debaʁbujɛt,gougoune=gugun,sloche=slɔʃ,gadoue=gadu,poudrerie=pudʁəʁi,épinette=epinɛt,outarde=utaʁd,mouffette=mufɛt,chicane=ʃikan,jasette=ʒazɛt,piasse=pjas,cenne=sɛn,blonde=blɔ̃d,job=d͡ʒɔb,tabagie=tabaʒi,binerie=binʁi,motoneige=mɔtɔnɛʒ,cantine=kɑ̃tin,crème glacée=kʁɛm glase,mitaine=mitɛn,bine=bin,chaudière=ʃodjɛʁ,catalogne=katalɔɲ,galerie=galʁi`);
const ADJQ=adj(`quétaine=ketɛn,niaiseux=njɛzø/niaiseuse=njɛzøz,écœurant=ekœʁɑ̃/écœurante=ekœʁɑ̃t,plate=plat,tannant=tanɑ̃/tannante=tanɑ̃t,smatte=smat,chicaneux=ʃikanø/chicaneuse=ʃikanøz,épais=epɛ/épaisse=epɛs,croche=kʁɔʃ,mêlé=mele/mêlée,pogné=pɔɲe/pognée,chaudasse=ʃodas,gossant=gɔsɑ̃/gossante=gɔsɑ̃t,tiguidou=tigidu,flyé=flaje/flyée,tata=tata,débiscaillé=debiskaje/débiscaillée,magané=magane/maganée,frette=fʁɛt,bébête=bebɛt,téteux=tetø/téteuse=tetøz`);
const VTQ=list(`magasine=magazin,niaise=njɛz,achale=aʃal,taponne=tapɔn,gosse=gɔs,checke=t͡ʃɛk,pogne=pɔɲ,garroche=gaʁɔʃ,zigonne=zigɔn,chicane=ʃikan,flatte=flat,patente=patɑ̃t,pitche=pit͡ʃ,catche=kat͡ʃ,maganne=magan,taponne=tapɔn,bizoune=bizun`);
const VIQ=list(`placote=plakɔt,chiale=ʃjal,capote=kapɔt,pellette=pɛlɛt,niaise=njɛz,zigonne=zigɔn,brette=bʁɛt,sacre=sakʁ,dégèle=deʒɛl,jase=ʒaz,patine=patin,glisse=glis`);
const ADVQ=list(`pantoute=pɑ̃tut,astheure=astœʁ,icitte=isit,en masse=ɑ̃ mas,à matin=a matɛ̃,drette là=dʁɛt la,tantôt=tɑ̃to,de même=də mɛm,en titi=ɑ̃ titi,pas pire=pa piʁ|pɑ piʁ,en tabarnouche=ɑ̃ tabaʁnuʃ,à soir=a swaʁ,tout le temps=tu l tɑ̃,en simonaque=ɑ̃ simɔnak,ben raide=bɛ̃ ʁɛd`);
const uniq=a=>{const s=new Set;return a.filter(e=>{const k=e.t;if(s.has(k))return false;s.add(k);return true})};
const LX={fr:{NM,NF,ADJP:ADJ.filter(a=>a.pre),ADJN:ADJ.filter(a=>!a.pre),VT,VI,ADV},
 qc:{NM:uniq([...NM,...NMQ]),NF:uniq([...NF,...NFQ]),ADJP:ADJ.filter(a=>a.pre),ADJN:[...ADJ.filter(a=>!a.pre&&!ADJQ.some(b=>b.m.t===a.m.t)),...ADJQ],VT:uniq([...VT,...VTQ]),VI:uniq([...VI,...VIQ]),ADV:uniq([...ADV,...ADVQ])}};
const PREPS=`sur=syʁ,sous=su~z,dans=dɑ̃~z,avec=avɛk,sans=sɑ̃~z,vers=vɛʁ,pour=puʁ,chez=ʃe~z,contre=kɔ̃tʁ,derrière=dɛʁjɛʁ,devant=dəvɑ̃,près de=pʁɛ də~de,loin de=lwɛ̃ də~de,autour de=otuʁ də~de,à côté de=a kote də~de`.split(',').map(x=>{const[a,b]=x.split('~');const e=list(a)[0];if(b==='de')e.de=1;else if(b)e.lz=b;return e});
const DE=Object.assign(E('de','də'),{de:1});
const CJ={et:E('et','e'),mais:E('mais','mɛ'),puis:E('puis','pɥi'),si:E('si','si'),alors:E('alors','alɔʁ'),car:E('car','kaʁ')};
const LINK=['et','mais','puis','alors','car'];
const dt=(t,p,vt,vp,lz)=>({...E(t,p),vt,vp:vp&&N(vp),lz});
const DET={m:[dt('le','lə',"l'",'l'),dt('un','œ̃','un','œ̃n','n'),dt('ce','sə','cet','sɛt'),dt('mon','mɔ̃','mon','mɔ̃n','n'),dt('son','sɔ̃','son','sɔ̃n','n'),dt('ton','tɔ̃','ton','tɔ̃n','n'),dt('chaque','ʃak')],
 f:[dt('la','la',"l'",'l'),dt('une','yn'),dt('cette','sɛt'),dt('ma','ma','mon','mɔ̃n','n'),dt('sa','sa','son','sɔ̃n','n'),dt('ta','ta','ton','tɔ̃n','n'),dt('chaque','ʃak')]};

const PR={fr:[['s ʃ','sifflante, chuintante'],['z ʒ','zézaiement, jeu'],['s z','sourde, sonore'],['ʃ ʒ','les deux chuintantes'],['t d','dentales'],['p b','bilabiales'],['k g','vélaires'],['f v','labiodentales'],['ʁ l','r et l'],['ʁ','r seul'],['p t k','occlusives sourdes'],['y u','u et ou'],['i y','i et u'],['e ɛ','é et è'],['o ɔ','o fermé, o ouvert'],['ø œ','eu fermé, eu ouvert'],['ɑ̃ ɔ̃','an et on'],['ɛ̃ ɑ̃','in et an'],['ɥ w','ui et oi']]};
const nasq=k=>toks(k).map(s=>NAS[s]||s);
PR.qc=[['t t͡s','t et ts'],['d d͡z','d et dz'],['t͡s d͡z','tsi et dzu'],['s t͡s','s et ts'],['z d͡z','z et dz'],['i ɪ','i tendu, i relâché'],['y ʏ','u tendu, u relâché'],['u ʊ','ou tendu, ou relâché'],['a ɑ','patte et pâle'],['ʃ t͡ʃ','ch et tch'],['ɛ aɛ̯','mettre et fête'],['ɔ ɑɔ̯','botte et bord'],['œ aœ̯','neuf et cœur'],['ɔ oʊ̯','botte et rose'],['ɪ iː','vite et cuir'],['a aː','patte et plage'],...PR.fr.map(([k,d])=>[nasq(k).join(' '),d])];
const PRESETS={};for(const v in PR)PRESETS[v]=PR[v].map(([t,d])=>({t:toks(t),d,k:toks(t).join(' ')}));
const ALLV={};for(const v of ['fr','qc']){const L=LX[v];ALLV[v]=[...L.NM,...L.NF,...[...L.ADJN,...L.ADJP].flatMap(a=>a.m.t===a.f.t?[a.m]:[a.m,a.f]),...L.VT,...L.VI.filter(e=>!L.VT.some(w=>w.t===e.t)),...L.ADV]}
const count=(p,v)=>ALLV[v].filter(e=>(v==='qc'?e.phq:e.ph).includes(p)).length;
// Retour vers la France : une voyelle longue ou une diphtongue redevient sa voyelle de base.
const BASE=Object.fromEntries([['aɛ̯','ɛ'],['ɑʊ̯','ɑ'],['ɑɔ̯','ɔ'],['oʊ̯','o'],['øʏ̯','ø'],['aœ̯','œ'],['ẽɪ̯̃','ẽ'],['õʊ̯̃','õ'],['œ̃ʏ̯̃','œ̃']].map(([a,b])=>[N(a),N(b)]));
const mapVar=(p,to)=>{if(to==='qc')return NAS[p]||p;p=BASE[p]||p.replace(/ː$/,'');const r=Object.entries(NAS).find(([a,b])=>b===p);return r?r[0]:p};

function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const tk=(x,e,sT=' ',sP=' ')=>{const p=x.q?(e.pq||QC(e.p,e.t)):e.p,ph=toks(p);return {t:e.t,p,ph,v0:e.v0!==undefined?e.v0:ELI.has(toks(e.p)[0]),sT,sP}};
const P=(x,e)=>x.q?e.phq:e.ph;
function lw(x,ph,key){let c=0;const m=new Set;for(const p of ph)if(x.T.has(p)){c++;m.add(p)}let b=1;if(m.size>1)for(const g of x.G)if(g.length>1&&g.filter(p=>m.has(p)).length>1)b*=1.6;let v=x.k*Math.log(1+c)+Math.log(Math.min(b,6));const u=key?x.used.get(key)||0:0;if(u)v-=u*(key[0]==='#'?.7:3+x.k*1.5);return v}
function pick(x,arr,ph,key){const ls=arr.map(e=>lw(x,ph(e),key&&key(e)));const mx=Math.max(...ls);let tot=0;const ws=ls.map(v=>{const e=Math.exp(v-mx);tot+=e;return e});let r=x.R()*tot;for(let i=0;i<arr.length;i++){r-=ws[i];if(r<=0)return arr[i]}return arr[arr.length-1]}
const use=(x,k)=>x.used.set(k,(x.used.get(k)||0)+1);
function dform(x,d,next){if(next.v0&&d.vt){const el=d.vt.endsWith("'");return tk(x,E(d.vt,d.vp),el?'':' ',el?'':(d.lz?'‿':' '))}return tk(x,d)}
const COMMA=()=>({t:',',p:'',ph:[],punct:1}),PIPE=()=>({t:',',p:'|',ph:[],punct:1});
function NP(x,dep=0){
  const o=x.o,L=x.L,g=x.R()<.5?'m':'f';
  const n=pick(x,g==='m'?L.NM:L.NF,e=>P(x,e),e=>e.t);use(x,n.t);
  let pre=null;
  if(!n.v0&&x.R()<Math.min(.5,.08+.1*o)){pre=pick(x,L.ADJP,a=>P(x,a[g]),a=>a[g].t);use(x,pre[g].t)}
  const pa=.15+.2*o,na=Math.floor(pa)+(x.R()<pa%1?1:0),posts=[];
  for(let i=0;i<na;i++){const a=pick(x,L.ADJN,a=>P(x,a[g]),a=>a[g].t);use(x,a[g].t);posts.push(a[g])}
  const first=pre?pre[g]:n;
  const d=pick(x,DET[g],dd=>dform(x,dd,first).ph,dd=>'#'+dd.t);use(x,'#'+d.t);
  const out=[dform(x,d,first)];
  if(pre)out.push(tk(x,pre[g]));
  out.push(tk(x,n));
  posts.forEach((a,i)=>{if(i>0)out.push(i===posts.length-1?tk(x,CJ.et):COMMA());out.push(tk(x,a))});
  if(o>0&&x.R()<o/(o+2+dep))out.push(...joinPrep(x,DE,NP(x,dep+1)));
  return out;
}
function joinPrep(x,pr,np){
  const f=np[0];let t=tk(x,pr);
  if(pr.de){
    if(f.t==='le'){t=tk(x,E(pr.t.replace(/de$/,'du'),pr.p.replace(/də$/,'dy')));np=np.slice(1)}
    else if(f.v0){t=tk(x,E(pr.t.replace(/de$/,"d'"),pr.p.replace(/ə$/,'')),'','')}
  }else if(pr.lz&&f.v0){t=tk(x,E(pr.t,pr.p+pr.lz),' ','‿')}
  return [t,...np];
}
const one=(x,L)=>{const e=pick(x,L,e=>P(x,e),e=>e.t);use(x,e.t);return tk(x,e)};
const PP=x=>joinPrep(x,pick(x,PREPS,e=>P(x,e),e=>'p'+e.t),NP(x));
function clause(x){
  const o=x.o,t=NP(x),tr=x.R()<.6;
  t.push(one(x,tr?x.L.VT:x.L.VI));if(tr)t.push(...NP(x));
  const npp=Math.floor(o/2)+(x.R()<(o%2?.55:.3)?1:0);for(let i=0;i<npp;i++)t.push(...PP(x));
  if(x.R()<Math.min(.85,.25+.15*o))t.push(one(x,x.L.ADV));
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
function gen({groups=[],props=1,orn=1,den=3,seed=1,v='fr'}){
  props=Math.max(1,Math.floor(props)||1);orn=Math.max(0,Math.floor(orn)||0);den=Math.max(1,+den||1);
  const R=rng(seed),G=groups.map(g=>g.map(N)).filter(g=>g.length),T=new Set(G.flat()),q=v==='qc';
  const est=props*(4+3*orn)*(1+orn/3),C=Math.max(4,Math.min(80,Math.round(1500/est)));
  let best=null;
  for(let i=0;i<C;i++){
    const x={R,T,G,q,L:LX[q?'qc':'fr'],k:T.size?.6*den**1.3:0,used:new Map,o:orn};
    let t=sentence(x,props);if(q)t=fixQC(t);
    const sc=score(t,G,T);
    if(!best||sc.s>best.sc.s)best={t,sc};
  }
  const t=best.t;t[0]={...t[0],t:t[0].t.charAt(0).toUpperCase()+t[0].t.slice(1)};
  return {tokens:t,score:best.sc,...flat(t)};
}
function flat(t){let text='',ipa='';t.forEach((k,i)=>{const pv=t[i-1];if(k.punct){text+=k.t;if(k.p)ipa+=' '+k.p;return}if(pv){text+=pv.punct?' ':pv.sT;ipa+=pv.punct?' ':pv.sP}text+=k.t;ipa+=k.p});return {text:text+'.',ipa}}
const LEXN={fr:ALLV.fr.length,qc:ALLV.qc.length};
return {VERSION,N,toks,segs,INV,PRESETS,count,gen,LEXN,ALLV,DET,PREPS,mapVar,QC};
});
