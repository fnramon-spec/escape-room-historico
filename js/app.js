import { mission } from "../data/missions.js";
import { authReady } from "./firebase.js";

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "arquivo-secreto-v1";
let state = loadState();
let activeTeamId = null;
let activeChallengeId = null;
let timerHandle = null;
let hintShown = {};

authReady.then(() => {
  const status = document.getElementById("firebase-status");
  if (status) status.textContent = "IDENTIDADE FIREBASE ATIVA";
}).catch((error) => {
  const status = document.getElementById("firebase-status");
  if (status) status.textContent = "FALHA NA AUTENTICAÇÃO";
  console.error("Firebase Authentication:", error);
});

function loadState(){ try{return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {room:null,teams:[]};}catch{return {room:null,teams:[]};} }
function save(){ localStorage.setItem(STORAGE_KEY,JSON.stringify(state)); renderTeacher(); }
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2300);}
function code(){return Math.random().toString(36).slice(2,8).toUpperCase();}
function teamTemplate(name,id){return {id,name,answers:{},hints:{},essay:"",finishedAt:null};}
function currentTeam(){return state.teams.find(t=>t.id===activeTeamId);}
function solvedCount(team){return mission.challenges.filter(c=>team.answers[c.id]?.correct).length;}
function score(team){return mission.challenges.reduce((sum,c)=>{const a=team.answers[c.id];if(!a?.correct)return sum;return sum+(c.type==="text"?100:Math.max(50,100-(team.hints[c.id]||0)*25));},0)+(team.finishedAt?200:0);}
function switchView(view){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.view===view));$("student-view").classList.toggle("hidden",view!=="student");$("teacher-view").classList.toggle("hidden",view!=="teacher");}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>switchView(b.dataset.view)));

function renderNameInputs(){const n=Number($("team-count").value);$("team-names").innerHTML="";for(let i=0;i<n;i++){const input=document.createElement("input");input.placeholder=`Nome da equipe ${i+1}`;input.value=state.teams[i]?.name||["Equipe Alfa","Equipe Bravo","Equipe Charlie","Equipe Delta","Equipe Echo","Equipe Foxtrot","Equipe Golf","Equipe Hotel"][i];input.dataset.teamName="";$("team-names").append(input);}}
$("team-count").addEventListener("change",renderNameInputs);
function createRoom(){
  const names=[...document.querySelectorAll("[data-team-name]")].map((e,i)=>e.value.trim()||`Equipe ${i+1}`);
  state={room:{code:code(),duration:Number($("duration").value),createdAt:Date.now(),endsAt:Date.now()+Number($("duration").value)*60000},teams:names.map((n,i)=>teamTemplate(n,`t${i+1}`))};
  activeTeamId=null;activeChallengeId=null;save();$("room-code-display").textContent=state.room.code;$("room-created").classList.remove("hidden");$("room-label").textContent=`SALA ${state.room.code}`;populateTeamSelect();$("join-code").value=state.room.code;renderTeacher();toast("Sala criada neste dispositivo.");
}
$("create-room").addEventListener("click",createRoom);
function populateTeamSelect(){const select=$("team-select");select.innerHTML='<option value="">Selecione uma equipe</option>';state.teams.forEach(t=>{const o=document.createElement("option");o.value=t.id;o.textContent=t.name;select.append(o);});}
$("copy-code").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(state.room?.code||"");toast("Código copiado.");}catch{toast("Não foi possível copiar automaticamente.");}});
$("join-btn").addEventListener("click",()=>{
  if(!state.room){toast("O professor precisa criar uma sala primeiro.");return;}
  if($("join-code").value.trim().toUpperCase()!==state.room.code){toast("Código de sala não encontrado neste dispositivo.");return;}
  if(!$("team-select").value){toast("Selecione sua equipe.");return;}
  activeTeamId=$("team-select").value;activeChallengeId=null;hintShown={};$("student-empty").classList.add("hidden");$("game-area").classList.remove("hidden");$("active-team").textContent=currentTeam().name;renderChallenges();updateProgress();startTimer();toast("Acesso autorizado. Boa investigação.");
});
function renderChallenges(){
  const team=currentTeam();if(!team)return;
  $("challenge-list").innerHTML="";
  mission.challenges.forEach((c,i)=>{const done=!!team.answers[c.id]?.correct;const button=document.createElement("button");button.className="file-item"+(activeChallengeId===c.id?" active":"");button.disabled=i>0&&!team.answers[mission.challenges[i-1].id]?.correct;button.innerHTML=`<span class="file-num">${done?"✓":String(c.id).padStart(2,"0")}</span><span><b>${c.title}</b><small>${done?"ARQUIVO DECIFRADO":button.disabled?"BLOQUEADO":c.category}</small></span>`;button.addEventListener("click",()=>{activeChallengeId=c.id;renderChallenges();renderChallenge();});$("challenge-list").append(button);});
  if(!activeChallengeId){const next=mission.challenges.find(c=>!team.answers[c.id]?.correct);activeChallengeId=next?.id||5;}
  renderChallenge();
}
function renderChallenge(){
  const c=mission.challenges.find(x=>x.id===activeChallengeId),team=currentTeam();if(!c||!team)return;
  const panel=$("challenge-panel");panel.innerHTML="";
  const top=document.createElement("div");top.className="challenge-top";top.innerHTML=`<span>ARQUIVO ${String(c.id).padStart(2,"0")} / 05</span><span>${c.category}</span>`;panel.append(top);
  const title=document.createElement("h3");title.textContent=c.title;panel.append(title);
  const intro=document.createElement("p");intro.textContent=c.intro;panel.append(intro);
  const evidence=document.createElement("div");evidence.className="evidence";evidence.innerHTML=`<small>${c.evidenceTitle}</small>`;const quote=document.createElement("p");quote.textContent=c.evidence;evidence.append(quote);const note=document.createElement("p");note.textContent=c.note;note.style.cssText="font:10px Manrope;color:#9aa5a8;margin:10px 0 0;font-style:normal";evidence.append(note);panel.append(evidence);
  const question=document.createElement("p");question.className="question";question.textContent=c.question;panel.append(question);
  if(c.type==="choice"){const options=document.createElement("div");options.className="answer-options";c.options.forEach((opt,i)=>{const label=document.createElement("label");label.className="answer-option";const radio=document.createElement("input");radio.type="radio";radio.name="answer";radio.value=i;label.append(radio,document.createTextNode(opt));options.append(label);});panel.append(options);}
  if(c.type==="match"){const options=document.createElement("div");options.className="answer-options";c.pairs.forEach(([s],i)=>{const label=document.createElement("label");label.className="field";label.style.margin="6px 0";label.textContent=s;const select=document.createElement("select");select.dataset.pair=i;select.innerHTML='<option value="">Selecione a relação</option>'+c.options.map((o,j)=>`<option value="${j}">${o}</option>`).join("");label.append(select);options.append(label);});panel.append(options);}
  if(c.type==="text"){const area=document.createElement("textarea");area.id="essay-answer";area.className="answer-text";area.placeholder="Registre a interpretação histórica da equipe...";area.value=team.essay||"";panel.append(area);const rubric=document.createElement("p");rubric.className="muted";rubric.textContent=c.rubric;panel.append(rubric);}
  const hint=document.createElement("div");hint.id="hint-area";panel.append(hint);
  const feedback=document.createElement("div");feedback.id="answer-feedback";panel.append(feedback);
  const actions=document.createElement("div");actions.className="challenge-actions";
  const hintBtn=document.createElement("button");hintBtn.className="button button-outline";hintBtn.textContent="SOLICITAR DICA";hintBtn.addEventListener("click",()=>showHint(c,team));actions.append(hintBtn);
  const submit=document.createElement("button");submit.className="button button-gold";submit.textContent=c.type==="text"?"ENVIAR PARA AVALIAÇÃO":"VALIDAR RESPOSTA";submit.addEventListener("click",()=>submitAnswer(c,team));actions.append(submit);panel.append(actions);
  if(team.answers[c.id]?.correct){feedback.className="feedback good";feedback.textContent="Arquivo decifrado! A próxima pista está liberada.";submit.disabled=true;submit.textContent="DESAFIO CONCLUÍDO";}
  if(team.hints[c.id]){hint.className="hint-box";hint.textContent=`Dica utilizada: ${team.hints[c.id]} de 2`;}
}
function showHint(c,team){const used=team.hints[c.id]||0;if(used>=2){toast("As duas dicas deste arquivo já foram utilizadas.");return;}team.hints[c.id]=used+1;const area=$("hint-area");area.className="hint-box";area.textContent=`DICA ${used+1}: ${c.hints[used]}`;save();renderTeacher();}
function submitAnswer(c,team){
  const feedback=$("answer-feedback");let correct=false;
  if(c.type==="choice"){const selected=document.querySelector('input[name="answer"]:checked');correct=!!selected&&Number(selected.value)===c.answer;}
  if(c.type==="match"){const vals=[...document.querySelectorAll("[data-pair]")].map(x=>x.value);correct=vals.length===4&&vals.every((v,i)=>Number(v)===c.answer[i]);}
  if(c.type==="text"){const value=$("essay-answer").value.trim();if(value.length<45){feedback.className="feedback bad";feedback.textContent="Desenvolva melhor a explicação (mínimo de 45 caracteres).";return;}team.essay=value;team.answers[c.id]={correct:true,submitted:true,manualReview:true};team.finishedAt=Date.now();save();renderChallenges();updateProgress();toast("Mensagem registrada. Professor: revise a justificativa.");return;}
  if(correct){team.answers[c.id]={correct:true};save();feedback.className="feedback good";feedback.textContent="Resposta correta. Arquivo decifrado!";updateProgress();setTimeout(()=>renderChallenges(),650);if(solvedCount(team)===5){team.finishedAt=Date.now();save();toast("Missão concluída!");}}
  else{feedback.className="feedback bad";feedback.textContent="A pista ainda não foi decifrada. Releia o documento e tente novamente.";}
}
function updateProgress(){const team=currentTeam();if(!team)return;const count=solvedCount(team);$("progress-text").textContent=`${count} de 5 arquivos decifrados`;$("progress-bar").style.width=(count/5*100)+"%";if(count===5)toast("Todos os arquivos foram decifrados.");}
function startTimer(){if(timerHandle)clearInterval(timerHandle);const end=state.room.endsAt;const tick=()=>{const seconds=Math.max(0,Math.floor((end-Date.now())/1000));$("timer").textContent=`${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;if(seconds===0){clearInterval(timerHandle);toast("Tempo encerrado. Registrem o que conseguiram descobrir.");}};tick();timerHandle=setInterval(tick,1000);}
function renderTeacher(){
  $("stat-teams").textContent=state.teams.length;
  const avg=state.teams.length?Math.round(state.teams.reduce((s,t)=>s+solvedCount(t),0)/(state.teams.length*5)*100):0;
  $("stat-progress").textContent=avg+"%";$("stat-finished").textContent=state.teams.filter(t=>solvedCount(t)===5).length;
  $("team-report").innerHTML="";
  if(!state.teams.length){$("team-report").innerHTML='<p class="muted">Crie uma sala para visualizar o acompanhamento das equipes.</p>';$("export-report").disabled=true;return;}
  $("export-report").disabled=false;
  state.teams.forEach(t=>{const row=document.createElement("div");row.className="report-row";const left=document.createElement("div");left.innerHTML=`<b>${escapeHtml(t.name)}</b><small>${solvedCount(t)} de 5 arquivos decifrados · ${t.finishedAt?"missão concluída":"em andamento"}</small>`;const right=document.createElement("span");right.className="report-score";right.textContent=score(t)+" pts";row.append(left,right);$("team-report").append(row);});
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("export-report").addEventListener("click",()=>{const rows=[["Equipe","Arquivos decifrados","Pontuação","Justificativa"],...state.teams.map(t=>[t.name,solvedCount(t),score(t),t.essay||""])];const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(";")).join("\n");const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="resultados-arquivo-secreto.csv";a.click();URL.revokeObjectURL(a.href);});
renderNameInputs();populateTeamSelect();renderTeacher();if(state.room){$("room-label").textContent="SALA "+state.room.code;$("join-code").value=state.room.code;$("room-code-display").textContent=state.room.code;$("room-created").classList.remove("hidden");}
