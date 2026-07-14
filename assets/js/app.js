const DB={users:'dc_users',messages:'dc_messages',session:'dc_session'};
const PASSWORD_SCHEME='pbkdf2';
const PASSWORD_ITERATIONS=210000;
function bytesToBase64(bytes){let bin='';for(const b of bytes)bin+=String.fromCharCode(b);return btoa(bin)}
function base64ToBytes(value){const bin=atob(value),out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out}
async function hashPassword(password){
  if(!window.crypto?.subtle)throw new Error('Este navegador no permite cifrado local seguro. Abre el proyecto con Live Server o GitHub Pages.');
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:PASSWORD_ITERATIONS,hash:'SHA-256'},key,256);
  return `${PASSWORD_SCHEME}$${PASSWORD_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(new Uint8Array(bits))}`;
}
async function verifyPassword(password,stored){
  if(!stored?.startsWith(PASSWORD_SCHEME+'$'))return password===stored;
  const [scheme,iterations,salt64,hash64]=stored.split('$');
  if(scheme!==PASSWORD_SCHEME||!iterations||!salt64||!hash64)return false;
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:base64ToBytes(salt64),iterations:Number(iterations),hash:'SHA-256'},key,256);
  const actual=new Uint8Array(bits),expected=base64ToBytes(hash64);
  if(actual.length!==expected.length)return false;
  let diff=0;for(let i=0;i<actual.length;i++)diff|=actual[i]^expected[i];return diff===0;
}
function read(k,d=[]){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
function write(k,v){localStorage.setItem(k,JSON.stringify(v))}
function esc(v=''){return String(v).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
async function initDB(){
  let users=read(DB.users);
  if(!users.length){users=[{id:1,nombre:'Administrador',apellido:'DentalCare',email:'admin@dentalcare.com',password:'Admin123!',tipo:'segura',admin:true,createdAt:new Date().toISOString()}]}
  let changed=false;
  for(const user of users){
    if(user.password&&!user.password.startsWith(PASSWORD_SCHEME+'$')){user.password=await hashPassword(user.password);changed=true}
  }
  if(changed||!localStorage.getItem(DB.users))write(DB.users,users);
}
let dbReady=initDB();
function session(){return read(DB.session,null)} function setSession(v){write(DB.session,v)}
function logout(){localStorage.removeItem(DB.session);location.href='index.html'}
function requireUser(admin=false){const s=session();if(!s){location.href='index.html';return null}if(admin&&!s.admin){location.href='dashboard.html';return null}return s}
function renderNav(){const slot=document.getElementById('nav-auth');if(!slot)return;const s=session();slot.innerHTML=s?(s.admin?'<a href="admin.html" class="nav-link"><i class="ti ti-shield-lock"></i> Admin</a> ':'<a href="dashboard.html" class="nav-link"><i class="ti ti-user-circle"></i> Mi cuenta</a> ')+ '<button class="nav-link nav-link--logout" onclick="logout()"><i class="ti ti-logout"></i> Salir</button>':'<div class="nav-auth-actions"><a href="registro.html" class="nav-link"><i class="ti ti-user-plus"></i> Registrarse</a><button type="button" class="nav-btn" onclick="openLoginModal()"><i class="ti ti-login"></i> Iniciar sesión</button></div>'}
function showAlert(id,type,msg){const e=document.getElementById(id);if(e){e.className='alert alert-'+type+' show';e.textContent=msg}}
function addMessage(data){let m=read(DB.messages);m.unshift({id:Date.now(),...data,createdAt:new Date().toISOString()});write(DB.messages,m)}
function submitContact(e){e.preventDefault();const f=e.target;const d=Object.fromEntries(new FormData(f));if(!d.nombre||!d.email||!d.asunto||!d.mensaje)return showAlert('contact-alert','error','Todos los campos son obligatorios.');if(!/\S+@\S+\.\S+/.test(d.email))return showAlert('contact-alert','error','Correo electrónico no válido.');if(d.mensaje.length<10)return showAlert('contact-alert','error','El mensaje debe tener al menos 10 caracteres.');addMessage(d);f.reset();showAlert('contact-alert','success','¡Mensaje enviado! Te responderemos pronto.')}
function submitAppointment(e){e.preventDefault();const d=Object.fromEntries(new FormData(e.target));d.mensaje=(d.mensaje||'')+' | Horario preferido: '+(d.horario_preferido||'No indicado');addMessage(d);e.target.reset();showAlert('appointment-alert','success','Solicitud guardada correctamente. Recepción podrá verla en el buzón.')}
function recover(e){e.preventDefault();showAlert('recover-alert','success','Si ese correo está registrado, aparecerían instrucciones de recuperación. En esta versión local no se envían correos reales.')}
function renderDashboard(){const s=requireUser();if(!s)return;document.getElementById('avatar').textContent=(s.nombre[0]+s.apellido[0]).toUpperCase();document.getElementById('full-name').textContent=s.nombre+' '+s.apellido;document.getElementById('user-email').textContent=s.email;document.getElementById('login-date').textContent=new Date().toLocaleString('es-MX')}
function renderAdmin(){if(!requireUser(true))return;const u=read(DB.users).filter(x=>!x.admin),seg=u.filter(x=>x.tipo==='segura'),ins=u.filter(x=>x.tipo==='insegura');document.getElementById('total').textContent=u.length;document.getElementById('seg-count').textContent=seg.length;document.getElementById('ins-count').textContent=ins.length;renderRows('safe-rows',seg);renderRows('unsafe-rows',ins)}
function renderRows(id,list){const e=document.getElementById(id);e.innerHTML=list.length?list.map(x=>`<tr><td>${x.id}</td><td>${esc(x.nombre)}</td><td>${esc(x.apellido)}</td><td>${esc(x.email)}</td><td><code class="hash-code" title="Hash PBKDF2 con salt aleatorio">${esc(x.password)}</code></td><td>${new Date(x.createdAt).toLocaleString('es-MX')}</td></tr>`).join(''):'<tr><td colspan="6" style="text-align:center">No hay registros.</td></tr>'}
function showTab(tab,btn){document.querySelectorAll('.tab-content').forEach(x=>x.style.display='none');document.querySelectorAll('.tab-btn').forEach(x=>x.classList.remove('tab-active'));document.getElementById('tab-'+tab).style.display='block';btn.classList.add('tab-active')}
function renderInbox(){if(!requireUser(true))return;const m=read(DB.messages);document.getElementById('msg-count').textContent=m.length+' mensaje(s) recibido(s)';document.getElementById('messages').innerHTML=m.length?m.map(x=>`<div class="buzon-item"><div class="buzon-meta"><strong>${esc(x.nombre)}</strong><span class="buzon-email">${esc(x.email)}</span><span class="buzon-date">${new Date(x.createdAt).toLocaleString('es-MX')}</span></div><p class="buzon-asunto">${esc(x.asunto)}</p><p class="buzon-msg">${esc(x.mensaje)}</p></div>`).join(''):'<p style="text-align:center;padding:2rem">No hay mensajes aún.</p>'}
function renderSearch(){const q=new URLSearchParams(location.search).get('q')||'';const p=[['Inicio','index.html','Accede a DentalCare y solicita una cita.'],['Registrarse','registro.html','Crea una cuenta de paciente.'],['Recuperar contraseña','recuperar.html','Recupera el acceso de forma simulada.'],['Contáctanos','contacto.html','Envía un mensaje al consultorio.'],['Ayuda','ayuda.html','Preguntas frecuentes.'],['Chat','chat.html','Asistente de respuestas rápidas.'],['Mapa del sitio','mapa.html','Todas las secciones del sitio.']];const r=p.filter(x=>(x[0]+' '+x[2]).toLowerCase().includes(q.toLowerCase()));document.getElementById('search-sub').textContent=q?`${r.length} resultado(s) para «${q}»`:'Escribe algo para buscar';document.getElementById('results').innerHTML=r.map(x=>`<a href="${x[1]}" class="search-result"><p class="search-title">${x[0]}</p><p class="search-desc">${x[2]}</p><p class="search-url">${x[1]}</p></a>`).join('')||'<p style="text-align:center;padding:2rem">No se encontraron resultados.</p>'}

function ensureLoginModal(){
  if(document.getElementById('login-modal')) return;
  document.body.insertAdjacentHTML('beforeend', `
  <div class="login-modal" id="login-modal" role="dialog" aria-modal="true" aria-labelledby="login-modal-title" onclick="if(event.target===this)closeLoginModal()">
    <div class="card card--center login-modal__panel">
      <button type="button" class="login-modal__close" onclick="closeLoginModal()" aria-label="Cerrar"><i class="ti ti-x"></i></button>
      <div class="logo-area"><i class="ti ti-user-circle" style="font-size:48px;color:#4a8fa8"></i><p class="brand" id="login-modal-title">Iniciar sesión</p><p class="sub">Acceso a DentalCare</p></div>
      <div class="divider"></div><div id="modal-login-alert" class="alert"></div>
      <form onsubmit="loginFromModal(event)">
        <div class="field"><label for="modal-email">Correo electrónico</label><input type="email" id="modal-email" placeholder="nombre@ejemplo.com" required></div>
        <div class="field"><label for="modal-pw">Contraseña</label><div class="input-wrap"><input type="password" id="modal-pw" required><button type="button" class="eye-btn" onclick="toggleModalPassword()"><i id="modal-eye" class="ti ti-eye"></i></button></div></div>
        <div class="forgot-wrap"><a href="recuperar.html" class="link">¿Olvidaste tu contraseña?</a></div><button class="btn" type="submit">Iniciar sesión</button>
      </form><p class="footer-txt">¿Eres nuevo? <a href="registro.html">Regístrate aquí</a></p>
    </div>
  </div>`);
}
function openLoginModal(){const localLogin=document.getElementById('l-email');if(localLogin){document.querySelector('.login-aside')?.scrollIntoView({behavior:'smooth',block:'start'});setTimeout(()=>localLogin.focus(),350);return}ensureLoginModal();const m=document.getElementById('login-modal');m.classList.add('is-open');document.body.classList.add('modal-open');setTimeout(()=>document.getElementById('modal-email')?.focus(),50)}
function closeLoginModal(){const m=document.getElementById('login-modal');if(m)m.classList.remove('is-open');document.body.classList.remove('modal-open')}
function toggleModalPassword(){const a=document.getElementById('modal-pw'),i=document.getElementById('modal-eye');a.type=a.type==='password'?'text':'password';i.className=a.type==='password'?'ti ti-eye':'ti ti-eye-off'}
async function loginFromModal(e){
  e.preventDefault();await dbReady;
  const email=document.getElementById('modal-email').value.trim().toLowerCase(),pw=document.getElementById('modal-pw').value;
  const user=read(DB.users).find(x=>x.email===email);
  if(!user||!(await verifyPassword(pw,user.password)))return showAlert('modal-login-alert','error','Correo o contraseña incorrectos.');
  setSession({id:user.id,nombre:user.nombre,apellido:user.apellido,email:user.email,admin:!!user.admin});
  showAlert('modal-login-alert','success','¡Bienvenido, '+user.nombre+'!');setTimeout(()=>location.href=user.admin?'admin.html':'dashboard.html',500)
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeLoginModal()});

document.addEventListener('DOMContentLoaded',async()=>{await dbReady;renderNav();const t=document.getElementById('nav-toggle');if(t)t.onclick=()=>document.getElementById('nav-menu').classList.toggle('nav-open');const y=document.getElementById('year');if(y)y.textContent=new Date().getFullYear()});
