/* SIKOMO - demo front-end. Data disimpan di localStorage (satu perangkat/browser).
   Untuk multi-perangkat nyata ganti DB dengan backend (Firebase/Supabase/Apps Script) + WebRTC signaling. */
const $=s=>document.querySelector(s);
const DB={get:(k,d)=>{try{return JSON.parse(localStorage.getItem('sikomo_'+k))??d}catch(e){return d}},
 set:(k,v)=>{try{localStorage.setItem('sikomo_'+k,JSON.stringify(v));return true}catch(e){alert('Penyimpanan penuh / file terlalu besar.');return false}}};
const UNITS=['IGD','Rawat Inap','Rawat Jalan','Farmasi','Laboratorium','Radiologi','Administrasi','Gizi','Keperawatan','IT / SIMRS','Manajemen'];
async function hash(p){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('sikomo|'+p));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){let h=5381;for(const c of 'sikomo|'+p)h=(h*33)^c.charCodeAt(0);return 'x'+(h>>>0).toString(16)}}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ini=n=>n.split(' ').map(w=>w[0]).slice(0,2).join('').toUpperCase();
let me=DB.get('session',null),peer=null;
$('#ru').innerHTML=UNITS.map(u=>`<option>${u}</option>`).join('');
/* --- background: parallax + cyber network --- */
const P=$('#plx');['✚','✚','⚕','✚','♥','✚','⚕','✚'].forEach((s,i)=>{const e=document.createElement('i');e.textContent=s;
 e.style.cssText=`left:${(i*13+7)%95}%;top:${(i*29+10)%85}%;font-size:${24+i*7}px;animation-delay:${i*-1.2}s`;e.dataset.d=(i%4+1)*10;P.append(e)});
const move=(x,y)=>P.querySelectorAll('i').forEach(e=>e.style.transform=`translate(${x*e.dataset.d}px,${y*e.dataset.d+scrollY*-.05*e.dataset.d/10}px)`);
addEventListener('mousemove',e=>move(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5));
const cv=$('#net'),cx=cv.getContext('2d');let pts=[];
function rs(){cv.width=innerWidth;cv.height=innerHeight;pts=Array.from({length:Math.min(70,innerWidth/18|0)},()=>({x:Math.random()*cv.width,y:Math.random()*cv.height,vx:Math.random()-.5,vy:Math.random()-.5}))}
addEventListener('resize',rs);rs();
(function tick(){cx.clearRect(0,0,cv.width,cv.height);pts.forEach((p,i)=>{p.x=(p.x+p.vx+cv.width)%cv.width;p.y=(p.y+p.vy+cv.height)%cv.height;
 cx.fillStyle='rgba(30,144,214,.6)';cx.beginPath();cx.arc(p.x,p.y,2,0,7);cx.fill();
 for(let j=i+1;j<pts.length;j++){const q=pts[j],d=Math.hypot(p.x-q.x,p.y-q.y);if(d<120){cx.strokeStyle=`rgba(30,144,214,${.25*(1-d/120)})`;cx.beginPath();cx.moveTo(p.x,p.y);cx.lineTo(q.x,q.y);cx.stroke()}}});requestAnimationFrame(tick)})();
/* --- auth --- */
const note=(t,c)=>$('#am').innerHTML=`<div class="msg ${c}">${t}</div>`;
$('#tL').onclick=()=>{$('#fL').classList.remove('hidden');$('#fR').classList.add('hidden');$('#tL').className='on';$('#tR').className='';$('#am').innerHTML=''};
$('#tR').onclick=()=>{$('#fR').classList.remove('hidden');$('#fL').classList.add('hidden');$('#tR').className='on';$('#tL').className='';$('#am').innerHTML=''};
$('#bR').onclick=async()=>{const n=$('#rn').value.trim(),p=$('#rp').value;if(!n)return note('Nama wajib diisi.','err');
 if(p.length<6)return note('Password minimal 6 karakter.','err');if(p!==$('#rp2').value)return note('Konfirmasi password tidak sama.','err');
 const us=DB.get('users',[]);if(us.some(u=>u.name.toLowerCase()==n.toLowerCase()))return note('Nama sudah terdaftar.','err');
 us.push({id:Date.now(),name:n,unit:$('#ru').value,pw:await hash(p),status:'pending',at:Date.now()});DB.set('users',us);$('#rn').value=$('#rp').value=$('#rp2').value='';
 note('Pendaftaran terkirim. Mohon tunggu persetujuan admin.','ok')};
$('#bL').onclick=async()=>{const n=$('#ln').value.trim().toLowerCase(),u=DB.get('users',[]).find(u=>u.name.toLowerCase()==n);
 if(!u||u.pw!==await hash($('#lp').value))return note('Username atau password salah.','err');
 if(u.status=='pending')return note('Akun masih menunggu persetujuan admin.','info');
 if(u.status!='approved')return note('Pendaftaran ditolak / akun dinonaktifkan.','err');
 const{pw,...s}=u;me=s;DB.set('session',s);start()};
$('#lp').onkeydown=e=>{if(e.key=='Enter')$('#bL').click()};
$('#out').onclick=()=>{DB.set('session',null);location.reload()};
/* --- app --- */
function start(){$('#auth').classList.add('hidden');$('#app').classList.remove('hidden');
 $('#mav').textContent=ini(me.name);$('#mnm').textContent=me.name;$('#mun').textContent=me.unit;list();ann()}
function ann(){const a=DB.get('ann','');$('#ann').classList.toggle('hidden',!a);$('#ann').textContent='📢 '+a}
const msgs=()=>DB.get('msgs',[]);
const conv=()=>msgs().filter(m=>(m.from==me.id&&m.to==peer.id)||(m.from==peer.id&&m.to==me.id));
function list(){const q=$('#q').value.toLowerCase(),all=msgs();
 $('#list').innerHTML=DB.get('users',[]).filter(u=>u.status=='approved'&&u.id!=me.id&&(u.name+u.unit).toLowerCase().includes(q)).map(u=>{
  const l=all.filter(m=>(m.from==u.id&&m.to==me.id)||(m.from==me.id&&m.to==u.id)).pop();
  return `<div class="ct ${peer&&peer.id==u.id?'on':''}" data-id="${u.id}"><div class="av on">${ini(u.name)}</div><div><div class="n">${esc(u.name)}</div><small>${esc(u.unit)}${l?' · '+esc(l.type=='text'?l.text.slice(0,20):'['+l.type+']'):''}</small></div></div>`}).join('')||'<p class="empty" style="padding:20px">Belum ada pegawai lain</p>'}
$('#q').oninput=list;
$('#list').onclick=e=>{const c=e.target.closest('.ct');if(!c)return;peer=DB.get('users',[]).find(u=>u.id==c.dataset.id);
 $('#noch').classList.add('hidden');$('#cv').classList.remove('hidden');$('#app').classList.add('chatting');
 $('#pav').textContent=ini(peer.name);$('#pnm').textContent=peer.name;$('#pun').textContent=peer.unit;list();render()};
$('#back').onclick=()=>$('#app').classList.remove('chatting');
const tm=t=>new Date(t).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
function body(m){if(m.type=='image')return `<img src="${m.data}">`;if(m.type=='video')return `<video src="${m.data}" controls></video>`;
 if(m.type=='file')return `📎 <a href="${m.data}" download="${esc(m.name)}">${esc(m.name)}</a>`;return esc(m.text)}
function render(){if(!peer)return;const c=conv(),box=$('#msgs');
 box.innerHTML=c.map(m=>`<div class="b ${m.from==me.id?'me':''}">${body(m)}<time>${tm(m.at)}</time></div>`).join('')||'<p class="empty">Mulai percakapan 👋</p>';box.scrollTop=box.scrollHeight}
function send(o){const a=msgs();a.push({id:Date.now(),from:me.id,to:peer.id,at:Date.now(),...o});if(DB.set('msgs',a)){render();list()}}
$('#snd').onclick=()=>{const t=$('#mt').value.trim();if(t){send({type:'text',text:t});$('#mt').value=''}};
$('#mt').onkeydown=e=>{if(e.key=='Enter')$('#snd').click()};
$('#fi').onchange=e=>{const f=e.target.files[0];if(!f)return;if(f.size>2e6){alert('Maksimal 2 MB (versi demo).');return}
 const r=new FileReader();r.onload=()=>send({type:f.type.startsWith('image')?'image':f.type.startsWith('video')?'video':'file',data:r.result,name:f.name});r.readAsDataURL(f);e.target.value=''};
addEventListener('storage',()=>{if(!me)return;list();render();ann()});
/* --- telepon & video call (demo: kamera/mikrofon lokal, pairing nyata butuh WebRTC + signaling server) --- */
let stream,tmr,sec,vid;
async function call(video){vid=video;$('#call').classList.remove('hidden');$('#cav').textContent=ini(peer.name);$('#cnm').textContent=peer.name;$('#cst').textContent='Memanggil…';
 $('#lv').classList.toggle('hidden',!video);$('#cc').classList.toggle('hidden',!video);
 try{stream=await navigator.mediaDevices.getUserMedia({audio:true,video});if(video)$('#lv').srcObject=stream}catch(e){$('#cst').textContent='Kamera/mikrofon tidak dapat diakses'}
 setTimeout(()=>{if($('#call').classList.contains('hidden'))return;sec=0;tmr=setInterval(()=>{sec++;$('#cst').textContent='Terhubung · '+String(sec/60|0).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')},1000)},2000)}
function endCall(){clearInterval(tmr);stream&&stream.getTracks().forEach(t=>t.stop());$('#call').classList.add('hidden');
 if(sec)send({type:'text',text:(vid?'🎥 Video call ':'📞 Panggilan suara ')+'('+sec+' dtk)'});sec=0}
$('#vc').onclick=()=>call(false);$('#vd').onclick=()=>call(true);$('#ce').onclick=endCall;
$('#cm').onclick=()=>stream&&stream.getAudioTracks().forEach(t=>t.enabled=!t.enabled);
$('#cc').onclick=()=>stream&&stream.getVideoTracks().forEach(t=>t.enabled=!t.enabled);
if(me){const u=DB.get('users',[]).find(x=>x.id==me.id);if(u&&u.status=='approved'){me=u;start()}else DB.set('session',null)}
