// Generado con npm run build. Edita los módulos de js/ y vuelve a compilar.
Promise.all([
    import("https://www.gstatic.com/firebasejs/12.17.1/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js"),
    import("https://www.gstatic.com/firebasejs/12.17.1/firebase-auth.js")
]).then(([firebaseApp, firebaseFirestore, firebaseAuth]) => {
    (function (firebaseApp_js, firebaseFirestore_js, firebaseAuth_js) {
      'use strict';

      // Esta configuración es pública por diseño. La seguridad real está en
      // firestore.rules y en restringir la API key a tu dominio (ver LEEME.md).
      const firebaseConfig = {
        apiKey: "AIzaSyCFqtpYZ5tdI0XW5sM3eymJfLOvYb6LWg0",
        authDomain: "juegocalculo-9077f.firebaseapp.com",
        projectId: "juegocalculo-9077f",
        storageBucket: "juegocalculo-9077f.firebasestorage.app",
        messagingSenderId: "1020125922330",
        appId: "1:1020125922330:web:c819fd83b33ec508f97da3"
      };

      const app = firebaseApp_js.initializeApp(firebaseConfig);
      const db = firebaseFirestore_js.getFirestore(app);
      const auth = location.protocol === 'file:'
          ? firebaseAuth_js.initializeAuth(app, { persistence: firebaseAuth_js.browserLocalPersistence })
          : firebaseAuth_js.getAuth(app);

      function validateHint(input) {
          if (!input || typeof input !== 'object') throw new Error('La pista debe contener pasos.');
          const steps=Array.isArray(input.steps)?input.steps.map(s=>typeof s==='string'?s.trim():''):[];
          if(!steps.length || steps.length>6 || steps.some(s=>!s || s.length>200))throw new Error('Cada pista necesita de 1 a 6 pasos de hasta 200 caracteres.');
          // Compatibility marker for the existing document format; never a question.
          return {qid:'general',steps,authorName:String(input.authorName||'Administrador').slice(0,20)};
      }
      function parseHintFile(text,filename,authorName) {
          const raw=filename.toLowerCase().endsWith('.json')?JSON.parse(text):[{authorName,steps:text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)}];
          const list=Array.isArray(raw)?raw:[raw];
          if(!list.length || list.length>100)throw new Error('El archivo debe contener de 1 a 100 pistas.');
          return list.map(validateHint);
      }

      function hintAccessMessage(error, action='leer') {
          const denied=error?.code==='permission-denied' || /permission|insufficient/i.test(error?.message||'');
          return denied
              ? `Firebase no permite ${action} las pistas con esta cuenta. Revisa los permisos de la colección hints en las reglas publicadas. No se han confirmado los datos de pistas.`
              : `No se pudieron ${action} las pistas: ${error?.message||'revisa la conexión e inténtalo de nuevo.'}`;
      }

      const $$2 = id=>document.getElementById(id);
      let editing = null;
      const requireAdmin=()=>{if(!auth.currentUser || auth.currentUser.isAnonymous)throw new Error('Inicia sesión como administrador.');return auth.currentUser;};
      const report=async job=>{try{requireAdmin();await job();}catch(e){$$2('hintAdminStatus').textContent=hintAccessMessage(e,'gestionar');}};
      function clear(){editing=null;$$2('adminHintSteps').value='';$$2('adminHintAuthor').value='';$$2('btnSaveHint').textContent='Guardar pista';}
      async function loadAdminHints() {
          $$2('btnSaveHint').disabled=true;$$2('btnUploadHints').disabled=true;
          try {
          requireAdmin();
          const hs=await firebaseFirestore_js.getDocs(firebaseFirestore_js.collection(db,'hints'));
          const list=$$2('hintsList');list.replaceChildren();
          hs.docs.sort((a,b)=>(b.data().ts||0)-(a.data().ts||0)).forEach(d=>{
              const h=d.data(),li=document.createElement('li'),text=document.createElement('span');
              text.textContent='💡 ['+(h.authorName||'Administrador')+'] '+(h.steps||[]).join(' → ');
              const edit=document.createElement('button');edit.type='button';edit.textContent='Editar';
              edit.onclick=()=>{requireAdmin();editing=d.id;$$2('adminHintAuthor').value=h.authorName||'';$$2('adminHintSteps').value=(h.steps||[]).join('\n');$$2('btnSaveHint').textContent='Guardar cambios';$$2('adminHintSteps').focus();};
              const del=document.createElement('button');del.type='button';del.textContent='Borrar';del.className='btn-delete';
              del.onclick=()=>report(async()=>{if(!confirm('¿Eliminar esta pista?'))return;await firebaseFirestore_js.deleteDoc(firebaseFirestore_js.doc(db,'hints',d.id));if(editing===d.id)clear();await loadAdminHints();});
              li.append(text,edit,del);list.append(li);
          });
          if(!hs.size)list.textContent='Aún no hay pistas publicadas.';
          $$2('btnSaveHint').disabled=false;$$2('btnUploadHints').disabled=false;
          $$2('hintAdminStatus').textContent='';
          } catch(error) {
              $$2('hintsList').replaceChildren();
              $$2('hintAdminStatus').textContent=hintAccessMessage(error);
              throw error;
          }
      }
      $$2('btnNewHint').onclick=clear;
      $$2('btnReloadHints').onclick=()=>report(loadAdminHints);
      $$2('btnSaveHint').onclick=()=>report(async()=>{
          const user=requireAdmin(),h=validateHint({steps:$$2('adminHintSteps').value.split(/\r?\n/).filter(s=>s.trim()),authorName:$$2('adminHintAuthor').value});
          await firebaseFirestore_js.setDoc(firebaseFirestore_js.doc(db,'hints',editing||crypto.randomUUID()),{...h,authorId:user.uid,ts:Date.now()});
          clear();await loadAdminHints();$$2('hintAdminStatus').textContent='Pista guardada.';
      });
      $$2('btnUploadHints').onclick=()=>report(async()=>{
          const user=requireAdmin(),file=$$2('hintFile').files[0];
          if(!file || !/\.(txt|json)$/i.test(file.name))throw new Error('Selecciona un archivo .txt o .json.');
          if(file.size>300000)throw new Error('El archivo supera 300 KB.');
          const hints=parseHintFile(await file.text(),file.name,$$2('adminHintAuthor').value);
          const batch=firebaseFirestore_js.writeBatch(db);
          hints.forEach(h=>batch.set(firebaseFirestore_js.doc(db,'hints',crypto.randomUUID()),{...h,authorId:user.uid,ts:Date.now()}));
          await batch.commit();$$2('hintFile').value='';await loadAdminHints();$$2('hintAdminStatus').textContent=hints.length+' pistas subidas.';
      });

      // Catálogo de métricas GENERALES (del grupo / de la partida). No hay métricas por
      // pregunta, por estudiante ni por tema: así se protege la privacidad y se mide lo importante.
      // Cada una: [id, categoría, nombre, fn(ctx) -> {value} | {headers, rows}]
      const validTime=v=>typeof v==='number' && Number.isFinite(v) && v>=0;
      const questionKey=e=>JSON.stringify([e.playerId,e.roundId,e.qid]);
      function participations(ev){return Object.values(grp(ev.filter(e=>e.playerId && e.roundId!=null && !['visit','join'].includes(e.type)),e=>JSON.stringify([e.playerId,e.roundId])));}
      const CATS = ["Participación", "Finalización", "Tiempos", "Respuestas", "Juego", "Pistas (ayudas)", "Fondos y dados", "Partidas", "Calidad de datos"];

      const nums = a => a.filter(validTime);
      const sum = a => nums(a).reduce((x, y) => x + y, 0), avg = a => { const n = nums(a); return n.length ? sum(n) / n.length : 0; };
      const med = a => { const n = nums(a); if (!n.length) return 0; const s = [...n].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
      const pc = (n, d) => d ? Math.round(1000 * n / d) / 10 + "%" : "—";
      const sec = ms => Number.isFinite(ms) && ms > 0 ? (ms / 1000).toFixed(1) + " s" : "—";
      const uniq = a => [...new Set(a)];
      const grp = (a, f) => a.reduce((m, x) => ((m[f(x)] ??= []).push(x), m), Object.create(null));
      const V = value => ({ value }), T = (headers, rows) => ({ headers, rows });
      const ok = l => l.filter(a => a.correct).length;
      const sorted = (rows, f, dir = 1) => rows.slice().sort((a, b) => dir * (f(a) - f(b)));
      const first = (rows, txt) => rows.length ? V(txt(rows[0])) : V("—");
      const joiners=c=>uniq(c.ev.filter(e=>e.playerId&&e.roundId!=null).map(e=>e.playerId)).length;
      const THEME_NAMES = { classic: "Clásico (d6)", volcano: "Volcán (d8)", nature: "Naturaleza (d4)" };
      const themeOf = e => THEME_NAMES[e.theme || "classic"] || String(e.theme);
      const roundName = (id, l) => { const lab = (l.find(e => e.roundLabel) || {}).roundLabel; const d = new Date(Number(id)).toLocaleString("es-CO"); return lab ? `${d} — ${lab}` : d; };

      function buildCtx(ev, players, questions, { now=Date.now(), hints=[] } = {}) {
          ev=[...ev].sort((a,b)=>a.ts-b.ts);
          // Última casilla observada por participación (jugador–partida): solo se usa para promedios del grupo
          const historical=new Map();ev.filter(e=>e.playerId&&e.roundId!=null).forEach(e=>{const k=JSON.stringify([e.playerId,e.roundId]),p=historical.get(k)||{id:e.playerId,position:0};if(Number.isFinite(e.pos))p.position=e.correct===false?e.pos-(e.lost||0):e.pos;historical.set(k,p);});players=[...historical.values()];
          const by=t=>ev.filter(e=>e.type===t);
          const entryKey=e=>JSON.stringify([e.roundId,e.playerId,e.sessionId]);
          const roundJoins=by('round_join'), joinKeys=new Set(roundJoins.map(entryKey));
          const joins=[...roundJoins,...by('join').filter(e=>!joinKeys.has(entryKey(e)))];
          const roundVisits=by('round_visit'), visitKeys=new Set(roundVisits.map(entryKey));
          const visits=[...roundVisits,...by('visit').filter(e=>!visitKeys.has(entryKey(e))),...roundJoins.filter(e=>!visitKeys.has(entryKey(e)) && !by('visit').some(v=>entryKey(v)===entryKey(e)))];
          return { ev, players, questions, now, hints, A: by("answer"), V: visits, J: joins, R: by("roll"), S: by("surprise"),
              F: by("finish"), G: by("reached_goal"), HU: by("hint_used"), HN: by("hint_none"), HP: by("hint_published") };
      }

      const METRICS = [
          // ---- Participación ----
          ["visitas", 0, "Visitas de jugadores en la partida", c => V(c.V.length)],
          ["ingresos", 0, "Ingresos efectivos a la partida", c => V(c.J.length)],
          ["unicos", 0, "Jugadores únicos", c => V(joiners(c))],
          ["ingXjug", 0, "Ingresos promedio por jugador", c => V((c.J.length / (joiners(c) || 1)).toFixed(2))],
          ["vuelven", 0, "Jugadores que volvieron a ingresar (más de 1 visita)", c => V(Object.values(grp(c.V, e => e.playerId)).filter(l => l.length > 1).length)],
          ["porDia", 0, "Visitas por día", c => T(["Día", "Visitas", "Jugadores únicos"], Object.entries(grp(c.V, e => new Date(e.ts).toLocaleDateString())).map(([d, l]) => [d, l.length, uniq(l.map(e => e.playerId)).length]))],
          ["horaPico", 0, "Hora pico de actividad", c => first(sorted(Object.entries(grp(c.ev, e => new Date(e.ts).getHours())), r => r[1].length, -1), r => r[0] + ":00 (" + r[1].length + " eventos)")],
          ["activos5", 0, "Jugadores activos en los últimos 5 min", c => V(uniq(c.ev.filter(e => c.now - e.ts >= 0 && c.now - e.ts < 3e5).map(e => e.playerId)).length)],
          // ---- Finalización ----
          ["terminaron", 1, "Jugadores que terminaron", c => V(uniq(c.F.map(e => e.playerId)).length)],
          ["tasaFin", 1, "Finalización por participación jugador–partida", c => V(pc(participations(c.ev).filter(l => l.some(e => e.type === 'finish')).length, participations(c.ev).length))],
          ["abandonan", 1, "Jugadores sin finalización registrada (no implica abandono)", c => V(Math.max(0, joiners(c) - uniq(c.F.map(e => e.playerId)).length))],
          ["casillaProm", 1, "Última casilla promedio observada por participación", c => V(avg(c.players.map(p => p.position || 0)).toFixed(1))],
          ["metaVeces", 1, "Veces que se llegó a la meta", c => V(c.G.length)],
          ["aciertoFinal", 1, "% de acierto en la pregunta final", c => { const f = c.A.filter(a => a.isFinal); return V(pc(ok(f), f.length)); }],
          // ---- Tiempos ----
          ["tProm", 2, "Tiempo promedio de respuesta", c => V(sec(avg(c.A.map(a => a.timeMs))))],
          ["tMed", 2, "Tiempo mediano de respuesta", c => V(sec(med(c.A.map(a => a.timeMs))))],
          ["tOk", 2, "Tiempo promedio en respuestas correctas", c => V(sec(avg(c.A.filter(a => a.correct).map(a => a.timeMs))))],
          ["tBad", 2, "Tiempo promedio en respuestas incorrectas", c => V(sec(avg(c.A.filter(a => !a.correct).map(a => a.timeMs))))],
          ["tPartida", 2, "Duración promedio de una partida completa (por jugador)", c => V(sec(avg(c.F.map(e => e.totalTimeMs))))],
          ["tSesion", 2, "Duración promedio de sesión", c => V(sec(avg(Object.values(grp(c.ev, e => e.sessionId)).map(l => Math.max(...l.map(e => e.ts)) - Math.min(...l.map(e => e.ts))))))],
          ["tRapidas", 2, "Respuestas en menos de 2 s (señal descriptiva)", c => { const n = c.A.filter(a => validTime(a.timeMs) && a.timeMs < 2000).length; return V(n + " (" + pc(n, c.A.length) + ")"); }],
          // ---- Respuestas ----
          ["total", 3, "Total de respuestas", c => V(c.A.length)],
          ["correctas", 3, "Respuestas correctas", c => V(ok(c.A))],
          ["incorrectas", 3, "Respuestas incorrectas", c => V(c.A.length - ok(c.A))],
          ["tasa", 3, "Tasa de acierto global", c => V(pc(ok(c.A), c.A.length))],
          ["primerInt", 3, "Acierto al primer intento", c => { const f = c.A.filter(a => a.attempt === 1); return V(pc(ok(f), f.length)); }],
          ["reintentos", 3, "Intentos promedio por pregunta y jugador", c => V((c.A.length / (uniq(c.A.map(questionKey)).length || 1)).toFixed(2))],
          // ---- Juego ----
          ["rolls", 4, "Lanzamientos de dado", c => V(c.R.length)],
          ["turnos", 4, "Lanzamientos promedio por jugador", c => V((c.R.length / (uniq(c.R.map(e => e.playerId)).length || 1)).toFixed(1))],
          ["sorpresas", 4, "Cartas sorpresa activadas", c => V(c.S.length)],
          ["retroceso", 4, "Casillas retrocedidas por errores", c => V(sum(c.A.map(a => a.lost || 0)))],
          // ---- Pistas (ayudas) ----
          ["hintUsed", 5, "Veces que se pidió ayuda (pista o paso de pista)", c => V(c.HU.length)],
          ["hintPlayers", 5, "Estudiantes distintos que pidieron ayuda", c => V(uniq(c.HU.map(e => e.playerId)).length)],
          ["hintRate", 5, "% de respuestas dadas después de pedir ayuda", c => V(pc(c.A.filter(a => a.hintCount > 0).length, c.A.length))],
          ["hintAcc", 5, "Acierto con ayuda vs. sin ayuda", c => { const w = c.A.filter(a => a.hintCount > 0), n = c.A.filter(a => !(a.hintCount > 0)); return T(["Grupo", "Respuestas", "% acierto", "Tiempo prom."], [["Con pista", w.length, pc(ok(w), w.length), sec(avg(w.map(a => a.timeMs)))], ["Sin pista", n.length, pc(ok(n), n.length), sec(avg(n.map(a => a.timeMs)))]]); }],
          ["hintNone", 5, "Veces que pidieron ayuda y no había pista escrita", c => V(c.HN.length)],
          ["hintPub", 5, "Pistas generales disponibles", c => V(c.hints===null?'Sin acceso confirmado a las pistas':c.hints.length)],
          ["hintRound", 5, "Ayudas pedidas por partida", c => T(["Partida", "Ayudas pedidas", "Respuestas", "% con ayuda"], Object.entries(grp(c.ev.filter(e => e.roundId != null), e => e.roundId)).sort((a, b) => Number(b[0]) - Number(a[0])).map(([id, l]) => { const a = l.filter(e => e.type === 'answer'); return [roundName(id, l), l.filter(e => e.type === 'hint_used').length, a.length, pc(a.filter(e => e.hintCount > 0).length, a.length)]; }))],
          // ---- Fondos y dados ----
          ["eligen", 6, "Fondo elegido al unirse", c => T(["Fondo", "Ingresos", "% del total"], Object.entries(grp(c.J, themeOf)).map(([k, l]) => [k, l.length, pc(l.length, c.J.length)]))],
          ["porFondo", 6, "Comparación por fondo (dado)", c => T(["Fondo", "Jugadores", "Lanzamientos", "Respuestas", "% acierto", "Tiempo prom.", "Ayudas pedidas"], Object.entries(grp(c.ev.filter(e => e.playerId && e.roundId != null), themeOf)).map(([k, l]) => { const a = l.filter(e => e.type === 'answer'); return [k, uniq(l.map(e => e.playerId)).length, l.filter(e => e.type === 'roll').length, a.length, pc(ok(a), a.length), sec(avg(a.map(e => e.timeMs))), l.filter(e => e.type === 'hint_used').length]; }))],
          ["avanceFondo", 6, "Avance promedio por lanzamiento según el dado", c => T(["Fondo", "Lanzamientos", "Casillas promedio"], Object.entries(grp(c.R, themeOf)).map(([k, l]) => [k, l.length, (avg(l.map(e => e.roll)) || 0).toFixed(2)]))],
          // ---- Partidas ----
          ["porPartida", 7, "Resumen cronológico por partida", c => T(["Partida", "Participantes", "Finalizaron", "Intentos", "% acierto", "Ayudas pedidas"], Object.entries(grp(c.ev.filter(e => e.roundId != null), e => e.roundId)).sort((a, b) => Number(b[0]) - Number(a[0])).map(([id, l]) => { const a = l.filter(e => e.type === 'answer'); return [roundName(id, l), uniq(l.map(e => e.playerId).filter(Boolean)).length, uniq(l.filter(e => e.type === 'finish').map(e => e.playerId)).length, a.length, pc(ok(a), a.length), l.filter(e => e.type === 'hint_used').length]; }))],
          ["participaciones", 7, "Participaciones jugador–partida observadas", c => V(participations(c.ev).length)],
          ["pausas", 7, "Cambios de pestaña durante la partida", c => V(c.ev.filter(e => e.type === 'visibility' && e.state === 'hidden').length)],
          // ---- Calidad de datos ----
          ["erroresTecnicos", 8, "Errores técnicos registrados", c => T(["Código", "Eventos"], Object.entries(grp(c.ev.filter(e => e.type === 'technical_error'), e => e.code)).map(([k, l]) => [k, l.length]))],
          ["sinPartida", 8, "Eventos sin partida (incluye visitas e ingresos al lobby)", c => V(c.ev.filter(e => e.roundId == null).length)],
          ["sinIdentidad", 8, "Eventos de juego sin estudiante", c => V(c.ev.filter(e => !e.playerId && !['round_start', 'round_reset'].includes(e.type)).length)],
          ["tiempoInvalido", 8, "Respuestas sin tiempo válido", c => V(c.A.filter(e => !validTime(e.timeMs)).length)],
          ["duplicados", 8, "Respuestas duplicadas por presentación", c => { const ids = c.A.map(e => e.presentationId).filter(Boolean); return V(ids.length - uniq(ids).length); }],
          ["versiones", 8, "Eventos por versión de telemetría", c => T(["Versión", "Eventos"], Object.entries(grp(c.ev, e => e.schemaVersion || 'Histórico v1')).map(([k, l]) => [k, l.length]))]
      ].map(([id, cat, name, fn]) => ({ id, cat: CATS[cat], name, fn }));

      const METRICS_VERSION=2;
      function metricSnapshot(events,players,questions,hints,endedAt) {
          const context=buildCtx(events,players,questions,{hints,now:endedAt});
          return METRICS.map(metric=>{
              const result=metric.fn(context);
              const resultJson=JSON.stringify(result,(_key,value)=>{
                  if(typeof value==='number' && !Number.isFinite(value))throw new Error('Resultado inválido en '+metric.name);
                  if(value===undefined)throw new Error('Resultado vacío en '+metric.name);
                  return value;
              });
              if(!result || (!Object.hasOwn(result,'value') && (!Array.isArray(result.rows) || !Array.isArray(result.headers))))throw new Error('Métrica incompleta: '+metric.name);
              if(new TextEncoder().encode(resultJson).length>850000)throw new Error('La métrica supera el tamaño admitido: '+metric.name);
              return {metricId:metric.id,resultJson,metricsVersion:METRICS_VERSION};
          });
      }

      const $$1 = id => document.getElementById(id);
      const main = firebaseFirestore_js.doc(db, 'gameState', 'main');
      const isOpen = state => ['playing', 'closing'].includes(state.status);
      let busy = false;
      let roundState = null;

      function updateControls() {
          $$1('btnStartGame').disabled = busy || !roundState || isOpen(roundState);
          $$1('btnEndGame').disabled = busy || !roundState || !isOpen(roundState);
      }

      async function action(job) {
          if (busy) return;
          busy = true;
          updateControls();
          try {
              if (!auth.currentUser || auth.currentUser.isAnonymous) throw new Error('Inicia sesión como administrador.');
              await job();
          } catch (error) {
              $$1('roundStatus').textContent = 'No se completó la operación: ' + error.message;
          } finally {
              busy = false;
              updateControls();
          }
      }

      function listenRoundState(onChange) {
          return firebaseFirestore_js.onSnapshot(main, snapshot => {
              const state = snapshot.data() || {};
              if (roundState && isOpen(roundState) && !isOpen(state)) $$1('roundLabel').value = '';
              roundState = state;
              updateControls();
              $$1('roundStatus').textContent = {
                  playing: 'Partida en curso.',
                  closing: busy ? 'Guardando la partida…' : 'Guardado pendiente. Pulsa Finalizar y guardar para reintentar.',
                  ended: 'Partida guardada en el historial. Ya puedes iniciar otra.'
              }[state.status] || 'Lista para iniciar.';
              onChange(isOpen(state) ? state.roundId : null);
          });
      }

      $$1('btnStartGame').onclick = () => action(async () => {
          const roundId = Date.now(), label = $$1('roundLabel').value.trim().slice(0, 40);
          await firebaseFirestore_js.runTransaction(db, async tx => {
              const state = (await tx.get(main)).data() || {};
              if (isOpen(state)) throw new Error('Finaliza y guarda la partida actual antes de iniciar otra.');
              tx.set(main, {status:'playing', roundId, label, startedAt:roundId});
          });
      });

      $$1('btnEndGame').onclick = () => action(async () => {
          const expectedRoundId = roundState?.roundId;
          const state = await firebaseFirestore_js.runTransaction(db, async tx => {
              const active = (await tx.get(main)).data();
              if (!active?.roundId || !isOpen(active)) throw new Error('No hay una partida activa.');
              if (active.roundId !== expectedRoundId) throw new Error('La partida activa cambió. Revisa el panel antes de finalizar.');
              const closing = {...active, status:'closing', endedAt:active.endedAt || Date.now()};
              if (active.status !== 'closing' || !active.endedAt) tx.set(main, closing);
              return closing;
          });

          $$1('roundStatus').textContent = 'Guardando la partida…';
          const [ps, es, qs, hs] = await Promise.all([
              firebaseFirestore_js.getDocsFromServer(firebaseFirestore_js.query(firebaseFirestore_js.collection(db, 'players'), firebaseFirestore_js.where('roundId', '==', state.roundId))),
              firebaseFirestore_js.getDocsFromServer(firebaseFirestore_js.query(firebaseFirestore_js.collection(db, 'interacciones'), firebaseFirestore_js.where('roundId', '==', state.roundId))),
              firebaseFirestore_js.getDocsFromServer(firebaseFirestore_js.collection(db, 'questions')),
              firebaseFirestore_js.getDocsFromServer(firebaseFirestore_js.collection(db, 'hints')).catch(error => { throw new Error(hintAccessMessage(error)); })
          ]);
          const events = es.docs.map(d => ({...d.data(), eventId:d.id}));
          const players = ps.docs.map(d => ({id:d.id, ...d.data()}));
          const questions = qs.docs.map(d => ({id:d.id, ...d.data()}));
          const hints = hs.docs.map(d => ({id:d.id, ...d.data()}));
          const metrics = metricSnapshot(events, players, questions, hints, state.endedAt);
          const id = String(state.roundId);

          // El estado que limpia el panel se confirma junto con el archivo y todas sus métricas.
          await firebaseFirestore_js.runTransaction(db, async tx => {
              const latest = (await tx.get(main)).data();
              if (latest?.roundId === state.roundId && latest.status === 'ended') return;
              if (latest?.roundId !== state.roundId || latest.status !== 'closing') throw new Error('El estado de la partida cambió. Recarga el panel.');
              for (const metric of metrics) tx.set(firebaseFirestore_js.doc(db, 'config', 'round_' + id + '_' + metric.metricId), {...metric, archiveRoundId:id});
              tx.set(firebaseFirestore_js.doc(db, 'config', 'round_' + id), {
                  kind:'roundArchive', roundId:state.roundId, label:state.label || '', endedAt:state.endedAt,
                  eventCount:events.length, playerCount:players.length, metricCount:metrics.length,
                  metricsVersion:METRICS_VERSION, complete:true
              });
              tx.set(main, {...state, status:'ended'});
          });
      });

      // 🆕 AJUSTE #1: debe coincidir SIEMPRE con BOARD_SIZE definido en js/game.js,
      // ya que ahí vive la fuente de verdad del tamaño del tablero.
      const BOARD_SIZE = 32;

      const loginScreen = document.getElementById("loginScreen");
      const adminPanel = document.getElementById("adminPanel");

      // --- AUTENTICACIÓN ADMIN ---
      document.getElementById("btnLogin").addEventListener("click", () => {
          const email = document.getElementById("adminEmail").value;
          const pass = document.getElementById("adminPass").value;
          firebaseAuth_js.signInWithEmailAndPassword(auth, email, pass).catch(e => alert("Error de acceso: " + e.message));
      });

      let stopRoundState, stopPlayers, standingsRound = null;

      firebaseAuth_js.onAuthStateChanged(auth, user => {
          stopRoundState?.();
          showStandings(null);
          if (user && !user.isAnonymous) { // las sesiones anónimas son de estudiantes, nunca del admin
              loginScreen.classList.remove("active");
              adminPanel.classList.add("active");
              loadQuestions();
              loadSurprises();
              loadAdminHints().catch(() => {}); // El apartado de pistas muestra el motivo y permite recargar.
              stopRoundState = listenRoundState(showStandings);
          } else {
              loginScreen.classList.add("active");
              adminPanel.classList.remove("active");
          }
      });

      // --- GUARDAR PREGUNTAS DE TEXTO SIMPLE ---
      document.getElementById("btnAddQuestion").addEventListener("click", async () => {
          const order = parseInt(document.getElementById("newQOrder").value) || 1;
          const text = document.getElementById("newQText").value.trim();
          const o1 = document.getElementById("newOpt1").value.trim();
          const o2 = document.getElementById("newOpt2").value.trim();
          const o3 = document.getElementById("newOpt3").value.trim();
          const o4 = document.getElementById("newOpt4").value.trim();
          const correct = parseInt(document.getElementById("newCorrect").value);

          if(!text || !o1 || !o2) return alert("Completa la pregunta y al menos dos opciones.");

          const options = [o1, o2, o3, o4].filter(x => x);

          await firebaseFirestore_js.addDoc(firebaseFirestore_js.collection(db, "questions"), {
              order, text, options, correctIndex: correct, type: "text", topic: document.getElementById("newQTopic").value.trim()
          });
          
          alert("Pregunta de texto guardada.");
          loadQuestions();
      });

      // --- LISTADO Y BORRADO DE PREGUNTAS ---
      async function loadQuestions() {
          const qList = document.getElementById("questionsList");
          qList.innerHTML = "";
          const qQuery = firebaseFirestore_js.query(firebaseFirestore_js.collection(db, "questions"), firebaseFirestore_js.orderBy("order", "asc"));
          const snapshot = await firebaseFirestore_js.getDocs(qQuery);
          
          snapshot.forEach(docSnap => {
              const data = docSnap.data();
              const li = document.createElement("li");
              let badge = data.type === "img_opts" ? "🖼️ Gráficas" : (data.mainImg ? "📈 Imagen" : "📝 Texto");
              const span = document.createElement("span");
              const strong = document.createElement("strong");
              strong.textContent = `[#${data.order}]`;
              span.append(strong, ` (${badge}) ${data.text}`);
              const del = document.createElement("button");
              del.className = "btn-delete"; del.dataset.id = docSnap.id; del.textContent = "Borrar";
              li.append(span, del);
              qList.appendChild(li);
          });
          
          document.querySelectorAll("#questionsList .btn-delete").forEach(btn => {
              btn.addEventListener("click", async (e) => {
                  if(confirm("¿Eliminar pregunta?")) {
                      await firebaseFirestore_js.deleteDoc(firebaseFirestore_js.doc(db, "questions", e.target.getAttribute("data-id")));
                      loadQuestions();
                  }
              });
          });
      }

      // --- CARTAS SORPRESA ---
      document.getElementById("btnAddSurprise").addEventListener("click", async () => {
          const text = document.getElementById("newSurpriseText").value.trim();
          if(!text) return alert("Escribe el texto de la sorpresa.");

          await firebaseFirestore_js.addDoc(firebaseFirestore_js.collection(db, "surprises"), { text });
          document.getElementById("newSurpriseText").value = "";
          loadSurprises();
      });

      async function loadSurprises() {
          const sList = document.getElementById("surprisesList");
          sList.innerHTML = "";
          const snapshot = await firebaseFirestore_js.getDocs(firebaseFirestore_js.collection(db, "surprises"));
          snapshot.forEach(docSnap => {
              const data = docSnap.data();
              const li = document.createElement("li");
              const span = document.createElement("span");
              span.textContent = `🎁 ${data.text}`;
              const del = document.createElement("button");
              del.className = "btn-delete"; del.dataset.id = docSnap.id; del.textContent = "Borrar";
              li.append(span, del);
              sList.appendChild(li);
          });
          
          document.querySelectorAll("#surprisesList .btn-delete").forEach(btn => {
              btn.addEventListener("click", async (e) => {
                  if(confirm("¿Eliminar sorpresa?")) {
                      await firebaseFirestore_js.deleteDoc(firebaseFirestore_js.doc(db, "surprises", e.target.getAttribute("data-id")));
                      loadSurprises();
                  }
              });
          });
      }

      // --- MONITOREO DE POSICIONES EN TIEMPO REAL ---
      function showStandings(roundId) {
          if (roundId === standingsRound) return;
          standingsRound = roundId;
          stopPlayers?.();
          const list = document.getElementById("leaderboard");
          list.replaceChildren();
          if (roundId == null) return;
          const standings = firebaseFirestore_js.query(firebaseFirestore_js.collection(db, "players"), firebaseFirestore_js.where("roundId", "==", roundId));

          stopPlayers = firebaseFirestore_js.onSnapshot(standings, snapshot => {
              if (roundId !== standingsRound) return;
              // Convierte el snapshot en un arreglo normal para poder ordenarlo
              const players = [];
              snapshot.forEach(docSnap => players.push(docSnap.data()));

              // ==========================================================================
              // 🆕 AJUSTE #4: ORDEN DE LA TABLA (ganadores arriba, en orden real de llegada;
              // el resto abajo, ordenado por cuánto han avanzado en el tablero)
              // ==========================================================================
              players.sort((a, b) => {
                  const aFinished = a.status === "finished";
                  const bFinished = b.status === "finished";
                  if (aFinished && bFinished) {
                      // Ambos ya llegaron: gana el que tenga el endTime más antiguo (llegó primero)
                      return (a.endTime || 0) - (b.endTime || 0);
                  }
                  if (aFinished) return -1; // Los que ya llegaron siempre van antes que los que siguen jugando
                  if (bFinished) return 1;
                  // Ninguno ha llegado todavía: se ordenan por casilla actual (mayor avance primero)
                  return (b.position || 0) - (a.position || 0);
              });

              list.innerHTML = "";
              let rankCounter = 0; // Cuenta solo a los jugadores que ya llegaron, para numerar 1º, 2º, 3º...
              const medals = { 1: "🥇", 2: "🥈", 3: "🥉" };

              players.forEach(p => {
                  const li = document.createElement("li");
                  let posText;

                  if (p.status === "finished") {
                      // 🆕 En vez de un genérico "🏆 GANADOR" para todos, ahora se numera
                      // el puesto real de llegada (1º, 2º, 3º...) con medalla para el podio
                      rankCounter++;
                      const medal = medals[rankCounter] || "🏅";
                      posText = `${medal} Puesto #${rankCounter}`;
                  } else if (p.position >= BOARD_SIZE) {
                      posText = "🏁 EN LA META (pregunta final pendiente)";
                  } else {
                      posText = `Casilla: ${p.position}/${BOARD_SIZE}`;
                  }
                  
                  const info = document.createElement("div");
                  const nameEl = document.createElement("strong");
                  nameEl.textContent = p.name; // el nickname lo escribe el estudiante: siempre como texto, nunca como HTML
                  const ok = document.createElement("small"); ok.style.color = "var(--neon-green)"; ok.textContent = `✅ ${p.correctCount || 0}`;
                  const bad = document.createElement("small"); bad.style.color = "var(--danger-red)"; bad.textContent = `❌ ${p.incorrectCount || 0}`;
                  info.append(nameEl, document.createElement("br"), ok, " | ", bad);
                  const pos = document.createElement("span");
                  pos.style.cssText = "font-weight:bold; color:var(--primary-blue);";
                  pos.textContent = posText;
                  li.append(info, pos);
                  list.appendChild(li);
              });
          });
      }

      const escapeText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const overview=[['unicos','Participantes','Personas que entraron a esta partida','◎'],['ingresos','Ingresos','Incluye los reingresos al juego','↗'],['total','Respuestas','Intentos registrados en la partida','≋'],['tasa','Precisión','Proporción de respuestas correctas','◈'],['terminaron','Llegaron a la meta','Completaron la pregunta final','⚑']];
      function renderOverview(id,ctx,saved=()=>undefined){
       const root=document.getElementById(id);if(!root)return;
       root.innerHTML=overview.map(([key,label,note,icon])=>{const m=METRICS.find(m=>m.id===key),value=(saved(key)??m.fn(ctx)).value;return `<article class="overview-card" data-overview="${key}"><div class="overview-top"><span>${label}</span><i aria-hidden="true">${icon}</i></div><strong class="${String(value).length>9?'long-value':''}">${escapeText(value)}</strong><small>${note}</small></article>`;}).join('');
      }

      async function repairMetrics(archive) {
          if(!auth.currentUser || auth.currentUser.isAnonymous)throw new Error('Inicia sesión como administrador.');
          const id=String(archive.roundId);
          const es=await firebaseFirestore_js.getDocsFromServer(firebaseFirestore_js.query(firebaseFirestore_js.collection(db,'interacciones'),firebaseFirestore_js.where('roundId','==',archive.roundId)));
          const events=es.docs.map(d=>({...d.data(),eventId:d.id}));
          const snapshot=metricSnapshot(events,[],[],[],archive.endedAt||Number(archive.roundId));
          // The old application never recorded the size of the general hint bank.
          snapshot.find(m=>m.metricId==='hintPub').resultJson=JSON.stringify({value:'No registrado en esta versión antigua'});
          await firebaseFirestore_js.runTransaction(db,async tx=>{
              const ref=firebaseFirestore_js.doc(db,'config','round_'+id),current=(await tx.get(ref)).data();
              if(!current || (current.metricsVersion||1)>=METRICS_VERSION)throw new Error('El archivo ya fue actualizado. Recarga el historial.');
              for(const metric of snapshot)tx.set(firebaseFirestore_js.doc(db,'config','round_'+id+'_'+metric.metricId),{...metric,archiveRoundId:id});
              tx.set(ref,{...current,metricsVersion:METRICS_VERSION,metricCount:snapshot.length,eventCount:events.length,recalculatedAt:Date.now(),legacyHintCountUnknown:true});
          });
      }

      function roundEntries(events, archives, current) {
          const rounds = new Map();
          events.forEach(e => { if (e.roundId != null) rounds.set(String(e.roundId), {id:String(e.roundId), label:e.roundLabel || rounds.get(String(e.roundId))?.label || ''}); });
          archives.forEach(a => rounds.set(String(a.roundId), {id:String(a.roundId), label:a.label || '', saved:true}));
          if (current != null) rounds.set(String(current), rounds.get(String(current)) || {id:String(current), label:''});
          return [...rounds.values()].sort((a,b) => Number(b.id)-Number(a.id));
      }

      function createRoundHistory(containerId, changed, {showLatest = true} = {}) {
          const root = document.getElementById(containerId);
          let events = [], current = null, archives = [], selected = null, loadedId = null, results = new Map(), stop = null, loading = false, listSignature = '';
          root.innerHTML = '<button type="button" class="history-current">'+(showLatest ? 'Partida actual o última' : 'Partida actual')+'</button> <button type="button" class="history-toggle" aria-expanded="false">Historial de partidas</button><div class="history-list" hidden></div><p class="history-status" role="status"></p><button type="button" class="history-repair" hidden>Recalcular métricas guardadas de esta partida</button><small class="history-warning"></small>';
          const list = root.querySelector('.history-list'), status = root.querySelector('.history-status');
          const entries = () => roundEntries(events, archives, current);
          function activeId() {
              if (selected !== null) return selected;
              if (current != null) return String(current);
              return showLatest ? entries()[0]?.id ?? null : null;
          }
          const label = r => new Date(Number(r.id)).toLocaleString('es-CO') + (r.label ? ' — '+r.label : '');
          function render() {
              const id = activeId();
              const archive=archives.find(a=>String(a.roundId)===id),old=archive && (archive.metricsVersion||1)<2;
              root.querySelector('.history-repair').hidden=!old;
              root.querySelector('.history-warning').textContent=old?'Este guardado es anterior a la corrección de ingresos. Puedes recalcularlo usando los eventos conservados. Los datos que nunca se registraron no se pueden recuperar.':'';
              const rounds=entries(),signature=JSON.stringify([id,rounds]);
              if(signature!==listSignature){
              listSignature=signature;list.replaceChildren();
              rounds.forEach(r => {
                  const b = document.createElement('button'); b.type='button'; b.textContent=label(r); b.setAttribute('aria-pressed', String(r.id===id));
                  b.addEventListener('click', () => { selected=r.id; refresh(); changed(); }); list.appendChild(b);
              });
              }
              status.textContent = id ? label(entries().find(r=>r.id===id) || {id}) + (loading ? ' · Cargando datos guardados…' : '') : showLatest ? 'Sin partidas registradas' : 'No hay una partida activa.';
          }
          function refresh() {
              const id = activeId(), archived = archives.some(a=>String(a.roundId)===id);
              const key = id + ':' + archived;
              if (loadedId !== key) {
                  loadedId=key; stop?.(); results=new Map(); loading=archived;
                  if (archived) stop=firebaseFirestore_js.onSnapshot(firebaseFirestore_js.query(firebaseFirestore_js.collection(db,'config'),firebaseFirestore_js.where('archiveRoundId','==',id)), snapshot => {
                      if (loadedId !== key) return;
                      try { results=new Map(snapshot.docs.map(d=>[d.data().metricId,JSON.parse(d.data().resultJson)])); loading=false; render(); changed(); }
                      catch { status.textContent='No se pudieron leer las métricas guardadas de esta partida.'; }
                  }, error => { loading=false; status.textContent='No se pudo cargar la partida: '+error.message; });
              }
              render();
          }
          root.querySelector('.history-current').onclick=()=>{selected=null;refresh();changed();};
          root.querySelector('.history-toggle').onclick=e=>{list.hidden=!list.hidden;e.target.setAttribute('aria-expanded',String(!list.hidden));};
          root.querySelector('.history-repair').onclick=async e=>{
              e.target.disabled=true;
              try {await repairMetrics(archives.find(a=>String(a.roundId)===activeId()));status.textContent='Métricas recalculadas y guardadas.';}
              catch(error){status.textContent='No se pudieron recalcular: '+error.message;}
              finally{e.target.disabled=false;}
          };
          let archiveStop;
          firebaseAuth_js.onAuthStateChanged(auth, user => {
              archiveStop?.(); stop?.(); loadedId=null; results=new Map();
              if (!user || user.isAnonymous) { archives=[]; return; }
              archiveStop=firebaseFirestore_js.onSnapshot(firebaseFirestore_js.query(firebaseFirestore_js.collection(db,'config'),firebaseFirestore_js.where('kind','==','roundArchive')), snapshot=>{archives=snapshot.docs.map(d=>d.data());refresh();changed();},error=>{status.textContent='No se pudo cargar el historial: '+error.message;});
          });
          return {
              update(ev,id){
                  if (!showLatest && current != null && id !== current) selected=null;
                  events=ev;current=id;refresh();
              },
              hasSelection(){return activeId() !== null;},
              events(){const id=activeId();return events.filter(e=>e.roundId!=null && String(e.roundId)===id);},
              result(id){return archives.some(a=>String(a.roundId)===activeId()) ? (results.get(id) || {value:loading?'Cargando…':'Métrica no guardada'}) : undefined;},
              description(){return status.textContent;}
          };
      }

      // Versión del catálogo de métricas: si cambia, se activan todas las métricas nuevas una vez.
      const CATALOG_VERSION = 3;

      const $ = id => document.getElementById(id);
      const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

      let events = [], players = [], questions = [], hints = null, enabled = new Set(), roundId = null, started = false, timer;

      firebaseAuth_js.onAuthStateChanged(auth, async user => {
          if (!user || user.isAnonymous || started) return;
          started = true;

          const cfg = await firebaseFirestore_js.getDoc(firebaseFirestore_js.doc(db, "config", "metrics"));
          const fresh = cfg.exists() && cfg.data().v === CATALOG_VERSION;
          enabled=new Set(fresh?cfg.data().enabled||[]:METRICS.map(m=>m.id));
          if (!fresh) save();

          drawFilters();
          drawSelector();

          listenEvents();
          firebaseFirestore_js.onSnapshot(firebaseFirestore_js.collection(db, "players"), s => { players = s.docs.map(d => ({ id: d.id, ...d.data() })); schedule(); });
          firebaseFirestore_js.onSnapshot(firebaseFirestore_js.collection(db,'hints'), s=>{hints=s.docs.map(d=>({id:d.id,...d.data()}));schedule();},()=>{hints=null;schedule();});
          firebaseFirestore_js.onSnapshot(firebaseFirestore_js.collection(db, "questions"), s => { questions = s.docs.map(d => ({ id: d.id, ...d.data() })); schedule(); });
          firebaseFirestore_js.onSnapshot(firebaseFirestore_js.doc(db, "gameState", "main"), s => {
              const state = s.data() || {};
              roundId = ['playing', 'closing'].includes(state.status) ? state.roundId ?? null : null;
              draw();
          });

          ["mCategory", "mMetric", "mView"].forEach(id => $(id)?.addEventListener("change", () => {
              if(id==='mView' && $('mView').value==='collapsed')document.querySelectorAll('details[data-section]').forEach(el=>el.open=false);
              if (id === "mCategory") drawMetricOptions();
              schedule();
          }));
      });

      const save = () => firebaseFirestore_js.setDoc(firebaseFirestore_js.doc(db, "config", "metrics"), { enabled: [...enabled], v: CATALOG_VERSION });
      const schedule = () => { clearTimeout(timer); timer = setTimeout(draw, 250); };

      function drawFilters() {
          $("mCategory").innerHTML = `<option value="all">Todas las categorias</option>` +
              CATS.map(cat => `<option value="${esc(cat)}">${esc(cat)}</option>`).join("");
          drawMetricOptions();
      }

      function drawMetricOptions() {
          const current = $("mMetric")?.value || "all";
          const cat = $("mCategory")?.value || "all";
          const list = METRICS.filter(m => cat === "all" || m.cat === cat);
          $("mMetric").innerHTML = `<option value="all">Todas las metricas activas</option>` +
              list.map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("");
          $("mMetric").value = list.some(m => m.id === current) ? current : "all";
      }

      function syncCatBoxes() {
          CATS.forEach(cat => {
              const box = document.querySelector(`input[data-cat="${CSS.escape(cat)}"]`);
              if (!box) return;
              const ms = METRICS.filter(m => m.cat === cat), n = ms.filter(m => enabled.has(m.id)).length;
              box.checked = n === ms.length;
              box.indeterminate = n > 0 && n < ms.length;
          });
      }

      function drawSelector() {
          $("mSelector").innerHTML = CATS.map(cat => {
              const ms = METRICS.filter(m => m.cat === cat);
              return `<details class="m-cat"><summary><label><input type="checkbox" data-cat="${esc(cat)}"> <strong>${esc(cat)}</strong> (${ms.length})</label></summary>` +
                  ms.map(m => `<label class="m-opt"><input type="checkbox" data-id="${esc(m.id)}" ${enabled.has(m.id) ? "checked" : ""}> ${esc(m.name)}</label>`).join("") + `</details>`;
          }).join("");
          syncCatBoxes();

          $("mSelector").onchange = e => {
              const t = e.target;
              if (t.dataset.cat) METRICS.filter(m => m.cat === t.dataset.cat).forEach(m => setOne(m.id, t.checked));
              else setOne(t.dataset.id, t.checked);
              syncCatBoxes();
              save();
              schedule();
          };

          $("mAll").onclick = () => { METRICS.forEach(m => enabled.add(m.id)); sync(); };
          $("mNone").onclick = () => { enabled.clear(); sync(); };

          const sync = () => { document.querySelectorAll('#mSelector [data-id]').forEach(b => { b.checked = enabled.has(b.dataset.id); }); syncCatBoxes(); save(); schedule(); };
          const setOne = (id, on) => {
              if (!id) return;
              on ? enabled.add(id) : enabled.delete(id);
              const b = document.querySelector(`[data-id="${CSS.escape(id)}"]`);
              if (b) b.checked = on;
          };
      }

      function listenEvents() {
          firebaseFirestore_js.onSnapshot(firebaseFirestore_js.collection(db, 'interacciones'), snapshot => { events = snapshot.docs.map(d => ({...d.data(), eventId:d.id})); schedule(); }, error => { $('mCount').textContent = error.message; });
      }
      const roundHistory = createRoundHistory('mHistory', schedule, {showLatest:false});
      function filteredEvents() { roundHistory.update(events, roundId); return roundHistory.events(); }
      function card(m,r){
       const heading=`<h4>${esc(m.name)}</h4>`;
       if(r.value!==undefined)return `<article data-metric="${esc(m.id||m.name)}" class="m-card">${heading}<div class="m-val">${esc(r.value)}</div></article>`;
       const body=r.rows.length?`<table class="m-table"><tr>${r.headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>${r.rows.map(row=>`<tr>${row.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table>`:'<em>Sin datos aún</em>';
       return `<article data-metric="${esc(m.id||m.name)}" class="m-card m-wide">${heading}<div class="m-scroll">${body}</div></article>`;
      }
      function metricSection(name,content,count){
       const open=$('mView').value==='open'?' open':'';
       return `<details class="metric-section m-wide" data-section="${esc(name)}"${open}><summary><strong>${esc(name)}</strong><small>${count} métricas</small></summary><div class="m-grid metric-section-body">${content}</div></details>`;
      }
      function metricSections(metrics,ctx, saved = () => undefined){
       return [...new Set(metrics.map(m=>m.cat))].map(cat=>{const list=metrics.filter(m=>m.cat===cat);return metricSection(cat,list.map(m=>{try{return card(m,(saved(m.id) ?? m.fn(ctx)));}catch(e){console.error(m.id,e);return card(m,{value:'--'});}}).join(''),list.length);}).join('');
      }

      function selectedMetrics() {
          const cat = $("mCategory")?.value || "all";
          const metric = $("mMetric")?.value || "all";
          return METRICS.filter(m => {
              if (metric !== "all") return m.id === metric;
              if (cat !== "all" && m.cat !== cat) return false;
              return enabled.has(m.id);
          });
      }

      function draw() {
          const ev=filteredEvents().sort((a,b)=>a.ts-b.ts);
          if (!roundHistory.hasSelection()) {
              $('mOverview').replaceChildren();
              $('mDash').replaceChildren();
              $('mCount').textContent = '';
              return;
          }
          const ctx = buildCtx(ev, players, questions, {hints});
          renderOverview('mOverview',ctx,id=>roundHistory.result(id));
          const sel = selectedMetrics();

          const opened=[...document.querySelectorAll('details[data-section][open]')].map(el=>[el.parentElement.id,el.dataset.section]);
          $('mDash').innerHTML=metricSections(sel,ctx,id=>roundHistory.result(id))||'<p>Marca las métricas que quieres ver.</p>';

          $('mCount').innerText = sel.length + ' métricas visibles · ' + ev.length + ' eventos · ' + roundHistory.description();
          if($('mView').value==='collapsed')opened.forEach(([parent,name])=>{const el=[...$(parent).querySelectorAll('details[data-section]')].find(el=>el.dataset.section===name);if(el)el.open=true;});
      }

    })(firebaseApp, firebaseFirestore, firebaseAuth);
}).catch(error => {
    console.error('No se pudo iniciar Math Monopoly.', error);
    const status = document.querySelector('[data-startup-status]');
    if (status) status.textContent = 'No se pudo cargar el juego. Comprueba tu conexión y vuelve a abrir esta página.';
});
