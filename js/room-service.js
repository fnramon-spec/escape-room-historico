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
  const result = await runTransaction(teamRef(code, teamId), (current) => {
    if (!current) return;
    if (current.memberUid && current.memberUid !== uid) return;
    return { ...current, memberUid: uid };
  }, { applyLocally: false });

  if (!result.committed) throw new Error("Esta equipe já está conectada em outro dispositivo.");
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
