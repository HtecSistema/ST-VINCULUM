// VERIFICA VERSÃO E PERGUNTA SE QUER ATUALIZAR - DEPOIS DO LOGIN
async function verificarVersaoNova(){
  try{
    let r;
    try{ 
      r = await fetch('versao.json?v='+Date.now(), {cache:'no-store'}); 
      if(!r.ok) throw 0; 
    } catch(e){ 
      r = await fetch('version.json?v='+Date.now(), {cache:'no-store'}); 
    }
    const j = await r.json();
    let atual = localStorage.getItem('v_sistema');
    if(!atual){
      localStorage.setItem('v_sistema', j.versao);
      return;
    }
    if(atual !== j.versao){
      // MOSTRA O MODAL PERGUNTANDO
      mostrarModalAtualizar(j.versao, atual);
    }
  }catch(e){}
}

function mostrarModalAtualizar(nova, atual){
  let old = document.getElementById('modalAtualizar');
  if(old) old.remove();
  let div = document.createElement('div');
  div.id = 'modalAtualizar';
  div.style = 'position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:100006;display:flex;align-items:center;justify-content:center;padding:20px';
  div.innerHTML = `
  <div style="background:#1E293B;border:1px solid #334155;border-radius:16px;padding:24px 20px;max-width:380px;width:100%;text-align:center;font-family:sans-serif;box-shadow:0 10px 30px rgba(0,0,0,0.5)">
    <div style="font-size:32px">🔄</div>
    <div style="font-size:16px;font-weight:900;color:#F1F5F9;margin:10px 0">Nova versão disponível!</div>
    <div style="font-size:13px;color:#94A3B8;line-height:1.5;text-align:center">
      Versão atual: <b style="color:#fca5a5">${atual}</b><br>
      Nova versão: <b style="color:#22c55e">${nova}</b><br><br>
      Quer atualizar agora?
    </div>
    <div style="display:flex;gap:10px;margin-top:20px">
      <button onclick="atualizarAgora('${nova}')" style="flex:1;background:#16a34a;color:white;border:0;padding:14px;border-radius:10px;font-weight:900;cursor:pointer;font-size:14px">SIM, ATUALIZAR</button>
      <button onclick="document.getElementById('modalAtualizar').remove()" style="flex:1;background:#475569;color:white;border:0;padding:14px;border-radius:10px;font-weight:900;cursor:pointer;font-size:14px">NÃO, DEPOIS</button>
    </div>
  </div>`;
  document.body.appendChild(div);
}

async function atualizarAgora(nova){
  localStorage.setItem('v_sistema', nova);
  if('caches' in window){
    const ks = await caches.keys();
    await Promise.all(ks.map(n=>caches.delete(n)));
  }
  // LIMPA TUDO DO SERVICE WORKER
  if('serviceWorker' in navigator){
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map(r=>r.unregister()));
  }
  location.reload(true);
}


const API_URL = 'https://script.google.com/macros/s/AKfycbxLXw-nu5oXXtjE8HKik_W_bbT9CGjTNJWw-dUm4wWYv-hjcz1dOhMHLxoUTRHGJA3D0A/exec';
const API_LOG = 'https://script.google.com/macros/s/AKfycbz94-3iCkeVDD7Za2XAYzYL7BtCM3rWWMxGc_9kL-xtpnRoog91IR4KmqgWzLXYHIsb/exec';
const API_MANUT = 'https://script.google.com/macros/s/AKfycbz94-3iCkeVDD7Za2XAYzYL7BtCM3rWWMxGc_9kL-xtpnRoog91IR4KmqgWzLXYHIsb/exec';
// ===== 1 - ADICIONA API CONSULTA =====
const API_CONSULTA = 'https://script.google.com/macros/s/AKfycbwUIspP7xB_InyXoNNDLchbqe3JcVcxObtTxZkd8ho9a6oH0CXPwwY8vvk4Ymofp_gg/exec';

let cacheConsulta = [];
async function apiGet(a,p={}){p.t=Date.now();const u=API_URL+'?action='+a+'&'+new URLSearchParams(p);const r=await fetch(u,{cache:'no-store'});const t=await r.text();try{return JSON.parse(t)}catch{return{result:'ok',data:[]}}}
async function apiLog(a,p={}){p.t=Date.now();const u=API_LOG+'?action='+a+'&'+new URLSearchParams(p);fetch(u,{mode:'no-cors',cache:'no-store'});return {result:'ok'};}
async function apiManut(a,p={}){p.t=Date.now();const u=API_MANUT+'?action='+a+'&'+new URLSearchParams(p);const r=await fetch(u,{cache:'no-store'});const t=await r.text();try{return JSON.parse(t)}catch{return[]}}
let cacheDados = []; let cachePendentes = []; let usuarioLogado = null; let jaEnviou = false; let modoPreCadastro = false; let modoNovoAluno = false;
let cacheListaUsuarios = [];
if(sessionStorage.getItem("logado") === "true"){ mostrarSistema(); }

function formatarMatricula(el){ let v = (el.value||'').trim().replace(/\D/g,''); if(v) el.value = v.padStart(5,'0').toUpperCase(); }
function formatarMatriculaAoDigitar(el){ let v = (el.value||'').replace(/\D/g,''); if(v.length>5) v = v.slice(-5); el.value = v? v.padStart(5,'0') : ''; }
function formatarCPF(el){ let v = el.value.replace(/\D/g,'').slice(0,11); if(v.length>9) v = v.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4"); else if(v.length>6) v = v.replace(/(\d{3})(\d{3})(\d{1,3})/, "$1.$2.$3"); else if(v.length>3) v = v.replace(/(\d{3})(\d{1,3})/, "$1.$2"); el.value = v; }
function validarCPF(cpf){ cpf = cpf.replace(/\D/g,''); if(cpf.length!=11 || /^(\d)\1{10}$/.test(cpf)) return false; let s=0; for(let i=0;i<9;i++) s+=parseInt(cpf.charAt(i))*(10-i); let r=11-(s%11); if(r==10||r==11) r=0; if(r!=parseInt(cpf.charAt(9))) return false; s=0; for(let i=0;i<10;i++) s+=parseInt(cpf.charAt(i))*(11-i); r=11-(s%11); if(r==10||r==11) r=0; if(r!=parseInt(cpf.charAt(10))) return false; return true; }
async function carregarPendentes(){ try{ document.getElementById('cadastro-novo-info').innerText = "⏳ Carregando Pendentes..."; let res = await apiGet('todosPendentes'); cachePendentes = res.data || []; document.getElementById('cadastro-novo-info').innerText = `✅ ${cachePendentes.length} pendentes - Clique para selecionar`; mostrarListaPendentes(cachePendentes); }catch(e){ document.getElementById('cadastro-novo-info').innerText = "❌ Erro ao carregar Pendentes"; } }

function mostrarListaPendentes(lista){
  let listaDiv = document.getElementById('lista-nomes-pendentes');
  if(!lista || lista.length==0){
    listaDiv.innerHTML="<div style='padding:8px;color:#94A3B8'>Nenhum pendente</div>";
    listaDiv.style.display='block';
    return;
  }
  cachePendentes = lista;
  listaDiv.innerHTML = lista.slice(0,200).map(f=> {
    let mat = String(f.Matricula||'').padStart(5,'0');
    return `<div onclick="selecionarPendente('${mat}')" style='padding:10px;border-bottom:1px solid #334155;cursor:pointer;font-size:12px;text-align:left'><b>${mat}</b> - ${f.Nome||''}<br><small style='color:#94A3B8'>${f.congregacao||f.Congregacao||''} | ${f.WhatsApp||''} | CPF: ${f.CPF||''}</small></div>`;
  }).join('');
  listaDiv.style.display='block';
}

async function buscarNome(){
  let mat = (document.getElementById('matricula').value||'').trim().toUpperCase();
  if(!mat) return;
  if(modoPreCadastro){
    if(cachePendentes.length===0) await carregarPendentes();
    let matFmt = mat.padStart(5,'0');
    let achado = cachePendentes.find(x=> String(x.Matricula||x.B||'').padStart(5,'0')===matFmt );
    if(achado){
      document.getElementById('nome').value = String(achado.Nome||achado.C||'').toUpperCase();
      document.getElementById('cpfPendente').value = achado.CPF? achado.CPF : '';
      formatarCPF(document.getElementById('cpfPendente'));
      document.getElementById('cadastro-novo-info').innerHTML = `✅ Selecionado: <b>${achado.Nome}</b><br>Mat: ${matFmt} | ${achado.Congregacao||''} | CPF: ${achado.CPF||'vazio - digite'}`;
      document.getElementById('resultado-cadastro-novo').innerHTML = `<div style='padding:8px;background:#0F172A;border:1px solid #334155;border-radius:6px;font-size:12px;color:#F1F5F9'>Confirme o CPF e clique em SALVAR</div>`;
    }else{
      document.getElementById('cadastro-novo-info').innerText = "Matrícula não encontrada em Pendentes. Selecione na lista abaixo";
      mostrarListaPendentes(cachePendentes);
    }
    return;
  }
  if(cacheDados.length===0){
    try{
      document.getElementById('nome').value='BUSCANDO...';
      let res = await apiGet('todos');
      cacheDados = res.data||[];
    }catch(e){
      document.getElementById('nome').value='';
      return;
    }
  }
  let achado = cacheDados.find(x=>{
    let m = String(x.Matricula||x.MATRICULA||x.G||x.B||'').toUpperCase().trim().padStart(5,'0');
    return m===mat.padStart(5,'0');
  });
  if(achado){
    let nome = achado.Nome||achado.NOME||achado.D||'';
    document.getElementById('nome').value = String(nome).toUpperCase();
    localStorage.setItem('mat_logada', mat.padStart(5,'0'));
    localStorage.setItem('nome_logado', String(nome).toUpperCase());
    document.getElementById('erro-login').style.display='none';
  }else{
    document.getElementById('nome').value='MATRICULA INEXISTE';
    document.getElementById('erro-login').innerHTML='MATRICULA INEXISTE';
    document.getElementById('erro-login').style.display='block';
  }
}

async function logar(){
  const mat = (document.getElementById('matricula').value||'').trim().toUpperCase().padStart(5,'0');
  const sen = (document.getElementById('senha').value||'').trim().toUpperCase();
  if(!mat){ mostrarErro('DIGITE A MATRICULA'); return; }
  if(!sen){ mostrarErro('DIGITE A SENHA'); return; }
  try{
    let controller = new AbortController();
    setTimeout(()=>controller.abort(), 2500);
    let rManut = await fetch(`${API_MANUT}?action=getmanutencao&t=${Date.now()}`, {cache:'no-store', signal: controller.signal});
    let listaManut = await rManut.json();
    if(Array.isArray(listaManut)){
      let emManut = listaManut.find(x => {
        let st = String(x.status||x.Status||'').toUpperCase().includes('MANUTENCAO');
        let tp = String(x.tipo||x.TipoCiclo||x.Tipo||'').toUpperCase().includes('SISTEMA GERAL');
        return st && tp;
      });
      if(emManut){
        if(mat !== '00425'){
          mostrarErro(`🛠️ SISTEMA EM MANUTENÇÃO<br>POR GENTILEZA, TENTE MAIS TARDE`);
          return;
        }
      }
    }
  }catch(e){}
  try{
    if(cacheDados.length===0){ let res = await apiGet('todos'); cacheDados = res.data||[]; }
    window.cacheDados = cacheDados;
    let achado = null;
    let entrouComCodigo = false;
    achado = cacheDados.find(x=>{
      let m = String(x.Matricula||x.MATRICULA||x.G||x.B||'').toUpperCase().trim().padStart(5,'0');
      if(m !== mat) return false;
      let s = String(x.Senha||x.senha||x.SENHA||x.AL||x.al||'').toUpperCase().trim();
      let codigoAO = String(x.Temporario||x.temporario||x.TEMPORARIO||'').toUpperCase().trim();
      if(sen === s) return true;
      if(codigoAO !== '' && sen === codigoAO){
      entrouComCodigo = true;
        return true;
      }
      return false;
    });
    if(achado){
      usuarioLogado = achado;
      window.usuarioLogado = achado;
      sessionStorage.setItem("logado", "true");
      localStorage.setItem("logado", "true");
      localStorage.setItem('mat_logada', mat);


      let nome = achado.Nome||achado.NOME||achado.D||'';
      localStorage.setItem('nome_logado', String(nome).toUpperCase());
      let cod = achado.Codigo||achado.CODIGO||achado.A||'';
      apiLog('logAcesso',{matricula:mat, nome:String(nome).toUpperCase(), codigo:cod});
      if(entrouComCodigo){
        try{
          await apiGet('marcarAcessoRealizado', {matricula: mat});
          cacheDados = [];
        }catch(e){}
      }
      mostrarSistema();
    } else {
      mostrarErro('SENHA NÃO CONFERE');
    }
  }catch(e){
    mostrarErro('ERRO AO BUSCAR: '+e.message);
  }
}


function mostrarErro(msg){ let el=document.getElementById('erro-login'); el.innerHTML=msg; el.style.display='block'; }

function limparCampos_ORIG(){ 
document.getElementById('matricula').value=''; 
document.getElementById('nome').value=''; 
document.getElementById('senha').value=''; 
document.getElementById('senha').type='password'; 
document.getElementById('senha').style.background='#0F172A'; 
document.getElementById('senha').style.color='#F1F5F9'; 
document.getElementById('senha').style.border='1px solid #334155'; 
document.getElementById('senha').style.fontWeight='400'; 
document.getElementById('senha').style.fontSize='14px'; 
document.getElementById('erro-login').style.display='none'; 
document.getElementById('box-primeiro-acesso').style.display='none'; 
document.getElementById('box-cadastro-novo').style.display='none'; 
document.getElementById('box-novo-aluno').style.display='none'; 
document.getElementById('link-primeiro').style.display='flex'; 
document.getElementById('link-cadastro-novo').style.display='flex'; 
document.getElementById('link-novo-aluno').style.display='flex'; 
document.getElementById('nome').readOnly = true; 
document.getElementById('nome').style.background = "#1E293B"; 
document.getElementById('nome').style.color = "#94A3B8"; 
document.getElementById('nome').style.border = "1px solid #334155"; 
modoPreCadastro = false; 
modoNovoAluno = false; 
document.getElementById('matricula').placeholder = "MATRÍCULA"; 
document.getElementById('matricula').focus(); 
}

function limparCampos(){ limparCampos_ORIG(); document.getElementById('box-master').style.display='none'; document.getElementById('box-masterlista').style.display='none'; document.getElementById('link-master').style.display='none'; document.getElementById('link-masterlista').style.display='none'; document.getElementById('sep-master').style.display='none'; document.getElementById('sep-masterlista').style.display='none'; document.getElementById('senhamaster').value=''; document.getElementById('senhaMasterLista').value=''; document.getElementById('matriculanova').value=''; document.getElementById('novonomenovo').value=''; document.getElementById('senhanova').value=''; document.getElementById('contato').value=''; document.getElementById('statusMaster5').innerHTML=''; document.getElementById('statusMasterLista').innerHTML=''; let v = document.getElementById('matricula').value.replace(/\D/g,'').padStart(5,'0'); if(["00425","00001"].includes(v)){ document.getElementById('link-master').style.display='flex'; document.getElementById('sep-master').style.display='block'; } if(["00425","00001","05891"].includes(v)){ document.getElementById('link-masterlista').style.display='flex'; document.getElementById('sep-masterlista').style.display='block'; } }

function enviarParaForm(){ 
  let mat = localStorage.getItem('mat_logada')||''; 
  if(!mat) return;
  let u = window.usuarioLogado || usuarioLogado || null;
  let dados = u ? {
    matricula: String(u.Matricula||mat).toUpperCase(),
    nome: String(u.Nome||u.NOME||'').toUpperCase(),
    congregacao: String(u.Congregacao||u.CONGREGACAO||'').toUpperCase(),
    sexo: String(u.Sexo||'').toUpperCase(),
    batagua: String(u.BatAgua||u.Batismo||u.BATISMO||'').toUpperCase(),
    funcaoEcles: String(u.Funcao||u.FuncaoEclesiastica||'').toUpperCase(),
    funcaoCong: String(u.FuncaoCong||u.FuncaoCongregacao||'').toUpperCase(),
    whatsapp: String(u.WhatsApp||u.Zap||''),
    ciclo: String(u.Ciclo||'4 LEIS ESPIRITUAIS').toUpperCase()
  } : {matricula:mat, nome: localStorage.getItem('nome_logado')||''};

  document.querySelectorAll('iframe[id^="frame-"]').forEach(f=>{
    try{ f.contentWindow.postMessage({tipo:'LOGIN_DADOS', dados:dados}, '*'); }catch(e){}
  });
  jaEnviou = true; 
}

function abrirAvisoEntradaRoxo(){ document.getElementById('aviso-entrada-roxo').style.display='flex'; }
function fecharAvisoEntradaRoxo(){ document.getElementById('aviso-entrada-roxo').style.display='none'; jaEnviou=false; setTimeout(enviarParaForm, 300); }
function abrirAvisoEntradaLaranja(){ document.getElementById('aviso-entrada-laranja').style.display='flex'; }
function fecharAvisoEntradaLaranja(){ document.getElementById('aviso-entrada-laranja').style.display='none'; jaEnviou=false; setTimeout(enviarParaForm, 300); }
function abrirAvisoEntradaVerde(){ document.getElementById('aviso-entrada-verde').style.display='flex'; }
function fecharAvisoEntradaVerde(){ document.getElementById('aviso-entrada-verde').style.display='none'; jaEnviou=false; setTimeout(enviarParaForm, 300); }
function abrirAvisoEntradaPendente(){ document.getElementById('aviso-entrada-pendente').style.display='flex'; }
function fecharAvisoEntradaPendente(){ document.getElementById('aviso-entrada-pendente').style.display='none'; modoPreCadastro = true; modoNovoAluno = false; document.getElementById('box-cadastro-novo').style.display='block'; document.getElementById('link-cadastro-novo').style.display='none'; document.getElementById('link-primeiro').style.display='none'; document.getElementById('link-novo-aluno').style.display='none'; document.getElementById('link-master').style.display='none'; document.getElementById('link-masterlista').style.display='none'; document.getElementById('sep-master').style.display='none'; document.getElementById('sep-masterlista').style.display='none'; document.getElementById('nome').readOnly = false; document.getElementById('nome').style.background = "#0F172A"; document.getElementById('nome').style.color = "#F1F5F9"; document.getElementById('nome').style.border = "1px solid #334155"; document.getElementById('nome').placeholder = "DIGITE PARA FILTRAR POR NOME"; document.getElementById('nome').value = ""; document.getElementById('matricula').placeholder = "MATRÍCULA DE PENDENTES"; document.getElementById('cpfPendente').value=""; document.getElementById('erro-login').style.display='none'; carregarPendentes(); document.getElementById('matricula').focus(); }

function mostrarSistema(){
  document.getElementById("tela-login").style.display = "none";
  document.getElementById("sistema").style.display = "flex";
  let matLogada = (localStorage.getItem('mat_logada')||'').trim();
  let nomeLogado = (localStorage.getItem('nome_logado')||'').trim();
  let matFmt = String(matLogada).padStart(5,'0');
  document.getElementById("user-display").innerText = matFmt + ' - ' + nomeLogado;

  // --- SÓ ESSES 3 VEEM A PASTA ADMINISTRAÇÃO ---
  const adms = ['00425', '00001'];
  const ehAdm = adms.includes(matFmt);

  let grupoAdmin = document.getElementById('grupo-admin');
  if(grupoAdmin) grupoAdmin.style.display = ehAdm ? 'block' : 'none';

  let btnAcessoUsuario = document.getElementById('btn-acesso-usuario');
  if(btnAcessoUsuario) btnAcessoUsuario.style.display = ehAdm ? 'flex' : 'none';

  let btnMovimentoAdm = document.getElementById('btn-movimento-adm');
  if(btnMovimentoAdm) btnMovimentoAdm.style.display = ehAdm ? 'flex' : 'none';

  let btnManut = document.getElementById('btn-manutencao');
  if(btnManut) btnManut.style.display = ehAdm ? 'flex' : 'none';

  let iframe = document.getElementById('tela-Cadastro.html');
  if(iframe){
    iframe.onload = function(){ jaEnviou = false; setTimeout(enviarParaForm, 800); };
  }
  let tipo = localStorage.getItem('tipo_acesso') || 'padrao';
  setTimeout(()=>{
    if(tipo === 'roxo') abrirAvisoEntradaRoxo();
    else if(tipo === 'laranja') abrirAvisoEntradaLaranja();
    else if(tipo === 'verde') abrirAvisoEntradaVerde();
    else { jaEnviou=false; setTimeout(enviarParaForm, 300); }
  }, 1200);
  setInterval(()=>{ document.getElementById('hora-atual').innerText = new Date().toLocaleString('pt-BR'); },1000);
  setTimeout(travarIframeAdm, 1000);
  setTimeout(verificarVersaoNova, 1500);
}

async function sair(){
  try{
    document.querySelectorAll('iframe').forEach(f=>{
      try{
        let d = f.contentDocument || f.contentWindow.document;
        if(d){
          d.querySelectorAll('input, select, textarea').forEach(el=>{
            if(el.type === 'checkbox' || el.type === 'radio') el.checked = false;
            else el.value = '';
          });
        }
      }catch(e){}
    });
    document.querySelectorAll('input, select, textarea').forEach(el=>{
      if(el.id === 'matricula' || el.id === 'senha' || el.id === 'nome') return;
      if(el.type === 'checkbox' || el.type === 'radio') el.checked = false;
      else el.value = '';
    });
    if('caches' in window){
      const keys = await caches.keys();
      await Promise.all(keys.map(k=>caches.delete(k)));
    }
    localStorage.clear();
    sessionStorage.clear();
    document.cookie.split(";").forEach(c=>{
      document.cookie = c.replace(/^ +/,"").replace(/=.*/,"=;expires="+new Date().toUTCString()+";path=/");
    });
  }catch(e){}
  location.href = location.origin + location.pathname;
}

function abrirPrimeiroAcesso(){ 
  let mat=(document.getElementById('matricula').value||'').trim().padStart(5,'0'); 
  let senhaTopo=(document.getElementById('senha').value||'').trim(); 
  let nome=(document.getElementById('nome').value||'').trim(); 
  let box=document.getElementById("box-primeiro-acesso"); 
  let info=document.getElementById("primeiro-mat-info");
  let erro=document.getElementById("erro-login");
  if(!mat || mat==="00000"){ 
    erro.style.display='block';
    erro.style.background='#1E293B';
    erro.style.border='1px solid #f87171';
    erro.style.borderRadius='10px';
    erro.style.padding='12px';
    erro.style.marginTop='10px';
    erro.style.color='#fca5a5';
    erro.style.fontWeight='700';
    erro.style.fontSize='13px';
    erro.innerHTML='⚠️ Digite sua MATRÍCULA lá em cima primeiro';
    return; 
  }
  fecharCadastroNovo(); 
  fecharNovoAluno(); 
  fecharMaster(); 
  fecharMasterLista(); 
  erro.style.display='none';
  box.style.display="block"; 
  document.getElementById("link-primeiro").style.display="none"; 
  document.getElementById("link-cadastro-novo").style.display="none"; 
  document.getElementById("link-novo-aluno").style.display="none"; 
  document.getElementById("link-master").style.display="none"; 
  document.getElementById("link-masterlista").style.display="none"; 
  document.getElementById("sep-master").style.display="none"; 
  document.getElementById("sep-masterlista").style.display="none"; 
  info.style.display="block"; 
  info.innerHTML=mat+" - "+nome; 
  let achado = cacheDados.find(x=> String(x.Matricula||'').padStart(5,'0')===mat); 
  document.getElementById("emailPrimeiro").value = achado?.Email||""; 
  document.getElementById("resultado-email").innerHTML=""; 
}

function fecharPrimeiroAcesso(){ document.getElementById("box-primeiro-acesso").style.display="none"; document.getElementById("link-primeiro").style.display="flex"; document.getElementById("link-cadastro-novo").style.display="flex"; document.getElementById("link-novo-aluno").style.display="flex"; let v=document.getElementById('matricula').value.replace(/\D/g,'').padStart(5,'0'); if(["00425","00001"].includes(v)){ document.getElementById("link-master").style.display="flex"; document.getElementById("sep-master").style.display="block"; } if(["00425","00001","05891"].includes(v)){ document.getElementById("link-masterlista").style.display="flex"; document.getElementById("sep-masterlista").style.display="block"; } }
function abrirCadastroNovo(){ fecharPrimeiroAcesso(); fecharNovoAluno(); fecharMaster(); fecharMasterLista(); abrirAvisoEntradaPendente(); }
function fecharCadastroNovo(){ document.getElementById('box-cadastro-novo').style.display='none'; document.getElementById('link-cadastro-novo').style.display='flex'; document.getElementById('link-primeiro').style.display='flex'; document.getElementById('link-novo-aluno').style.display='flex'; document.getElementById('nome').readOnly = true; document.getElementById('nome').style.background = "#0F172A"; document.getElementById('nome').style.color = "#F1F5F9"; document.getElementById('nome').style.border = "1px solid #334155"; document.getElementById('nome').placeholder = "NOME COMPLETO"; document.getElementById('lista-nomes-pendentes').style.display='none'; document.getElementById('resultado-cadastro-novo').innerHTML=''; modoPreCadastro = false; let v=document.getElementById('matricula').value.replace(/\D/g,'').padStart(5,'0'); if(["00425","00001"].includes(v)){ document.getElementById("link-master").style.display="flex"; document.getElementById("sep-master").style.display="block"; } if(["00425","00001","05891"].includes(v)){ document.getElementById("link-masterlista").style.display="flex"; document.getElementById("sep-masterlista").style.display="block"; } }

function abrirNovoAluno(){ fecharPrimeiroAcesso(); fecharCadastroNovo(); fecharMaster(); fecharMasterLista(); modoNovoAluno = true; modoPreCadastro = false; document.getElementById('box-novo-aluno').style.display='block'; document.getElementById('link-novo-aluno').style.display='none'; document.getElementById('link-primeiro').style.display='none'; document.getElementById('link-cadastro-novo').style.display='none'; document.getElementById('link-master').style.display='none'; document.getElementById('link-masterlista').style.display='none'; document.getElementById('sep-master').style.display='none'; document.getElementById('sep-masterlista').style.display='none'; document.getElementById('novaMatricula').value = document.getElementById('matricula').value; document.getElementById('novoNome').value = ""; let cpfEl = document.getElementById('novoCpf'); if(cpfEl) cpfEl.value = ""; let congEl = document.getElementById('novoCongregacao'); if(congEl) congEl.value = ""; 

carregarCongregacoes(); document.getElementById('resultado-novo-aluno').innerHTML = ""; document.getElementById('erro-login').style.display='none'; let lista = document.getElementById('novoCodpoint') || document.getElementById('listaCodpoint') || document.getElementById('codpoint') || document.querySelector('input[placeholder*="TRAVADA"]'); if(lista){ lista.disabled = false; lista.readOnly = false; lista.removeAttribute('disabled'); lista.placeholder = 'LISTA CODPOINT - LOCALIZE O SEU NOME'; } }



function fecharNovoAluno(){ document.getElementById('box-novo-aluno').style.display='none'; document.getElementById('link-novo-aluno').style.display='flex'; document.getElementById('link-primeiro').style.display='flex'; document.getElementById('link-cadastro-novo').style.display='flex'; modoNovoAluno = false; let v=document.getElementById('matricula').value.replace(/\D/g,'').padStart(5,'0'); if(["00425","00001"].includes(v)){ document.getElementById("link-master").style.display="flex"; document.getElementById("sep-master").style.display="block"; } if(["00425","00001","05891"].includes(v)){ document.getElementById("link-masterlista").style.display="flex"; document.getElementById("sep-masterlista").style.display="block"; } }
function abrirMaster(){ fecharPrimeiroAcesso(); fecharCadastroNovo(); fecharNovoAluno(); fecharMasterLista(); document.getElementById('box-master').style.display='block'; document.getElementById('link-primeiro').style.display='none'; document.getElementById('link-cadastro-novo').style.display='none'; document.getElementById('link-novo-aluno').style.display='none'; document.getElementById('link-master').style.display='none'; document.getElementById('link-masterlista').style.display='none'; document.getElementById('sep-master').style.display='none'; document.getElementById('sep-masterlista').style.display='none'; }
function fecharMaster(){ document.getElementById('box-master').style.display='none'; document.getElementById('link-primeiro').style.display='flex'; document.getElementById('link-cadastro-novo').style.display='flex'; document.getElementById('link-novo-aluno').style.display='flex'; let v=document.getElementById('matricula').value.replace(/\D/g,'').padStart(5,'0'); if(["00425","00001"].includes(v)){ document.getElementById("link-master").style.display="flex"; document.getElementById("sep-master").style.display="block"; } if(["00425","00001","05891"].includes(v)){ document.getElementById("link-masterlista").style.display="flex"; document.getElementById("sep-masterlista").style.display="block"; } }
function abrirMasterLista(){ fecharPrimeiroAcesso(); fecharCadastroNovo(); fecharNovoAluno(); fecharMaster(); document.getElementById('box-masterlista').style.display='block'; document.getElementById('link-primeiro').style.display='none'; document.getElementById('link-cadastro-novo').style.display='none'; document.getElementById('link-novo-aluno').style.display='none'; document.getElementById('link-master').style.display='none'; document.getElementById('link-masterlista').style.display='none'; document.getElementById('sep-master').style.display='none'; document.getElementById('sep-masterlista').style.display='none'; document.getElementById('senhaMasterLista').value=''; document.getElementById('areaFiltroLista').style.display='none'; document.getElementById('statusMasterLista').innerHTML='Digite sua senha master para liberar'; document.getElementById('senhaMasterLista').focus(); }

function fecharMasterLista(){ document.getElementById('box-masterlista').style.display='none'; document.getElementById('link-primeiro').style.display='flex'; document.getElementById('link-cadastro-novo').style.display='flex'; document.getElementById('link-novo-aluno').style.display='flex'; let v=document.getElementById('matricula').value.replace(/\D/g,'').padStart(5,'0'); if(["00425","00001"].includes(v)){ document.getElementById("link-master").style.display="flex"; document.getElementById("sep-master").style.display="block"; } if(["00425","00001","05891"].includes(v)){ document.getElementById("link-masterlista").style.display="flex"; document.getElementById("sep-masterlista").style.display="block"; } }
function abrirOrientacoes(){ document.getElementById('modal-orientacoes').classList.add('ativo'); }
function fecharOrientacoes(){ document.getElementById('modal-orientacoes').classList.remove('ativo'); }

async function validarSenhaMasterLista(){
  let senha=document.getElementById('senhaMasterLista').value.trim(); let quem=document.getElementById('matricula').value.replace(/\D/g,'').padStart(5,'0'); let status=document.getElementById('statusMasterLista');
  if(!quem||quem==='00000'){ status.innerHTML='<span style="color:#ff8a8a">⚠️ Digite sua matricula lá em cima</span>'; return false; }
  if(!senha){ status.innerHTML='<span style="color:#ff8a8a">⚠️ Digite sua SENHA MASTER</span>'; return false; }
  if(cacheDados.length===0){ status.innerHTML='⏳ Validando...'; let r=await apiGet('todos'); cacheDados=r.data||[]; }
  let masterReal=cacheDados.find(x=> String(x.Matricula||'').padStart(5,'0')===quem);
  if(!masterReal){ status.innerHTML='<span style="color:#ff8a8a">❌ Sua matrícula não existe</span>'; return false; }
  let senhaReal=String(masterReal.Senha||'').trim();
  if(senha.toUpperCase()!==senhaReal.toUpperCase()){ status.innerHTML='<span style="color:#ff8a8a">❌ Senha master incorreta</span>'; document.getElementById('senhaMasterLista').value=''; return false; }
  if(!["00425","00001","05891"].includes(quem)){ status.innerHTML='<span style="color:#ff8a8a">⛔ Sem permissão</span>'; return false; }
  status.innerHTML='✅ Senha validada - carregando...';
  document.getElementById('areaFiltroLista').style.display='block';
  carregarListaUsuarios();
  return true;
}
async function carregarListaUsuarios(){
  let status=document.getElementById('statusMasterLista'); let cont=document.getElementById('contadorLista'); let div=document.getElementById('listaUsuariosDiv');
  try{
    cont.innerHTML='⏳ Buscando Dados e Pendentes...'; status.innerHTML='⏳ Lendo planilha 1IWcR...';
    let dados=[],pend=[];
    try{ let r=await apiManut('getdadoslista'); if(Array.isArray(r)) dados=r; else if(r.data) dados=r.data; }catch(e){}
    try{ let r=await apiManut('getpendenteslista'); if(Array.isArray(r)) pend=r; else if(r.data) pend=r.data; }catch(e){}
    if(dados.length===0){ try{ let r=await apiGet('todos'); dados=(r.data||[]).map(x=>({Matricula:x.Matricula||x.B,congregacao:x.Congregacao||x.C||'',Nome:x.Nome||''})) }catch(e){} }
    if(pend.length===0){ try{ let r=await apiGet('todosPendentes'); pend=(r.data||[]).map(x=>({Matricula:x.Matricula||x.B,congregacao:x.Congregacao||x.C||'',Nome:x.Nome||''})) }catch(e){} }
    let mapa=new Map();
    dados.forEach(d=>{ let m=String(d.Matricula||'').replace(/\D/g,'').padStart(5,'0'); if(!m||m==='00000') return; mapa.set(m,{mat:m,cong:d.congregacao||d.Congregacao||'',nome:d.Nome||'',status:'CADASTRADO',cor:'#22c55e'}) });
    pend.forEach(p=>{ let m=String(p.Matricula||'').replace(/\D/g,'').padStart(5,'0'); if(!m||m==='00000') return; if(!mapa.has(m)){ mapa.set(m,{mat:m,cong:p.congregacao||p.Congregacao||'',nome:p.Nome||'',status:'DIVERGENTE',cor:'#f59e0b'}) } });
    cacheListaUsuarios=Array.from(mapa.values());
    cont.innerHTML=`✅ ${cacheListaUsuarios.length} usuarios | ${dados.length} cadastrados + ${pend.length} divergentes`;
    div.style.display='block';
    mostrarListaMasterLista(cacheListaUsuarios);
    status.innerHTML='✅ Lista carregada - filtre por nome ou matricula';
  }catch(e){ cont.innerHTML='❌ Erro: '+e.message; status.innerHTML='❌ Erro'; }
}
function mostrarListaMasterLista(lista){
  let div=document.getElementById('listaUsuariosDiv');
  if(!lista||lista.length===0){ div.innerHTML="<div style='padding:12px;color:#9ca3af;font-size:12px;'>Nenhum usuario</div>"; return; }
  let mostrar=lista.slice(0,300);
  div.innerHTML=mostrar.map(u=>`<div style='padding:10px 12px;border-bottom:1px solid #1f2937;display:flex;justify-content:space-between;align-items:center;gap:8px;'><div style='text-align:left;'><b style='color:#fff;'>${u.mat}</b> - <span style='color:#e5e7eb;'>${u.nome}</span><br><small style='color:#9ca3af;'>${u.cong||''}</small></div><div><span style='background:${u.cor}22;color:${u.cor};padding:4px 8px;border-radius:12px;font-size:9px;font-weight:900;'>${u.status}</span></div></div>`).join('');
}
function filtrarMasterLista(){
  let termo=(document.getElementById('filtroMasterLista').value||'').toUpperCase().trim();
  let cont=document.getElementById('contadorLista');
  if(!termo){ mostrarListaMasterLista(cacheListaUsuarios); cont.innerHTML=`✅ ${cacheListaUsuarios.length} usuarios`; return; }
  let filtrados=cacheListaUsuarios.filter(u=> String(u.mat).includes(termo) || String(u.nome).toUpperCase().includes(termo) || String(u.cong).toUpperCase().includes(termo) );
  mostrarListaMasterLista(filtrados);
  cont.innerHTML=`🔍 ${filtrados.length} encontrados para "${termo}"`;
}
async function buscarDadosMatriculaNova(el){
  let v = el.value.replace(/\D/g,''); if(v.length>5) v=v.slice(-5);
  el.value=v?v.padStart(5,'0'):'';
  let senhaMaster = document.getElementById('senhamaster').value.trim();
  let quem = document.getElementById('matricula').value.replace(/\D/g,'').padStart(5,'0');
  let status = document.getElementById('statusMaster5');
  document.getElementById('novonomenovo').value = '';
  document.getElementById('senhanova').value = '';
  document.getElementById('contato').value = '';
  if(!senhaMaster){
    status.innerHTML='<span style="color:#ff8a8a">⚠️ Digite sua SENHA MASTER primeiro</span>';
    el.value='';
    document.getElementById('senhamaster').focus();
    document.getElementById('senhamaster').style.border='3px solid #ff8a8a';
    return;
  }
  document.getElementById('senhamaster').style.border='';
  if(!quem || quem==='00000'){
    status.innerHTML='<span style="color:#ff8a8a">⚠️ Digite sua matrícula lá em cima</span>';
    return;
  }
  if(v.length<3){ status.innerHTML=''; return; }
  if(cacheDados.length===0){
    try{ status.innerHTML='⏳ Validando...'; let r=await apiGet('todos'); cacheDados=r.data||[]; }catch(e){ return; }
  }
  let masterReal = cacheDados.find(x=> String(x.Matricula||'').padStart(5,'0')===quem);
  if(!masterReal){
    status.innerHTML='<span style="color:#ff8a8a">❌ Sua matrícula não existe</span>';
    el.value='';
    return;
  }
  let senhaReal = String(masterReal.Senha||'').trim();
  if(senhaMaster.toUpperCase()!== senhaReal.toUpperCase()){
    status.innerHTML='<span style="color:#ff8a8a">❌ Senha master incorreta para '+quem+'</span>';
    document.getElementById('senhamaster').value='';
    document.getElementById('senhamaster').focus();
    document.getElementById('senhamaster').style.border='3px solid red';
    el.value='';
    return;
  }
  if(quem!=="00425" && ["00425","00001"].includes(v.padStart(5,'0'))){
    document.getElementById('novonomenovo').value='ACESSO NEGADO';
    status.innerHTML='<span style="color:#ff8a8a">⛔ Você não pode ver essa matrícula</span>';
    return;
  }
  let mat = v.padStart(5,'0');
  let u = cacheDados.find(x=> String(x.Matricula||'').padStart(5,'0')===mat);
  if(u){
    document.getElementById('novonomenovo').value = String(u.Nome||'').toUpperCase();
    document.getElementById('senhanova').value = u.Senha||'';
    document.getElementById('contato').value = u.WhatsApp||u.Email||'';
    status.innerHTML='✅ Encontrado: '+mat;
  }else{
    document.getElementById('novonomenovo').value = 'MATRICULA INEXISTE';
    status.innerHTML='❌ Matrícula '+mat+' não existe';
  }
}
async function gerarRelatorioZap(){
  let sm = document.getElementById('senhamaster').value.trim();
  if(!sm){
    alert('⚠️ Digite a SENHA MASTER');
    document.getElementById('senhamaster').focus();
    return;
  }
  let mat = document.getElementById('matriculanova').value.trim().padStart(5,'0');
  let nome = document.getElementById('novonomenovo').value.trim();
  let senha = document.getElementById('senhanova').value.trim();
  let cont = document.getElementById('contato').value.trim();
  if(!mat || nome==='' || nome==='MATRICULA INEXISTE' || nome==='ACESSO NEGADO'){
    alert('Busque uma matrícula válida primeiro (com senha master correta)');
    return;
  }
  let msg = `*ST - VINCULUM, SEU RECURSO DE ACESSO*%0A%0AMatrícula: *${mat}*%0ANome: *${encodeURIComponent(nome)}*%0ASenha: *${encodeURIComponent(senha)}*%0AContato: *${encodeURIComponent(cont)}*%0A%0AAcesse: https://htecsistema.github.io/ST-VINCULUM/`;
  let zap = String(cont||'').replace(/\D/g,''); if(zap.length>=10&&zap.length<=11) zap='55'+zap;
  window.open(zap.length>=12? 'https://wa.me/'+zap+'?text='+msg : 'https://wa.me/?text='+msg,'_blank');
}
async function salvarPreCadastro(){ let mat=(document.getElementById('matricula').value||'').trim().padStart(5,'0'); let nome=(document.getElementById('nome').value||'').trim(); let cpfRaw=(document.getElementById('cpfPendente').value||'').trim(); let cpf = cpfRaw.replace(/\D/g,''); let resDiv=document.getElementById('resultado-cadastro-novo'); if(!mat || mat=="00000"){ resDiv.innerHTML="<div style='color:#ef4444'>Digite a matrícula ou clique na lista, conforme o seu nome. Se haver mais de uma matricula, escolha a correta</div>"; return; } if(!nome){ resDiv.innerHTML="<div style='color:#ef4444'>Selecione um nome da lista</div>"; return; } if(!cpf){ resDiv.innerHTML="<div style='color:#ef4444'>Digite o CPF - obrigatório</div>"; return; } if(!validarCPF(cpf)){ resDiv.innerHTML="<div style='color:#ef4444'>CPF inválido. Digite CPF válido com 11 dígitos</div>"; return; } if(cacheDados.length===0){ resDiv.innerHTML="⏳ Verificando duplicidade de CPF..."; try{ let rD=await apiGet('todos'); cacheDados=rD.data||[]; }catch(e){} } let duplicado = cacheDados.find(x=>{ let c = String(x.CPF||x.cpf||x.K||x.k||'').replace(/\D/g,''); return c && c===cpf; }); if(duplicado){ let matDup = String(duplicado.Matricula||duplicado.MATRICULA||'').padStart(5,'0'); let nomeDup = duplicado.Nome||duplicado.NOME||''; resDiv.innerHTML=`<div style='padding:10px;background:rgba(239,68,68,0.1);border:1px solid #334155;border-radius:8px;color:#f87171;text-align:center'>❌ CPF JÁ CADASTRADO!<br><br>CPF ${cpfRaw} já existe em DADOS<br>Mat: ${matDup} - ${nomeDup}<br><br>Não pode duplicar</div>`; return; } resDiv.innerHTML="⏳ Salvando dados e removendo de Pendentes..."; try{ let r = await apiGet('migrarPendente',{matricula:mat, cpf:cpf, cpfFormatado:cpfRaw}); if(r.result=="ok"){ localStorage.setItem('tipo_acesso','laranja'); resDiv.innerHTML=`<div style='padding:10px;background:rgba(34,197,94,0.1);border:1px solid #334155;border-radius:8px;text-align:center'><b style='color:#22c55e'>✅ Salvo!</b><br>Matrícula ${mat} Migrada para o Sistema<br>CPF: ${cpfRaw} salvo<br>Código: ${r.codigo||''} | Senha: ${r.senha||''}<br>Seu nome foi excluido de Pendentes<br><br>Fecha a janela e vai em login para acessar o sistema</div>`; cachePendentes = cachePendentes.filter(x=> String(x.Matricula||x.B||'').padStart(5,'0')!==mat); mostrarListaPendentes(cachePendentes); cacheDados = []; document.getElementById('cpfPendente').value=""; }else{ resDiv.innerHTML=`<div style='color:#ef4444'>❌ Erro: ${r.msg||'Não foi possível migrar'}</div>`; } }catch(e){ resDiv.innerHTML=`<div style='color:#ef4444'>❌ Erro: ${e.message}</div>`; } }

async function salvarNovoAluno(){

  // TRAVA SE CHECKBOX ESTIVER LIMPO
  let congInput = document.getElementById('novoCongregacao');
  let checkCong = document.getElementById('checkCong');
  let erroCong = document.getElementById('erroCongregacao');
  if(!checkCong || !checkCong.checked || !congregacaoValida){
    if(congInput){ congInput.style.borderColor = '#f87171'; congInput.focus(); }
    setCheckCong(false);
    if(erroCong){ erroCong.style.display = 'block'; erroCong.innerHTML = '⚠️ Essa congregação não existe. Selecione uma da lista.'; }
    return; // NÃO SALVA
  }

  let congVal = congregacaoValida; // USA O VALOR VALIDADO PELO CHECKBOX, NÃO REDECLARA NADA

  let mat = (document.getElementById('novaMatricula').value||'').trim().padStart(5,'0');
  let resDivInicio = document.getElementById('resultado-novo-aluno');
  if(resDivInicio && resDivInicio.innerHTML.includes('CADASTRADO!')){
    let senhaJa = (document.getElementById('senha')?.value||'').trim();
    resDivInicio.innerHTML = `<div style='padding:12px;background:#0F172A;border:1px solid #f59e0b;border-radius:8px;text-align:center;color:#fbbf24'><b>⚠️ CADASTRO JÁ FOI REALIZADO!</b><br><br>Matrícula: <b>${mat}</b><br>Senha: <b style='font-size:18px;background:#0F172A;padding:4px 8px;border-radius:6px;border:1px solid #f59e0b;color:#22c55e'>${senhaJa}</b><br><br>Fecha a janela e vai em login para acessar o sistema</div>`;
    return;
  }
  let nome=(document.getElementById('novoNome').value||'').trim().toUpperCase();
  let zap=(document.getElementById('novoZap').value||'').trim();
  let cpf=(document.getElementById('novoCpf').value||'').trim();
  let resDiv=document.getElementById('resultado-novo-aluno');
  let zapNumeros=zap.replace(/\D/g,'');
  if(zapNumeros.length < 10){
    resDiv.innerHTML="<div style='color:#ef4444;padding:8px;background:#0F172A;border:1px solid #334155;border-radius:6px'>⚠️ Informe o Whatsapp completo para salvar.<br>Ex: (91) 98603-2155</div>";
    document.getElementById('novoZap').style.borderColor='#f87171';
    document.getElementById('novoZap').focus();
    return;
  }

  document.getElementById('novoZap').style.borderColor='#334155';
  if(mat=="00000" ||!mat){ resDiv.innerHTML="<div style='color:#ef4444'>Digite a matrícula</div>"; return; }
  let palavras = nome.split(' ').filter(p=>p.trim().length>1);
  if(palavras.length < 3){ resDiv.innerHTML="<div style='color:#ef4444;padding:8px;background:#0F172A;border:1px solid #334155;border-radius:6px'>⚠️ Digite o nome completo com no mínimo 3 palavras<br>Ex: RAIMUNDO SANTOS FEITOSA</div>"; return; }
  if(!cpf ||!validarCPF(cpf)){ resDiv.innerHTML="<div style='color:#ef4444'>CPF inválido. Digite um CPF válido</div>"; return; }
  try{
    if(cachePendentes.length===0){ resDiv.innerHTML="⏳ Verificando divergencia de Matricula..."; let rPend = await apiGet('todosPendentes'); cachePendentes = rPend.data||[]; }
    let achadoPend = cachePendentes.find(x=> String(x.Matricula||x.B||'').replace(/\D/g,'').padStart(5,'0') === mat);
    let liberado = String(achadoPend?.Liberar || achadoPend?.F || '').toUpperCase().trim().includes('LIBERADO PARA ACESSO');


if(achadoPend && !liberado){ resDiv.innerHTML=`<style>@keyframes piscaDivergente{0%,100%{opacity:1;box-shadow:0 0 0 0 rgba(239,68,68,0.7)}50%{opacity:0.85;box-shadow:0 0 18px 4px rgba(239,68,68,0.9)}}@keyframes piscaTexto{0%,100%{opacity:1}50%{opacity:0.4}}</style><div style='padding:14px;background:#0F172A;border:3px solid #FDE047;border-radius:10px;text-align:center;line-height:1.6;animation:piscaDivergente 1s infinite'><b style='color:#FDE047;font-size:16px;font-weight:900;animation:piscaTexto 1s infinite'>⚠️ VOCÊ JÁ ESTÁ COM MATRICULA DIVERGENTE!</b><br><br><span style='color:#FFFFFF;font-size:14px;font-weight:700'>Encontrado: <b style='color:#FDE047;font-size:16px;background:#000;padding:2px 6px;border-radius:4px'>${String(achadoPend.Matricula||'').padStart(5,'0')} - ${achadoPend.Nome||''}</b></span><br><span style='color:#FCA5A5;font-size:13px;font-weight:700'>Não pode cadastrar como Aluno Novo.</span><br><br><span style='color:#FFFFFF;font-size:13px;font-weight:800'>ATENÇÃO:</span><br><b style='color:#FDE047;font-size:14px;line-height:1.5'>"Contate o Administrador no contato 91 98603-2155"</b></div>`; return; }
  }catch(e){}
  resDiv.innerHTML="⏳ Gerando senha...";
  try{

    let r = await apiGet('novoAluno',{matricula:mat, nome:nome, cpf:cpf, zap:zap, zapNumeros:zapNumeros, congregacao:congVal});
    if(r.result=="ok"){
      localStorage.setItem('tipo_acesso','verde');
      document.getElementById('senha').type="text";
      document.getElementById('senha').value=r.senha;
      if(document.getElementById('matricula')) document.getElementById('matricula').value=mat;
      document.getElementById('senha').style.background="#0F172A";
      document.getElementById('senha').style.color="#22c55e";
      document.getElementById('senha').style.border="1px solid #22c55e";
      document.getElementById('senha').style.fontWeight="800";
      document.getElementById('senha').style.fontSize="18px";
      cacheDados=[];
      resDiv.innerHTML=`<div style='padding:12px;background:#0F172A;border:1px solid #22c55e;border-radius:8px;text-align:center'><b style='color:#22c55e;font-size:14px'>✅ CADASTRADO!</b><br><br>Matrícula: <b>${mat}</b><br>CPF: <b>${cpf}</b><br>Zap: <b>${zap}</b><br>Código: <b>${r.codigo}</b><br>Senha: <b style='font-size:18px;background:#0F172A;padding:4px 8px;border-radius:6px;border:1px solid #22c55e'>${r.senha}</b><br><br>Fecha a janela e vai em login para acessar o sistema</div>`;
    }else{
      resDiv.innerHTML=`<div style='padding:10px;background:rgba(239,68,68,0.1);border:1px solid #334155;border-radius:8px;color:#f87171;text-align:center'>❌ ${r.msg||'Erro ao salvar'}<br><br></div>`;
      let msgUpper = String(r.msg||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
      if(msgUpper.includes('JA EXISTE') || msgUpper.includes('JA CADASTRADO')){
        let btnSalvar = document.querySelector('#box-novo-aluno button[onclick*="salvarNovoAluno"]');
        if(!btnSalvar) btnSalvar = document.querySelector('button[onclick*="salvarNovoAluno"]');
        if(!btnSalvar){
          document.querySelectorAll('#box-novo-aluno button').forEach(b=>{
            if(b.innerText.toUpperCase().includes('SALVAR')) btnSalvar = b;
          });
        }
        if(btnSalvar){
          btnSalvar.innerText = '🔑 Ver Codigo';
          btnSalvar.style.background = '#f59e0b';
          btnSalvar.style.color = '#000';
          btnSalvar.style.fontWeight = '800';
          btnSalvar.setAttribute('onclick', `gerarAcesso('${mat}')`);
        }
        resDiv.innerHTML += `<div style='margin-top:8px;color:#fbbf24;font-size:13px'>Voce ja esta cadastrado.<br>Clique em <b>Ver Codigo</b>para receber o codigo temporario no seu WhatsApp.<b> Em seguida, volte no login e digite a sua matricula + codigo temporario em senha.<b>Vai em cadastro e click no olho da senha no formulario.</div>`;
      }
    }
  }catch(e){ resDiv.innerHTML=`<div style='color:#ef4444'>❌ ${e.message}</div>`; }
}

// === COLA ESSA FUNCAO LOGO ABAIXO DO salvarNovoAluno, FORA DELE ===
async function gerarAcesso(mat){
  let matFmt = String(mat||'').replace(/\D/g,'').padStart(5,'0');
  if(!matFmt || matFmt === '00000'){
    matFmt = String(document.getElementById('novaMatricula')?.value||'').replace(/\D/g,'').padStart(5,'0');
  }
  let resDiv = document.getElementById('resultado-novo-aluno');
  try{
    let r = await apiGet('gerarAcessoTemporario', {matricula: matFmt});
    let dados = r?.data || r;
    if(!dados || dados.result === 'erro' || !dados.codigo){
      if(resDiv) resDiv.innerHTML = `<div style='color:#f87171'>❌ ${dados?.msg || 'SEM CODIGO TEMPORARIO PARA ESTA MATRICULA'}</div>`;
      return;
    }
    let codigo = String(dados.codigo||'').trim().toUpperCase();
    let zap = String(dados.zap||'').replace(/\D/g,'');
    let nome = String(document.getElementById('novoNome')?.value||'').toUpperCase().trim();
    if(!zap){
      if(resDiv) resDiv.innerHTML = `<div style='color:#fbbf24'>CODIGO TEMPORARIO: <b>${codigo}</b><br>SEM WHATSAPP CADASTRADO EM DADOS.</div>`;
      return;
    }
    if(zap.length >= 10 && zap.length <= 11) zap = '55' + zap;
    let msg = '*ST-VINCULUM - SEU ACESSO*%0A%0A' +
      'Ola' + (nome ? ' *' + nome + '*' : '') + ',%0A%0A' +
      'Matricula: *' + matFmt + '*%0A' +
      'Codigo temporario: *' + codigo + '*%0A%0A' +
      'Faca login com sua matricula e digite esse codigo dentro do campo SENHA.%0A%0A' +
      'Depois do primeiro acesso, use sua senha normal.';
    window.open('https://wa.me/' + zap + '?text=' + msg, '_blank');
    if(resDiv) resDiv.innerHTML = `<div style='padding:10px;background:#0F172A;border:1px solid #22c55e;border-radius:8px;color:#22c55e;text-align:center'>✅ CODIGO TEMPORARIO ENVIADO PARA O ZAP<br><br>CODIGO: <b>${codigo}</b><br><br>AGORA FACA LOGIN COM MATRICULA + CODIGO NO CAMPO SENHA</div>`;
  }catch(e){
    if(resDiv) resDiv.innerHTML = `<div style='color:#ef4444'>❌ ${e.message}</div>`;
  }
}


// === FUNCAO LOGO ABAIXO DO salvarNovoAluno, FORA DELE ===

async function salvarAlunoProvisorio(){
  // === INICIO ADAPTADO - só os 3 campos ===

  // TRAVA SE CHECKBOX ESTIVER LIMPO
  let congInput = document.getElementById('novoCongregacao');
  let checkCong = document.getElementById('checkCong');
  let erroCong = document.getElementById('erroCongregacao');
  if(!checkCong || !checkCong.checked || !congregacaoValida){
    if(congInput){ congInput.style.borderColor = '#f87171'; congInput.focus(); }
    setCheckCong(false);
    if(erroCong){ erroCong.style.display = 'block'; erroCong.innerHTML = '⚠️ Essa congregação não existe. Selecione uma da lista.'; }
    return; // NÃO SALVA
  }

  let congVal = congregacaoValida;

  let nome = (document.getElementById('pesquisaNome').value||'').toUpperCase().replace(/\s+/g,' ').trim();
  let zap = (document.getElementById('novoZap').value||'').trim();
  let cpf = (document.getElementById('novoCpf').value||'').trim();
  let resDiv = document.getElementById('resultado-novo-aluno');

  // === REAPROVEITADO - trava CADASTRADO! ===
  if(resDiv && resDiv.innerHTML.includes('CADASTRADO!')){
    let senhaJa = (document.getElementById('senha')?.value||'').trim();
    resDiv.innerHTML = `<div style='padding:12px;background:#0F172A;border:1px solid #f59e0b;border-radius:8px;text-align:center;color:#fbbf24'><b>⚠️ CADASTRO JÁ FOI REALIZADO!</b><br><br>Senha: <b style='font-size:18px;background:#0F172A;padding:4px 8px;border-radius:6px;border:1px solid #f59e0b;color:#22c55e'>${senhaJa}</b><br><br>Fecha a janela e vai em login para acessar o sistema</div>`;
    return;
  }

  // === REAPROVEITADO - valida ZAP ===
  let zapNumeros = zap.replace(/\D/g,'');
  if(zapNumeros.length < 10){
    resDiv.innerHTML="<div style='color:#ef4444;padding:8px;background:#0F172A;border:1px solid #334155;border-radius:6px'>⚠️ Informe o Whatsapp completo para salvar.<br>Ex: (91) 98603-2155</div>";
    document.getElementById('novoZap').style.borderColor='#f87171';
    document.getElementById('novoZap').focus();
    return;
  }
  document.getElementById('novoZap').style.borderColor='#334155';

  // === REAPROVEITADO - valida NOME 3 palavras ===
  let palavras = nome.split(' ').filter(p=>p.trim().length>1);
  if(palavras.length < 3){ resDiv.innerHTML="<div style='color:#ef4444;padding:8px;background:#0F172A;border:1px solid #334155;border-radius:6px'>⚠️ Digite o nome completo com no mínimo 3 palavras<br>Ex: RAIMUNDO SANTOS FEITOSA</div>"; return; }

  // === REAPROVEITADO - valida CPF ===
  if(!cpf || !validarCPF(cpf)){ resDiv.innerHTML="<div style='color:#ef4444'>CPF inválido. Digite um CPF válido</div>"; return; }

  // === ADAPTADO - verifica Pendentes só por CPF / NOME, sem matrícula ===
  try{
    if(cachePendentes.length===0){ resDiv.innerHTML="⏳ Verificando divergencia de Matricula..."; let rPend = await apiGet('todosPendentes'); cachePendentes = rPend.data||[]; }
    let cpfSoNum = cpf.replace(/\D/g,'');
    let achadoPend = cachePendentes.find(x=>{ let n = String(x.Nome||x.C||'').toUpperCase().trim(); let c = String(x.CPF||'').replace(/\D/g,''); return (c && c==cpfSoNum) || (n && (n==nome || n.includes(nome) || nome.includes(n))); });
let liberadoProv = String(achadoPend.Liberar || achadoPend.F || achadoPend.liberar || '').toUpperCase().trim().includes('LIBERADO PARA ACESSO');
if(achadoPend && !liberadoProv){ resDiv.innerHTML=`<div ...>⚠️ VOCÊ JÁ ESTÁ COM MATRICULA DIVERGENTE!</b><br><br>Encontrado: <b>${String(achadoPend.Matricula||'').padStart(5,'0')} - ${achadoPend.Nome||''}<br><br>Não pode cadastrar como Aluno Novo.<br><br>ATENÇÃO:<br><b>"Contate o Administrador no contato 91 98603-2155"</b></div>`; return; }
  }catch(e){}

  // === REAPROVEITADO - Gerando senha... ===
  resDiv.innerHTML="⏳ Gerando senha...";
  try{
    // === ADAPTADO - chama provisório, sem matrícula, back gera B a partir de 15000 ===
    let r = await apiGet('novoAlunoProvisorio',{nome:nome, cpf:cpf, zap:zap, zapNumeros:zapNumeros, pesquisaNome:nome, novoZap:zap, novoCpf:cpf, congregacao:congVal});
    let mat = String(r.matricula||'').padStart(5,'0');

    if(r.result=="ok"){
      localStorage.setItem('tipo_acesso','verde');
      document.getElementById('senha').type="text";
      document.getElementById('senha').value=r.senha;
      if(document.getElementById('matricula')) document.getElementById('matricula').value=mat;
      document.getElementById('senha').style.background="#0F172A";
      document.getElementById('senha').style.color="#22c55e";
      document.getElementById('senha').style.border="1px solid #22c55e";
      document.getElementById('senha').style.fontWeight="800";
      document.getElementById('senha').style.fontSize="18px";
      cacheDados=[];

resDiv.innerHTML=`<div style='padding:12px;background:#0F172A;border:1px solid #22c55e;border-radius:8px;text-align:center'><b style='color:#22c55e;font-size:14px'>✅ CADASTRADO!</b><br><br>Matrícula: <b>${mat}</b><br>CPF: <b>${cpf}</b><br>Zap: <b>${zap}</b><br>Senha: <b style='font-size:18px;background:#0F172A;padding:4px 8px;border-radius:6px;border:1px solid #22c55e'>${r.senha}</b><br><br>Fecha a janela e vai em login para acessar o sistema</div>`;
    }else{
      resDiv.innerHTML=`<div style='padding:10px;background:rgba(239,68,68,0.1);border:1px solid #334155;border-radius:8px;color:#f87171;text-align:center'>❌ ${r.msg||'Erro ao salvar'}<br><br></div>`;

      // === REAPROVEITADO - SE CPF JA CADASTRADO, BOTAO VIRA GERAR ACESSO ===
      let msgUpper = String(r.msg||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
      if(msgUpper.includes('JA EXISTE') || msgUpper.includes('JA CADASTRADO')){
        let btnSalvar = document.querySelector('#box-novo-aluno button[onclick*="salvarAlunoProvisorio"]');
        if(!btnSalvar) btnSalvar = document.querySelector('button[onclick*="salvarAlunoProvisorio"]');
        if(!btnSalvar){
          document.querySelectorAll('#box-novo-aluno button').forEach(b=>{
            if(b.innerText.toUpperCase().includes('SALVAR')) btnSalvar = b;
          });
        }
        if(btnSalvar){
          btnSalvar.innerText = '🔑 Ver Codigo';
          btnSalvar.style.background = '#f59e0b';
          btnSalvar.style.color = '#000';
          btnSalvar.style.fontWeight = '800';
          btnSalvar.setAttribute('onclick', `gerarAcesso('${mat}')`);
        }
        resDiv.innerHTML += `<div style='margin-top:8px;color:#fbbf24;font-size:13px'>Voce ja esta cadastrado.<br>Clique em <b>Ver Codigo</b>para receber o codigo temporario no seu WhatsApp.<b> Em seguida, volte no login e digite a sua matricula + codigo temporario em senha.<b>Vai em cadastro e click no olho da senha no formulario.</div>`;
      }
      // === FIM ===
    }
  }catch(e){ resDiv.innerHTML=`<div style='color:#ef4444'>❌ ${e.message}</div>`; }
}
 



// === COLA ESSA FORA, ABAIXO DA salvarAlunoProvisorio ===
function validarCPFBACK(cpf){
  cpf = String(cpf||'').replace(/\D/g,'');
  if(cpf.length != 11) return false;
  if(/^(\d)\1{10}$/.test(cpf)) return false;
  var s = 0;
  for(var i=0;i<9;i++) s += parseInt(cpf.charAt(i)) * (10-i);
  var r = 11 - (s % 11);
  if(r==10||r==11) r=0;
  if(r != parseInt(cpf.charAt(9))) return false;
  s = 0;
  for(var i=0;i<10;i++) s += parseInt(cpf.charAt(i)) * (11-i);
  r = 11 - (s % 11);
  if(r==10||r==11) r=0;
  if(r != parseInt(cpf.charAt(10))) return false;
  return true;
}



async function enviarSenhaParaEmail(){ let email=(document.getElementById("emailPrimeiro").value||'').trim(); let resDiv=document.getElementById("resultado-email"); let mat=(document.getElementById('matricula').value||'').trim().padStart(5,'0'); if(!email.includes("@")){resDiv.innerHTML="<div style='color:#ef4444;font-size:12px'>Digite um e-mail válido</div>";return;} if(cacheDados.length===0){let r=await apiGet('todos');cacheDados=r.data||[]} let achado=cacheDados.find(x=> String(x.Matricula||'').padStart(5,'0')===mat); if(!achado){resDiv.innerHTML="Matrícula não encontrada";return;} resDiv.innerHTML="⏳ Enviando sua senha para "+email+"..."; try{await apiGet('enviarSenhaEmail',{matricula:mat,email:email});}catch(e){} localStorage.setItem('tipo_acesso','roxo'); document.getElementById("senha").value=""; document.getElementById("senha").type="password"; document.getElementById("senha").placeholder="DIGITE A SENHA RECEBIDA NO E-MAIL"; document.getElementById("senha").focus(); resDiv.innerHTML=`<div style='padding:12px;background:rgba(34,197,94,0.1);border:1px solid #334155;border-radius:8px;text-align:center'><b style='color:#22c55e'>✅ Enviado!</b><br><br>Enviamos sua senha para:<br><b>${email}</b><br><br>Verifique seu e-mail na Caixa de Entrada ou no Lixo Eletronico e faça login para acessar o sistema.</div>`; }
const MATRICULAS_MASTER = ["00425","00001"];
function travarIframeAdm(){ const iframeAdm = document.getElementById('tela-CadastroAdm.html'); if(!iframeAdm) return; const aplicarTrava = ()=>{ try{ let mat = (localStorage.getItem('mat_logada')||'').replace(/\D/g,'').padStart(5,'0'); if(MATRICULAS_MASTER.includes(mat)) return; const doc = iframeAdm.contentWindow.document; if(!doc ||!doc.body) return; doc.querySelectorAll("input, select, textarea").forEach(el=>{ const ph = (el.placeholder||'').toUpperCase(); const id = (el.id||'').toUpperCase(); if(ph.includes("BUSCAR")) return; if(ph.includes("MATRICULA")) return; if(id.includes("NMAT")) return; if(id.includes("MAT")) return; el.disabled = true; el.readOnly = true; el.style.backgroundColor = "#0F172A"; el.style.color = "#64748B"; el.style.border = "1px solid #334155"; el.style.pointerEvents = "none"; el.style.opacity = "0.7"; }); doc.querySelectorAll("button").forEach(btn=>{ if(btn.classList.contains('btn-green')) return; const t = (btn.innerText||'').toUpperCase(); if(t.includes("LIMPAR") || t.includes("EDITAR")){ btn.disabled = true; btn.style.pointerEvents = "none"; btn.style.opacity = "0.35"; if(t.includes("EDITAR")) btn.style.display = "none"; } }); }catch(e){} }; iframeAdm.addEventListener('load', ()=> setTimeout(aplicarTrava, 700)); setTimeout(aplicarTrava, 900); setInterval(aplicarTrava, 2000); }
let paginaAtual = 'inicio.html';

function abrir(pagina, botao, titulo){
  if(!botao) return;
  if(pagina === paginaAtual && pagina!== 'Manutencao.html') {
    jaEnviou = false;
    setTimeout(enviarParaForm, 200);
    if(window.innerWidth <= 768){ fecharMenuLateral(); }
    return;
  }
  document.querySelectorAll('.menu-btn').forEach(b => { if(b.id!== 'btn-sair') b.classList.remove('ativo'); });
  botao.classList.add('ativo');
  document.getElementById('pagina-atual').innerText = titulo||pagina;
  document.querySelectorAll('.tela-frame').forEach(f=>f.classList.remove('ativa'));
  let alvo = document.getElementById('frame-'+pagina);
  if(alvo){
    alvo.classList.add('ativa');
    if(pagina === 'TesteDiscipulado.html'){
      try{
        let ifr = document.getElementById('tela-TesteDiscipulado.html');
        if(ifr && ifr.contentWindow && ifr.contentWindow.abrirTeste52){
          ifr.contentWindow.abrirTeste52();
        }
      }catch(e){}
    }
    jaEnviou = false;
    setTimeout(enviarParaForm, 200);
    if(pagina === 'Cadastro.html'){
      if(!sessionStorage.getItem('auto_pesquisa_cadastro')){
        setTimeout(()=>{
          try{
            let iframe = document.getElementById('tela-Cadastro.html');
            if(iframe && iframe.contentWindow){
              iframe.contentWindow.postMessage({tipo:'AUTO_PESQUISE'}, '*');
              sessionStorage.setItem('auto_pesquisa_cadastro','1');
            }
          }catch(e){}
        }, 1300);
      }
    }
    if(pagina==='Manutencao.html'){ carregarManutencaoNova(); }
  }
  paginaAtual = pagina;
  if(pagina === 'CadastroAdm.html'){ setTimeout(travarIframeAdm, 400); }
  if(window.innerWidth <= 768){ fecharMenuLateral(); }
}

function abrirMenuLateral(){ document.getElementById('menu-lateral').classList.add('aberto'); document.getElementById('overlay').classList.add('aberto'); }
function fecharMenuLateral(){ document.getElementById('menu-lateral').classList.remove('aberto'); document.getElementById('overlay').classList.remove('aberto'); }
function toggleMenuLateral(){ var menu = document.getElementById('menu-lateral'); if(menu.classList.contains('aberto')) fecharMenuLateral(); else abrirMenuLateral(); }
document.addEventListener("keydown", e => { if(e.key === "Enter" && document.getElementById("tela-login").style.display!== "none"){ if(document.getElementById("box-primeiro-acesso").style.display==="block"){ enviarSenhaParaEmail(); } else if(document.getElementById("box-cadastro-novo").style.display==="block"){ salvarPreCadastro(); } else if(document.getElementById("box-novo-aluno").style.display==="block"){ salvarNovoAluno(); } else if(document.getElementById("box-master").style.display==="block"){ gerarRelatorioZap(); } else if(document.getElementById("box-masterlista").style.display==="block"){ validarSenhaMasterLista(); } else { logar(); } } });
document.getElementById('nome').addEventListener('input', function(){ if(!modoPreCadastro) return; let termo = this.value.toUpperCase().trim(); if(termo.length < 2){ mostrarListaPendentes(cachePendentes); return; } let filtrados = cachePendentes.filter(x=>{ let n = String(x.Nome||x.C||'').toUpperCase(); let m = String(x.Matricula||x.B||'').toUpperCase(); return n.includes(termo) || m.includes(termo); }); mostrarListaPendentes(filtrados); });
function selecionarPendente(mat){ document.getElementById('matricula').value = mat; buscarNome(); }
document.getElementById('tela-AcessoUsuario.html').addEventListener('load', function(){ try{ let doc = this.contentDocument || this.contentWindow.document; if(doc){ let card = doc.querySelector('.card'); if(card){ card.style.margin = '0'; card.style.marginLeft = '0'; } doc.body.style.display = 'block'; doc.body.style.textAlign = 'left'; doc.body.style.padding = '0'; } }catch(e){} });
const LIBERADOS = ["00425","00001"];
const LIBERADOS_LISTA = ["00425","00001","05891"];
document.getElementById('matricula').addEventListener('input', function(){
  let v = this.value.replace(/\D/g,'').padStart(5,'0');
  let lm = document.getElementById('link-master');
  let sm = document.getElementById('sep-master');
  let lml = document.getElementById('link-masterlista');
  let sml = document.getElementById('sep-masterlista');
  if(LIBERADOS.includes(v)){ lm.style.display='flex'; sm.style.display='block'; }
  else{ if(document.getElementById('box-master').style.display!=='block'){ lm.style.display='none'; sm.style.display='none'; } }
  if(LIBERADOS_LISTA.includes(v)){ lml.style.display='flex'; sml.style.display='block'; }
  else{ if(document.getElementById('box-masterlista').style.display!=='block'){ lml.style.display='none'; sml.style.display='none'; } }
});
document.getElementById('matricula').addEventListener('blur', function(){
  let v = this.value.replace(/\D/g,'').padStart(5,'0');
  if(LIBERADOS.includes(v)){ document.getElementById('link-master').style.display='flex'; document.getElementById('sep-master').style.display='block'; }
  if(LIBERADOS_LISTA.includes(v)){ document.getElementById('link-masterlista').style.display='flex'; document.getElementById('sep-masterlista').style.display='block'; }
});
function aplicarFiltroAzul(){
  let el = document.getElementById('buscaPendenteAzul');
  if(!el) return;
  let termo = (el.value||'').toUpperCase().trim();
  if(termo.length < 1){
    mostrarListaPendentes(cachePendentes);
    document.getElementById('cadastro-novo-info').innerText = `✅ ${cachePendentes.length} pendentes - Clique para selecionar`;
    return;
  }
  let filtrados = cachePendentes.filter(f=>{
    let mat = String(f.Matricula||f.B||'').toUpperCase();
    let nome = String(f.Nome||'').toUpperCase();
    let cong = String(f.Congregacao||'').toUpperCase();
    let cpf = String(f.CPF||'').toUpperCase();
    let zap = String(f.WhatsApp||'').toUpperCase();
    return mat.includes(termo) || nome.includes(termo) || cong.includes(termo) || cpf.includes(termo) || zap.includes(termo);
  });
  mostrarListaPendentes(filtrados);
  document.getElementById('cadastro-novo-info').innerText = `🔍 ${filtrados.length} encontrados para "${termo}"`;
}
setInterval(()=>{
  let b = document.getElementById('buscaPendenteAzul');
  if(b &&!b.dataset.bind){
    b.dataset.bind='1';
    b.addEventListener('input', aplicarFiltroAzul);
  }
}, 500);
(function(){
  try{
    var src = document.getElementById('tela-Cadastro.html').src || "";
    var m = src.match(/v=([\d\.]+)/);
    var versao = m ? m[1] : "20261125.2.05";
    var el = document.getElementById('versao-display');
    if(el) el.textContent = "v" + versao;
  }catch(e){}
})();
function ativarEnter(){
  const mat = document.getElementById('matricula') || document.querySelector('input[placeholder*="MATRÍCULA"]');
  const nome = document.getElementById('nome') || document.querySelector('input[placeholder*="NOME"]');
  const senha = document.getElementById('senha') || document.querySelector('input[placeholder*="SENHA"]');
  const btnEntrar = document.getElementById('btnEntrar') || document.querySelector('button') || document.querySelector('[onclick*="entrar"]');
  [mat, nome, senha].forEach(el=>{
    if(!el) return;
    el.addEventListener('keydown', function(e){
      if(e.key === 'Enter'){
        e.preventDefault();
        if(this === mat && nome){ nome.focus(); }
        else if(this === nome && senha){ senha.focus(); }
        else {
          if(typeof entrar === 'function') entrar();
          else if(typeof entrarNoSistema === 'function') entrarNoSistema();
          else if(typeof login === 'function') login();
          else if(btnEntrar) btnEntrar.click();
        }
      }
    });
  });
}
ativarEnter();


async function atualizarListaPesquisa(){
  var st = document.getElementById('statusAtualizarLista');
  var btn = document.getElementById('btnAtualizarLista');
  if(st) st.innerHTML = '⏳ Atualizando lista...';
  if(btn){ btn.disabled = true; btn.innerText = '⏳...'; }
  try{
    var r = await fetch('https://script.google.com/macros/s/AKfycbwUIspP7xB_InyXoNNDLchbqe3JcVcxObtTxZkd8ho9a6oH0CXPwwY8vvk4Ymofp_gg/exec?t='+Date.now());
    var d = await r.json();
    cacheConsultaFull = d.map(x=>({mat:String(x[1]).trim(), mat5:String(x[1]).trim().padStart(5,'0'), nome:String(x[2]).trim(), nomeU:String(x[2]).trim().toUpperCase()}));
    if(st) st.innerHTML = '✅ Lista atualizada! '+cacheConsultaFull.length+' nomes. Pode pesquisar de novo.';
    // se já tinha algo digitado, pesquisa de novo na hora
    var inp = document.getElementById('pesquisaNome');
    if(inp && inp.value.trim().length >= 2){ inp.dispatchEvent(new Event('input')); }
  }catch(e){
    if(st) st.innerHTML = '❌ Erro ao atualizar: '+e.message;
  }
  if(btn){ btn.disabled = false; btn.innerText = '🔄'; }
}

// LISTA ABAIXO DO NOME - CONSULTA COLUNA C - IGUAL VIDEO - ATUALIZADO PESQUISA / RESULTADO TRAVADO
let cacheConsultaFull = [];
fetch('https://script.google.com/macros/s/AKfycbwUIspP7xB_InyXoNNDLchbqe3JcVcxObtTxZkd8ho9a6oH0CXPwwY8vvk4Ymofp_gg/exec?t='+Date.now())
.then(r=>r.json()).then(d=>{ cacheConsultaFull = d.map(x=>({mat:String(x[1]).trim(), mat5:String(x[1]).trim().padStart(5,'0'), nome:String(x[2]).trim(), nomeU:String(x[2]).trim().toUpperCase()})); });

function escolherConsulta(mat, nome){

  // SE ESTAVA NO PROVISÓRIO, DESMARCA E VOLTA PRO NORMAL
  var chk = document.getElementById('chkNaoLocalizei');
  if(chk && chk.checked){
    chk.checked = false;
    _provisorioConfirmado = false;
    toggleNaoLocalizei(); // volta botão Salvar verde, destrava matrícula, some o aviso amarelo
  }

  document.getElementById('novaMatricula').value = String(mat).padStart(5,'0');
  document.getElementById('novoNome').value = nome.toUpperCase();
  document.getElementById('pesquisaNome').value = '';
  if(document.getElementById('listaPesquisa')) document.getElementById('listaPesquisa').innerHTML='';
  document.getElementById('resultado-novo-aluno').innerHTML='';
  document.getElementById('novoZap').focus();
}

let _abrir = abrirNovoAluno;
abrirNovoAluno = function(){
  modoEsqueciSenha = false;

  // SEMPRE VEM ASSIM DA FOTO 1 - Pré-Cadastro
  let btn = document.getElementById('btnSalvarVerde');
  if(btn){
    btn.style.display = 'block';
    btn.innerText = '✅ Salvar';
    btn.style.background = '#16a34a';
    btn.style.color = 'white';
    btn.style.fontWeight = '800';
    btn.setAttribute('onclick', "salvarNovoAluno()");
  }
  let btnP = document.getElementById('btnSalvarProvisorio');
  if(btnP) btnP.style.display = 'none';

  let matEl = document.getElementById('novaMatricula');
  if(matEl){ matEl.disabled = false; matEl.style.opacity = "1"; matEl.placeholder = "EX: 00123"; }
  let nomEl = document.getElementById('novoNome');
  if(nomEl){ nomEl.disabled = false; nomEl.style.opacity = "1"; nomEl.placeholder = "ALUNO"; }
  let pesqEl = document.getElementById('pesquisaNome');
  if(pesqEl){ pesqEl.disabled = false; pesqEl.style.opacity = "1"; pesqEl.placeholder = "DIGITE PARA PESQUISAR..."; }

  let chk = document.getElementById('chkNaoLocalizei');
  if(chk){ chk.checked = false; chk.style.display = ''; if(chk.parentElement) chk.parentElement.style.display = ''; }
  if(document.getElementById('btnAtualizarLista')) document.getElementById('btnAtualizarLista').disabled = false;

  _abrir();
  let inp = document.getElementById('pesquisaNome');
  let box = document.getElementById('listaPesquisa');
  if(!inp || !box) return;
  inp.value = '';
  document.getElementById('novoNome').value = '';
  document.getElementById('novaMatricula').value = document.getElementById('matricula').value;
  box.innerHTML = '';
  inp.oninput = function(){
    let q = this.value.toUpperCase().trim();
    if(q.length<1){ box.innerHTML=''; return; }
    let ach = [];
    for(let i=0;i<cacheConsultaFull.length && ach.length<20;i++){ if(cacheConsultaFull[i].nomeU.indexOf(q) !== -1){ ach.push(cacheConsultaFull[i]); } }
    if(!ach.length){ box.innerHTML=`<div style='padding:8px;color:#94A3B8'>Nenhum para "${q}"</div>`; return; }

    box.innerHTML = `<div style='max-height:220px;overflow:auto;background:#0F172A;border:1px solid #334155;border-radius:8px;margin-top:4px;margin-bottom:12px'>${ach.map(o=>`<div class="item-consulta" onclick="escolherConsulta('${o.mat}','${o.nome.replace(/'/g,' ')}')"><b>${o.mat5}</b> - ${o.nome}</div>`).join('')}</div>`;
  };
};



function formatarZap(el){
  let v = el.value.replace(/\D/g,'').slice(0,11);
  if(v.length > 10){
    v = v.replace(/^(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
  } else if(v.length > 6){
    v = v.replace(/^(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
  } else if(v.length > 2){
    v = v.replace(/^(\d{2})(\d{0,5})/, '($1) $2');
  } else if(v.length > 0){
    v = v.replace(/^(\d{0,2})/, '($1');
  }
  el.value = v;
}


// CHECKBOX - TROCA O BOTÃO
// === INOVAÇÃO - CONTROLE DO AVISO, NÃO TIRA NADA DA FUNÇÃO ===
var _provisorioConfirmado = false;

function toggleNaoLocalizei(){
  let marcado = document.getElementById('chkNaoLocalizei').checked;
  let campoBusca = document.getElementById('pesquisaNome');
  let campoMat = document.getElementById('novaMatricula');
  let campoNome = document.getElementById('novoNome');

  // === INOVAÇÃO INICIO - SE MARCOU E AINDA NÃO CONFIRMOU, PERGUNTA PRIMEIRO ===
  if(marcado && !_provisorioConfirmado){
    document.getElementById('chkNaoLocalizei').checked = false;
    abrirModalConfirmarProvisorio();
    return;
  }
  _provisorioConfirmado = false;
  // === INOVAÇÃO FIM ===

  document.getElementById('btnSalvarVerde').style.display = marcado ? 'none' : 'block';
  document.getElementById('btnSalvarProvisorio').style.display = marcado ? 'block' : 'none';

  if(marcado){
    campoBusca.value = "";
    campoBusca.placeholder = "DIGITE SEU NOME COMPLETO";
    campoMat.value = "";
    campoMat.placeholder = "AUTO";
    campoMat.disabled = true;
    campoMat.style.opacity = "0.4";
    campoNome.value = "";
    campoNome.placeholder = "SERÁ PREENCHIDO AUTOMÁTICO";
    document.getElementById('listaPesquisa').innerHTML = "";


document.getElementById('resultado-novo-aluno').innerHTML = "<div class='piscar-aviso' style='color:#fbbf24;padding:10px 12px;background:#0F172A;border:1px solid #f59e0b;border-radius:6px;text-align:justify;line-height:1.5;font-size:12px'>⚠️ Modo cadastro provisório ATIVO<br>Digite NOME COMPLETO e informe WhatsApp e CPF.<br>-----------------------------------------------<br>LEMBRANDO que sua matricula é temporária<br>A não regularização junto a secrectaria de sua igreja, promoverá impecilios para gerar o certificado</div>";


    campoBusca.focus();
    // SÓ ACRESCENTADO - TRAVA O ATUALIZAR QUANDO MARCA
    var btnAtu = document.getElementById('btnAtualizarLista');
    if(btnAtu){ btnAtu.disabled = true; btnAtu.style.opacity = "0.4"; }
  } else {
    campoBusca.value = "";
    campoBusca.placeholder = "DIGITE PARA PESQUISAR...";
    campoMat.disabled = false;
    campoMat.placeholder = "EX: 00123";
    campoMat.style.opacity = "1";
    campoNome.placeholder = "ALUNO";
    document.getElementById('resultado-novo-aluno').innerHTML = "";
    // SÓ ACRESCENTADO - DESTRAVA O ATUALIZAR QUANDO DESMARCA
    var btnAtu2 = document.getElementById('btnAtualizarLista');
    if(btnAtu2){ btnAtu2.disabled = false; btnAtu2.style.opacity = "1"; }
  }
}

// === INOVAÇÃO - SÓ COLA ABAIXO, NÃO MEXER NA FUNÇÃO DE CIMA ===
function abrirModalConfirmarProvisorio(){
  let old = document.getElementById('modalConfirmarProvisorio');
  if(old) old.remove();
  let div = document.createElement('div');
  div.id = 'modalConfirmarProvisorio';
  div.style = 'position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:100005;display:flex;align-items:center;justify-content:center;padding:20px';
  div.innerHTML = `
  <div style="background:#fff;border-radius:16px;padding:24px 20px;max-width:380px;width:100%;text-align:center;font-family:sans-serif;box-shadow:0 10px 30px rgba(0,0,0,0.3)">
    <div style="font-size:28px">⚠️</div>
    <div style="font-size:15px;font-weight:900;color:#111;margin:8px 0">ATENÇÃO - CADASTRO PROVISÓRIO</div>
    <div style="font-size:13px;color:#222;line-height:1.5;text-align:justify">
      Para esse tipo de procedimento, você precisa ter certeza que o seu nome <b>NÃO ESTEJA CONTIDA</b> na lista do CODPOINT.<br><br>
      Sugiro que retorne na lista e volte a pesquisar o seu nome usando por exemplo um dos sobrenomes.<br><br>
      <b>Quer rever sua pesquisa?</b>
    </div>
    <div style="display:flex;gap:10px;margin-top:20px">
      <button onclick="confirmarProvisorioSIM()" style="flex:1;background:#16a34a;color:white;border:0;padding:14px;border-radius:10px;font-weight:900;cursor:pointer;font-size:14px">SIM, REVER</button>
      <button onclick="confirmarProvisorioNAO()" style="flex:1;background:#111;color:white;border:0;padding:14px;border-radius:10px;font-weight:900;cursor:pointer;font-size:14px">NÃO, CONTINUAR</button>
    </div>
  </div>`;
  document.body.appendChild(div);
  div.onclick = (e)=>{ if(e.target.id==='modalConfirmarProvisorio') confirmarProvisorioSIM(); };
}

// SIM = volta pra pesquisa, check continua desmarcado
function confirmarProvisorioSIM(){
  document.getElementById('modalConfirmarProvisorio')?.remove();
  _provisorioConfirmado = false;
  document.getElementById('chkNaoLocalizei').checked = false;
  toggleNaoLocalizei();
  let campoBusca = document.getElementById('pesquisaNome');
  if(campoBusca){ campoBusca.value = ""; campoBusca.focus(); }
  if(document.getElementById('listaPesquisa')) document.getElementById('listaPesquisa').innerHTML = "";
}

// NÃO = marca o check e avança pro provisório
function confirmarProvisorioNAO(){
  document.getElementById('modalConfirmarProvisorio')?.remove();
  _provisorioConfirmado = true;
  document.getElementById('chkNaoLocalizei').checked = true;
  toggleNaoLocalizei();
}

// FORÇA MAIÚSCULO
document.getElementById('pesquisaNome').addEventListener('input', function(){
  this.value = this.value.toUpperCase();
});


function limparNovoAluno(){

  document.getElementById('novoCongregacao').value = '';
  congregacaoValida = '';
  setCheckCong(false);
  document.getElementById('listaCongregacoes').innerHTML = '';
  document.getElementById('erroCongregacao').style.display = 'none';

  ['pesquisaNome','novoNome','novaMatricula','novoZap','novoCpf'].forEach(function(id){
    var el = document.getElementById(id);
    if(el){ el.value=''; el.style.borderColor=''; }
  });
  if(document.getElementById('listaPesquisa')) document.getElementById('listaPesquisa').innerHTML='';
  if(document.getElementById('resultado-novo-aluno')) document.getElementById('resultado-novo-aluno').innerHTML='';
  if(document.getElementById('statusAtualizarLista')) document.getElementById('statusAtualizarLista').innerHTML='';
  var chk = document.getElementById('chkNaoLocalizei');
  if(chk && chk.checked){ chk.checked=false; toggleNaoLocalizei(); }
  var btn = document.getElementById('btnSalvarVerde');
  if(btn){
    btn.innerText='✅ Salvar';
    btn.style.background='#16a34a';
    btn.style.color='white';
    btn.setAttribute('onclick',"salvarNovoAluno()");
    btn.style.display='block';
  }
  var btnP = document.getElementById('btnSalvarProvisorio');
  if(btnP) btnP.style.display='none';
  var inp = document.getElementById('pesquisaNome');
  if(inp) inp.focus();
}

function toggleSubmenuAdm(e){
  if(e) e.stopPropagation();
  document.querySelector('.menu-grupo-adm').classList.toggle('aberto');
}

// ===== TESTES + RECUPERAR - ESPERA O ACESSO LIBERAR =====
function esperarAcessoELiberar(botao, nomeFuncao, titulo){
  abrir('Cadastro.html', botao, titulo);

  var tent = 0;
  var iv = setInterval(function(){
    tent++;
    try{
      var iframe = document.getElementById('tela-Cadastro.html');
      if(!iframe || !iframe.contentWindow) return;

      // Pergunta pro próprio Cadastro se já pode abrir
      // usa a mesma função que ele já usa pra travar
      var pode = true;
      if(typeof iframe.contentWindow.verificarDadosCompletos === 'function'){
        pode = iframe.contentWindow.verificarDadosCompletos();
      }

      if(pode){
        clearInterval(iv);
        if(typeof iframe.contentWindow[nomeFuncao] === 'function'){
          iframe.contentWindow[nomeFuncao]();
        }
        return;
      }
    }catch(e){}
    // Se em 10s não liberar, chama mesmo assim
    // aí o próprio Cadastro mostra o modal de "Dados incompletos"
    if(tent > 50){
      clearInterval(iv);
      try{
        var iframe2 = document.getElementById('tela-Cadastro.html');
        if(iframe2 && iframe2.contentWindow && typeof iframe2.contentWindow[nomeFuncao] === 'function'){
          iframe2.contentWindow[nomeFuncao]();
        }
      }catch(e){}
    }
  }, 200);
}

function abrirTestesDoCadastro(botao){
  esperarAcessoELiberar(botao, 'abrirTeste52', 'Testes');
}

function abrirRecuperarDoCadastro(botao){
  esperarAcessoELiberar(botao, 'recuperar', 'Recuperar');
}


// ===== ESQUECI SENHA - FINAL =====
let modoEsqueciSenha = false;

async function abrirEsqueciSenhaNovo(){
  let mat = (document.getElementById('matricula').value||'').replace(/\D/g,'').padStart(5,'0');
  let nomeTopo = (document.getElementById('nome').value||'').trim();
  let erro = document.getElementById('erro-login');
  if(!mat || mat==='00000' || !nomeTopo || nomeTopo.toUpperCase().includes('INEXISTE')){
    erro.style.display='block';
    erro.innerHTML='⚠️ USUARIO NÃO ESTÁ CADASTRADO<br>Informe sua MATRÍCULA';
    return;
  }
  erro.style.display='none';
  await abrirEsqueciSenhaNovoContinuar(mat, nomeTopo);
}

async function abrirEsqueciSenhaNovoContinuar(mat, nomeTopo){
  let erro = document.getElementById('erro-login');

  // API JÁ TÁ NO JS - usa o cacheDados que já foi carregado no login
  let achado = cacheDados.find(x=> String(x.Matricula||'').padStart(5,'0')===mat);
  if(!achado){
    erro.style.display='block';
    erro.innerHTML='⚠️ PESSOA NÃO ESTÁ CADASTRADA';
    return;
  }
  erro.style.display='none';
  modoEsqueciSenha = true;

  document.getElementById('modal-novo').classList.add('ativo');
  document.getElementById('box-novo-aluno').style.display='block';
  carregarCongregacoes();
  let nomeReal = String(achado.Nome||achado.NOME||nomeTopo).toUpperCase();
  document.getElementById('novaMatricula').value = mat;
  document.getElementById('novaMatricula').disabled = true;
  document.getElementById('novaMatricula').style.opacity = "1";
  document.getElementById('novaMatricula').style.color = "#F1F5F9";
  document.getElementById('novaMatricula').style.background = "#0F172A";

  document.getElementById('novoNome').value = nomeReal;
  document.getElementById('novoNome').disabled = true;
  document.getElementById('novoNome').style.opacity = "1";
  document.getElementById('novoNome').style.color = "#F1F5F9";
  document.getElementById('novoNome').style.background = "#0F172A";

  // CAMPO DO X - SEM OPACO, COM NOME APARECENDO
  document.getElementById('pesquisaNome').value = nomeReal;
  document.getElementById('pesquisaNome').disabled = true;
  document.getElementById('pesquisaNome').style.opacity = "1";
  document.getElementById('pesquisaNome').style.color = "#F1F5F9";
  document.getElementById('pesquisaNome').style.background = "#0F172A";
  document.getElementById('pesquisaNome').placeholder = "LISTA CODPOINT - TRAVADA";

  if(document.getElementById('listaPesquisa')) document.getElementById('listaPesquisa').innerHTML='';
  if(document.getElementById('btnAtualizarLista')) document.getElementById('btnAtualizarLista').disabled = true;

  let chk = document.getElementById('chkNaoLocalizei');
  if(chk){ chk.checked=false; chk.style.display='none'; if(chk.parentElement) chk.parentElement.style.display='none'; }

  document.getElementById('novoZap').value='';
  document.getElementById('novoCpf').value='';

  let btnVerde = document.getElementById('btnSalvarVerde');
  if(btnVerde){ btnVerde.style.display='block'; btnVerde.innerText='✅ GERAR CÓDIGO'; btnVerde.setAttribute('onclick',"salvarEsqueciSenhaNovo()"); }
  let btnProv = document.getElementById('btnSalvarProvisorio');
  if(btnProv) btnProv.style.display='none';

  document.getElementById('resultado-novo-aluno').innerHTML="<div style='color:#fbbf24;padding:8px;background:#0F172A;border:1px solid #f59e0b;border-radius:6px;text-align:center;font-size:12px'>ESQUECI A SENHA - Digite seu WhatsApp e CPF cadastrados<br>para gerar o código provisório</div>";
  document.getElementById('novoZap').focus();
}

async function salvarEsqueciSenhaNovo(){
  let mat = (document.getElementById('novaMatricula').value||'').replace(/\D/g,'').padStart(5,'0');
  let zap = (document.getElementById('novoZap').value||'').replace(/\D/g,'');
  let cpf = (document.getElementById('novoCpf').value||'').replace(/\D/g,'');
  let resDiv = document.getElementById('resultado-novo-aluno');
  if(zap.length<10){ resDiv.innerHTML="<div style='color:#fca5a5'>⚠️ Digite seu WhatsApp completo</div>"; return; }
  if(cpf.length!==11){ resDiv.innerHTML="<div style='color:#fca5a5'>⚠️ Digite seu CPF com 11 dígitos</div>"; return; }
  let achado = cacheDados.find(x=> String(x.Matricula||'').padStart(5,'0')===mat);
  if(!achado){ resDiv.innerHTML="<div style='color:#fca5a5'>⚠️ Pessoa não encontrada</div>"; return; }
  let zapBanco = String(achado.WhatsApp||achado.Zap||achado.Telefone||achado.WHATSAPP||'').replace(/\D/g,'');
  let cpfBanco = String(achado.CPF||achado.Cpf||'').replace(/\D/g,'');
  if(zap!==zapBanco || cpf!==cpfBanco){
    resDiv.innerHTML="<div style='color:#fca5a5;padding:10px;background:#0F172A;border:1px solid #f87171;border-radius:6px;text-align:center'>❌ WhatsApp ou CPF não confere com o cadastro.<br>Confira e tente de novo.</div>";
    return;
  }

  resDiv.innerHTML="<div style='color:#fbbf24'>⏳ Gerando código...</div>";

  // 1º TENTA PEGAR DA COLUNA AO - TEMPORARIO QUE JÁ VEIO NO cacheDados
  let codigo = achado.Temporario || achado.TEMPORARIO || achado['Acesso Temporario'] || achado['ACESSO TEMPORARIO'] || achado.AO || achado.Temporário || '';

  // 2º SE NÃO TIVER NA COLUNA AO, AÍ SIM CHAMA A API
  if(!codigo){
    try{
      let r = await apiGet('gerarAcessoTemporario?matricula='+mat);
      codigo = r.codigo || r.senha || r.data?.codigo || r.data?.senha || '';
    }catch(e){}
  }

  if(!codigo){
    resDiv.innerHTML="<div style='color:#fca5a5'>❌ Sem código na coluna AO - Temporário.<br>Gera o código na planilha e tenta de novo.</div>";
    return;
  }

  resDiv.innerHTML="<div style='color:#fbbf24'>⏳ aguarde, gerando codigo...</div>";
  await new Promise(r => setTimeout(r, 2000));

  resDiv.innerHTML="<div style='background:#0F172A;border:2px solid #22c55e;border-radius:10px;padding:14px;text-align:center'><div style='color:#22c55e;font-weight:900'>✅ CÓDIGO GERADO</div><div style='font-size:28px;font-weight:900;letter-spacing:4px;color:#fff;margin:8px 0'>"+codigo+"</div><div style='color:#94A3B8;font-size:12px'>Copie e cole no campo SENHA</div></div>";
  document.getElementById('senha').value = codigo;
}

let cacheCongregacoes = [];
let congregacaoValida = '';

function setCheckCong(ok){
  let chk = document.getElementById('checkCong');
  if(chk) chk.checked = !!ok;
}

function carregarCongregacoes(){
  let inp = document.getElementById('novoCongregacao');
  let box = document.getElementById('listaCongregacoes');
  let erro = document.getElementById('erroCongregacao');
  if(!inp || !box) return;
  congregacaoValida = '';
  setCheckCong(false);
  inp.value = '';
  box.innerHTML = '';
  if(erro) erro.style.display='none';
  if(cacheCongregacoes.length) return;

  apiGet('congregacoes').then(r=>{
    let d = r.data || r || [];
    cacheCongregacoes = d.map(x=> String(x||'').trim()).filter((v,i,a)=> v && a.indexOf(v)===i).sort();
  }).catch(e=>{});

  inp.oninput = function(){
    let q = this.value.toUpperCase().trim();
    // DIGITOU / APAGOU / LIMPOU = LIMPA O CHECK
    if(q !== congregacaoValida){
      congregacaoValida = '';
      setCheckCong(false);
    }
    if(erro) erro.style.display='none';
    inp.style.borderColor = '#334155';
    if(q.length < 1){ box.innerHTML=''; return; }
    let ach = [];
    for(let i=0;i<cacheCongregacoes.length && ach.length<20;i++){
      if(cacheCongregacoes[i].toUpperCase().indexOf(q) !== -1) ach.push(cacheCongregacoes[i]);
    }
    if(!ach.length){ box.innerHTML=''; return; }
    box.innerHTML = `<div style='max-height:220px;overflow:auto;background:#0F172A;border:1px solid #334155;border-radius:8px;margin-top:4px'>${ach.map(o=>`<div class="item-cong" onclick="escolherCongregacao('${o.replace(/'/g,' ')}')">${o}</div>`).join('')}</div>`;
  };

  inp.onblur = function(){
    setTimeout(()=>{
      let v = inp.value.toUpperCase().trim();
      if(!v){
        congregacaoValida = '';
        setCheckCong(false);
        return;
      }
      let existe = cacheCongregacoes.map(c=>c.toUpperCase()).includes(v);
      if(!existe || v !== congregacaoValida){
        inp.value = '';
        congregacaoValida = '';
        setCheckCong(false);
        box.innerHTML = '';
        inp.style.borderColor = '#f87171';
        if(erro){
          erro.style.display='block';
          erro.innerHTML = '⚠️ Essa congregação não existe. Selecione uma da lista.';
        }
      }
    }, 200);
  };
}

function escolherCongregacao(nome){
  let inp = document.getElementById('novoCongregacao');
  inp.value = nome.toUpperCase();
  congregacaoValida = nome.toUpperCase();
  setCheckCong(true); // CLICOU NA LISTA = MARCA O CHECKBOX
  document.getElementById('listaCongregacoes').innerHTML = '';
  document.getElementById('erroCongregacao').style.display='none';
  inp.style.borderColor = '#334155';
}

async function atualizarSistemaManual(){
  let btn = document.getElementById('btn-atualizar-sistema');
  let textoOriginal = btn.innerHTML;
  btn.innerHTML = '<span style="font-size:20px; line-height:1;">⏳</span> Verificando...';
  btn.disabled = true;

  try{
    let r;
    try{ 
      r = await fetch('versao.json?v='+Date.now(), {cache:'no-store'}); 
      if(!r.ok) throw 0; 
    } catch(e){ 
      r = await fetch('version.json?v='+Date.now(), {cache:'no-store'}); 
    }
    const j = await r.json();
    let atual = localStorage.getItem('v_sistema');

    if(!atual){
      localStorage.setItem('v_sistema', j.versao);
      mostrarMsgAtualizar('✅ Sistema já foi atualizado! Versão: ' + j.versao, 'sucesso');
      btn.innerHTML = textoOriginal;
      btn.disabled = false;
      return;
    }

    if(atual === j.versao){
      mostrarMsgAtualizar('✅ Sistema já foi atualizado! Versão: ' + j.versao, 'sucesso');
      btn.innerHTML = textoOriginal;
      btn.disabled = false;
      return;
    }

    // TEM VERSÃO NOVA - ATUALIZA
    btn.innerHTML = '<span style="font-size:20px; line-height:1;">⏳</span> Atualizando...';
    localStorage.setItem('v_sistema', j.versao);
    if('caches' in window){
      const ks = await caches.keys();
      await Promise.all(ks.map(n=>caches.delete(n)));
    }
    if('serviceWorker' in navigator){
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(reg=>reg.unregister()));
    }
    mostrarMsgAtualizar('✅ Atualizado para versão ' + j.versao + '! Recarregando...', 'sucesso');
    setTimeout(()=> location.reload(true), 1200);

  }catch(e){
    mostrarMsgAtualizar('❌ Erro ao verificar atualização. Tenta de novo.', 'erro');
    btn.innerHTML = textoOriginal;
    btn.disabled = false;
  }
}

function mostrarMsgAtualizar(texto, tipo){
  let el = document.getElementById('msgAtualizarSistema');
  if(!el){
    el = document.createElement('div');
    el.id = 'msgAtualizarSistema';
    el.style = 'position:fixed;top:20px;left:50%;transform:translateX(-50%);z-index:100007;padding:14px 20px;border-radius:12px;font-weight:800;font-size:13px;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,0.4);max-width:90%;';
    document.body.appendChild(el);
  }
  el.textContent = texto;
  el.style.background = tipo === 'sucesso' ? '#16a34a' : '#dc3545';
  el.style.color = 'white';
  el.style.display = 'block';
  setTimeout(()=>{ el.style.display = 'none'; }, 4000);
}
