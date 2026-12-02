import {
  ref, get, set, update, onValue, runTransaction, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js";
import { db } from "./firebase.js";

const roomRef = (code) => ref(db, `rooms/${code}`);
const teamRef = (code, teamId) => ref(db, `rooms/${code}/teams/${teamId}`);

export async function createRoomRemote(room, teams, ownerUid) {
  const code = room.code;
  await set(ref(db, `rooms/${code}/meta`), {
    ownerUid,
    duration: room.duration,
    createdAt: serverTimestamp(),
    endsAt: room.endsAt,
    status: "active"
  });

  const directory = {};
  const initialTeams = {};
  teams.forEach((team) => {
    directory[team.id] = { name: team.name };
    initialTeams[team.id] = {
      id: team.id,
      name: team.name,
      memberUid: "",
      answers: {},
      hints: {},
      essay: "",
      finishedAt: null
    };
  });

  await set(ref(db, `rooms/${code}/teamDirectory`), directory);
  await Promise.all(Object.entries(initialTeams).map(([teamId, team]) =>
    set(ref(db, `rooms/${code}/teams/${teamId}`), team)
  ));
  return code;
}

export async function getRoomDirectory(code) {
  const [metaSnapshot, directorySnapshot] = await Promise.all([
    get(ref(db, `rooms/${code}/meta`)),
    get(ref(db, `rooms/${code}/teamDirectory`))
  ]);
  if (!metaSnapshot.exists()) return null;
  return {
    meta: metaSnapshot.val(),
    directory: directorySnapshot.val() || {}
  };
}

export async function claimTeam(code, teamId, uid) {
  const target = teamRef(code, teamId);

  // Confirma que a equipe existe e distingue uma reserva real de uma falha
  // de leitura/transação do Firebase.
  const initialSnapshot = await get(target);
  if (!initialSnapshot.exists()) {
    throw new Error("Esta equipe não foi encontrada na sala. Atualize o código e selecione novamente.");
  }

  const initialTeam = initialSnapshot.val();
  const currentMember = initialTeam.memberUid ?? "";
  if (currentMember !== "" && currentMember !== uid) {
    throw new Error("Esta equipe já está reservada por outro dispositivo. Escolha outra equipe ou peça ao professor para liberar a reserva.");
  }

  const result = await runTransaction(target, (current) => {
    // O get() acima confirmou o registro; usa os dados lidos caso o cache
    // local da transação ainda esteja vazio na primeira execução.
    const team = current || initialTeam;
    const memberUid = team.memberUid ?? "";
    if (memberUid !== "" && memberUid !== uid) return;
    return { ...team, memberUid: uid };
  }, { applyLocally: false });

  if (!result.committed) {
    const latest = result.snapshot.val();
    if (latest && latest.memberUid && latest.memberUid !== uid) {
      throw new Error("Esta equipe acabou de ser reservada por outro dispositivo. Escolha outra equipe.");
    }
    throw new Error("O Firebase não confirmou a reserva da equipe. Verifique as regras de acesso do Realtime Database.");
  }
  return result.snapshot.val();
}

export function listenAllTeams(code, callback, onError) {
  return onValue(ref(db, `rooms/${code}/teams`), (snapshot) => {
    const value = snapshot.val() || {};
    callback(Object.values(value));
  }, onError);
}

export function listenTeam(code, teamId, callback, onError) {
  return onValue(teamRef(code, teamId), (snapshot) => {
    if (snapshot.exists()) callback(snapshot.val());
  }, onError);
}

export async function writeTeam(code, teamId, team) {
  const { id, name, memberUid, answers, hints, essay, finishedAt } = team;
  await set(teamRef(code, teamId), {
    id, name, memberUid: memberUid || null,
    answers: answers || {}, hints: hints || {},
    essay: essay || "", finishedAt: finishedAt || null
  });
}

export async function updateRoomStatus(code, status) {
  await update(ref(db, `rooms/${code}/meta`), { status });
}
