
/* G3 Workout Tracker v2 - Charts, Custom Exercises, Printable Weekly Summary */
const PROGRAM_KEY = 'g3_program_v2'; // store custom exercises inside
const DATA_KEY = 'g3_tracker_data_v2';
const UNIT_KEY = 'g3_tracker_unit_v1'; // keep same key so user setting persists

const DEFAULT_PROGRAM = {
  weeks: 10,
  days: [
    { key:'day1', title:'Day 1 – Push', exercises:[
      { id:'bench', name:'Barbell Bench Press' },
      { id:'incline_db', name:'Incline Dumbbell Press (30–40°)' },
      { id:'ohp', name:'Standing Shoulder Press (Smith or Barbell)' },
      { id:'lat_raise', name:'Cable Lateral Raise' },
      { id:'tri_push', name:'Cable Triceps Push-down' },
      { id:'oh_db_ext', name:'Overhead Dumbbell Extension' },
    ], core:'Cable Crunch ×15 • Hanging Leg Raise ×12–15 • Plank ×45 s' },
    { key:'day2', title:'Day 2 – Pull', exercises:[
      { id:'deadlift', name:'Deadlift' },
      { id:'lat_pulldown', name:'Lat Pulldown' },
      { id:'row', name:'Seated Cable Row' },
      { id:'face_pull', name:'Face Pull' },
      { id:'curl', name:'Barbell or Dumbbell Curl' },
      { id:'incline_curl', name:'Incline Dumbbell Curl' },
    ], core:null },
    { key:'day3', title:'Day 3 – Legs + Core', exercises:[
      { id:'squat', name:'Squat' },
      { id:'rdl', name:'Romanian Deadlift' },
      { id:'lunge', name:'Walking Dumbbell Lunge' },
      { id:'leg_ext', name:'Leg Extension' },
      { id:'leg_curl', name:'Leg Curl' },
      { id:'calf', name:'Standing Calf Raise' },
    ], core:'Ab-Wheel Roll-out ×10 • Hanging Knee Raise ×12–15 • Pallof Press ×12/side' },
    { key:'day4', title:'Day 4 – Upper (Strength Mix)', exercises:[
      { id:'inc_bar_press', name:'Incline Barbell Press' },
      { id:'bor', name:'Bent-Over Barbell Row' },
      { id:'seat_db_press', name:'Seated Dumbbell Press' },
      { id:'pullup', name:'Weighted Pull-up / Lat Pulldown' },
      { id:'cg_bench', name:'Close-Grip Bench • superset • Barbell Curl' },
    ], core:null },
    { key:'day5', title:'Day 5 – Lower + Arms + Core', exercises:[
      { id:'front_squat', name:'Front Squat (Smith or Barbell)' },
      { id:'db_rdl', name:'Dumbbell Romanian Deadlift' },
      { id:'hammer', name:'Hammer Curl' },
      { id:'oh_cable_tri', name:'Overhead Cable Triceps Extension' },
      { id:'seated_calf', name:'Seated Calf Raise' },
    ], core:'Weighted Decline Sit-up ×12 • Cable Woodchop ×12/side • Plank to Push-up ×10' },
  ]
};

const LIBRARY = {
  'Incline Dumbbell Curl': {
    setup: ['Bench at 45–60° incline.','Arms hang behind torso, palms forward.'],
    execution: ['Curl without swinging, squeeze 1s at top.','Lower slow for 2–3s to full stretch.'],
    cues: ['Elbows down; don’t drift forward.','Controlled tempo.']
  },
  'Overhead Dumbbell Extension': {
    setup: ['Seated/standing, dumbbell with both hands overhead.'],
    execution: ['Lower behind head in arc, extend to lockout.'],
    cues: ['Elbows up, brace core, avoid flaring.']
  },
  'Cable Crunch': {
    setup: ['Rope on high pulley, kneel facing stack.'],
    execution: ['Crunch ribs to pelvis; elbows toward knees; slow return.'],
    cues: ['Don’t pull with arms; hips still; moderate-heavy.']
  },
  'Pallof Press': {
    setup: ['Cable at chest height, stand sideways.'],
    execution: ['Press arms out; resist rotation; return slowly.'],
    cues: ['Hips/shoulders square; brace core; breathe out as you press.']
  }
};

// ----- Storage helpers -----
const $ = (q)=>document.querySelector(q);
const $$ = (q)=>[...document.querySelectorAll(q)];

function getProgram(){
  const raw = localStorage.getItem(PROGRAM_KEY);
  if(!raw) return structuredClone(DEFAULT_PROGRAM);
  try { return JSON.parse(raw); } catch { return structuredClone(DEFAULT_PROGRAM); }
}
function setProgram(p){ localStorage.setItem(PROGRAM_KEY, JSON.stringify(p)); }

function getData(){
  const raw = localStorage.getItem(DATA_KEY);
  return raw ? JSON.parse(raw) : { sessions:{} };
}
function setData(d){ localStorage.setItem(DATA_KEY, JSON.stringify(d)); }

function getUnit(){ return localStorage.getItem(UNIT_KEY) || 'kg'; }
function setUnit(u){ localStorage.setItem(UNIT_KEY, u); }

// ----- UI Init -----
function initSelectors(){
  const program = getProgram();
  $('#daySelect').innerHTML = program.days.map(d=>`<option value="${d.key}">${d.title}</option>`).join('');
  $('#weekSelect').innerHTML = Array.from({length: program.weeks}, (_,i)=>`<option value="${i+1}">Week ${i+1}</option>`).join('');
  $('#sessionDate').value = new Date().toISOString().slice(0,10);
}

function renderSession(){
  const program = getProgram();
  const dayKey = $('#daySelect').value;
  const week = $('#weekSelect').value;
  const date = $('#sessionDate').value;
  const day = program.days.find(d=>d.key===dayKey);
  $('#sessionInfo').innerHTML = `<span class="badge">${day.title}</span> <span class="badge">Week ${week}</span> <span class="badge">${date}</span>`;

  const wrap = $('#exerciseList');
  wrap.innerHTML = '';

  const head = document.createElement('div');
  head.className = 'exercise-row card';
  head.innerHTML = `
    <div class="name">Exercise</div>
    <div>Set 1 (W/R)</div>
    <div>Set 2 (W/R)</div>
    <div>Set 3 (W/R)</div>
    <div>Set 4 (W/R)</div>
    <div>Notes</div>`;
  wrap.appendChild(head);

  const data = getData();
  const sessionId = `${dayKey}-w${week}`;
  const session = (data.sessions[sessionId] ||= { date, entries:{} });

  day.exercises.forEach(ex=>{
    const entry = (session.entries[ex.id] ||= { sets:["","","",""], notes:"" });
    const row = document.createElement('div');
    row.className = 'exercise-row card';
    row.innerHTML = `
      <div class="name"><span class="help" title="Tap for tips" data-exname="${ex.name}">ℹ︎</span> ${ex.name}</div>
      ${entry.sets.map((v,i)=>`<input data-ex="${ex.id}" data-set="${i}" placeholder="e.g. 60x8" value="${v}">`).join('')}
      <input data-ex="${ex.id}" data-notes placeholder="notes (RPE, cues)" value="${entry.notes||''}">
    `;
    wrap.appendChild(row);
  });

  if(day.core){
    const core = document.createElement('div');
    core.className = 'card';
    core.innerHTML = `<div class="core"><b>Core Finisher:</b> ${day.core}</div>`;
    wrap.appendChild(core);
  }

  $$('#exerciseList input').forEach(inp=>{
    inp.addEventListener('input', e=>{
      const exId = e.target.getAttribute('data-ex');
      const setIdx = e.target.getAttribute('data-set');
      const isNotes = e.target.hasAttribute('data-notes');
      const d = getData();
      const s = (d.sessions[sessionId] ||= { date, entries:{} });
      const en = (s.entries[exId] ||= { sets:["","","",""], notes:"" });
      if(isNotes){ en.notes = e.target.value; }
      else { en.sets[Number(setIdx)] = e.target.value; }
      setData(d);
    });
  });

  $$('#exerciseList .help').forEach(h=>{
    h.addEventListener('click', ()=>{
      const name = h.getAttribute('data-exname');
      const tips = LIBRARY[name] || { setup:[], execution:[], cues:[] };
      alert(`${name}\n\nSetup:\n- ${tips.setup.join('\n- ')}\n\nExecution:\n- ${tips.execution.join('\n- ')}\n\nCues:\n- ${tips.cues.join('\n- ')}`);
    });
  });
}

function newSession(){
  const dayKey = $('#daySelect').value;
  const week = $('#weekSelect').value;
  const d = getData();
  const sessionId = `${dayKey}-w${week}`;
  d.sessions[sessionId] = { date: $('#sessionDate').value, entries:{} };
  setData(d);
  renderSession();
}
function saveSession(){
  const dayKey = $('#daySelect').value;
  const week = $('#weekSelect').value;
  const date = $('#sessionDate').value;
  const d = getData();
  const sessionId = `${dayKey}-w${week}`;
  const s = (d.sessions[sessionId] ||= { date, entries:{} });
  s.date = date;
  setData(d);
  alert('Session saved.');
}

// ----- Custom Exercises -----
function addExerciseToDay(){
  const name = ($('#newExerciseName').value || '').trim();
  if(!name){ alert('Enter a name'); return; }
  const program = getProgram();
  const dayKey = $('#daySelect').value;
  const day = program.days.find(d=>d.key===dayKey);
  // create a safe id
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
  if(day.exercises.some(e=>e.id===id)){
    alert('Exercise already exists on this day.'); return;
  }
  day.exercises.push({ id, name });
  setProgram(program);
  // Add a blank library stub if not exists
  if(!LIBRARY[name]){
    LIBRARY[name] = { setup:[], execution:[], cues:[] };
  }
  $('#newExerciseName').value='';
  renderSession();
  populateHistorySelect();
  renderLibrary();
}

// ----- History -----
function buildExerciseIndex(){
  const program = getProgram();
  const map = new Map();
  program.days.forEach(day=>day.exercises.forEach(ex=>map.set(ex.id, ex.name)));
  return map;
}

function populateHistorySelect(){
  const idx = buildExerciseIndex();
  const sel = $('#historyExerciseSelect');
  sel.innerHTML = [...idx.entries()].map(([id,name])=>`<option value="${id}">${name}</option>`).sort().join('');
}

function parseSetsToMetrics(setsArr){
  let topW = 0, topR = 0, volume = 0;
  setsArr.forEach(str=>{
    if(!str) return;
    const m = /([0-9]*\.?[0-9]+)\s*[xX]\s*([0-9]+)/.exec(str.trim());
    if(m){
      const w = parseFloat(m[1]); const r = parseInt(m[2],10);
      if(w > topW){ topW = w; topR = r; }
      volume += (w*r);
    }
  });
  return { top_set_weight: topW, top_set_reps: topR, volume: Math.round(volume) };
}

function computeHistoryRows(exId){
  const data = getData();
  const program = getProgram();
  const rows = [];
  for(let w=1; w<=program.weeks; w++){
    const week = w;
    const sessionIds = program.days.map(d=>`${d.key}-w${week}`);
    let weekMetrics = { top_set_weight:0, top_set_reps:0, volume:0 };
    let date = '';
    sessionIds.forEach(sid=>{
      const s = data.sessions[sid];
      if(!s) return;
      date = s.date || date;
      const en = s.entries?.[exId];
      if(!en) return;
      const m = parseSetsToMetrics(en.sets);
      weekMetrics.top_set_weight = Math.max(weekMetrics.top_set_weight, m.top_set_weight);
      weekMetrics.top_set_reps = Math.max(weekMetrics.top_set_reps, m.top_set_reps);
      weekMetrics.volume += m.volume;
    });
    rows.push({ week, date, ...weekMetrics });
  }
  return rows;
}

function renderHistoryTable(){
  const exId = $('#historyExerciseSelect').value;
  const metric = $('#historyMetricSelect').value;
  const name = buildExerciseIndex().get(exId) || exId;
  const rows = computeHistoryRows(exId);

  let html = `<div class="card"><h3>${name} — Weekly Progress</h3><table class="table"><thead><tr><th>Week</th><th>Date</th><th>Top Set (W)</th><th>Top Set (R)</th><th>Total Volume</th></tr></thead><tbody>`;
  rows.forEach(r=> html += `<tr><td>${r.week}</td><td>${r.date||''}</td><td>${r.top_set_weight||''}</td><td>${r.top_set_reps||''}</td><td>${r.volume||''}</td></tr>`);
  html += `</tbody></table></div>`;
  $('#historyTableWrap').innerHTML = html;

  drawLineChart('progressCanvas', rows.map(r=>r[metric]));
}

// ----- Simple Canvas Line Chart -----
function drawLineChart(canvasId, values){
  const c = document.getElementById(canvasId);
  const ctx = c.getContext('2d');
  const W = c.width, H = c.height;
  ctx.clearRect(0,0,W,H);

  // padding and axes
  const pad = 40;
  ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad, pad);
  ctx.lineTo(pad, H-pad);
  ctx.lineTo(W-pad, H-pad);
  ctx.stroke();

  if(values.every(v=>!v || v===0)){
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('No data yet. Log sessions to see progress.', pad+10, H/2);
    return;
  }

  const maxV = Math.max(...values.map(v=>v||0)) || 1;
  const minV = 0;
  const n = values.length;
  const xStep = (W - pad*2) / Math.max(1,(n-1));

  // Y axis labels
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px system-ui';
  for(let i=0;i<=4;i++){
    const yVal = minV + (maxV-minV)*(i/4);
    const y = H - pad - ( (yVal-minV)/(maxV-minV) ) * (H - pad*2);
    ctx.fillText(String(Math.round(yVal)), 6, y+4);
    ctx.strokeStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W-pad, y); ctx.stroke();
  }

  // Plot line
  ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 2;
  ctx.beginPath();
  values.forEach((v,idx)=>{
    const x = pad + idx*xStep;
    const y = H - pad - ( ((v||0)-minV)/(maxV-minV) ) * (H - pad*2);
    if(idx===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    // point
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(x,y,3,0,Math.PI*2); ctx.fill();
  });
  ctx.stroke();
}

// ----- Library -----
function renderLibrary(){
  const program = getProgram();
  const wrap = $('#libraryWrap');
  const names = new Set(program.days.flatMap(d=>d.exercises.map(e=>e.name)));
  const blocks = [...names].sort().map(name=>{
    const t = LIBRARY[name] || { setup:[], execution:[], cues:[] };
    return `<div class="card">
      <h3>${name}</h3>
      ${t.setup.length?`<p><b>Setup</b><br>• ${t.setup.join('<br>• ')}</p>`:''}
      ${t.execution.length?`<p><b>Execution</b><br>• ${t.execution.join('<br>• ')}</p>`:''}
      ${t.cues.length?`<p><b>Form Cues</b><br>• ${t.cues.join('<br>• ')}</p>`:''}
    </div>`;
  }).join('');
  wrap.innerHTML = blocks;
}

// ----- Settings / Data -----
function initSettings(){
  const tog = $('#unitToggle'), label = $('#unitLabel');
  const u = getUnit();
  tog.checked = (u==='lb'); label.textContent = u;
  tog.addEventListener('change', ()=>{
    const u2 = tog.checked ? 'lb' : 'kg';
    setUnit(u2); label.textContent = u2;
  });
  $('#clearDataBtn').addEventListener('click', ()=>{
    if(confirm('Clear ALL workout data?')){
      localStorage.removeItem(DATA_KEY);
      renderSession(); renderHistoryTable();
    }
  });
}

// ----- Export/Import -----
function exportData(){
  const blob = new Blob([JSON.stringify(getData(), null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'g3_workout_data.json'; a.click();
  URL.revokeObjectURL(url);
}
function importData(file){
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const obj = JSON.parse(e.target.result);
      setData(obj);
      alert('Import successful.');
      renderSession(); renderHistoryTable();
    } catch(err){ alert('Import failed: '+err.message); }
  };
  reader.readAsText(file);
}

// ----- Printable Weekly PDF (via print dialog) -----
function openWeeklySummary(){
  const program = getProgram();
  const data = getData();
  const week = $('#weekSelect').value;
  let html = `<html><head><meta charset='utf-8'><title>Week ${week} Summary</title>
  <style>
  body{font-family:system-ui, sans-serif; padding:16px}
  h1{font-size:18px;margin:0 0 12px}
  table{border-collapse:collapse; width:100%; margin-bottom:16px}
  th,td{border:1px solid #ccc; padding:6px 8px; font-size:12px; text-align:center}
  th{background:#eee}
  .day{margin:10px 0 4px; font-weight:600}
  small{color:#555}
  </style></head><body>`;
  html += `<h1>Week ${week} — Session Summary</h1>`;

  program.days.forEach(day=>{
    html += `<div class="day">${day.title}</div>`;
    html += `<table><thead><tr><th>Exercise</th><th>Set 1</th><th>Set 2</th><th>Set 3</th><th>Set 4</th><th>Notes</th></tr></thead><tbody>`;
    const sid = `${day.key}-w${week}`;
    const s = data.sessions[sid] || { entries:{} };
    day.exercises.forEach(ex=>{
      const en = s.entries?.[ex.id] || { sets:["","","",""], notes:"" };
      html += `<tr><td>${ex.name}</td>${en.sets.map(v=>`<td>${v||''}</td>`).join('')}<td>${en.notes||''}</td></tr>`;
    });
    html += `</tbody></table>`;
    if(day.core) html += `<small><b>Core:</b> ${day.core}</small>`;
  });

  html += `<script>window.onload=()=>window.print()</script></body></html>`;
  const w = window.open('', '_blank');
  w.document.write(html);
  w.document.close();
}

// ----- Tabs & Events -----
function initTabs(){
  $$('.tab').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      $$('.tab').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      const panel = btn.getAttribute('data-tab');
      $$('.tab-panel').forEach(p=>p.classList.remove('active'));
      document.getElementById(panel).classList.add('active');
      if(panel==='history'){ renderHistoryTable(); }
    });
  });
}

document.addEventListener('DOMContentLoaded', ()=>{
  initSelectors(); initTabs(); initSettings();
  renderLibrary(); renderSession(); populateHistorySelect(); renderHistoryTable();

  $('#daySelect').addEventListener('change', renderSession);
  $('#weekSelect').addEventListener('change', renderSession);
  $('#sessionDate').addEventListener('change', ()=>{
    const d = getData();
    const dayKey = $('#daySelect').value;
    const week = $('#weekSelect').value;
    const sid = `${dayKey}-w${week}`;
    if(d.sessions[sid]){ d.sessions[sid].date = $('#sessionDate').value; setData(d); }
  });

  $('#newSessionBtn').addEventListener('click', newSession);
  $('#saveSessionBtn').addEventListener('click', saveSession);
  $('#exportBtn').addEventListener('click', exportData);
  $('#importFile').addEventListener('change', e=>{ const f = e.target.files[0]; if(f) importData(f); });
  $('#weeklyPdfBtn').addEventListener('click', openWeeklySummary);
  $('#addExerciseBtn').addEventListener('click', addExerciseToDay);

  // History controls
  $('#historyExerciseSelect').addEventListener('change', renderHistoryTable);
  $('#historyMetricSelect').addEventListener('change', renderHistoryTable);
});
