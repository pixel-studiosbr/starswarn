const CONFIG={"apiKey": "AIzaSyD-5atgmkdA0Z1-Ii4dQXo4XQxi8LJnXVI", "authDomain": "pixel-id-bd00c.firebaseapp.com", "projectId": "pixel-id-bd00c", "storageBucket": "pixel-id-bd00c.firebasestorage.app", "messagingSenderId": "327861589774", "appId": "1:327861589774:web:1d043266accfffe6f2295f", "measurementId": "G-GHG0QGEFT8"};
const GAME='star-swarm',payload=window.STAR_RELEASE_PAYLOAD,entry=JSON.parse(payload),required=entry.required,pixel=entry.pixelId;
const root='https://www.gstatic.com/firebasejs/13.5.0/';
const idbKey=uid=>'star-swarm.pixel.pending.'+uid;
let app,A,F,auth,db,user=null,known=new Set(),pending=new Set(),ready=false,busy=false,historyPending=false,registered=false,epoch=0,boot=null,dirty=false,lastScan=0,notice='';
const $=id=>document.getElementById(id);
const dlg=document.createElement('dialog');dlg.id='starPixelDialog';document.body.append(dlg);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function save(uid,values){try{localStorage.setItem(idbKey(uid),JSON.stringify([...values]))}catch{}}
function load(uid){try{return new Set(JSON.parse(localStorage.getItem(idbKey(uid))||'[]').filter(x=>required.includes(x)))}catch{return new Set()}}
function status(t){notice=t;const el=$('starPixelStatus');if(el)el.textContent=t;}
function toast(name){const el=document.createElement('div');el.className='star-medal-toast';el.textContent='◆ Pixel Medal · '+name;document.body.append(el);setTimeout(()=>el.remove(),3500)}
function render(mode='account'){
 const medals=entry.medals.map(m=>'<li class="'+(known.has(m.id)||pending.has(m.id)?'earned':'')+'"><b>'+esc(({bronze:'Bronze',silver:'Prata',gold:'Ouro',pixel:'Pixel'})[m.rank])+' · '+esc(m.name)+'</b><span>'+esc(m.description)+(pending.has(m.id)&&!known.has(m.id)?' · pendente':'')+'</span></li>').join('');
 dlg.innerHTML='<div class="pid-head"><b>PIXEL '+(mode==='medals'?'MEDALS':'ID')+'</b><button type="button" class="pid-close">×</button></div><p id="starPixelStatus">'+esc(notice||(!ready?'Conectando ao Pixel ID…':user?'Conta conectada.':'Entre para registrar suas conquistas.'))+'</p>'+(mode==='medals'?'<p>'+known.size+' / '+entry.medals.length+' sincronizadas</p><ul>'+medals+'</ul>':user?'<p>'+esc(user.email||user.displayName||'Jogador')+'</p><button class="pid-action" id="pidSync">Verificar / sincronizar</button><button class="pid-action" id="pidLogout">Sair</button>':'<input id="pidEmail" type="email" placeholder="E-mail" autocomplete="email"><input id="pidPassword" type="password" placeholder="Senha" autocomplete="current-password"><button class="pid-action" id="pidLogin">Entrar</button><button class="pid-action" id="pidGoogle">Entrar com Google</button>')+'<a class="pid-site" href="https://pixel-studiosbr.github.io/pixel-studios/" target="_blank" rel="noopener">Criar conta / gerenciar perfil no site Pixel Studios</a>';
 dlg.dataset.mode=mode;dlg.querySelector('.pid-close').onclick=()=>dlg.close();
 const bind=(id,fn)=>{if($(id))$(id).onclick=fn};bind('pidLogin',()=>act(()=>A.signInWithEmailAndPassword(auth,$('pidEmail').value.trim(),$('pidPassword').value)));bind('pidGoogle',()=>act(()=>A.signInWithPopup(auth,new A.GoogleAuthProvider())));bind('pidLogout',()=>act(()=>A.signOut(auth)));bind('pidSync',()=>act(async()=>{await A.reload(user);await user.getIdToken(true);await sync();}));
}
function refreshDialog(){if(dlg.open)render(dlg.dataset.mode)}
async function act(fn){if(!ready){try{await init()}catch(e){status('Pixel ID indisponível: '+(e.code||e.message));}return}try{await fn()}catch(e){status('Não foi possível: '+(e.code||e.message));}}
function open(mode){render(mode);if(!dlg.open)dlg.showModal();init().catch(e=>status('Pixel ID indisponível. O jogo continua offline.'));}
$('pixelAccount').onclick=()=>open('account');$('pixelMedals').onclick=()=>open('medals');
function init(){return boot??=(async()=>{[app,A,F]=await Promise.all(['app','auth','firestore'].map(m=>import(root+'firebase-'+m+'.js')));const client=app.initializeApp(CONFIG);auth=A.getAuth(client);db=F.getFirestore(client);ready=true;A.onAuthStateChanged(auth,u=>{epoch++;user=u;registered=false;known=new Set();pending=u?load(u.uid):new Set();historyPending=false;status(u?(u.emailVerified?'Conta conectada.':'Confirme seu e-mail no Pixel ID.'):'Entre para registrar suas conquistas.');refreshDialog();if(u?.emailVerified)sync();});})().catch(e=>{boot=null;ready=false;throw e});}
async function sync(){if(!ready||!user?.emailVerified||busy)return;busy=true;const u=user,uid=u.uid,version=epoch,queue=new Set(pending);try{
 const profile=await F.getDocFromServer(F.doc(db,'players',uid));if(!profile.exists()){status('Crie seu perfil no site Pixel Studios antes de sincronizar.');return;}
 const ref=F.doc(db,'pixelReleases',GAME);if(!registered){const snap=await F.getDocFromServer(ref);if(!snap.exists()||snap.data().payload!==payload)await F.setDoc(ref,{payload});if(version!==epoch)return;registered=true;}
 if(version!==epoch)return;const progress=F.doc(db,'players',uid,'achievementsV2',GAME);
 const result=queue.size?await F.runTransaction(db,async tx=>{const snap=await tx.get(progress);const flags=snap.data()||{},add={};for(const key of queue)if(required.includes(key)&&flags[key]!==true)add[key]=true;if(required.every(k=>flags[k]===true||add[k]===true)&&flags[pixel]!==true)add[pixel]=true;if(Object.keys(add).length)tx.set(progress,add,{merge:true});return {...flags,...add};}):(await F.getDocFromServer(progress)).data()||{};
 if(version!==epoch)return;known=new Set(entry.medals.filter(m=>result[m.id]===true).map(m=>m.id));for(const k of queue)if(known.has(k))pending.delete(k);save(uid,pending);
 if(historyPending){await F.setDoc(F.doc(db,'players',uid,'history',GAME),{lastPlayed:F.serverTimestamp()});if(version===epoch)historyPending=false;}
 status('Pixel ID conectado · '+known.size+' / 40 sincronizadas.');refreshDialog();
 }catch(e){if(version===epoch)status('Sincronização pendente: '+(e.code||e.message)+'. Verifique as regras e a conexão.');}finally{busy=false;}}
function earn(key){if(!user?.emailVerified||known.has(key)||pending.has(key))return;pending.add(key);save(user.uid,pending);const m=entry.medals.find(m=>m.id===key);if(m)toast(m.name);dirty=true;}
window.starMedals={observe(g,event,started){if(!user?.emailVerified)return;if(!event&&!started){const n=performance.now();if(n-lastScan<100)return;lastScan=n;}if(started)earn("star_swarm_01");
if(g.kills>=1)earn("star_swarm_02");
if(g.kills>=25)earn("star_swarm_03");
if(g.kills>=100)earn("star_swarm_04");
if(g.kills>=250)earn("star_swarm_05");
if(g.kills>=500)earn("star_swarm_06");
if(g.score>=10000)earn("star_swarm_07");
if(g.score>=50000)earn("star_swarm_08");
if(g.score>=100000)earn("star_swarm_09");
if(g.score>=250000)earn("star_swarm_10");
if(g.score>=500000)earn("star_swarm_11");
if(g.wave>=3)earn("star_swarm_12");
if(g.wave>=10)earn("star_swarm_13");
if(g.wave>=25)earn("star_swarm_14");
if(g.wave>=50)earn("star_swarm_15");
if(g.wave>=75)earn("star_swarm_16");
if(g.combo>=10)earn("star_swarm_17");
if(g.combo>=20)earn("star_swarm_18");
if(event?.kind==='pulse')earn("star_swarm_19");
if(event?.kind==='powerup'&&event.type==='shield')earn("star_swarm_20");
if(g.pilots.some(p=>p.lv>=3))earn("star_swarm_21");
if(g.pilots.some(p=>p.lv>=5))earn("star_swarm_22");
if(g.pilots.some(p=>p.fleet.length>=6))earn("star_swarm_23");
if(started&&g.pilots.length===2)earn("star_swarm_24");
if(event?.kind==='bosskill'&&event.index===0)earn("star_swarm_25");
if(event?.kind==='bosskill'&&event.index===1)earn("star_swarm_26");
if(event?.kind==='bosskill'&&event.index===2)earn("star_swarm_27");
if(event?.kind==='bosskill'&&event.index===3)earn("star_swarm_28");
if(event?.kind==='bosskill'&&event.index===4)earn("star_swarm_29");
if(event?.kind==='bosskill'&&event.index===5)earn("star_swarm_30");
if(event?.kind==='bosskill'&&event.index===6)earn("star_swarm_31");
if(event?.kind==='bosskill'&&event.index===7)earn("star_swarm_32");
if(event?.kind==='bosskill'&&event.index===8)earn("star_swarm_33");
if(event?.kind==='bosskill'&&event.index===9)earn("star_swarm_34");
if(event?.kind==='bosskill'&&event.index===10)earn("star_swarm_35");
if(event?.kind==='bosskill'&&event.index===11)earn("star_swarm_36");
if(event?.kind==='bosskill'&&event.index===12)earn("star_swarm_37");
if(event?.kind==='bosskill'&&event.index===13)earn("star_swarm_38");
if(event?.kind==='bosskill'&&event.index===14)earn("star_swarm_39");},played(){if(user?.emailVerified){historyPending=true;dirty=true;}}};
setInterval(()=>{if(user?.emailVerified&&!busy&&(dirty||pending.size||historyPending)){dirty=false;sync();}},4000);window.addEventListener('online',sync);init().catch(()=>{});
