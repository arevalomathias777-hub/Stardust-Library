/* Stardust Library beta · datos locales para revisión */
// Conexión con Supabase
const SUPABASE_URL = 'https://xfbqlipsnmlolaxdpslt.supabase.co';
const SUPABASE_KEY = 'sb_publishable_P9oR-L9g4xU5rodFk6txDQ_ekh8V3s7';

const sb = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
const DB_NAME='MonkeyHubBeta',DB_VERSION=1,STORE='state';
const $=id=>document.getElementById(id),views={library:$('libraryView'),chapters:$('chaptersView'),reader:$('readerView'),admin:$('adminView')};
const progressKey='monkeyHubProgressV2',adminPassKey='monkeyHubAdminPassV1';
let db,state,currentWork=null,currentChapterIndex=0,toastTimer,scrollSaveTimer,barTimer,lastScrollY=0,barVisible=true;
const seed={works:[{id:'matthew',title:'El Pelo de Matthew',cover:'assets/matthew-cover.png',credit:'Hitler Scanlation',comingSoon:false,chapters:[{id:'matthew-1',number:'1',title:'Capítulo 1',published:true,pages:5,images:[]},{id:'matthew-2',number:'2',title:'Capítulo 2',published:true,pages:4,images:[]},{id:'matthew-3',number:'3',title:'Capítulo 3',published:true,pages:6,images:[]} ]},{id:'obra-2',title:'Próxima obra',cover:'',credit:'',comingSoon:true,chapters:[]},{id:'obra-3',title:'Próximamente',cover:'',credit:'',comingSoon:true,chapters:[]},{id:'obra-4',title:'Próximamente',cover:'',credit:'',comingSoon:true,chapters:[]}]};
function openDB(){return new Promise((res,rej)=>{let r=indexedDB.open(DB_NAME,DB_VERSION);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}function dbGet(k){return new Promise((res,rej)=>{let r=db.transaction(STORE).objectStore(STORE).get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}function dbSet(k,v){return new Promise((res,rej)=>{let t=db.transaction(STORE,'readwrite');t.objectStore(STORE).put(v,k);t.oncomplete=res;t.onerror=()=>rej(t.error)})}
// Cargar obras y capítulos desde Supabase
function publicImage(path){
  if(!path) return '';
  if(path.startsWith('http')) return path;
  return sb.storage.from('stardust-pages').getPublicUrl(path).data.publicUrl;
}
async function loadRemoteState(){
  const {data:works,error:worksError}=await sb
    .from('works')
    .select('id,title,description,cover_path,status,credit,created_at')
    .order('created_at',{ascending:true});

  if(worksError) throw worksError;
  if(!works?.length) return null;

  const ids=works.map(w=>w.id);

  const {data:chapters,error:chaptersError}=await sb
    .from('chapters')
    .select('id,work_id,chapter_number,title,cover_path,status')
    .in('work_id',ids)
    .order('chapter_number',{ascending:true});

  if(chaptersError) throw chaptersError;

  const chapterIds=(chapters||[]).map(ch=>ch.id);
  let pages=[];

  if(chapterIds.length){
    const {data,error}=await sb
      .from('chapter_pages')
      .select('id,chapter_id,page_number,image_path')
      .in('chapter_id',chapterIds)
      .order('page_number',{ascending:true});

    if(error) throw error;
    pages=data||[];
  }

  return {
    works:works.map(w=>({
      id:w.id,
      title:w.title,
      cover:publicImage(w.cover_path),
      credit:w.credit||'Speedwagon Scanlation',
      comingSoon:w.status==='upcoming',
      chapters:(chapters||[])
        .filter(ch=>ch.work_id===w.id)
        .map(ch=>{
          const chapterPages=pages
            .filter(p=>p.chapter_id===ch.id)
            .sort((a,b)=>a.page_number-b.page_number);

          return {
            id:ch.id,
            number:String(ch.chapter_number),
            title:ch.title||'',
            published:ch.status==='published',
            cover:publicImage(ch.cover_path),
            images:chapterPages.map(p=>publicImage(p.image_path)),
            pages:chapterPages.length
          };
        })
    }))
  };
}

function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}function sorted(a){return [...a].sort((x,y)=>Number(x.number)-Number(y.number))}function coverSrc(w){return w.cover||'assets/stardust-library-logo.png'}
function showView(n,push=true){Object.entries(views).forEach(([k,e])=>e.classList.toggle('hidden',k!==n));if(push)history.pushState({view:n},'',`#${n}`);window.scrollTo(0,0)}function toast(m='No está disponible todavía. Una buena obra necesita una buena preparación… Dale tiempo al tiempo.'){ $('toastMessage').textContent=m;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),5000)}
function getProgress(){try{return JSON.parse(localStorage.getItem(progressKey)||'{}')}catch{return {}}}function saveProgress(w,c,y){let p=getProgress();p[w]={chapterId:c,scrollY:y,updatedAt:Date.now()};localStorage.setItem(progressKey,JSON.stringify(p))}function completedSet(w){return new Set(getProgress()[w]?.completed||[])}
function renderLibrary(){let c=$('workCarousel');c.innerHTML='';state.works.forEach((w,i)=>{let b=document.createElement('button');b.type='button';b.className='work-card';let cover=w.cover?`<img class="cover-image" src="${esc(w.cover)}" alt="Portada de ${esc(w.title)}">`:`<div class="cover-art placeholder-cover"><div class="cover-title">${esc(w.title)}<span class="cover-subtitle">STARDUST LIBRARY</span></div></div>`;b.innerHTML=`${cover}<div class="card-info"><strong>${esc(w.title)}</strong><span>${w.comingSoon?'Próximamente':`${w.chapters.filter(x=>x.published).length} capítulos`}</span></div>`;b.addEventListener('click',()=>w.comingSoon?toast():openWork(w.id));c.appendChild(b)})}
function openWork(id){currentWork=state.works.find(w=>w.id===id);if(!currentWork)return;$('detailTitle').textContent=currentWork.title;$('detailCover').src=coverSrc(currentWork);$('detailCover').onerror=()=>{$('detailCover').src='assets/stardust-library-logo.png'};$('chapterCount').textContent=`${currentWork.chapters.filter(c=>c.published).length} capítulos disponibles`;$('resumeText').textContent=getProgress()[id]?'Tienes una lectura pendiente.':'';$('chapterList').innerHTML='';let chapters=sorted(currentWork.chapters.filter(c=>c.published)),done=completedSet(id),progress=getProgress()[id];let nextId=progress?.chapterId;
if(!chapters.length)$('chapterList').innerHTML='<p class="muted">Todavía no hay capítulos publicados.</p>';
chapters.forEach(ch=>{let b=document.createElement('button');b.type='button';b.className='chapter-item'+(done.has(ch.id)?' is-complete':'');let img=ch.cover?`<img class="chapter-thumb" src="${esc(ch.cover)}" alt="">`:`<div class="chapter-thumb chapter-thumb-empty">✦</div>`;let next=!done.has(ch.id)&&(!nextId||nextId===ch.id);b.innerHTML=`${img}<span class="chapter-copy"><small class="chapter-number">Capítulo ${esc(ch.number)}</small><strong class="chapter-title">${esc(ch.title||'Sin título')}</strong><small>${ch.images?.length||ch.pages||0} páginas · Lectura vertical</small></span><span class="chapter-status">${done.has(ch.id)?'✓':next?'➜':'›'}</span>`;b.addEventListener('click',()=>openChapterById(ch.id));$('chapterList').appendChild(b)}) ;showView('chapters')}
function openChapterById(id){let list=sorted(currentWork.chapters.filter(c=>c.published));currentChapterIndex=list.findIndex(c=>c.id===id);openChapter(currentChapterIndex,false)}
function openChapter(index,restore=false){let list=sorted(currentWork.chapters.filter(c=>c.published)),ch=list[index];if(!ch)return;currentChapterIndex=index;$('readerWorkTitle').textContent=currentWork.title;$('readerChapterTitle').textContent=`Capítulo ${ch.number} · ${ch.title||''}`;let pages=$('readerPages');pages.innerHTML='';if(ch.images?.length){ch.images.forEach((src,i)=>{let im=document.createElement('img');im.className='reader-page';im.loading=i<2?'eager':'lazy';im.src=src;im.alt=`Página ${i+1}`;pages.appendChild(im)})}else for(let i=1;i<=(ch.pages||1);i++){let p=document.createElement('div');p.className='demo-panel';p.innerHTML=`<div><span>${esc((ch.title||`CAPÍTULO ${ch.number}`).toUpperCase())} · PANEL ${i}</span><strong>${i===1?'La historia comienza aquí.':'Continúa deslizando hacia abajo…'}</strong></div>`;pages.appendChild(p)}let hasNext=index<list.length-1;$('nextChapter').disabled=!hasNext;$('nextChapter').textContent=hasNext?'Siguiente capítulo →':'No hay más capítulos';$('nextChapterMessage').textContent=hasNext?'Cuando termines, podrás continuar con el capítulo siguiente.':'Este es el último capítulo disponible.';showView('reader');setBar(true);let y=0;if(restore){let p=getProgress()[currentWork.id];if(p?.chapterId===ch.id)y=p.scrollY||0}window.scrollTo(0,y);saveProgress(currentWork.id,ch.id,y)}
function markCompleted(){if(!currentWork)return;let list=sorted(currentWork.chapters.filter(c=>c.published)),ch=list[currentChapterIndex];if(!ch)return;let p=getProgress(),entry=p[currentWork.id]||{};entry.completed=[...new Set([...(entry.completed||[]),ch.id])];entry.chapterId=ch.id;entry.scrollY=window.scrollY;entry.updatedAt=Date.now();p[currentWork.id]=entry;localStorage.setItem(progressKey,JSON.stringify(p))}
function resumeReading(){let p=getProgress()[currentWork?.id];if(!p?.chapterId)return;openChapterById(p.chapterId);requestAnimationFrame(()=>window.scrollTo(0,p.scrollY||0))}function backToLibrary(){currentWork=null;showView('library')}
function fileData(f){return new Promise((res,rej)=>{let r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)})}async function saveState(){await dbSet('appState',state);renderLibrary();renderAdmin()}
function renderAdmin(){let sel=$('adminWork'),keep=sel.value;sel.innerHTML=state.works.map(w=>`<option value="${esc(w.id)}">${esc(w.title)}${w.comingSoon?' · Próximamente':''}</option>`).join('');if(state.works.some(w=>w.id===keep))sel.value=keep;renderAdminWork();renderAdminChapters()}
function renderAdminWork(){let w=state.works.find(x=>x.id===$('adminWork').value);if(!w)return;$('editWorkTitle').value=w.title;$('editWorkSoon').checked=!!w.comingSoon;$('editWorkCredit').value=w.credit||'';$('deleteWork').disabled=false}
function renderAdminChapters(){let w=state.works.find(x=>x.id===$('adminWork').value),list=$('adminChapterList');list.innerHTML='';if(!w)return;sorted(w.chapters).forEach(ch=>{let row=document.createElement('div');row.className='admin-chapter-row';let thumb=ch.cover?`<img class="admin-chapter-thumb" src="${esc(ch.cover)}">`:'';row.innerHTML=`${thumb}<div class="admin-chapter-info"><strong>Capítulo ${esc(ch.number)} · ${esc(ch.title||'Sin título')}</strong><small>${ch.images?.length||ch.pages||0} páginas · ${ch.published?'Publicado':'Borrador'}</small></div><div class="admin-row-actions"><button data-action="edit" data-id="${esc(ch.id)}">Editar</button><button data-action="toggle" data-id="${esc(ch.id)}">${ch.published?'Despublicar':'Publicar'}</button><button data-action="delete" data-id="${esc(ch.id)}" class="danger-btn">Eliminar</button></div>`;list.appendChild(row)})}
function openAdmin(){let stored=localStorage.getItem(adminPassKey);$('adminSetup').classList.toggle('hidden',!!stored);$('adminLogin').classList.toggle('hidden',!stored);$('adminWorkspace').classList.add('hidden');showView('admin')}
function resetChapterForm(){ $('editChapterId').value='';$('chapterFormTitle').textContent='Añadir capítulo';$('chapterSaveBtn').textContent='Guardar capítulo';$('addChapterForm').reset();$('chapterNumber').disabled=false }
$('brandHome').addEventListener('click',backToLibrary);$('backToLibrary').addEventListener('click',backToLibrary);$('readerBack').addEventListener('click',backToLibrary);$('returnLibrary').addEventListener('click',backToLibrary);$('nextChapter').addEventListener('click',()=>{markCompleted();let l=sorted(currentWork.chapters.filter(c=>c.published));if(currentChapterIndex<l.length-1)openChapter(currentChapterIndex+1)});$('prevWork').addEventListener('click',()=>$('workCarousel').scrollBy({left:-220,behavior:'smooth'}));$('nextWork').addEventListener('click',()=>$('workCarousel').scrollBy({left:220,behavior:'smooth'}));$('adminOpen').addEventListener('click',openAdmin);$('adminBack').addEventListener('click',backToLibrary);$('adminWork').addEventListener('change',()=>{renderAdminWork();renderAdminChapters()});
$('adminSetupForm').addEventListener('submit',e=>{e.preventDefault();let p=$('newAdminPassword').value;if(p.length<8){toast('Usa al menos 8 caracteres.');return}localStorage.setItem(adminPassKey,p);$('newAdminPassword').value='';openAdmin();toast('Contraseña beta guardada en este navegador.')});$('adminLoginForm').addEventListener('submit',e=>{e.preventDefault();if($('adminPassword').value===localStorage.getItem(adminPassKey)){$('adminPassword').value='';$('adminWorkspace').classList.remove('hidden');$('adminLogin').classList.add('hidden');renderAdmin()}else toast('Contraseña incorrecta.')});$('adminLogout').addEventListener('click',()=>{$('adminWorkspace').classList.add('hidden');$('adminLogin').classList.remove('hidden')});
$('resetAdminPass').addEventListener('click',()=>{if(confirm('¿Restablecer la contraseña local? Las obras y capítulos NO se borrarán.')){localStorage.removeItem(adminPassKey);openAdmin();toast('Ahora puedes crear una nueva contraseña.')}});
$('addWorkForm').addEventListener('submit',async e=>{e.preventDefault();let title=$('newWorkTitle').value.trim();if(!title)return;let w={id:'work-'+Date.now(),title,cover:'',credit:'',comingSoon:$('newWorkSoon').checked,chapters:[]},f=$('newWorkCover').files[0];if(f)w.cover=await fileData(f);state.works.push(w);await saveState();e.target.reset();toast('Obra añadida.')});
$('editWorkForm').addEventListener('submit',async e=>{e.preventDefault();let w=state.works.find(x=>x.id===$('adminWork').value);if(!w)return;w.title=$('editWorkTitle').value.trim()||w.title;w.comingSoon=$('editWorkSoon').checked;w.credit=$('editWorkCredit').value.trim();let f=$('editWorkCover').files[0];if(f)w.cover=await fileData(f);await saveState();toast('Obra actualizada.')});$('deleteWork').addEventListener('click',async()=>{let w=state.works.find(x=>x.id===$('adminWork').value);if(!w||!confirm(`¿Eliminar «${w.title}» y todo su contenido?`))return;state.works=state.works.filter(x=>x.id!==w.id);await saveState();toast('Obra eliminada.')});
$('addChapterForm').addEventListener('submit',async e=>{e.preventDefault();let w=state.works.find(x=>x.id===$('adminWork').value),id=$('editChapterId').value,number=$('chapterNumber').value.trim(),title=$('chapterTitle').value.trim();if(!w||!number||!Number.isFinite(Number(number))||Number(number)<0){toast('Escribe un número válido.');return}if(w.chapters.some(c=>Number(c.number)===Number(number)&&c.id!==id)){toast('Ese número ya existe.');return}let ch=id?w.chapters.find(c=>c.id===id):null;if(!ch){ch={id:'chapter-'+Date.now(),number,title,published:$('publishChapter').checked,images:[],pages:0,cover:''};w.chapters.push(ch)}ch.number=number;ch.title=title||`Capítulo ${number}`;ch.published=$('publishChapter').checked;let cover=$('chapterCover').files[0];if(cover)ch.cover=await fileData(cover);let files=[...$('chapterImages').files].filter(f=>f.type.startsWith('image/'));for(let f of files)ch.images.push(await fileData(f));ch.pages=ch.images.length||ch.pages;await saveState();resetChapterForm();toast(`Capítulo ${number} guardado.`)});
$('adminChapterList').addEventListener('click',async e=>{let b=e.target.closest('button[data-action]');if(!b)return;let w=state.works.find(x=>x.id===$('adminWork').value),ch=w?.chapters.find(x=>x.id===b.dataset.id);if(!ch)return;if(b.dataset.action==='toggle')ch.published=!ch.published;else if(b.dataset.action==='delete'){if(!confirm('¿Eliminar este capítulo y sus páginas?'))return;w.chapters=w.chapters.filter(x=>x.id!==ch.id)}else if(b.dataset.action==='edit'){$('editChapterId').value=ch.id;$('chapterFormTitle').textContent=`Editar capítulo ${ch.number}`;$('chapterSaveBtn').textContent='Guardar cambios';$('chapterNumber').value=ch.number;$('chapterNumber').disabled=true;$('chapterTitle').value=ch.title;$('publishChapter').checked=ch.published;toast('Puedes cambiar título, portada, estado y añadir páginas.')}await saveState()});$('cancelChapterEdit').addEventListener('click',resetChapterForm);
$('resumeButton').addEventListener('click',resumeReading);
function setBar(show){let bar=$('readerBar');bar.classList.toggle('bar-hidden',!show);barVisible=show;clearTimeout(barTimer);if(show)barTimer=setTimeout(()=>{if(!views.reader.classList.contains('hidden'))setBar(false)},2000)}
window.addEventListener('scroll',()=>{if(!views.reader.classList.contains('hidden')&&currentWork){let y=window.scrollY,delta=y-lastScrollY;if(delta>5&&y>100){clearTimeout(barTimer);if(barVisible)barTimer=setTimeout(()=>setBar(false),2000)}else if(delta< -5){setBar(true)}lastScrollY=y;clearTimeout(scrollSaveTimer);scrollSaveTimer=setTimeout(()=>{let ch=sorted(currentWork.chapters.filter(c=>c.published))[currentChapterIndex];if(ch){saveProgress(currentWork.id,ch.id,window.scrollY);if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-100)markCompleted()}},250)}},{passive:true});window.addEventListener('popstate',()=>{currentWork=null;showView('library',false)});
(async()=>{
  try{
    db=await openDB();
    state=await dbGet('appState');

    if(!state){
      state=seed;
      await dbSet('appState',state);
    }else{
      state.works.forEach(w=>{
        w.chapters||=[];
        w.chapters.forEach(c=>{
          c.images||=[];
          c.cover||='';
        });
      });
    }
  }catch(err){
    console.error(err);
    state=seed;
    toast('El almacenamiento local no está disponible en este navegador.');
  }

  try{
    const remoteState=await loadRemoteState();
    if(remoteState) state=remoteState;
  }catch(err){
    console.error('Error cargando Supabase:',err);
    toast('Error de Supabase: '+err.message);
  }

  renderLibrary();
})();

