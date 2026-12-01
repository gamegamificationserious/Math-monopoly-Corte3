import { db, auth } from './firebase.js';
import { doc, collection, getDocsFromServer, query, where, onSnapshot, runTransaction } from 'https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js';
import { metricSnapshot, METRICS_VERSION } from './metric-snapshot.js';
import { hintAccessMessage } from './hint-access.js';

const $ = id => document.getElementById(id);
const main = doc(db, 'gameState', 'main');
const isOpen = state => ['playing', 'closing'].includes(state.status);
let busy = false;
let roundState = null;

function updateControls() {
    $('btnStartGame').disabled = busy || !roundState || isOpen(roundState);
    $('btnEndGame').disabled = busy || !roundState || !isOpen(roundState);
}

async function action(job) {
    if (busy) return;
    busy = true;
    updateControls();
    try {
        if (!auth.currentUser || auth.currentUser.isAnonymous) throw new Error('Inicia sesión como administrador.');
        await job();
    } catch (error) {
        $('roundStatus').textContent = 'No se completó la operación: ' + error.message;
    } finally {
        busy = false;
        updateControls();
    }
}

export function listenRoundState(onChange) {
    return onSnapshot(main, snapshot => {
        const state = snapshot.data() || {};
        if (roundState && isOpen(roundState) && !isOpen(state)) $('roundLabel').value = '';
        roundState = state;
        updateControls();
        $('roundStatus').textContent = {
            playing: 'Partida en curso.',
            closing: busy ? 'Guardando la partida…' : 'Guardado pendiente. Pulsa Finalizar y guardar para reintentar.',
            ended: 'Partida guardada en el historial. Ya puedes iniciar otra.'
        }[state.status] || 'Lista para iniciar.';
        onChange(isOpen(state) ? state.roundId : null);
    });
}

$('btnStartGame').onclick = () => action(async () => {
    const roundId = Date.now(), label = $('roundLabel').value.trim().slice(0, 40);
    await runTransaction(db, async tx => {
        const state = (await tx.get(main)).data() || {};
        if (isOpen(state)) throw new Error('Finaliza y guarda la partida actual antes de iniciar otra.');
        tx.set(main, {status:'playing', roundId, label, startedAt:roundId});
    });
});

$('btnEndGame').onclick = () => action(async () => {
    const expectedRoundId = roundState?.roundId;
    const state = await runTransaction(db, async tx => {
        const active = (await tx.get(main)).data();
        if (!active?.roundId || !isOpen(active)) throw new Error('No hay una partida activa.');
        if (active.roundId !== expectedRoundId) throw new Error('La partida activa cambió. Revisa el panel antes de finalizar.');
        const closing = {...active, status:'closing', endedAt:active.endedAt || Date.now()};
        if (active.status !== 'closing' || !active.endedAt) tx.set(main, closing);
        return closing;
    });

    $('roundStatus').textContent = 'Guardando la partida…';
    const [ps, es, qs, hs] = await Promise.all([
        getDocsFromServer(query(collection(db, 'players'), where('roundId', '==', state.roundId))),
        getDocsFromServer(query(collection(db, 'interacciones'), where('roundId', '==', state.roundId))),
        getDocsFromServer(collection(db, 'questions')),
        getDocsFromServer(collection(db, 'hints')).catch(error => { throw new Error(hintAccessMessage(error)); })
    ]);
    const events = es.docs.map(d => ({...d.data(), eventId:d.id}));
    const players = ps.docs.map(d => ({id:d.id, ...d.data()}));
    const questions = qs.docs.map(d => ({id:d.id, ...d.data()}));
    const hints = hs.docs.map(d => ({id:d.id, ...d.data()}));
    const metrics = metricSnapshot(events, players, questions, hints, state.endedAt);
    const id = String(state.roundId);

    // El estado que limpia el panel se confirma junto con el archivo y todas sus métricas.
    await runTransaction(db, async tx => {
        const latest = (await tx.get(main)).data();
        if (latest?.roundId === state.roundId && latest.status === 'ended') return;
        if (latest?.roundId !== state.roundId || latest.status !== 'closing') throw new Error('El estado de la partida cambió. Recarga el panel.');
        for (const metric of metrics) tx.set(doc(db, 'config', 'round_' + id + '_' + metric.metricId), {...metric, archiveRoundId:id});
        tx.set(doc(db, 'config', 'round_' + id), {
            kind:'roundArchive', roundId:state.roundId, label:state.label || '', endedAt:state.endedAt,
            eventCount:events.length, playerCount:players.length, metricCount:metrics.length,
            metricsVersion:METRICS_VERSION, complete:true
        });
        tx.set(main, {...state, status:'ended'});
    });
});
