 class Caller {
  constructor(id, name, phone, priority) {
    this.id = id;
    this.name = name;
    this.phone = phone;
    this.priority = priority;
    this.ts = Date.now();
  }
  priorityLabel() {
    return this.priority === 1 ? "VIP" :
           this.priority === 2 ? "Premium" :
                                 "Normal";
  }
}

class PriorityQueue {
  constructor() { this.data = []; }
  push(c) {
    this.data.push(c);
    // sort by priority then timestamp
    this.data.sort((a,b) => a.priority - b.priority || a.ts - b.ts);
  }
  poll() { return this.data.shift(); }
  size() { return this.data.length; }
  toArray() { return [...this.data]; }
  clear() { this.data = []; }
}

const queue = new PriorityQueue();
let metrics = { total: 0, completed: 0, activeAgents: 0 };
let simRunning = false;
const CALL_DURATION_MS = 9000; // hyper premium demo: 9 seconds per call (you can change)

// helpers
function $(id){ return document.getElementById(id); }

function renderQueue() {
  const q = $("queue");
  const arr = queue.toArray();

  // FLIP-like: remember previous positions (simple visual)
  const prev = Array.from(q.children).map(c => c.dataset?.id);

  q.innerHTML = "";
  if (!arr.length) {
    q.textContent = "No callers in queue";
    return;
  }

  arr.forEach(c => {
    const div = document.createElement("div");
    div.className = "queue-item";
    div.dataset.id = c.id;
    div.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px">
        <div class="queue-pill">${c.priorityLabel()}</div>
        <div style="font-weight:700">${c.name}</div>
      </div>
      <div class="queue-meta">${new Date(c.ts).toLocaleTimeString()}</div>
    `;
    // subtle appear animation
    q.appendChild(div);
  });
  // small staggered transform to create motion
  Array.from(q.children).forEach((el,i) => {
    el.style.transform = "translateY(8px)";
    el.style.opacity = "0";
    setTimeout(()=>{ el.style.transform = ""; el.style.opacity = ""; }, 40*i);
  });
}

function addLog(msg) {
  const log = $("log");
  const e = document.createElement("div");
  e.className = "log-entry";
  e.innerHTML = `${msg} <div style="font-size:11px;color:var(--muted)">${new Date().toLocaleTimeString()}</div>`;
  log.prepend(e);
}

function updateMetrics() {
  $("total").textContent = metrics.total;
  $("inqueue").textContent = queue.size();
  $("completed").textContent = metrics.completed;
  $("active").textContent = metrics.activeAgents;
}

// progress circle utilities
function setProgress(circleEl, fraction) {
  // circleEl is the <circle.progress> element
  const r = Number(circleEl.getAttribute("r"));
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - fraction);
  circleEl.style.strokeDasharray = `${circumference}`;
  circleEl.style.strokeDashoffset = `${offset}`;
}

// animate timer + SVG progress
function startCallTimer(agentId, durationMs, onTick) {
  const start = performance.now();
  const progressCircle = $(`agent${agentId}`).querySelector(".progress-ring__progress");
  const timeLabel = $(`a${agentId}time`);
  let rafId = null;

  function frame(now){
    const elapsed = now - start;
    const frac = Math.min(elapsed / durationMs, 1);
    setProgress(progressCircle, frac);
    const seconds = Math.floor(elapsed/1000);
    const mm = Math.floor(seconds/60), ss = seconds%60;
    timeLabel.textContent = `${mm}:${ss.toString().padStart(2,"0")}`;
    if(onTick) onTick(elapsed, frac);
    if(frac < 1) rafId = requestAnimationFrame(frame);
  }
  rafId = requestAnimationFrame(frame);

  return ()=>{ // stop function
    if(rafId) cancelAnimationFrame(rafId);
    // clear visual state
    setProgress(progressCircle, 0);
    timeLabel.textContent = `0:00`;
  };
}

async function agentLoop(id) {
  while (simRunning) {
    const c = queue.poll();

    if (!c) {
      // idle visuals
      $(`agent${id}state`).textContent = "Idle";
      $(`agent${id}`).classList.remove("active");
      $(`wave${id}`).classList.remove("active");
      await new Promise(r => setTimeout(r, 500));
      continue;
    }

    // picked up a caller
    $(`agent${id}state`).textContent = "Active";
    $(`agent${id}state`).classList.add("active");
    $(`agent${id}`).classList.add("active");
    $(`a${id}caller`).textContent = c.name;
    $(`a${id}phone`).textContent = c.phone;
    $(`a${id}priority`).textContent = c.priorityLabel();
    $(`wave${id}`).classList.add("active");

    addLog(`Agent ${id} started call with ${c.name}`);
    metrics.activeAgents++;
    updateMetrics();

    // start animated timer & progress
    const stopTimer = startCallTimer(id, CALL_DURATION_MS);

    // simulate call async for duration
    await new Promise(r => setTimeout(r, CALL_DURATION_MS));

    // end call
    stopTimer();

    metrics.activeAgents--;
    metrics.completed++;
    updateMetrics();
    renderQueue();

    addLog(`Agent ${id} finished call with ${c.name}`);

    // reset agent UI after slight delay so animations feel smooth
    await new Promise(r => setTimeout(r, 400));
    $(`a${id}caller`).textContent = "-";
    $(`a${id}phone`).textContent = "-";
    $(`a${id}priority`).textContent = "-";
    $(`agent${id}`).classList.remove("active");
    $(`agent${id}state`).classList.remove("active");
    $(`agent${id}state`).textContent = "Idle";
    $(`wave${id}`).classList.remove("active");
  }

  $(`agent${id}state`).textContent = "Idle";
  $(`agent${id}`).classList.remove("active");
  $(`wave${id}`).classList.remove("active");
}

// Add Caller
$("addForm").addEventListener("submit", e => {
  e.preventDefault();

  const nameInput = $("name");
  const phoneInput = $("phone");
  const priorityInput = $("priority");

  const n = nameInput.value.trim();
  const p = phoneInput.value.trim();
  const pr = parseInt(priorityInput.value);

  if (!n || !p) return;

  queue.push(new Caller("C" + Date.now(), n, p, pr));
  metrics.total++;

  updateMetrics();
  renderQueue();
  addLog(`${n} added (${pr === 1 ? "VIP" : pr === 2 ? "Premium" : "Normal"})`);

  // reset short inputs
  nameInput.value = "";
  phoneInput.value = "";
});

// Start / Stop
$("startBtn").onclick = start;
$("startBtn2").onclick = start;

function start() {
  if (!simRunning) {
    simRunning = true;
    addLog("Simulation started");
    // start agent loops (don't await)
    agentLoop(1);
    agentLoop(2);
  } else {
    simRunning = false;
    addLog("Simulation stopped");
  }
}

// Reset
$("resetBtn").onclick = () => {
  simRunning = false;
  queue.clear();
  metrics = { total: 0, completed: 0, activeAgents: 0 };
  renderQueue();
  updateMetrics();
  $("log").innerHTML = "";
  // reset agents UI
  [1,2].forEach(id=>{
    $(`a${id}caller`).textContent = "-";
    $(`a${id}phone`).textContent = "-";
    $(`a${id}priority`).textContent = "-";
    $(`a${id}time`).textContent = "0:00";
    setProgress($(`agent${id}`).querySelector(".progress-ring__progress"), 0);
    $(`agent${id}`).classList.remove("active");
    $(`wave${id}`).classList.remove("active");
  });
};

renderQueue();
updateMetrics();
