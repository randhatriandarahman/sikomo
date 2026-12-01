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
const msgs=()=>DB.get('msgs',[]),bcs=()=>DB.get('bc',[]),groups=()=>DB.get('groups',[]).filter(g=>g.members.includes(me.id));
const conv=()=>peer.g?msgs().filter(m=>m.g&&m.to==peer.id):msgs().filter(m=>!m.g&&((m.from==me.id&&m.to==peer.id)||(m.from==peer.id&&m.to==me.id)));
const prev=l=>!l?'':l.del?' · 🚫 dihapus':' · '+esc(l.type=='text'?l.text.slice(0,20):'['+l.type+']');
function list(){const q=$('#q').value.toLowerCase(),all=msgs(),lb=bcs().pop();
 const B=`<div class="ct bc ${peer&&peer.bc?'on':''}" data-t="b"><div class="av">📢</div><div><div class="n">Siaran (Broadcast)</div><small>${lb?esc(lb.name)+': '+esc(lb.text.slice(0,20)):'Pengumuman untuk semua'}</small></div></div>`;
 const G=groups().filter(g=>g.name.toLowerCase().includes(q)).map(g=>`<div class="ct gr ${peer&&peer.id==g.id?'on':''}" data-t="g" data-id="${g.id}"><div class="av">👥</div><div><div class="n">${esc(g.name)}</div><small>${g.members.length} anggota${prev(all.filter(m=>m.g&&m.to==g.id).pop())}</small></div></div>`).join('');
 const U=DB.get('users',[]).filter(u=>u.status=='approved'&&u.id!=me.id&&(u.name+u.unit).toLowerCase().includes(q)).map(u=>{
  const l=all.filter(m=>!m.g&&((m.from==u.id&&m.to==me.id)||(m.from==me.id&&m.to==u.id))).pop();
  return `<div class="ct ${peer&&peer.id==u.id?'on':''}" data-t="u" data-id="${u.id}"><div class="av on">${ini(u.name)}</div><div><div class="n">${esc(u.name)}</div><small>${esc(u.unit)}${prev(l)}</small></div></div>`}).join('');
 $('#list').innerHTML=B+G+U}
$('#q').oninput=list;
function closeChat(){peer=null;$('#cv').classList.add('hidden');$('#noch').classList.remove('hidden');$('#app').classList.remove('chatting');list()}
$('#list').onclick=e=>{const c=e.target.closest('.ct');if(!c)return;const t=c.dataset.t,id=c.dataset.id;
 peer=t=='b'?{id:'b',bc:1,name:'Siaran (Broadcast)',unit:'Pesan untuk seluruh pegawai'}:t=='g'?groups().find(g=>g.id==id):DB.get('users',[]).find(u=>u.id==id);
 const sp=!!(peer.bc||peer.g);$('#noch').classList.add('hidden');$('#cv').classList.remove('hidden');$('#app').classList.add('chatting');
 $('#pav').textContent=peer.bc?'📢':peer.g?'👥':ini(peer.name);$('#pnm').textContent=peer.name;$('#pun').textContent=peer.g?peer.members.length+' anggota':peer.unit;
 $('#vc').classList.toggle('hidden',sp);$('#vd').classList.toggle('hidden',sp);$('#dg').classList.toggle('hidden',!(peer.g&&peer.owner==me.id));
 $('#att').classList.toggle('hidden',!!peer.bc);$('#mt').placeholder=peer.bc?'Tulis siaran untuk semua pegawai...':'Tulis pesan...';list();render()};
$('#back').onclick=()=>$('#app').classList.remove('chatting');
const tm=t=>new Date(t).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
const fmt=n=>n>1e6?(n/1e6).toFixed(1)+' MB':Math.ceil(n/1e3)+' KB';
function body(m){if(m.del)return '<i>🚫 Pesan ini dihapus</i>';const cap=m.type!='text'&&m.text?`<div style="margin-top:4px">${esc(m.text)}</div>`:'';
 if(m.type=='image')return `<img src="${m.data}">${cap}`;if(m.type=='video')return `<video src="${m.data}" controls></video>${cap}`;
 if(m.type=='file')return `📎 <a href="${m.data}" download="${esc(m.name)}">${esc(m.name)}</a> <small class="sz">${m.size?fmt(m.size):''}</small>${cap}`;return esc(m.text)}
function render(){if(!peer)return;const box=$('#msgs'),us=DB.get('users',[]);let h;
 if(peer.bc)h=bcs().map(m=>`<div class="b ${m.from==me.id?'me':''} ${m.admin?'adm':''}"><small><b>${m.admin?'🛡 ':''}${esc(m.name)}</b> · ${esc(m.unit)}</small>${esc(m.text)}<time>${tm(m.at)}</time>${m.from==me.id?`<span class="del" data-k="bc" data-id="${m.id}">🗑</span>`:''}</div>`);
 else h=conv().map(m=>{const s=peer.g&&m.from!=me.id?`<small><b>${esc((us.find(u=>u.id==m.from)||{name:'?'}).name)}</b></small>`:'';
  return `<div class="b ${m.from==me.id?'me':''}">${s}${body(m)}<time>${tm(m.at)}</time>${m.from==me.id&&!m.del?`<span class="del" data-id="${m.id}">🗑</span>`:''}</div>`});
 box.innerHTML=h.join('')||'<p class="empty">Belum ada pesan 👋</p>';box.scrollTop=box.scrollHeight}
$('#msgs').onclick=e=>{const d=e.target.closest('.del');if(!d||!confirm('Hapus pesan ini?'))return;
 if(d.dataset.k=='bc')DB.set('bc',bcs().filter(m=>!(m.id==d.dataset.id&&m.from==me.id)));
 else DB.set('msgs',msgs().map(m=>m.id==d.dataset.id&&m.from==me.id?{id:m.id,from:m.from,to:m.to,g:m.g,at:m.at,type:'text',text:'',del:1}:m));
 render();list()};
function send(o){if(peer.bc){if(o.type!='text')return;const a=bcs();a.push({id:Date.now(),from:me.id,name:me.name,unit:me.unit,text:o.text,at:Date.now()});if(DB.set('bc',a)){render();list()}return}
 const a=msgs();a.push({id:Date.now(),from:me.id,to:peer.id,g:peer.g?1:0,at:Date.now(),...o});if(DB.set('msgs',a)){render();list()}}
$('#snd').onclick=()=>{const t=$('#mt').value.trim();if(t){send({type:'text',text:t});$('#mt').value=''}};
$('#mt').onkeydown=e=>{if(e.key=='Enter')$('#snd').click()};
/* kirim foto / video / file */
let pend=null;
$('#bp').onclick=()=>$('#fp').click();$('#bv').onclick=()=>$('#fv').click();$('#bf').onclick=()=>$('#ff').click();
['fp','fv','ff'].forEach(id=>$('#'+id).onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)prep(f)});
function prep(f){if(f.type.startsWith('image/'))return compress(f).then(d=>show({type:'image',data:d,name:f.name,size:Math.round(d.length*.75)}));
 if(f.size>3e6)return alert('Maksimal 3 MB untuk video/file (versi demo). File lebih besar butuh backend.');
 const r=new FileReader();r.onload=()=>show({type:f.type.startsWith('video/')?'video':'file',data:r.result,name:f.name,size:f.size});r.readAsDataURL(f)}
function compress(f){return new Promise(res=>{const i=new Image,u=URL.createObjectURL(f),raw=()=>{const r=new FileReader();r.onload=()=>res(r.result);r.readAsDataURL(f)};
 i.onload=()=>{const s=Math.min(1,1280/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.75))};
 i.onerror=()=>{URL.revokeObjectURL(u);raw()};i.src=u})}
function show(o){pend=o;$('#pvb').innerHTML=(o.type=='image'?`<img src="${o.data}">`:o.type=='video'?`<video src="${o.data}" controls></video>`:'<div style="font-size:2.5rem;text-align:center">📎</div>')+`<p style="margin-top:8px;text-align:center"><b>${esc(o.name)}</b><br><small>${fmt(o.size)}</small></p>`;$('#pvc').value='';$('#pv').classList.remove('hidden')}
$('#pvx').onclick=()=>{pend=null;$('#pv').classList.add('hidden')};
$('#pvk').onclick=()=>{if(!pend)return;const{type,data,name,size}=pend;send({type,data,name,size,text:$('#pvc').value.trim()});pend=null;$('#pv').classList.add('hidden')};
/* grup */
$('#ng').onclick=()=>{$('#gname').value='';$('#gmem').innerHTML=DB.get('users',[]).filter(u=>u.status=='approved'&&u.id!=me.id).map(u=>`<label class="ck"><input type="checkbox" value="${u.id}">${esc(u.name)} <small>&nbsp;${esc(u.unit)}</small></label>`).join('')||'<p style="padding:8px">Belum ada pegawai lain.</p>';$('#gm').classList.remove('hidden')};
$('#gx').onclick=()=>$('#gm').classList.add('hidden');
$('#gok').onclick=()=>{const n=$('#gname').value.trim(),ids=[...document.querySelectorAll('#gmem input:checked')].map(i=>+i.value);
 if(!n)return alert('Nama grup wajib diisi.');if(!ids.length)return alert('Pilih minimal 1 anggota.');
 const gs=DB.get('groups',[]);gs.push({id:'g'+Date.now(),g:1,name:n,owner:me.id,members:[me.id,...ids],at:Date.now()});if(DB.set('groups',gs)){$('#gm').classList.add('hidden');list()}};
$('#dg').onclick=()=>{if(peer&&peer.g&&peer.owner==me.id&&confirm('Hapus grup "'+peer.name+'" beserta pesannya?')){
 DB.set('msgs',msgs().filter(m=>!(m.g&&m.to==peer.id)));DB.set('groups',DB.get('groups',[]).filter(g=>g.id!=peer.id));closeChat()}};
addEventListener('storage',()=>{if(!me)return;if(peer&&peer.g&&!groups().some(g=>g.id==peer.id))return closeChat();list();render();ann()});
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
