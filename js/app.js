import { mission } from "../data/missions.js";
import { authReady } from "./firebase.js";
import {
  createRoomRemote, getRoomDirectory, claimTeam,
  listenAllTeams, listenTeam, writeTeam, updateRoomStatus
} from "./room-service.js";

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "arquivo-secreto-v2";
let state = loadState();
let activeTeamId = null;
let activeChallengeId = null;
let timerHandle = null;
let currentUid = null;
let role = "visitor";
let stopTeamsListener = null;
let stopTeamListener = null;
let roomLookup = null;

function loadState() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { room: null, teams: [] }; }
  catch { return { room: null, teams: [] }; }
}
function persistLocal() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { console.warn(error); }
}
function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}
function code() { return Math.random().toString(36).slice(2, 8).toUpperCase(); }
function teamTemplate(name, id) {
  return { id, name, memberUid: "", answers: {}, hints: {}, essay: "", finishedAt: null };
}
function currentTeam() { return state.teams.find((team) => team.id === activeTeamId); }
function solvedCount(team) {
  return mission.challenges.filter((challenge) => team.answers?.[challenge.id]?.correct === true).length;
}
function score(team) {
  return mission.challenges.reduce((sum, challenge) => {
    const answer = team.answers?.[challenge.id];
    if (!answer?.correct) return sum;
    return sum + (challenge.type === "text" ? 100 : Math.max(50, 100 - (team.hints?.[challenge.id] || 0) * 25));
  }, 0) + (team.finishedAt ? 200 : 0);
}
function switchView(view) {
  document.querySelectorAll(".tab").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  $("student-view").classList.toggle("hidden", view !== "student");
  $("teacher-view").classList.toggle("hidden", view !== "teacher");
}
document.querySelectorAll(".tab").forEach((button) => button.addEventListener("click", () => switchView(button.dataset.view)));

authReady.then((user) => {
  currentUid = user.uid;
  const status = $("firebase-status");
  if (status) status.textContent = "IDENTIDADE FIREBASE ATIVA";
  if (state.room?.ownerUid === currentUid) {
    role = "teacher";
    attachTeacherListener(state.room.code);
    showRoomForTeacher();
  }
}).catch((error) => {
  const status = $("firebase-status");
  if (status) status.textContent = "FALHA NA AUTENTICAÇÃO";
  console.error("Firebase Authentication:", error);
  toast("Não foi possível autenticar neste dispositivo.");
});

function renderNameInputs() {
  const count = Number($("team-count").value);
  $("team-names").innerHTML = "";
  for (let i = 0; i < count; i++) {
    const input = document.createElement("input");
    input.placeholder = `Nome da equipe ${i + 1}`;
    input.value = ["Equipe Alfa", "Equipe Bravo", "Equipe Charlie", "Equipe Delta", "Equipe Echo", "Equipe Foxtrot", "Equipe Golf", "Equipe Hotel"][i];
    input.dataset.teamName = "";
    $("team-names").append(input);
  }
}
$("team-count").addEventListener("change", renderNameInputs);

async function createRoom() {
  if (!currentUid) { toast("Aguarde a autenticação do Firebase."); return; }
  const names = [...document.querySelectorAll("[data-team-name]")].map((input, index) => input.value.trim() || `Equipe ${index + 1}`);
  const duration = Number($("duration").value);
  const newRoom = {
    code: code(), duration, createdAt: Date.now(),
    endsAt: Date.now() + duration * 60000, ownerUid: currentUid
  };
  const teams = names.map((name, index) => teamTemplate(name, `t${index + 1}`));
  try {
    await createRoomRemote(newRoom, teams, currentUid);
    if (stopTeamsListener) stopTeamsListener();
    if (stopTeamListener) stopTeamListener();
    state = { room: newRoom, teams };
    role = "teacher";
    persistLocal();
    attachTeacherListener(newRoom.code);
    showRoomForTeacher();
    toast("Sala criada e publicada no Firebase.");
  } catch (error) {
    console.error(error);
    toast("Não foi possível criar a sala. Verifique as regras do banco.");
  }
}
$("create-room").addEventListener("click", createRoom);

function showRoomForTeacher() {
  if (!state.room) return;
  $("room-code-display").textContent = state.room.code;
  $("room-created").classList.remove("hidden");
  $("room-label").textContent = `SALA ${state.room.code}`;
  $("join-code").value = state.room.code;
  populateTeamSelect(state.teams.map((team) => ({ id: team.id, name: team.name })));
  renderTeacher();
}
function attachTeacherListener(roomCode) {
  if (stopTeamsListener) stopTeamsListener();
  stopTeamsListener = listenAllTeams(roomCode, (teams) => {
    if (role !== "teacher" || state.room?.code !== roomCode) return;
    state.teams = teams;
    persistLocal();
    renderTeacher();
  }, (error) => {
    console.error(error);
    toast("Falha ao acompanhar as equipes.");
  });
}
function populateTeamSelect(directory) {
  const select = $("team-select");
  select.innerHTML = '<option value="">Selecione uma equipe</option>';
  directory.forEach((team) => {
    const option = document.createElement("option");
    option.value = team.id;
    option.textContent = team.name;
    select.append(option);
  });
}
async function lookupRoom() {
  const roomCode = $("join-code").value.trim().toUpperCase();
  if (roomCode.length !== 6) return;
  try {
    const roomData = await getRoomDirectory(roomCode);
    if (!roomData?.meta || roomData.meta.status !== "active") {
      populateTeamSelect([]);
      toast("Sala não encontrada ou encerrada.");
      return;
    }
    roomLookup = { code: roomCode, ...roomData };
    const directory = Object.entries(roomData.directory).map(([id, value]) => ({ id, name: value.name }));
    populateTeamSelect(directory);
  } catch (error) {
    console.error(error);
    toast("Não foi possível consultar a sala.");
  }
}
$("join-code").addEventListener("change", lookupRoom);
$("join-code").addEventListener("blur", lookupRoom);
$("join-code").addEventListener("input", () => {
  $("join-code").value = $("join-code").value.toUpperCase();
});
$("copy-code").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(state.room?.code || ""); toast("Código copiado."); }
  catch { toast("Não foi possível copiar automaticamente."); }
});

$("join-btn").addEventListener("click", async () => {
  if (!currentUid) { toast("Aguarde a autenticação do Firebase."); return; }
  const roomCode = $("join-code").value.trim().toUpperCase();
  const teamId = $("team-select").value;
  if (!teamId) { await lookupRoom(); toast("Selecione uma equipe."); return; }
  try {
    const roomData = await getRoomDirectory(roomCode);
    if (!roomData?.meta || roomData.meta.status !== "active") throw new Error("Sala não encontrada ou encerrada.");
    const team = await claimTeam(roomCode, teamId, currentUid);
    state = {
      room: { code: roomCode, duration: roomData.meta.duration, endsAt: roomData.meta.endsAt },
      teams: [team]
    };
    role = "student";
    activeTeamId = teamId;
    activeChallengeId = null;
    if (stopTeamsListener) stopTeamsListener();
    if (stopTeamListener) stopTeamListener();
    stopTeamListener = listenTeam(roomCode, teamId, (updatedTeam) => {
      if (role !== "student" || activeTeamId !== teamId) return;
      state.teams = [updatedTeam];
      persistLocal();
      $("active-team").textContent = updatedTeam.name;
      renderChallenges();
      updateProgress();
    }, (error) => {
      console.error(error);
      toast("Conexão com a equipe interrompida.");
    });
    persistLocal();
    $("student-empty").classList.add("hidden");
    $("game-area").classList.remove("hidden");
    $("active-team").textContent = team.name;
    renderChallenges();
    updateProgress();
    startTimer();
    $("room-label").textContent = `SALA ${roomCode}`;
    toast("Equipe conectada à sala.");
  } catch (error) {
    console.error(error);
    toast(error.message || "Não foi possível entrar na equipe.");
  }
});

function save() {
  persistLocal();
  const team = currentTeam();
  if (role === "student" && team && state.room?.code) {
    writeTeam(state.room.code, team.id, team).catch((error) => {
      console.error(error);
      toast("Não foi possível salvar no banco de dados.");
    });
  }
  if (role === "teacher") renderTeacher();
}

function renderChallenges() {
  const team = currentTeam();
  if (!team) return;
  if (solvedCount(team) === mission.challenges.length) {
    renderCompletionScreen(team);
    return;
  }
  $("challenge-list").innerHTML = "";
  mission.challenges.forEach((challenge, index) => {
    const done = team.answers?.[challenge.id]?.correct === true;
    const button = document.createElement("button");
    button.className = "file-item" + (activeChallengeId === challenge.id ? " active" : "");
    button.disabled = index > 0 && team.answers?.[mission.challenges[index - 1].id]?.correct !== true;
    const number = document.createElement("span");
    number.className = "file-num";
    number.textContent = done ? "✓" : String(challenge.id).padStart(2, "0");
    const info = document.createElement("span");
    const title = document.createElement("b");
    title.textContent = challenge.title;
    const detail = document.createElement("small");
    detail.textContent = done ? "ARQUIVO DECIFRADO" : button.disabled ? "BLOQUEADO" : challenge.category;
    info.append(title, detail);
    button.append(number, info);
    button.addEventListener("click", () => {
      activeChallengeId = challenge.id;
      renderChallenges();
      renderChallenge();
    });
    $("challenge-list").append(button);
  });
  if (!activeChallengeId) {
    activeChallengeId = mission.challenges.find((challenge) => team.answers?.[challenge.id]?.correct !== true)?.id || 5;
  }
  renderChallenge();
}
function renderChallenge() {
  const challenge = mission.challenges.find((item) => item.id === activeChallengeId);
  const team = currentTeam();
  if (!challenge || !team) return;
  const panel = $("challenge-panel");
  panel.innerHTML = "";
  const top = document.createElement("div");
  top.className = "challenge-top";
  top.innerHTML = `<span>ARQUIVO ${String(challenge.id).padStart(2, "0")} / 05</span><span>${challenge.category}</span>`;
  panel.append(top);
  const title = document.createElement("h3");
  title.textContent = challenge.title;
  panel.append(title);
  const intro = document.createElement("p");
  intro.textContent = challenge.intro;
  panel.append(intro);
  const evidence = document.createElement("div");
  evidence.className = "evidence";
  const evidenceTitle = document.createElement("small");
  evidenceTitle.textContent = challenge.evidenceTitle;
  const quote = document.createElement("p");
  quote.textContent = challenge.evidence;
  const note = document.createElement("p");
  note.textContent = challenge.note;
  note.style.cssText = "font:10px Manrope;color:#9aa5a8;margin:10px 0 0;font-style:normal";
  evidence.append(evidenceTitle, quote, note);
  panel.append(evidence);
  const question = document.createElement("p");
  question.className = "question";
  question.textContent = challenge.question;
  panel.append(question);

  if (challenge.type === "choice") {
    const options = document.createElement("div");
    options.className = "answer-options";
    challenge.options.forEach((option, index) => {
      const label = document.createElement("label");
      label.className = "answer-option";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "answer";
      radio.value = index;
      label.append(radio, document.createTextNode(option));
      options.append(label);
    });
    panel.append(options);
  }
  if (challenge.type === "match") {
    const options = document.createElement("div");
    options.className = "answer-options";
    challenge.pairs.forEach(([statement], index) => {
      const label = document.createElement("label");
      label.className = "field";
      label.style.margin = "6px 0";
      label.textContent = statement;
      const select = document.createElement("select");
      select.dataset.pair = index;
      select.innerHTML = '<option value="">Selecione a relação</option>' + challenge.options.map((option, optionIndex) => `<option value="${optionIndex}">${option}</option>`).join("");
      label.append(select);
      options.append(label);
    });
    panel.append(options);
  }
  if (challenge.type === "text") {
    const area = document.createElement("textarea");
    area.id = "essay-answer";
    area.className = "answer-text";
    area.placeholder = "Registre a interpretação histórica da equipe...";
    area.value = team.essay || "";
    panel.append(area);
    const rubric = document.createElement("p");
    rubric.className = "muted";
    rubric.textContent = challenge.rubric;
    panel.append(rubric);
    if (team.answers?.[challenge.id]?.submitted && !team.answers?.[challenge.id]?.correct) {
      const pending = document.createElement("p");
      pending.className = "feedback";
      pending.textContent = "Resposta enviada. Aguardando avaliação do professor.";
      panel.append(pending);
    }
  }
  const hint = document.createElement("div");
  hint.id = "hint-area";
  panel.append(hint);
  const feedback = document.createElement("div");
  feedback.id = "answer-feedback";
  panel.append(feedback);
  const actions = document.createElement("div");
  actions.className = "challenge-actions";
  const hintButton = document.createElement("button");
  hintButton.className = "button button-outline";
  hintButton.textContent = "SOLICITAR DICA";
  hintButton.addEventListener("click", () => showHint(challenge, team));
  actions.append(hintButton);
  const submit = document.createElement("button");
  submit.className = "button button-gold";
  submit.textContent = challenge.type === "text" ? "ENVIAR PARA AVALIAÇÃO" : "VALIDAR RESPOSTA";
  submit.addEventListener("click", () => submitAnswer(challenge, team));
  actions.append(submit);
  panel.append(actions);

  if (team.answers?.[challenge.id]?.correct) {
    feedback.className = "feedback good";
    feedback.textContent = challenge.type === "text" ? "Resposta aprovada pelo professor. Missão concluída!" : "Arquivo decifrado! A próxima pista está liberada.";
    submit.disabled = true;
    submit.textContent = "DESAFIO CONCLUÍDO";
  } else if (challenge.type === "text" && team.answers?.[challenge.id]?.submitted) {
    submit.disabled = true;
    submit.textContent = "AGUARDANDO AVALIAÇÃO";
  }
  if (team.hints?.[challenge.id]) {
    hint.className = "hint-box";
    hint.textContent = `Dica utilizada: ${team.hints[challenge.id]} de 2`;
  }
}
function showHint(challenge, team) {
  const used = team.hints?.[challenge.id] || 0;
  if (used >= 2) { toast("As duas dicas deste arquivo já foram utilizadas."); return; }
  team.hints = team.hints || {};
  team.hints[challenge.id] = used + 1;
  const area = $("hint-area");
  area.className = "hint-box";
  area.textContent = `DICA ${used + 1}: ${challenge.hints[used]}`;
  save();
}
function submitAnswer(challenge, team) {
  const feedback = $("answer-feedback");
  let correct = false;
  if (challenge.type === "choice") {
    const selected = document.querySelector('input[name="answer"]:checked');
    correct = !!selected && Number(selected.value) === challenge.answer;
  }
  if (challenge.type === "match") {
    const values = [...document.querySelectorAll("[data-pair]")].map((item) => item.value);
    correct = values.length === 4 && values.every((value, index) => Number(value) === challenge.answer[index]);
  }
  if (challenge.type === "text") {
    const value = $("essay-answer").value.trim();
    if (value.length < 45) {
      feedback.className = "feedback bad";
      feedback.textContent = "Desenvolva melhor a explicação (mínimo de 45 caracteres).";
      return;
    }
    team.essay = value;
    team.answers = team.answers || {};
    team.answers[challenge.id] = { correct: false, submitted: true, manualReview: true, submittedAt: Date.now() };
    save();
    renderChallenge();
    toast("Justificativa enviada ao professor para avaliação.");
    return;
  }
  if (correct) {
    team.answers = team.answers || {};
    team.answers[challenge.id] = { correct: true, submittedAt: Date.now() };
    save();
    feedback.className = "feedback good";
    feedback.textContent = "Resposta correta. Arquivo decifrado!";
    updateProgress();
    setTimeout(renderChallenges, 650);
  } else {
    feedback.className = "feedback bad";
    feedback.textContent = "A pista ainda não foi decifrada. Releia o documento e tente novamente.";
  }
}
function updateProgress() {
  const team = currentTeam();
  if (!team) return;
  const count = solvedCount(team);
  $("progress-text").textContent = `${count} de 5 arquivos decifrados`;
  $("progress-bar").style.width = (count / mission.challenges.length * 100) + "%";
  if (count === mission.challenges.length) renderCompletionScreen(team);
}
function renderCompletionScreen(team) {
  const panel = $("challenge-panel");
  if (!panel || panel.dataset.completion === "true") return;
  panel.dataset.completion = "true";
  $("challenge-list").innerHTML = "";
  const completedAt = team.finishedAt ? new Date(team.finishedAt) : new Date();
  const elapsed = team.startedAt ? Math.max(0, Math.round((completedAt - team.startedAt) / 60000)) : null;
  const scoreValue = score(team);
  panel.innerHTML = "";
  const badge = document.createElement("div");
  badge.className = "completion-seal";
  badge.textContent = "MISSÃO CONCLUÍDA";
  const title = document.createElement("h2");
  title.className = "completion-title";
  title.textContent = "Arquivo recuperado!";
  const thanks = document.createElement("p");
  thanks.className = "completion-thanks";
  thanks.textContent = `Parabéns, ${team.name}! Obrigado pelo empenho, pela investigação e pelo trabalho em equipe. Vocês decifraram todos os arquivos e reconstruíram uma parte fundamental da história da Segunda Guerra Mundial.`;
  const stats = document.createElement("div");
  stats.className = "completion-stats";
  [
    [String(mission.challenges.length), "ARQUIVOS DECIFRADOS"],
    [`${scoreValue} pts`, "PONTUAÇÃO"],
    [elapsed === null ? "Concluída" : `${elapsed} min`, "TEMPO DE INVESTIGAÇÃO"]
  ].forEach(([value, label]) => {
    const item = document.createElement("div");
    item.className = "completion-stat";
    const strong = document.createElement("strong");
    strong.textContent = value;
    const small = document.createElement("small");
    small.textContent = label;
    item.append(strong, small);
    stats.append(item);
  });
  const summaryTitle = document.createElement("h3");
  summaryTitle.className = "completion-subtitle";
  summaryTitle.textContent = "O QUE A EQUIPE INVESTIGOU";
  const summary = document.createElement("ol");
  summary.className = "completion-summary";
  const points = [
    "1939 — A invasão da Polônia pela Alemanha marcou o início da guerra na Europa; Reino Unido e França declararam guerra à Alemanha.",
    "1944 — O Dia D, em 6 de junho, foi o desembarque das forças aliadas na Normandia, abrindo uma frente de combate no oeste europeu.",
    "Impactos da guerra — Destruição de cidades e infraestrutura, economia voltada à produção militar, deslocamentos populacionais e Holocausto.",
    "Cronologia — A equipe organizou os acontecimentos: invasão da Polônia (1939), Dia D (1944) e rendição alemã (1945).",
    "Dimensão global — O conflito envolveu vários países e regiões, mobilizou soldados, trabalhadores, indústrias e populações civis, e produziu efeitos para além dos campos de batalha."
  ];
  points.forEach((point) => {
    const item = document.createElement("li");
    item.textContent = point;
    summary.append(item);
  });
  const closing = document.createElement("p");
  closing.className = "completion-closing";
  closing.textContent = "A investigação termina aqui, mas a reflexão histórica continua: compreender a guerra também é reconhecer seus impactos humanos e a importância de preservar a memória.";
  panel.append(badge, title, thanks, stats, summaryTitle, summary, closing);
}
function startTimer() {
  if (timerHandle) clearInterval(timerHandle);
  const end = state.room.endsAt;
  const tick = () => {
    const seconds = Math.max(0, Math.floor((end - Date.now()) / 1000));
    $("timer").textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    if (seconds === 0) {
      clearInterval(timerHandle);
      toast("Tempo encerrado. Registrem o que conseguiram descobrir.");
    }
  };
  tick();
  timerHandle = setInterval(tick, 1000);
}

async function approveEssay(teamId) {
  if (role !== "teacher" || !state.room) return;
  const team = state.teams.find((item) => item.id === teamId);
  if (!team?.answers?.[5]?.submitted) return;
  team.answers[5] = { ...team.answers[5], correct: true, reviewedAt: Date.now() };
  if (solvedCount(team) === 5) team.finishedAt = Date.now();
  try {
    await writeTeam(state.room.code, team.id, team);
    persistLocal();
    renderTeacher();
    toast(`Justificativa de ${team.name} aprovada.`);
  } catch (error) {
    console.error(error);
    toast("Não foi possível registrar a avaliação.");
  }
}
function renderTeacher() {
  $("stat-teams").textContent = state.teams.length;
  const average = state.teams.length
    ? Math.round(state.teams.reduce((sum, team) => sum + solvedCount(team), 0) / (state.teams.length * 5) * 100)
    : 0;
  $("stat-progress").textContent = average + "%";
  $("stat-finished").textContent = state.teams.filter((team) => solvedCount(team) === 5).length;
  $("team-report").innerHTML = "";
  if (!state.teams.length) {
    $("team-report").innerHTML = '<p class="muted">Crie uma sala para visualizar o acompanhamento das equipes.</p>';
    $("export-report").disabled = true;
    return;
  }
  $("export-report").disabled = false;
  state.teams.forEach((team) => {
    const row = document.createElement("div");
    row.className = "report-row";
    const left = document.createElement("div");
    const name = document.createElement("b");
    name.textContent = team.name;
    const detail = document.createElement("small");
    detail.textContent = `${solvedCount(team)} de 5 arquivos decifrados · ${team.finishedAt ? "missão concluída" : "em andamento"}`;
    left.append(name, detail);
    const right = document.createElement("span");
    right.className = "report-score";
    right.textContent = score(team) + " pts";
    row.append(left, right);
    $("team-report").append(row);

    if (team.answers?.[5]?.submitted && !team.answers?.[5]?.correct) {
      const review = document.createElement("div");
      review.className = "evidence";
      const heading = document.createElement("small");
      heading.textContent = `JUSTIFICATIVA PENDENTE · ${team.name}`;
      const essay = document.createElement("p");
      essay.textContent = team.essay || "Sem texto registrado.";
      const approve = document.createElement("button");
      approve.className = "button button-gold";
      approve.textContent = "APROVAR JUSTIFICATIVA";
      approve.addEventListener("click", () => approveEssay(team.id));
      review.append(heading, essay, approve);
      $("team-report").append(review);
    }
  });
}
function escapeCsv(value) { return '"' + String(value ?? "").replace(/"/g, '""') + '"'; }
$("export-report").addEventListener("click", () => {
  const rows = [
    ["Equipe", "Arquivos decifrados", "Pontuação", "Justificativa", "Avaliação"],
    ...state.teams.map((team) => [
      team.name, solvedCount(team), score(team), team.essay || "",
      team.answers?.[5]?.correct ? "Aprovada" : team.answers?.[5]?.submitted ? "Pendente" : "Não enviada"
    ])
  ];
  const csv = rows.map((row) => row.map(escapeCsv).join(";")).join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "resultados-arquivo-secreto.csv";
  link.click();
  URL.revokeObjectURL(link.href);
});

renderNameInputs();
renderTeacher();
if (state.room?.ownerUid) showRoomForTeacher();
