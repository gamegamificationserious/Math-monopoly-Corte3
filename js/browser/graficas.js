// Generado con npm run build. Edita los módulos de js/ y vuelve a compilar.
Promise.all([
    import("https://www.gstatic.com/firebasejs/12.17.1/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js"),
    import("https://www.gstatic.com/firebasejs/12.17.1/firebase-auth.js")
]).then(([firebaseApp, firebaseFirestore, firebaseAuth]) => {
    (function (firebaseApp_js, firebaseFirestore_js, firebaseAuth_js) {
        'use strict';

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

        const escapeText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
        const overview=[['unicos','Participantes','Personas que entraron a esta partida','◎'],['ingresos','Ingresos','Incluye los reingresos al juego','↗'],['total','Respuestas','Intentos registrados en la partida','≋'],['tasa','Precisión','Proporción de respuestas correctas','◈'],['terminaron','Llegaron a la meta','Completaron la pregunta final','⚑']];
        function renderOverview(id,ctx,saved=()=>undefined){
         const root=document.getElementById(id);if(!root)return;
         root.innerHTML=overview.map(([key,label,note,icon])=>{const m=METRICS.find(m=>m.id===key),value=(saved(key)??m.fn(ctx)).value;return `<article class="overview-card" data-overview="${key}"><div class="overview-top"><span>${label}</span><i aria-hidden="true">${icon}</i></div><strong class="${String(value).length>9?'long-value':''}">${escapeText(value)}</strong><small>${note}</small></article>`;}).join('');
        }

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

        const $ = id => document.getElementById(id);
        const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
        const COLORS = ["#408e79", "#7cb3c3", "#c9ab67", "#c77770", "#9c9bbc", "#aec6a5"];

        // Qué gráfica(s) se dibuja para cada métrica de tipo tabla/ranking.
        // cols = columnas numéricas a graficar; labelCols = columnas que forman la etiqueta (por defecto la 0).
        // Las métricas de un solo número y las listas sin valores numéricos no se grafican.
        const CHARTS = {
         porDia:[{type:'bar',cols:[1,2],title:'Visitas y participantes',description:'Las visitas incluyen los reingresos. Los participantes son personas distintas.'}],
         hintAcc:[{type:'bar',cols:[2],unit:'%',max:100,title:'Acierto con y sin ayuda',description:'Compara las respuestas dadas después de pedir una pista con las respuestas sin ayuda.'}],
         hintRound:[{type:'bar',cols:[1,2],title:'Ayudas durante el recorrido',description:'Cada paso de pista consultado cuenta como una ayuda. Se compara con los intentos de respuesta.'}],
         eligen:[{type:'doughnut',cols:[1],title:'Los mundos elegidos',description:'Distribución de los ingresos por mundo. Un reingreso cuenta de nuevo.'}],
         porFondo:[{type:'bar',cols:[2,3],title:'Actividad en cada mundo',description:'Lanzamientos e intentos de respuesta registrados en cada ambiente.'},{type:'bar',cols:[4],unit:'%',max:100,title:'Precisión en cada mundo',description:'Proporción de respuestas correctas dentro de cada ambiente. No indica por sí sola su dificultad.'}],
         avanceFondo:[{type:'bar',cols:[2],title:'El ritmo de los dados',description:'Casillas obtenidas por lanzamiento, antes de los retrocesos por errores.'}],
         porPartida:[{type:'bar',cols:[1,2],title:'Del inicio a la meta',description:'Personas que participaron y personas que completaron la pregunta final.'}],
         erroresTecnicos:[{type:'bar',cols:[1],title:'Incidencias registradas',description:'Errores técnicos detectados durante la partida. Una gráfica vacía significa que no hay incidencias registradas.'}],
         versiones:[{type:'doughnut',cols:[1],title:'Origen de los registros',description:'Versiones del registro de actividad presentes en esta partida.'}]
        };
        const reducedMotion=()=>typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        function answerSpec(ctx) {
         const read=id=>(roundHistory.result(id)??METRICS.find(m=>m.id===id).fn(ctx)).value;
         const correct=num(read('correctas')),incorrect=num(read('incorrectas'));
         const m={id:'answerBalance',name:'Cada intento también enseña',cat:'Respuestas'};
         return buildSpec(m,{type:'doughnut',cols:[1],description:'Respuestas correctas e incorrectas de la partida seleccionada. Cada intento cuenta.',colors:['#408e79','#c77770']},0,{headers:['Respuesta','Intentos'],rows:correct===null||incorrect===null||correct+incorrect===0?[]:[['Correctas',correct],['Incorrectas',incorrect]]});
        }
        function scalarSpec(ctx,id,name,cat,description,items,options={}) {
         const rows=items.map(([key,label])=>[label,num((roundHistory.result(key)??METRICS.find(m=>m.id===key).fn(ctx)).value)]);
         return buildSpec({id,name,cat},{type:'bar',cols:[1],description,...options},0,{headers:['Indicador',options.unit==='s'?'Segundos':'Cantidad'],rows:rows.some(r=>r[1]!==null)?rows:[]});
        }
        function chartInsight(spec){
         if(spec.empty)return 'Los datos aparecerán cuando haya actividad registrada para este indicador.';
         if(spec.m.id==='answerBalance'){const correct=spec.datasets[0].data[0],incorrect=spec.datasets[0].data[1],total=correct+incorrect;return correct+' '+(correct===1?'respuesta correcta':'respuestas correctas')+' de '+total+' '+(total===1?'intento':'intentos')+'. Los errores también forman parte del aprendizaje.';}
         return spec.d.unit==='%'?'Escala de 0 a 100 %. Pasa sobre los datos para ver los valores exactos.':'Pasa sobre los datos o consulta las tablas del panel para ver los valores exactos.';
        }

        let events = [], players = [], questions = [], hints = null, enabled = new Set(METRICS.map(m => m.id)), roundId = null;
        let started = false, timer, charts = [], lastSignature = "";

        $('gLocalLogin').addEventListener('submit', async event => {
            event.preventDefault();
            const button = event.submitter;
            const status = $('gLoginError');
            button.disabled = true;
            status.textContent = '';
            try {
                await firebaseAuth_js.signInWithEmailAndPassword(auth, $('gEmail').value.trim(), $('gPassword').value);
                $('gPassword').value = '';
            } catch (error) {
                status.textContent = 'No se pudo iniciar sesión: ' + error.message;
            } finally {
                button.disabled = false;
            }
        });

        firebaseAuth_js.onAuthStateChanged(auth, user => {
            if (!user || user.isAnonymous) {
                const fileOpenedDirectly = location.protocol === 'file:';
                $('gLocalLogin').hidden = !fileOpenedDirectly;
                $('gGateMsg').textContent = fileOpenedDirectly
                    ? 'Inicia sesión como administrador para ver las gráficas.'
                    : 'Necesitas iniciar sesión como administrador en el panel para ver las gráficas.';
                $("gGate").classList.add("active");
                $("gPage").classList.remove("active");
                return;
            }
            $('gLocalLogin').hidden = true;
            $("gGate").classList.remove("active");
            $("gPage").classList.add("active");
            if (started) return;
            started = true;
            start();
        });

        function start() {
            if (typeof Chart === "undefined") {
                $("gCharts").innerHTML = "<p class=\"g-empty\">No se pudo cargar la librería de gráficas (Chart.js). Revisa tu conexión a internet y recarga la página.</p>";
                return;
            }
            $("gCategory").innerHTML = `<option value="all">Todas las categorias</option>` + CATS.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
            ["gCategory"].forEach(id => $(id).addEventListener("change", schedule));

            // Mismas fuentes de datos que el panel de métricas
            firebaseFirestore_js.onSnapshot(firebaseFirestore_js.collection(db, "interacciones"), s => { events = s.docs.map(d => ({ ...d.data(), eventId: d.id })); schedule(); },
                e => { $("gCount").textContent = "No se pudo cargar el historial: " + e.message; });
            firebaseFirestore_js.onSnapshot(firebaseFirestore_js.collection(db, "players"), s => { players = s.docs.map(d => ({ id: d.id, ...d.data() })); schedule(); });
            firebaseFirestore_js.onSnapshot(firebaseFirestore_js.collection(db,'hints'), s=>{hints=s.docs.map(d=>({id:d.id,...d.data()}));schedule();},()=>{hints=null;schedule();});
            firebaseFirestore_js.onSnapshot(firebaseFirestore_js.collection(db, "questions"), s => { questions = s.docs.map(d => ({ id: d.id, ...d.data() })); schedule(); });
            firebaseFirestore_js.onSnapshot(firebaseFirestore_js.doc(db, "gameState", "main"), s => { roundId = s.data()?.roundId || null; schedule(); });
            // Métricas activas elegidas en el panel (si no hay selección guardada, todas)
            firebaseFirestore_js.onSnapshot(firebaseFirestore_js.doc(db, "config", "metrics"), s => {
                enabled = new Set(s.exists() ? (s.data().enabled || []) : METRICS.map(m => m.id));
                schedule();
            });
        }



        const schedule = () => { clearTimeout(timer); timer = setTimeout(draw, 300); };

        const roundHistory = createRoundHistory('gHistory', schedule);
        function filteredEvents() { roundHistory.update(events, roundId); return roundHistory.events(); }
        // "85.5%" -> 85.5 | "12.3 s" -> 12.3 | "—" -> null
        const num = v => {
            if (typeof v === "number") return Number.isFinite(v) ? v : null;
            const m = String(v ?? "").replace(",", ".").match(/-?\d+(\.\d+)?/);
            return m ? parseFloat(m[0]) : null;
        };
        const fmtLabel = v => {
            if (typeof v === "number" && v > 1e12) return new Date(v).toLocaleString("es-CO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
            if (/^\d{13}$/.test(String(v))) return fmtLabel(Number(v));
            const t = String(v ?? "").replace(/\[(.+)\]$/, (_, id) => `[${id.slice(-4)}]`);
            return t.length > 48 ? t.slice(0, 47) + "…" : t;
        };

        function buildSpec(m, d, i, r) {
            const base = d.reverse ? r.rows.slice().reverse() : r.rows.slice();
            const rows = d.limit ? base.slice(0, d.limit) : base;
            let labels, datasets;
            if (d.transpose) {
                const row = r.rows[0] || [];
                labels = d.cols.map(c => r.headers[c]);
                datasets = [{ label: m.name, data: d.cols.map(c => num(row[c])) }];
            } else {
                const cols = d.cols === "rest" ? r.headers.map((_, k) => k).slice(1) : d.cols;
                labels = rows.map(row => (d.labelCols || [0]).map(c => fmtLabel(row[c])).join(" · "));
                datasets = cols.map(c => ({ label: r.headers[c], data: rows.map(row => num(row[c])) }));
            }
            const hasData = labels.length > 0 && datasets.some(ds => ds.data.some(v => v !== null));
            return { key: `${m.id}:${i}`, m, d, labels, datasets, empty: !hasData, total: base.length, shown: rows.length };
        }

        function draw() {
            const ev = filteredEvents().sort((a, b) => a.ts - b.ts);
            const ctx = buildCtx(ev, players, questions, {hints});
            renderOverview("gOverview",ctx,id=>roundHistory.result(id));
            const cat = $("gCategory").value;
            const specs = [];
            if ((cat==='all' || cat==='Respuestas') && enabled.has('correctas') && enabled.has('incorrectas')) specs.push(answerSpec(ctx));
            if ((cat==='all' || cat==='Finalización') && enabled.has('unicos') && enabled.has('terminaron')) specs.push(scalarSpec(ctx,'finishOverview','Personas que llegaron a la meta','Finalización','El total de participantes frente a quienes completaron la pregunta final. No terminar no implica abandono.',[['unicos','Participantes'],['terminaron','Completaron']]));
            if ((cat==='all' || cat==='Tiempos') && enabled.has('tOk') && enabled.has('tBad')) specs.push(scalarSpec(ctx,'responseTimes','El tiempo para responder','Tiempos','Tiempo medio de respuesta, según el resultado. Una barra ausente indica que no hay respuestas de ese grupo.',[['tOk','Correctas'],['tBad','Incorrectas']],{unit:'s'}));
            if ((cat==='all' || cat==='Juego') && enabled.has('rolls') && enabled.has('sorpresas')) specs.push(scalarSpec(ctx,'gameActivity','Lo que ocurrió en el tablero','Juego','Lanzamientos de dado y cartas sorpresa activadas en esta partida.',[['rolls','Lanzamientos'],['sorpresas','Sorpresas']]));
            METRICS.forEach(m => {
                if (!enabled.has(m.id)) return;
                if (cat !== "all" && m.cat !== cat) return;
                const defs = CHARTS[m.id];
                if (!defs) return;
                let r;
                try { r = (roundHistory.result(m.id) ?? m.fn(ctx)); } catch (e) { console.error(m.id, e); return; }
                if (!r || !Array.isArray(r.rows)) return;
                defs.forEach((d, i) => specs.push(buildSpec(m, d, i, r)));
            });

            $('gCount').textContent = specs.length + (specs.length===1?' gráfica · ':' gráficas · ') + ev.length + ' eventos · ' + roundHistory.description();
            render(specs);
        }

        function chartHeight(spec) {
            if (spec.d.type === "doughnut") return 280;
            return spec.d.horizontal ? Math.max(240, spec.labels.length * 28 + 70) : 300;
        }

        function render(specs) {
            const signature = specs.map(s => `${s.key}:${s.empty ? 0 : s.labels.length}:${s.datasets.length}`).join("|") + "|" + $("gCategory").value;

            if (signature === lastSignature) { // misma estructura: solo se actualizan los datos
                charts.forEach(({ chart, spec }) => {
                    const fresh = specs.find(s => s.key === spec.key);
                    if (!fresh || fresh.empty) return;
                    chart.data.labels = fresh.labels;
                    fresh.datasets.forEach((ds, k) => { if (chart.data.datasets[k]) chart.data.datasets[k].data = ds.data; });
                    chart.update('none');
                    const insight=document.querySelector('[data-insight="'+CSS.escape(fresh.key)+'"]');if(insight)insight.textContent=chartInsight(fresh);
                });
                return;
            }
            lastSignature = signature;
            charts.forEach(({ chart }) => chart.destroy());
            charts = [];

            if (!specs.length) {
                $("gCharts").innerHTML = `<p class="g-empty">No hay gráficas para mostrar. Activa métricas en el panel o cambia la categoría.</p>`;
                return;
            }

            const cats = [...new Set(specs.map(s => s.m.cat))];
            $("gCharts").innerHTML = cats.map(cat => {
                const cards = specs.filter(s => s.m.cat === cat).map(s => {
                    const title = s.d.title || s.m.name;
                    const note = s.shown < s.total ? `<small>Se muestran los primeros ${s.shown} de ${s.total} registros.</small>` : "";
                    const body = s.empty
                        ? `<div class="g-empty"><div><strong>Sin datos para este indicador</strong><br>Cuando se registre actividad, podrás verla aquí.</div></div>`
                        : `<div class="g-chart-box" style="height:${chartHeight(s)}px"><canvas role="img" aria-label="${esc(title)}" data-key="${esc(s.key)}"></canvas></div>${note}`;
                    return `<article class="g-chart-card"><p class="chart-key">${esc(s.m.cat)}</p><h4>${esc(title)}</h4><p class="chart-description">${esc(s.d.description||'Actividad de la partida seleccionada.')}</p>${body}<p class="chart-insight" data-insight="${esc(s.key)}">${esc(chartInsight(s))}</p></article>`;
                }).join("");
                return `<section class="g-cat"><h2>${esc(cat)}</h2><div class="g-grid">${cards}</div></section>`;
            }).join("");

            specs.filter(s => !s.empty).forEach(spec => {
                const canvas = document.querySelector(`canvas[data-key="${CSS.escape(spec.key)}"]`);
                if (!canvas) return;
                charts.push({ spec, chart: makeChart(canvas, spec) });
            });
        }

        function makeChart(canvas, spec) {
            const { d } = spec;
            const unit = d.unit === "%" ? "%" : d.unit === "s" ? " s" : "";
            const isDoughnut = d.type === "doughnut";
            const datasets = spec.datasets.map((ds, k) => {
                const color = (d.colors||COLORS)[k % (d.colors||COLORS).length];
                if (isDoughnut) return { ...ds, backgroundColor: spec.labels.map((_, j) => (d.colors||COLORS)[j % (d.colors||COLORS).length]), borderColor:"#fff", borderWidth:4, hoverOffset:5 };
                return d.type === "line"
                    ? { ...ds, borderColor: color, backgroundColor: color + "33", tension: 0.3, pointRadius: 4, pointHoverRadius:6, fill: false }
                    : { ...ds, backgroundColor: color, borderRadius: 6, maxBarThickness:34 };
            });
            const valueAxis = { grid:{color:"#edf1ef",drawBorder:false}, border:{display:false}, ticks:{color:"#8a9991",font:{size:10},precision:d.unit?undefined:0}, beginAtZero: true, ...(d.max ? { max: d.max } : {}), ...(d.unit ? { title: { display: true, text: d.unit === "%" ? "%" : "segundos" } } : {}) };
            return new Chart(canvas, {
                type: d.type,
                data: { labels: spec.labels, datasets },
                options: {
                    indexAxis: d.horizontal ? "y" : "x",
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: reducedMotion()?false:{duration:380,easing:'easeOutQuart'},
                    cutout:isDoughnut?'72%':undefined,
                    layout:{padding:8},
                    plugins: {
                        legend: { display: isDoughnut || spec.datasets.length > 1, position: "bottom", labels:{usePointStyle:true,pointStyle:"circle",boxWidth:7,boxHeight:7,padding:20,color:"#6f8278",font:{size:11,family:"Segoe UI, Arial, sans-serif"}} },
                        tooltip: { backgroundColor:"#243f34",padding:12,cornerRadius:9,titleFont:{size:11},bodyFont:{size:11},displayColors:true, callbacks: { label: c => ` ${c.dataset.label || ""}: ${isDoughnut ? c.parsed : (d.horizontal ? c.parsed.x : c.parsed.y)}${unit}` } }
                    },
                    ...(isDoughnut ? {} : { scales: d.horizontal ? { x: valueAxis, y: {grid:{display:false},border:{display:false}, ticks: { color:"#778d80",font:{size:10},autoSkip: false } } } : { y: valueAxis, x: {grid:{display:false},border:{display:false}, ticks: { color:"#778d80",font:{size:10},autoSkip: true,maxTicksLimit:8,maxRotation:25 } } } })
                }
            });
        }

    })(firebaseApp, firebaseFirestore, firebaseAuth);
}).catch(error => {
    console.error('No se pudo iniciar Math Monopoly.', error);
    const status = document.querySelector('[data-startup-status]');
    if (status) status.textContent = 'No se pudo cargar el juego. Comprueba tu conexión y vuelve a abrir esta página.';
});
