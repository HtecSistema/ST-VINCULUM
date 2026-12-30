

const URL_WEBAPP = "https://script.google.com/macros/s/AKfycbxLXw-nu5oXXtjE8HKik_W_bbT9CGjTNJWw-dUm4wWYv-hjcz1dOhMHLxoUTRHGJA3D0A/exec"; // PRINCIPAL - DADOS
const URL_BUSCAR = "https://script.google.com/macros/s/AKfycbz2phEY97FZOsloQriNH9i0cWQ0Qex0PAr02jbL18qZHjHwnTtOB4tRcwJRIQbHjMYC/exec"; // BUSCAR - TCiclos RelTodos
const URL_LOG = "https://script.google.com/macros/s/AKfycbxAwYpt5cBWB3IMmQ1nfZUKew4WUhP2DFGc_bPdFOqoxQlqqM2c9CQBR2XoS8ku0ORSBg/exec"; // NOVA - LibC


let allDados=[]; let dadosVisiveis=[]; let progressoInterval=null; let progresso=0;
let idxSelecionado=-1;
let dadosSelecionados=[];
let dadosVer = [];

const KEY_FILTRO = "filtroLiberacao70";
const KEY_DADOS = "dadosLiberacao70";
const KEY_CICLO = "cicloLiberacao70";


let acaoModalSistema = null;

function msgSistema(txt, aoConfirmar){
  document.getElementById('txtSistema').innerText = txt;
  document.getElementById('modalSistema').style.display = 'flex';
  acaoModalSistema = aoConfirmar || null;
}

function fecharModalSistema(){
  document.getElementById('modalSistema').style.display = 'none';
  acaoModalSistema = null;
}

function confirmarModalSistema(){
  document.getElementById('modalSistema').style.display = 'none';
  let f = acaoModalSistema;
  acaoModalSistema = null;
  if(f) f();
}

function cbLog(){}

function normalizar(t){ return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim(); }
function salvarPersistencia(){
  try{
    let fMat = document.getElementById('fMat')?.value || "";
    let fNome = document.getElementById('fNome')?.value || "";
    let fCong = document.getElementById('fCong')?.value || "";
    let ciclo = document.getElementById('ciclo')?.value || "";
    localStorage.setItem(KEY_FILTRO, JSON.stringify({fMat, fNome, fCong}));
    localStorage.setItem(KEY_CICLO, ciclo);
    if(allDados && allDados.length) localStorage.setItem(KEY_DADOS, JSON.stringify(allDados));
  }catch(e){}
}

function restaurarPersistencia(){
  try{
    let cicloSalvo = localStorage.getItem(KEY_CICLO);
    if(cicloSalvo && document.getElementById('ciclo')) document.getElementById('ciclo').value = cicloSalvo;
    let fRaw = localStorage.getItem(KEY_FILTRO);
    if(fRaw){
      let f = JSON.parse(fRaw);
      if(document.getElementById('fMat')) document.getElementById('fMat').value = f.fMat || "";
      if(document.getElementById('fNome')) document.getElementById('fNome').value = f.fNome || "";
      if(document.getElementById('fCong')) document.getElementById('fCong').value = f.fCong || "";
    }
    let dRaw = localStorage.getItem(KEY_DADOS);
    if(dRaw){
      let dados = JSON.parse(dRaw);
      if(Array.isArray(dados) && dados.length){
        allDados = dados;
        render(allDados);
        document.querySelector('.list-wrap').style.display='block';
        document.getElementById('btnEnviar').style.display='block';
        let cicloSel = document.getElementById('ciclo').value;
        let cicloTxt = cicloSel==='TODOS'? 'TODOS' : 'CICLO '+String(cicloSel).padStart(2,'0');
        document.getElementById('msg').innerText = allDados.length+' <70 | '+cicloTxt+' | Restaurado';
        filtrar();
      }
    }
  }catch(e){}
}

function setProgresso(v,txt){
  document.getElementById('pWrap').style.display='block';
  document.getElementById('pBar').style.width=v+'%';
  document.getElementById('pBar').innerText=txt?txt:v+'%';
}
function iniciarProgressoFake(ciclo){
  document.querySelector('.list-wrap').style.display='none';
  progresso=0; setProgresso(0,'INICIANDO CICLO '+ciclo+'...');
  document.getElementById('msg').innerText='Buscando dados no Ciclo '+ciclo+' - 0%';
  progressoInterval=setInterval(()=>{
    if(progresso<85){
      progresso+=Math.random()*8;
      let p=Math.floor(progresso);
      setProgresso(p,'BUSCANDO CICLO '+ciclo+' '+p+'%');
      document.getElementById('msg').innerText='Buscando dados no Ciclo '+ciclo+' - '+p+'%';
    }
  },400);
}
function finalizarProgresso(){clearInterval(progressoInterval);setProgresso(100,'FINALIZADO 100%');setTimeout(()=>{document.getElementById('pWrap').style.display='none';},1500);}

function mostraResultado(retorno){
  clearInterval(progressoInterval);
  setProgresso(90,'PROCESSANDO...');
  let dados = retorno;
  if(typeof retorno==='string'){
    try{ dados = JSON.parse(retorno); }catch(e){ dados=[]; }
  }
  if(dados && dados.data) dados = dados.data;
  if(dados && dados.length>0 && typeof dados[0]==='object' &&!Array.isArray(dados[0])){
    dados = dados.map(it=>[it.MATRICULA||it.A||it[0]||'', it.CONGREGACAO||it.D||it[1]||'', it.CONTATO||it.C||it[2]||'', it.NOME||it.B||it[3]||'', it.CICLO||it.E||it[4]||'', it.TESTE||it.F||it[5]||'', it.NOTA||it.G||it[6]||'']);
  }
  mostraTabela(dados);
}

function buscarTabela(){
  setProgresso(95,'CARREGANDO LIBERACAO...');let s=document.createElement('script');s.src=URL_WEBAPP+"?action=getliberacao&callback=mostraTabela&t="+Date.now();document.body.appendChild(s);
}

function mostraTabela(dados){
  document.querySelector('.list-wrap').style.display='block';
  document.getElementById('btn').disabled=false;
  document.getElementById('btnVer').disabled=false;
  let arr = dados;
  if(dados && dados.data) arr = dados.data;
  if(!Array.isArray(arr)) arr=[];
  if(arr.length>0 && typeof arr[0]==='object' && !Array.isArray(arr[0])){
    arr = arr.map(it=>[it.MATRICULA||it.A||it[0]||'', it.CONGREGACAO||it.D||it[1]||'', it.CONTATO||it.C||it[2]||'', it.NOME||it.B||it[3]||'', it.CICLO||it.E||it[4]||'', it.TESTE||it.F||it[5]||'', it.NOTA||it.G||it[6]||'']);
  }
  allDados=arr||[];
  idxSelecionado=-1;
  render(allDados);
  finalizarProgresso();
  salvarPersistencia();
  let cicloSel = document.getElementById('ciclo').value;
  let cicloTxt = cicloSel==='TODOS'? 'TODOS' : 'CICLO '+String(cicloSel).padStart(2,'0');
  document.getElementById('msg').innerText=allDados.length+' <70 | '+cicloTxt+' | LINK H ainda não - só após ENVIAR';
  document.getElementById('lista').focus();
  if(allDados.length>0){
    document.getElementById('btnEnviar').style.display='block';
    document.getElementById('btnEnviar').disabled=false;
    document.getElementById('btnEnviar').innerText='ENVIAR PARA LIBERAÇÃO';
  }else{
    document.getElementById('btnEnviar').style.display='none';
  }
}

function selecionarLinha(i){
  let linhas=document.querySelectorAll('#tab tbody tr');
  if(!linhas.length) return;
  if(i<0) i=0; if(i>=linhas.length) i=linhas.length-1;
  linhas.forEach(r=>r.classList.remove('selecionada'));
  linhas[i].classList.add('selecionada');
  linhas[i].scrollIntoView({block:'nearest'});
  idxSelecionado=i;
}

// ===== CHECKBOX =====
function marcarTodos(marcar){
  document.querySelectorAll('.chkLiberar').forEach(c=>{ c.checked = marcar; });
  atualizarMsgSelecionados();
}
function pegarSelecionados(){
  let sel=[];
  document.querySelectorAll('.chkLiberar:checked').forEach(chk=>{
    let pos = parseInt(chk.dataset.pos);
    if(!isNaN(pos) && dadosVisiveis[pos]) sel.push(dadosVisiveis[pos]);
  });
  return sel;
}

function atualizarMsgSelecionados(){
  let sel = pegarSelecionados();
  document.getElementById('msg').innerText = sel.length + ' selecionado(s) de ' + dadosVisiveis.length;
  let btn = document.getElementById('btnEnviar');
  if(sel.length > 0){
    btn.style.display='block';
    btn.disabled=false;
    btn.innerText='ENVIAR PARA LIBERAÇÃO ('+sel.length+')';
  }else{
    btn.style.display='block';
    btn.disabled=true;
    btn.innerText='ENVIAR PARA LIBERAÇÃO';
  }
}

function render(dados){
  dadosVisiveis = dados;
  let tb=document.querySelector('#tab tbody');tb.innerHTML='';
  if(!dados.length){
    tb.innerHTML='<tr><td colspan=8 style="text-align:center">NENHUM</td></tr>';
    return;
  }
  dados.forEach((l,i)=>{
    let num=String(l[5]||'').replace(/\D/g,'');
    let teste='TESTE '+num.padStart(2,'0');
    let ciclo=String(l[4]||'');
    if(ciclo &&!String(ciclo).toUpperCase().includes('CICLO')) ciclo='CICLO '+String(ciclo).replace(/\D/g,'').padStart(2,'0');
    let cong=String(l[1]||'').toUpperCase();
    let nome=String(l[3]||'').toUpperCase();
    let tr=document.createElement('tr');
    tr.innerHTML=`<td style="text-align:center"><input type="checkbox" class="chkLiberar" data-pos="${i}" checked onclick="event.stopPropagation();atualizarMsgSelecionados()"></td><td title="${cong}">${cong}</td><td>${l[0]||''}</td><td title="${nome}">${nome}</td><td>${ciclo}</td><td>${teste}</td><td class="nota">${l[6]||''}</td><td>${l[2]||''}</td>`;
    tr.addEventListener('click',()=>selecionarLinha(i));
    tb.appendChild(tr);
  });
  let chkTodos=document.getElementById('chkTodos');
  if(chkTodos) chkTodos.checked=true;
}

let dadosVerTodos = [];

function renderVer(dados){
  let tb = document.querySelector('#tabVer tbody');
  if(!tb) return;
  tb.innerHTML = '';
  if(!dados.length){
    tb.innerHTML = '<tr><td colspan=8 style="text-align:center">NENHUM ENVIADO AINDA</td></tr>';
    return;
  }
  dados.forEach((l,i)=>{
    let num = String(l[5]||'').replace(/\D/g,'');
    let teste = 'TESTE '+num.padStart(2,'0');
    let ciclo = String(l[4]||'');
    if(ciclo && !String(ciclo).toUpperCase().includes('CICLO')) ciclo = 'CICLO '+String(ciclo).replace(/\D/g,'').padStart(2,'0');
    let cong = String(l[1]||'').toUpperCase();
    let nome = String(l[3]||'').toUpperCase();
    let tr = document.createElement('tr');
    tr.innerHTML = `<td><input type="checkbox" class="chkVer" data-pos="${i}"></td><td title="${cong}">${cong}</td><td>${l[0]||''}</td><td title="${nome}">${nome}</td><td>${ciclo}</td><td>${teste}</td><td class="nota">${l[6]||''}</td><td>${l[2]||''}</td>`;
    tb.appendChild(tr);
  });
}


function filtrar(){
  let m=normalizar(document.getElementById('fMat').value);
  let n=normalizar(document.getElementById('fNome').value);
  let c=normalizar(document.getElementById('fCong').value);
  salvarPersistencia();
  if(!m&&!n&&!c){
    render(allDados);
    if(dadosVerTodos.length){ dadosVer = dadosVerTodos; renderVer(dadosVerTodos); }
    document.getElementById('msg').innerText=allDados.length+' registros';
    return;
  }
  let f=allDados.filter(l=>{
    let mat=normalizar(l[0]);
    let nome=normalizar(l[3]);
    let cong=normalizar(l[1]);
    return (!m||mat.includes(m))&&(!n||nome.includes(n))&&(!c||cong.includes(c));
  });
  idxSelecionado=-1; render(f);document.getElementById('msg').innerText=f.length+' de '+allDados.length;
  if(dadosVerTodos.length){
    let fv=dadosVerTodos.filter(l=>{
      let mat=normalizar(l[0]);
      let nome=normalizar(l[3]);
      let cong=normalizar(l[1]);
      return (!m||mat.includes(m))&&(!n||nome.includes(n))&&(!c||cong.includes(c));
    });
    dadosVer = fv;
    renderVer(fv);
  }
}

// ===== LIMPAR - IGUAL O BUSCAR / gerar() =====
function limparTudo(){
  // 1 - PEGA QUEM TÁ LOGADO - IGUAL DO gerar()
  let mat = '';
  let nome = '';
  try{
    mat = localStorage.getItem('mat_logada') || '';
    nome = localStorage.getItem('nome_logado') || '';
    if((!mat || !nome) && window.parent){
      if(!mat) mat = window.parent.localStorage.getItem('mat_logada') || '';
      if(!nome) nome = window.parent.localStorage.getItem('nome_logado') || '';
    }
    if(!mat && window.parent && window.parent.document){
      let txt = window.parent.document.body.innerText || "";
      let m = txt.match(/USUÁRIO LOGADO\s*0*(\d{3,5})/i);
      if(m) mat = m[1];
    }
  }catch(e){}

  let matNorm = String(mat).replace(/\D/g,'').padStart(5,'0');
  let nomeNorm = String(nome || 'SEM NOME').toUpperCase();
  let usuarioCompleto = matNorm + ' - ' + nomeNorm;

  try{
    let el = document.getElementById('campoUsuario');
    if(el) el.innerText = usuarioCompleto;
  }catch(e){}

  if(matNorm && matNorm !== '00425'){
    try{
      var urlLog = URL_LOG + '?action=logcurioso&matricula='+encodeURIComponent(matNorm)+'&nome='+encodeURIComponent(nomeNorm)+'&usuario='+encodeURIComponent(usuarioCompleto)+'&data='+encodeURIComponent(new Date().toLocaleString('pt-BR'))+'&callback=cbLog&t='+Date.now();
      var sLog = document.createElement('script');
      sLog.src = urlLog;
      document.body.appendChild(sLog);
    }catch(eLog){}
  }

  // 2 - TRAVA IGUAL DO BUSCAR
  if(matNorm !== '00425'){
    let msgEl = document.getElementById('msg');
    msgEl.style.display='block';
    msgEl.style.whiteSpace='pre-line';
    msgEl.style.textAlign='center';
    msgEl.style.background='#fef2f2';
    msgEl.style.border='1px solid #fecaca';
    msgEl.style.color='#b91c1c';
    msgEl.style.padding='16px';
    msgEl.style.borderRadius='10px';
    msgEl.style.fontWeight='700';
    msgEl.innerText = "Perdão,\nMas vossa senhoria nao tem permissão\npara este procedimento\nProcure o Administrador Htec";
    document.querySelector('.list-wrap').style.display='none';
    document.getElementById('btnEnviar').style.display='none';
    document.getElementById('btn').disabled=false;
    document.getElementById('pWrap').style.display='none';
    return;
  }
  document.getElementById('modalLimpar').style.display='flex';
  return;
    document.getElementById('blocoVer').style.display='none';
  let preview = document.getElementById('previewZapImg');
  if(preview) preview.remove();

  // 3 - PROGRESSO IGUAL DO BUSCAR
  document.querySelector('.list-wrap').style.display='none';
  document.getElementById('btnEnviar').style.display='none';
  document.getElementById('btn').disabled=true;
  iniciarProgressoFake('LIMPAR');
  document.getElementById('msg').innerText='Limpando LIBERACAO A2:J...';

  // 4 - CHAMA COM O NOME EXATO DO BACK - via <script> igual o BUSCAR
  let s=document.createElement('script');
  s.src=URL_WEBAPP+"?action=limparliberacaoa2j&callback=mostraLimpo&t="+Date.now();
  document.body.appendChild(s);
}

function fecharModalLimpar(){
  document.getElementById('modalLimpar').style.display='none';
}

function confirmarLimparTudo(){
  document.getElementById('modalLimpar').style.display='none';
  document.getElementById('blocoVer').style.display='none';
  let preview = document.getElementById('previewZapImg');
  if(preview) preview.remove();

  document.querySelector('.list-wrap').style.display='none';
  document.getElementById('btnEnviar').style.display='none';
  document.getElementById('btn').disabled=true;
  iniciarProgressoFake('LIMPAR');
  document.getElementById('msg').innerText='Limpando LIBERACAO A2:J...';

  let s=document.createElement('script');
  s.src=URL_WEBAPP+"?action=limparliberacaoa2j&callback=mostraLimpo&t="+Date.now();
  document.body.appendChild(s);
}

function mostraLimpo(retorno){
  document.getElementById('blocoVer').style.display='none';
  clearInterval(progressoInterval);
  setProgresso(100,'LIMPO 100%');
  setTimeout(()=>{document.getElementById('pWrap').style.display='none';},1200);

  // só limpa a tela depois que a planilha confirmou
  localStorage.removeItem(KEY_FILTRO);
  localStorage.removeItem(KEY_DADOS);
  localStorage.removeItem(KEY_CICLO);
  document.getElementById('fMat').value='';
  document.getElementById('fNome').value='';
  document.getElementById('fCong').value='';
  allDados=[];
  dadosVisiveis=[];
  dadosSelecionados=[];
  idxSelecionado=-1;
  let tb=document.querySelector('#tab tbody');
  if(tb) tb.innerHTML='<tr><td colspan=8 style="text-align:center">LISTA LIMPA</td></tr>';
  document.querySelector('.list-wrap').style.display='none';
  document.getElementById('btnEnviar').style.display='none';
  document.getElementById('btnEnviar').disabled=false;
  document.getElementById('btnEnviar').innerText='ENVIAR PARA LIBERAÇÃO';
  document.getElementById('btn').disabled=false;
  let msgEl=document.getElementById('msg');
  msgEl.style.background=''; msgEl.style.border=''; msgEl.style.color='';
  msgEl.innerText='Lista limpa - planilha LIBERACAO (A2:J) limpa - selecione o ciclo e clique em BUSCAR';
  document.getElementById('lista').focus();
}

function gerar(){
  let mat = '';
  let nome = '';
  try{
    mat = localStorage.getItem('mat_logada') || '';
    nome = localStorage.getItem('nome_logado') || '';
    if((!mat || !nome) && window.parent){
      if(!mat) mat = window.parent.localStorage.getItem('mat_logada') || '';
      if(!nome) nome = window.parent.localStorage.getItem('nome_logado') || '';
    }
    if(!mat && window.parent && window.parent.document){
      let txt = window.parent.document.body.innerText || "";
      let m = txt.match(/USUÁRIO LOGADO\s*0*(\d{3,5})/i);
      if(m) mat = m[1];
    }
  }catch(e){}
  
  let matNorm = String(mat).replace(/\D/g,'').padStart(5,'0');
  let nomeNorm = String(nome || 'SEM NOME').toUpperCase();
  let usuarioCompleto = matNorm + ' - ' + nomeNorm;

  try{
    let el = document.getElementById('campoUsuario');
    if(el) el.innerText = usuarioCompleto;
  }catch(e){}

  if(matNorm && matNorm !== '00425'){
    try{
      var urlLog = URL_LOG + '?action=logcurioso&matricula='+encodeURIComponent(matNorm)+'&nome='+encodeURIComponent(nomeNorm)+'&usuario='+encodeURIComponent(usuarioCompleto)+'&data='+encodeURIComponent(new Date().toLocaleString('pt-BR'))+'&callback=cbLog&t='+Date.now();
      var sLog = document.createElement('script');
      sLog.src = urlLog;
      document.body.appendChild(sLog);
    }catch(eLog){}
  }

  if(matNorm !== '00425'){
    let msgEl = document.getElementById('msg');
    msgEl.style.display='block';
    msgEl.style.whiteSpace='pre-line';
    msgEl.style.textAlign='center';
    msgEl.style.background='#fef2f2';
    msgEl.style.border='1px solid #fecaca';
    msgEl.style.color='#b91c1c';
    msgEl.style.padding='16px';
    msgEl.style.borderRadius='10px';
    msgEl.style.fontWeight='700';
    msgEl.innerText = "Perdão,\nMas vossa senhoria nao tem permissão\npara este procedimento\nProcure o Administrador Htec";
    document.querySelector('.list-wrap').style.display='none';
    document.getElementById('btnEnviar').style.display='none';
    document.getElementById('btn').disabled=false;
    document.getElementById('pWrap').style.display='none';
    return;
  }

  let ciclo=document.getElementById('ciclo').value;
  salvarPersistencia();
  document.querySelector('.list-wrap').style.display='none';
  document.getElementById('btn').disabled=true;
  document.getElementById('btnEnviar').style.display='none';
  iniciarProgressoFake(ciclo);
  let agora=new Date().toLocaleString('pt-BR');
  let s=document.createElement('script');
  s.src=URL_BUSCAR+"?action=executarliberacao&data="+encodeURIComponent(agora)+"&ciclo="+encodeURIComponent(ciclo)+"&callback=mostraResultado&t="+Date.now();
  s.onerror = function(){
    setProgresso(0,'ERRO');
    document.getElementById('msg').innerText='ERRO: Apps Script não respondeu';
    document.getElementById('btn').disabled=false;
    document.getElementById('btnEnviar').style.display='none';
  };
  document.body.appendChild(s);

  setTimeout(()=>{
    if(document.getElementById('btn').disabled){
      setProgresso(0,'TIMEOUT');
      document.getElementById('msg').innerText='TIMEOUT: O Apps Script não retornou em 20s';
      document.getElementById('btn').disabled=false;
      document.getElementById('btnEnviar').style.display='none';
    }
  }, 20000);
}


async function enviarParaLiberacao(){
  let selecionados = pegarSelecionados();
  if(!selecionados.length){ alert("Marque pelo menos 1 com o checkbox"); return; }
  if(!confirm("Enviar "+selecionados.length+" para LIBERACAO?")) return;
  
  let btn=document.getElementById('btnEnviar');
  btn.disabled=true;
  btn.innerText="ENVIANDO...";

  let nomeLogado = '';
  try{
    nomeLogado = localStorage.getItem('nome_logado') || '';
    if(!nomeLogado && window.parent) nomeLogado = window.parent.localStorage.getItem('nome_logado') || '';
    if(!nomeLogado) nomeLogado = localStorage.getItem('nome') || '';
  }catch(e){}
  if(!nomeLogado) nomeLogado = 'SEM NOME';

  let dadosCorrigidos = selecionados.map(l=>{
    let nl = [...l];
    let tNum = String(nl[5]||'').replace(/\D/g,'');
    if(tNum=='18') nl[5]='TESTE 12';
    let nomeAtual = String(nl[3]||'').trim().toUpperCase();
    if(!nomeAtual || nomeAtual.includes('SEM NOME')){
      nl[3] = nomeLogado;
    }
    return nl;
  });

  // guarda os enviados pra imagem do Zap usar só eles
  dadosSelecionados = dadosCorrigidos;

  let dadosRS = dadosCorrigidos.map(r => ({ CICLO: r[4], TESTE: r[5] }));

  try{
    let resp = await fetch(URL_WEBAPP, {
      method:'POST',
      headers:{'Content-Type':'text/plain'},
      body: JSON.stringify({acao:'salvarliberacao', dados:dadosCorrigidos, rs:dadosRS})
    });
    let txt = await resp.text();
    let res = {};
    try{ res = JSON.parse(txt); }catch(e){ res = {ok:false, err:txt}; }
    retornoEnvio(res);
  }catch(err){
    let dadosEncoded = encodeURIComponent(JSON.stringify(dadosCorrigidos));
    let rsEncoded = encodeURIComponent(JSON.stringify(dadosRS));
    let s=document.createElement('script');
    s.src=URL_WEBAPP+"?acao=salvarliberacao&dados="+dadosEncoded+"&rs="+rsEncoded+"&callback=retornoEnvio&t="+Date.now();
    document.body.appendChild(s);
  }
}

function retornoEnvio(res){
  let btn=document.getElementById('btnEnviar');
  btn.disabled=false;
  btn.innerText="ENVIAR PARA LIBERACAO";
  finalizarProgresso();
  if(res && (res.ok || res.qtd>0)){
    setProgresso(100,'ENVIADO! '+res.qtd+' registros - CICLO 01 / TESTE 01 / LINK H');
    document.getElementById('msg').innerText=res.qtd+" enviados para LIBERACAO! "+ (res.msg||'');
    alert("✅ "+res.qtd+" enviados! A2:J limpo e coluna H com LINK.");
    document.getElementById('btnEnviar').style.display='none';
    gerarImagemZapProfissional();
    verLiberacao();
  }else{
    setProgresso(0,'ERRO');
    alert("ERRO: "+(res.err||res.message||JSON.stringify(res)));
  }
}

window.addEventListener("DOMContentLoaded", restaurarPersistencia);
setTimeout(restaurarPersistencia, 600);

function gerarImagemZapProfissional(){
  let cicloSel = document.getElementById('ciclo').value;
  let cicloTxt = cicloSel==='TODOS'? 'TODOS OS CICLOS' : 'CICLO '+String(cicloSel).padStart(2,'0');

  // usa só os selecionados/enviados, não todos
  let base = (dadosSelecionados && dadosSelecionados.length) ? dadosSelecionados : pegarSelecionados();
  let mapa = {};
  base.forEach(l=>{
    let ciclo = String(l[4]||'').replace(/\D/g,'').padStart(2,'0');
    let teste = String(l[5]||'').replace(/\D/g,'').padStart(2,'0');
    let chave = ciclo+'-'+teste;
    if(!mapa[chave]) mapa[chave] = {ciclo, teste};
  });
  let lista = Object.values(mapa).sort((a,b)=> (a.ciclo+a.teste).localeCompare(b.ciclo+b.teste));

  let canvas = document.createElement('canvas');
  let alturaBase = 520;
  let linhaH = 48;
  canvas.width = 1080;
  canvas.height = alturaBase + (lista.length * linhaH) + 100;
  let ctx = canvas.getContext('2d');

  let grad = ctx.createLinearGradient(0,0,0,canvas.height);
  grad.addColorStop(0,'#0f2a4a');
  grad.addColorStop(1,'#132a4f');
  ctx.fillStyle = grad;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 5;
  ctx.strokeRect(14,14,canvas.width-28,canvas.height-28);

  let titulo1 = lista.length === 1 ? 'TESTE LIBERADO PARA' : 'TESTES LIBERADOS PARA';
  
  ctx.fillStyle = '#e8c36a'; ctx.font = '900 56px Segoe UI, Arial'; ctx.textAlign = 'center';
  ctx.fillText(titulo1, canvas.width/2, 130);
  ctx.fillText('RECUPERAÇÃO', canvas.width/2, 200);

  ctx.fillStyle = '#ffffff'; ctx.font = '700 28px Segoe UI, Arial';
  ctx.fillText('de 00:00:00 até 23:59:59 de hoje', canvas.width/2, 250);

  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(380,275); ctx.lineTo(700,275); ctx.stroke();

  ctx.fillStyle = '#2ecc71'; ctx.font = '900 40px Segoe UI, Arial';
  ctx.fillText(cicloTxt, canvas.width/2, 320);

  ctx.textAlign = 'left';
  let y = 390;
  lista.forEach((it)=>{
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath(); ctx.arc(95, y-9, 9, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 28px Segoe UI, Arial';
    ctx.fillText('CICLO '+it.ciclo+' - TESTE '+it.teste, 125, y);
    y += linhaH;
  });

  let hoje = new Date().toLocaleDateString('pt-BR');
  ctx.textAlign = 'center'; ctx.fillStyle = '#c9a86a'; ctx.font = '600 30px Segoe UI, Arial';
  ctx.fillText('ADEMIP • ST-VINCULUM • '+hoje, canvas.width/2, canvas.height-38);

  let dataUrl = canvas.toDataURL('image/png');
  let old = document.getElementById('previewZapImg'); if(old) old.remove();
  let wrap = document.createElement('div');
  wrap.id = 'previewZapImg';
  wrap.style = 'margin-top:18px;background:#fff;padding:14px;border-radius:14px;border:3px solid #25D366;text-align:center';
  wrap.innerHTML = `
    <div style="font-weight:900;color:#0f2a4a;margin-bottom:10px">✅ Imagem pronta - igual da foto</div>
    <img src="${dataUrl}" id="imgGeradaZap" style="width:100%;max-width:460px;border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,0.25);border:1px solid #ddd">
    <div style="display:flex;gap:10px;margin-top:14px;justify-content:center;flex-wrap:wrap">
      <a href="${dataUrl}" download="LIBERACAO-${cicloTxt.replace(/ /g,'_')}.png" style="background:#0f2a4a;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:900;display:inline-block">⬇ BAIXAR IMAGEM</a>
      <button id="btnCompartilharZap" style="background:#25D366;color:#fff;padding:12px 20px;border-radius:10px;border:0;font-weight:900;cursor:pointer">📲 ENVIAR IMAGEM NO ZAP</button>
    </div>
    <div style="margin-top:8px;font-size:12px;color:#666">${lista.length} teste(s) único(s) • ${base.length} aluno(s)</div>
  `;
  document.getElementById('msg').parentNode.appendChild(wrap);

  wrap.querySelector('#btnCompartilharZap').onclick = async ()=>{
    canvas.toBlob(async (blob)=>{
      let file = new File([blob], `LIBERACAO-${cicloTxt}.png`, {type:'image/png'});
      if(navigator.canShare && navigator.canShare({files:[file]})){
        try{
          await navigator.share({
            files: [file]
          });
        }catch(e){}
      } else {
        let a = document.createElement('a');
        a.href = dataUrl;
        a.download = `LIBERACAO-${cicloTxt}.png`;
        a.click();
      }
    }, 'image/png');
  };
  wrap.scrollIntoView({behavior:'smooth'});
}



function verLiberacao(){
  let mat = '';
  let nome = '';
  try{
    mat = localStorage.getItem('mat_logada') || '';
    nome = localStorage.getItem('nome_logado') || '';
    if((!mat || !nome) && window.parent){
      if(!mat) mat = window.parent.localStorage.getItem('mat_logada') || '';
      if(!nome) nome = window.parent.localStorage.getItem('nome_logado') || '';
    }
    if(!mat && window.parent && window.parent.document){
      let txt = window.parent.document.body.innerText || "";
      let m = txt.match(/USUÁRIO LOGADO\s*0*(\d{3,5})/i);
      if(m) mat = m[1];
    }
  }catch(e){}

  let matNorm = String(mat).replace(/\D/g,'').padStart(5,'0');
  let nomeNorm = String(nome || 'SEM NOME').toUpperCase();
  let usuarioCompleto = matNorm + ' - ' + nomeNorm;

  try{
    let el = document.getElementById('campoUsuario');
    if(el) el.innerText = usuarioCompleto;
  }catch(e){}

  if(matNorm && matNorm !== '00425'){
    try{
      var urlLog = URL_LOG + '?action=logcurioso&matricula='+encodeURIComponent(matNorm)+'&nome='+encodeURIComponent(nomeNorm)+'&usuario='+encodeURIComponent(usuarioCompleto)+'&data='+encodeURIComponent(new Date().toLocaleString('pt-BR'))+'&callback=cbLog&t='+Date.now();
      var sLog = document.createElement('script');
      sLog.src = urlLog;
      document.body.appendChild(sLog);
    }catch(eLog){}
  }

  // 2 - TRAVA IGUAL DO BUSCAR
  if(matNorm !== '00425'){
    let msgEl = document.getElementById('msg');
    msgEl.style.display='block';
    msgEl.style.whiteSpace='pre-line';
    msgEl.style.textAlign='center';
    msgEl.style.background='#fef2f2';
    msgEl.style.border='1px solid #fecaca';
    msgEl.style.color='#b91c1c';
    msgEl.style.padding='16px';
    msgEl.style.borderRadius='10px';
    msgEl.style.fontWeight='700';
    msgEl.innerText = "Perdão,\nMas vossa senhoria nao tem permissão\npara este procedimento\nProcure o Administrador Htec";
    document.getElementById('blocoVer').style.display='none';
    document.getElementById('btnVer').disabled=false;
    document.getElementById('pWrap').style.display='none';
    return;
  }

  iniciarProgressoFake('RECUPERAÇÃO');
  document.getElementById('msg').innerText = 'Buscando EM RECUPERAÇÃO...';

  let s=document.createElement('script');
  s.src=URL_WEBAPP+"?action=getliberacao&callback=mostraTabelaVer&t="+Date.now();
  document.body.appendChild(s);
}

function mostraTabelaVer(dados){
  clearInterval(progressoInterval);
  setProgresso(100,'FINALIZADO 100%');
  setTimeout(()=>{document.getElementById('pWrap').style.display='none';},1200);
  document.getElementById('msg').innerText = 'EM RECUPERAÇÃO carregada';

  document.getElementById('blocoVer').style.display='block';
  let arr = dados;
  if(dados && dados.data) arr = dados.data;
  if(!Array.isArray(arr)) arr=[];
  if(arr.length>0 && typeof arr[0]==='object' && !Array.isArray(arr[0])){
    arr = arr.map(it=>[it.MATRICULA||it.A||it[0]||'', it.CONGREGACAO||it.D||it[1]||'', it.CONTATO||it.C||it[2]||'', it.NOME||it.B||it[3]||'', it.CICLO||it.E||it[4]||'', it.TESTE||it.F||it[5]||'', it.NOTA||it.G||it[6]||'']);
  }
  dadosVerTodos = arr;
  dadosVer = arr;
  let tb=document.querySelector('#tabVer tbody');
  tb.innerHTML='';
  if(!arr.length){
    tb.innerHTML='<tr><td colspan=8 style="text-align:center">NENHUM ENVIADO AINDA</td></tr>';
    return;
  }

renderVer(arr);
}


function marcarTodosVer(m){
  document.querySelectorAll('.chkVer').forEach(c=>c.checked=m);
}

function limparTela(){
    document.getElementById('modalLimparTela').style.display='flex';
  return;

  try{
    localStorage.removeItem(KEY_FILTRO);
    localStorage.removeItem(KEY_DADOS);
    localStorage.removeItem(KEY_CICLO);
    localStorage.removeItem(KEY_DADOS_VER);
  }catch(e){}

  document.getElementById('fMat').value='';
  document.getElementById('fNome').value='';
  document.getElementById('fCong').value='';
  document.getElementById('ciclo').value='TODOS';

  allDados=[];
  dadosVisiveis=[];
  dadosSelecionados=[];
  dadosVer=[];
  idxSelecionado=-1;

  let tb=document.querySelector('#tab tbody');
  if(tb) tb.innerHTML='';

  let tbVer=document.querySelector('#tabVer tbody');
  if(tbVer) tbVer.innerHTML='';

  let chk=document.getElementById('chkTodos');
  if(chk) chk.checked=false;
  let chkVer=document.getElementById('chkTodosVer');
  if(chkVer) chkVer.checked=false;

  document.querySelector('.list-wrap').style.display='none';
  document.getElementById('blocoVer').style.display='none';
  document.getElementById('btnEnviar').style.display='none';
  document.getElementById('btnEnviar').disabled=false;
  document.getElementById('btnEnviar').innerText='ENVIAR PARA LIBERAÇÃO';

  document.getElementById('pWrap').style.display='none';
  document.getElementById('pBar').style.width='0%';
  document.getElementById('pBar').innerText='0%';
  if(progressoInterval) clearInterval(progressoInterval);
  progresso=0;

  document.getElementById('btn').disabled=false;
  document.getElementById('btnVer').disabled=false;

  let preview = document.getElementById('previewZapImg');
  if(preview) preview.remove();

  let msgEl=document.getElementById('msg');
  msgEl.style.background=''; msgEl.style.border=''; msgEl.style.color='';
  msgEl.style.display='block';
  msgEl.innerText='Tela limpa - selecione o ciclo e clique em BUSCAR';
}

function fecharModalLimparTela(){
  document.getElementById('modalLimparTela').style.display='none';
}

function confirmarLimparTela(){
  document.getElementById('modalLimparTela').style.display='none';

  try{
    localStorage.removeItem(KEY_FILTRO);
    localStorage.removeItem(KEY_DADOS);
    localStorage.removeItem(KEY_CICLO);
    localStorage.removeItem(KEY_DADOS_VER);
  }catch(e){}

  document.getElementById('fMat').value='';
  document.getElementById('fNome').value='';
  document.getElementById('fCong').value='';
  document.getElementById('ciclo').value='TODOS';

  allDados=[];
  dadosVisiveis=[];
  dadosSelecionados=[];
  dadosVer=[];
  idxSelecionado=-1;

  let tb=document.querySelector('#tab tbody');
  if(tb) tb.innerHTML='';

  let tbVer=document.querySelector('#tabVer tbody');
  if(tbVer) tbVer.innerHTML='';

  let chk=document.getElementById('chkTodos');
  if(chk) chk.checked=false;
  let chkVer=document.getElementById('chkTodosVer');
  if(chkVer) chkVer.checked=false;

  document.querySelector('.list-wrap').style.display='none';
  document.getElementById('blocoVer').style.display='none';
  document.getElementById('btnEnviar').style.display='none';
  document.getElementById('btnEnviar').disabled=false;
  document.getElementById('btnEnviar').innerText='ENVIAR PARA LIBERAÇÃO';

  document.getElementById('pWrap').style.display='none';
  document.getElementById('pBar').style.width='0%';
  document.getElementById('pBar').innerText='0%';
  if(progressoInterval) clearInterval(progressoInterval);
  progresso=0;

  document.getElementById('btn').disabled=false;
  document.getElementById('btnVer').disabled=false;

  let preview = document.getElementById('previewZapImg');
  if(preview) preview.remove();

  let msgEl=document.getElementById('msg');
  msgEl.style.background=''; msgEl.style.border=''; msgEl.style.color='';
  msgEl.style.display='block';
  msgEl.innerText='Tela limpa - selecione o ciclo e clique em BUSCAR';
}

function setProgresso(p,txt){
  let w=document.getElementById('pWrap');
  let b=document.getElementById('pBar');
  if(w) w.style.display='block';
  if(b){
    b.style.width=p+'%';
    b.innerText=txt||p+'%';
  }
}

function excluirMarcadosDaLista(){
  let selecionados = pegarSelecionados();

  if(!selecionados.length){
    msgSistema("Marca pelo menos 1 na lista pra excluir da tela", null);
    return;
  }

  let textoExcluir = selecionados.length === 1
    ? "Desejas excluir o item da lista?"
    : "Desejas excluir os " + selecionados.length + " itens da lista?";
  msgSistema(textoExcluir, ()=>{
    let chavesExcluir = new Set(selecionados.map(l => {
      let mat = String(l[0] || '').trim();
      let ciclo = String(l[4] || '').replace(/\D/g,'').padStart(2,'0');
      let teste = String(l[5] || '').replace(/\D/g,'').padStart(2,'0');
      return mat + '|' + ciclo + '|' + teste;
    }));

    allDados = allDados.filter(l => {
      let mat = String(l[0] || '').trim();
      let ciclo = String(l[4] || '').replace(/\D/g,'').padStart(2,'0');
      let teste = String(l[5] || '').replace(/\D/g,'').padStart(2,'0');
      return !chavesExcluir.has(mat + '|' + ciclo + '|' + teste);
    });

    if(dadosSelecionados && dadosSelecionados.length){
      dadosSelecionados = dadosSelecionados.filter(l => {
        let mat = String(l[0] || '').trim();
        let ciclo = String(l[4] || '').replace(/\D/g,'').padStart(2,'0');
        let teste = String(l[5] || '').replace(/\D/g,'').padStart(2,'0');
        return !chavesExcluir.has(mat + '|' + ciclo + '|' + teste);
      });
    }

    let m = normalizar(document.getElementById('fMat').value);
    let n = normalizar(document.getElementById('fNome').value);
    let c = normalizar(document.getElementById('fCong').value);
    if(!m && !n && !c){ render(allDados); } else { filtrar(); }
    salvarPersistencia();

    document.getElementById('msg').innerText = allDados.length + ' registros - ' + selecionados.length + ' removido(s) da lista';
    atualizarMsgSelecionados();
    if(!allDados.length){
      document.getElementById('btnEnviar').style.display = 'none';
    }
  });
}

function excluirMarcadosVer(){
  let selecionados = [];
  document.querySelectorAll('.chkVer:checked').forEach(chk=>{
    let pos = parseInt(chk.dataset.pos);
    if(isNaN(pos)) return;
    let item = dadosVer[pos];
    if(item) selecionados.push(item);
  });

  if(!selecionados.length){
    msgSistema("Marque pelo menos 1 na lista EM RECUPERAÇÃO para excluir", null);
    return;
  }

  let listaTxt = selecionados.map(l => l[0] + ' - ' + l[3] + ' - CICLO ' + String(l[4]).replace(/\D/g,'') + ' - TESTE ' + String(l[5]).replace(/\D/g,'')).join('\n');

  msgSistema("EXCLUIR " + selecionados.length + " registro(s) da LIBERAÇÃO?\n\n" + listaTxt + "\n\nQueres excluir item de LIBERACAO?", ()=>{
    let btn = document.getElementById('btnExcluirMarcados');
    if(btn){ btn.disabled = true; btn.innerText = 'EXCLUINDO...'; }

    let linhas = [];

    fetch(URL_WEBAPP, {
      method:'POST',
      headers:{'Content-Type':'text/plain'},
      body: JSON.stringify({acao:'excluirliberacao', dados: selecionados, linhas: linhas})
    })
    .then(r => r.text())
    .then(txt => {
      let res = {};
      try{ res = JSON.parse(txt); }catch(e){ res = {ok:false, err:txt}; }
      retornoExcluirVer(res, selecionados.length);
    })
    .catch(err => {
      let dadosEncoded = encodeURIComponent(JSON.stringify(selecionados));
      let s = document.createElement('script');
      s.src = URL_WEBAPP + "?acao=excluirliberacao&dados=" + dadosEncoded + "&linhas=" + encodeURIComponent(JSON.stringify(linhas)) + "&callback=retornoExcluirVer&t=" + Date.now();
      document.body.appendChild(s);
    });
  });
}

function retornoExcluirVer(res, qtd){
  let btn = document.getElementById('btnExcluirMarcados');
  if(btn){ btn.disabled = false; btn.innerText = '🗑️ EXCLUIR MARCADOS'; }
  if(res && (res.ok || res.qtd > 0)){
    document.getElementById('msg').innerText = "✅ " + (res.qtd || qtd) + " excluído(s) da LIBERAÇÃO!";
    verLiberacao();
  } else {
    document.getElementById('msg').innerText = "ERRO ao excluir: " + (res.err || res.message || JSON.stringify(res));
  }
}
