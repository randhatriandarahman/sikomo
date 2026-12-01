/* Password admin demo — WAJIB diganti, dan gunakan autentikasi server untuk produksi. */
const ADMIN_PASS='admin123';
const $=s=>document.querySelector(s);
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem('sikomo_'+k))??d}catch(e){return d}};
const set=(k,v)=>localStorage.setItem('sikomo_'+k,JSON.stringify(v));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function show(){$('#lg').classList.add('hidden');$('#pn').classList.remove('hidden');draw()}
$('#go').onclick=()=>{if($('#pw').value===ADMIN_PASS){sessionStorage.adm=1;show()}else $('#am').innerHTML='<div class="msg err">Password salah.</div>'};
$('#lo').onclick=()=>{sessionStorage.removeItem('adm');$('#pw').value='';$('#am').innerHTML='';$('#pn').classList.add('hidden');$('#lg').classList.remove('hidden')};
$('#pw').onkeydown=e=>{if(e.key=='Enter')$('#go').click()};
function draw(){const us=get('users',[]),p=us.filter(u=>u.status=='pending'),a=us.filter(u=>u.status!='pending');
 $('#s1').textContent=p.length;$('#s2').textContent=us.filter(u=>u.status=='approved').length;$('#s3').textContent=get('msgs',[]).length;
 $('#t1').innerHTML='<tr><th>Nama</th><th>Pelayanan</th><th>Waktu</th><th>Aksi</th></tr>'+(p.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.unit)}</td><td>${new Date(u.at).toLocaleString('id-ID')}</td><td><button class="sm y" onclick="st(${u.id},'approved')">Setujui</button><button class="sm n" onclick="st(${u.id},'rejected')">Tolak</button></td></tr>`).join('')||'<tr><td colspan=4>Tidak ada permintaan.</td></tr>');
 $('#t2').innerHTML='<tr><th>Nama</th><th>Pelayanan</th><th>Status</th><th>Aksi</th></tr>'+(a.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.unit)}</td><td>${u.status}</td><td>${u.status=='approved'?`<button class="sm n" onclick="st(${u.id},'disabled')">Nonaktifkan</button>`:`<button class="sm y" onclick="st(${u.id},'approved')">Aktifkan</button>`}<button class="sm n" style="background:#64748b" onclick="del(${u.id})">Hapus</button></td></tr>`).join('')||'<tr><td colspan=4>Belum ada pegawai.</td></tr>')}
const st=(id,s)=>{const us=get('users',[]);us.find(u=>u.id==id).status=s;set('users',us);draw()};
const del=id=>{if(confirm('Hapus akun ini?')){set('users',get('users',[]).filter(u=>u.id!=id));draw()}};
$('#sa').onclick=()=>{set('ann',$('#an').value.trim());$('#an').value='';alert('Pengumuman diperbarui.')};
$('#cl').onclick=()=>{if(confirm('Hapus seluruh riwayat chat?')){set('msgs',[]);draw()}};
addEventListener('storage',()=>!$('#pn').classList.contains('hidden')&&draw());
if(sessionStorage.adm)show();
/* latar sederhana */
const cv=$('#net'),cx=cv.getContext('2d');cv.width=innerWidth;cv.height=innerHeight;const pts=Array.from({length:50},()=>({x:Math.random()*cv.width,y:Math.random()*cv.height,vx:Math.random()-.5,vy:Math.random()-.5}));
(function t(){cx.clearRect(0,0,cv.width,cv.height);pts.forEach((p,i)=>{p.x=(p.x+p.vx+cv.width)%cv.width;p.y=(p.y+p.vy+cv.height)%cv.height;cx.fillStyle='rgba(30,144,214,.5)';cx.fillRect(p.x,p.y,3,3);
 for(let j=i+1;j<pts.length;j++){const q=pts[j],d=Math.hypot(p.x-q.x,p.y-q.y);if(d<120){cx.strokeStyle=`rgba(30,144,214,${.25*(1-d/120)})`;cx.beginPath();cx.moveTo(p.x,p.y);cx.lineTo(q.x,q.y);cx.stroke()}}});requestAnimationFrame(t)})();
