/* ===== CIEBTEC - script offline com comentários individuais e gerais ===== */

const USUARIO_CORRETO = "professor";
const SENHA_CORRETA = "12345";
const STORAGE_KEY = "comunicacaoEscolar_v2";
const REACTIONS_KEY = "comunicacaoEscolar_reactions_v2";
const GENERAL_KEY = "comentariosGerais_v1";

function getLocalUserId(){
  let id = localStorage.getItem('userId');
  if(!id){ id = 'u_' + Date.now() + '_' + Math.floor(Math.random()*9000); localStorage.setItem('userId',id); }
  return id;
}
const localUserId = getLocalUserId();
function nowIso(){ return new Date().toISOString(); }

// dados iniciais
const dadosIniciais = {
  avisos:[{id:'p-'+Date.now(),titulo:'Entrega dos Boletins',data:'25 de outubro de 2025',descricao:'Boletins na secretaria.',likes:0,dislikes:0,comments:[],createdAt:nowIso()}],
  eventos:[{id:'p-'+(Date.now()+1),titulo:'Feira de Ciências',data:'30 de outubro',descricao:'Participe!',likes:0,dislikes:0,comments:[],createdAt:nowIso()}],
  recados:[]
};

function loadData(){ const raw=localStorage.getItem(STORAGE_KEY); if(raw){try{return JSON.parse(raw)}catch(e){}} localStorage.setItem(STORAGE_KEY,JSON.stringify(dadosIniciais)); return JSON.parse(JSON.stringify(dadosIniciais));}
let dados = loadData();

function loadReactions(){ const raw=localStorage.getItem(REACTIONS_KEY); return raw?JSON.parse(raw):{} }
let reactions = loadReactions();

function loadGeneral(){ const raw=localStorage.getItem(GENERAL_KEY); return raw?JSON.parse(raw):[] }
let geral = loadGeneral();

function saveData(){ localStorage.setItem(STORAGE_KEY,JSON.stringify(dados)) }
function saveReactions(){ localStorage.setItem(REACTIONS_KEY,JSON.stringify(reactions)) }
function saveGeneral(){ localStorage.setItem(GENERAL_KEY,JSON.stringify(geral)) }

/* DOM refs */
const listaAvisos=document.getElementById('lista-avisos');
const listaEventos=document.getElementById('lista-eventos');
const listaRecados=document.getElementById('lista-recados');
const listaGeral=document.getElementById('lista-geral');

const btnLoginToggle=document.getElementById('btn-login-toggle');
const painel=document.getElementById('painel-lateral');
const painelLogin=document.getElementById('painel-login');
const painelProfessor=document.getElementById('painel-professor');

const inputUsuario=document.getElementById('usuario');
const inputSenha=document.getElementById('senha');
const btnEntrar=document.getElementById('entrar');
const btnFechar=document.getElementById('fechar-painel');
const erroLogin=document.getElementById('erro-login');

const formPublicacao=document.getElementById('form-publicacao');
const btnLogout=document.getElementById('btn-logout');

const btnEnviarGeral=document.getElementById('btn-enviar-geral');
const nomeGeral=document.getElementById('nome-geral');
const textoGeral=document.getElementById('texto-geral');

document.getElementById('ano').textContent=new Date().getFullYear();

/* helpers */
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function isLogged(){return localStorage.getItem('logado')==='true'}
function findCategory(postId){for(const k of['avisos','eventos','recados']) if(dados[k].some(p=>p.id===postId)) return k; return null}
function getPost(postId){ const cat=findCategory(postId); return cat?dados[cat].find(p=>p.id===postId):null }
function adjustCount(postId,type,delta){ const p=getPost(postId); if(!p) return; if(type==='like') p.likes=Math.max(0,(p.likes||0)+delta); if(type==='dislike') p.dislikes=Math.max(0,(p.dislikes||0)+delta)}
function openPanel(){ painel.style.display='block'; painel.setAttribute('aria-hidden','false') }
function closePanel(){ painel.style.display='none'; painel.setAttribute('aria-hidden','true') }

/* render publicação */
function renderPost(item,container){
  const div=document.createElement('div');
  div.className='publicacao'; div.dataset.id=item.id;
  const reaction=reactions[item.id]||null;
  const liked=reaction==='like'; const disliked=reaction==='dislike';
  div.innerHTML=`
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
      <div><h3>${escapeHtml(item.titulo)}</h3>${item.data?`<div class="meta">${escapeHtml(item.data)}</div>`:''}</div>
      <div style="font-size:0.85rem;color:#6b7280">Criado: ${new Date(item.createdAt).toLocaleString()}</div>
    </div>
    <p>${escapeHtml(item.descricao)}</p>
    <div class="actions">
      <button class="action-btn btn-like ${liked?'active':''}" data-action="like">👍 <span class="count-like">${item.likes}</span></button>
      <button class="action-btn btn-dislike ${disliked?'active':''}" data-action="dislike">👎 <span class="count-dislike">${item.dislikes}</span></button>
      <button class="action-btn btn-toggle-comments" data-action="toggle-comments">💬 <span class="count-comments">${item.comments.length}</span></button>
      <div style="margin-left:auto"></div>
      <div class="admin-actions" style="display:none">
        <button class="action-btn btn-edit" data-action="edit">✏️ Editar</button>
        <button class="action-btn btn-delete" data-action="delete">🗑️ Excluir</button>
      </div>
    </div>
    <div class="comentarios" style="display:none"><div class="lista-comentarios"></div>
      <div class="form-comentario">
        <input class="comentar-nome" placeholder="Seu nome (ou Anônimo)"/>
        <textarea class="comentar-texto" placeholder="Escreva um comentário..."></textarea>
        <button class="btn btn-submit-comment">Enviar</button>
      </div>
    </div>`;
  if(isLogged()) div.querySelector('.admin-actions').style.display='flex';

  // eventos
  div.querySelector('.btn-like').addEventListener('click',()=>handleReaction(item.id,'like'));
  div.querySelector('.btn-dislike').addEventListener('click',()=>handleReaction(item.id,'dislike'));
  div.querySelector('.btn-toggle-comments').addEventListener('click',()=>{ const c=div.querySelector('.comentarios'); c.style.display=c.style.display==='none'?'block':'none'; });
  div.querySelector('.btn-submit-comment').addEventListener('click',()=>{
    const n=div.querySelector('.comentar-nome').value.trim()||'Anônimo';
    const t=div.querySelector('.comentar-texto').value.trim();
    if(!t){alert('Escreva um comentário.');return;}
    item.comments.unshift({id:'c_'+Date.now(),name:n,text:t,createdAt:nowIso()});
    saveData(); renderAll();
  });

  div.querySelector('.btn-edit').addEventListener('click',()=>{
    openPanel(); painelLogin.style.display='none'; painelProfessor.style.display='block';
    document.getElementById('tipo').value=findCategory(item.id);
    document.getElementById('titulo').value=item.titulo;
    document.getElementById('data').value=item.data||'';
    document.getElementById('descricao').value=item.descricao;
    formPublicacao.dataset.editId=item.id;
  });
  div.querySelector('.btn-delete').addEventListener('click',()=>{
    if(confirm('Deseja realmente excluir esta publicação?')){
      const cat=findCategory(item.id);
      dados[cat]=dados[cat].filter(p=>p.id!==item.id);
      saveData(); renderAll();
    }
  });

  // lista comentarios
  const listaCommentsDiv=div.querySelector('.lista-comentarios');
  listaCommentsDiv.innerHTML='';
  item.comments.forEach(c=>{
    const cm=document.createElement('div'); cm.className='comentario';
    cm.innerHTML=`<div class="autor">${escapeHtml(c.name)}</div><div class="texto">${escapeHtml(c.text)}</div><div class="data">${new Date(c.createdAt).toLocaleString()}</div>`;
    listaCommentsDiv.appendChild(cm);
  });

  container.appendChild(div);
}

/* render geral */
function renderAll(){
  listaAvisos.innerHTML=''; dados.avisos.forEach(i=>renderPost(i,listaAvisos));
  listaEventos.innerHTML=''; dados.eventos.forEach(i=>renderPost(i,listaEventos));
  listaRecados.innerHTML=''; dados.recados.forEach(i=>renderPost(i,listaRecados));
  // comentarios gerais
  listaGeral.innerHTML='';
  geral.forEach(c=>{
    const div=document.createElement('div'); div.className='comentario';
    div.innerHTML=`<div class="autor">${escapeHtml(c.name)}</div><div class="texto">${escapeHtml(c.text)}</div><div class="data">${new Date(c.createdAt).toLocaleString()}</div>`;
    listaGeral.appendChild(div);
  });
}

function handleReaction(postId,type){
  const current=reactions[postId];
  if(current===type){ delete reactions[postId]; adjustCount(postId,type,-1); }
  else{
    if(current) adjustCount(postId,current,-1);
    reactions[postId]=type;
    adjustCount(postId,type,1);
  }
  saveData(); saveReactions(); renderAll();
}

/* login / painel */
btnLoginToggle.addEventListener('click',()=>{openPanel(); painelLogin.style.display='block'; painelProfessor.style.display='none';})
btnFechar.addEventListener('click',()=>closePanel());

btnEntrar.addEventListener('click',()=>{
  const u=inputUsuario.value.trim(); const s=inputSenha.value;
  if(u===USUARIO_CORRETO && s===SENHA_CORRETA){ localStorage.setItem('logado','true'); painelLogin.style.display='none'; painelProfessor.style.display='block'; erroLogin.style.display='none'; }
  else{ erroLogin.style.display='block'; }
});

btnLogout.addEventListener('click',()=>{ localStorage.setItem('logado','false'); closePanel(); });

/* form professor */
formPublicacao.addEventListener('submit',(e)=>{
  e.preventDefault();
  const tipo=document.getElementById('tipo').value;
  const titulo=document.getElementById('titulo').value.trim();
  const data=document.getElementById('data').value.trim();
  const descricao=document.getElementById('descricao').value.trim();
  const editId=formPublicacao.dataset.editId;
  if(editId){
    const post=getPost(editId);
    post.titulo=titulo; post.data=data; post.descricao=descricao; delete formPublicacao.dataset.editId;
  }else{
    const id='p_'+Date.now();
    dados[tipo].unshift({id,titulo,data,descricao,likes:0,dislikes:0,comments:[],createdAt:nowIso()});
  }
  saveData(); renderAll(); formPublicacao.reset();
});

/* comentários gerais */
btnEnviarGeral.addEventListener('click',()=>{
  const n=nomeGeral.value.trim()||'Anônimo';
  const t=textoGeral.value.trim();
  if(!t){alert('Digite um comentário.'); return;}
  geral.unshift({id:'g_'+Date.now(),name:n,text:t,createdAt:nowIso()});
  saveGeneral(); nomeGeral.value=''; textoGeral.value=''; renderAll();
});

renderAll();
