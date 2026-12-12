const $ = (id) => document.getElementById(id);
const store = {
  get(key, fallback=[]) { try { return JSON.parse(localStorage.getItem("studymate_"+key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { localStorage.setItem("studymate_"+key, JSON.stringify(value)); }
};
let tasks = store.get("tasks"), notes = store.get("notes"), slots = store.get("slots"), sessions = store.get("sessions", 0);

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function refreshDashboard() {
  $("completedCount").textContent = tasks.filter(t=>t.done).length;
  $("notesCount").textContent = notes.length;
  $("sessionsCount").textContent = sessions;
  const pending = tasks.filter(t=>!t.done).slice(0,4);
  $("dashboardTasks").innerHTML = pending.length ? pending.map(t=>`<label class="compact-task"><input type="checkbox" data-task-check="${t.id}"><span>${escapeHTML(t.text)}</span></label>`).join("") : '<div class="empty-state">No pending tasks. Add a new goal when you are ready.</div>';
  $("dashboardTasks").querySelectorAll("[data-task-check]").forEach(el=>el.addEventListener("change",()=>toggleTask(el.dataset.taskCheck)));
}
function renderTasks() {
  const pending = tasks.filter(t=>!t.done).length;
  $("taskSummary").textContent = `${pending} pending · ${tasks.length-pending} completed`;
  $("taskList").innerHTML = tasks.length ? tasks.map(t=>`<div class="task-item ${t.done?'done':''}"><input class="task-check" type="checkbox" ${t.done?'checked':''} data-task-check="${t.id}" aria-label="Mark task complete"><span>${escapeHTML(t.text)}</span><button class="delete-btn" data-task-delete="${t.id}" aria-label="Delete task">×</button></div>`).join("") : '<div class="empty-state">No tasks yet. Add one above to get started.</div>';
  $("taskList").querySelectorAll("[data-task-check]").forEach(el=>el.addEventListener("change",()=>toggleTask(el.dataset.taskCheck)));
  $("taskList").querySelectorAll("[data-task-delete]").forEach(el=>el.addEventListener("click",()=>{tasks=tasks.filter(t=>t.id!==el.dataset.taskDelete);saveTasks();}));
  refreshDashboard();
}
function saveTasks(){store.set("tasks",tasks);renderTasks();}
function toggleTask(id){tasks=tasks.map(t=>t.id===id?{...t,done:!t.done}:t);saveTasks();}
$("taskForm").addEventListener("submit",e=>{e.preventDefault();const text=$("taskInput").value.trim();if(!text)return;tasks.unshift({id:crypto.randomUUID(),text,done:false});$("taskInput").value="";saveTasks();});
$("clearDone").addEventListener("click",()=>{tasks=tasks.filter(t=>!t.done);saveTasks();});

function renderNotes(){
  $("notesGrid").innerHTML=notes.length?notes.map(n=>`<article class="note-card"><button class="delete-btn" data-note-delete="${n.id}" aria-label="Delete note">×</button><h4>${escapeHTML(n.title)}</h4><p>${escapeHTML(n.body)}</p></article>`).join(""):'<div class="empty-state">No notes saved yet.</div>';
  $("notesGrid").querySelectorAll("[data-note-delete]").forEach(el=>el.addEventListener("click",()=>{notes=notes.filter(n=>n.id!==el.dataset.noteDelete);store.set("notes",notes);renderNotes();refreshDashboard();}));
  refreshDashboard();
}
$("noteForm").addEventListener("submit",e=>{e.preventDefault();const title=$("noteTitle").value.trim(),body=$("noteBody").value.trim();if(!title||!body)return;notes.unshift({id:crypto.randomUUID(),title,body});store.set("notes",notes);$("noteForm").reset();renderNotes();});

function renderSlots(){
  $("slotList").innerHTML=slots.length?slots.sort((a,b)=>a.time.localeCompare(b.time)).map(s=>`<div class="slot-item"><span class="slot-time">${escapeHTML(s.time)}</span><span>${escapeHTML(s.subject)}</span><button class="delete-btn" data-slot-delete="${s.id}" aria-label="Delete slot">×</button></div>`).join(""):'<div class="empty-state">Your timetable is waiting for its first slot.</div>';
  $("slotList").querySelectorAll("[data-slot-delete]").forEach(el=>el.addEventListener("click",()=>{slots=slots.filter(s=>s.id!==el.dataset.slotDelete);store.set("slots",slots);renderSlots();}));
}
$("slotForm").addEventListener("submit",e=>{e.preventDefault();slots.push({id:crypto.randomUUID(),time:$("slotTime").value,subject:$("slotSubject").value.trim()});store.set("slots",slots);$("slotForm").reset();renderSlots();});

const views=["dashboard","timetable","tasks","notes","focus"];
function showView(name){
  views.forEach(v=>$(v+"View").classList.toggle("active-view",v===name));
  document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
  $("pageName").textContent=name==="tasks"?"Study tasks":name==="focus"?"Focus timer":name[0].toUpperCase()+name.slice(1);
  $("sidebar").classList.remove("open");$("mobileOverlay").classList.remove("show");
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
$("menuBtn").addEventListener("click",()=>{$("sidebar").classList.add("open");$("mobileOverlay").classList.add("show");});
$("mobileOverlay").addEventListener("click",()=>{$("sidebar").classList.remove("open");$("mobileOverlay").classList.remove("show");});
$("todayLabel").textContent=new Intl.DateTimeFormat("en-IN",{weekday:"short",day:"numeric",month:"short"}).format(new Date());

let duration=25*60, remaining=duration, interval=null, running=false;
function updateTimer(){$("timerDisplay").textContent=`${String(Math.floor(remaining/60)).padStart(2,"0")}:${String(remaining%60).padStart(2,"0")}`;}
function stopTimer(){clearInterval(interval);interval=null;running=false;$("startTimer").textContent="Start focus";}
document.querySelectorAll(".preset").forEach(b=>b.addEventListener("click",()=>{stopTimer();document.querySelectorAll(".preset").forEach(x=>x.classList.remove("active"));b.classList.add("active");duration=Number(b.dataset.minutes)*60;remaining=duration;$("timerStatus").textContent="Ready when you are";updateTimer();}));
$("startTimer").addEventListener("click",()=>{if(running){stopTimer();$("timerStatus").textContent="Paused";return;}if(remaining<=0)remaining=duration;running=true;$("startTimer").textContent="Pause";$("timerStatus").textContent="You're doing great";interval=setInterval(()=>{remaining--;updateTimer();if(remaining<=0){stopTimer();sessions++;store.set("sessions",sessions);refreshDashboard();$("timerStatus").textContent="Session complete — well done!";$("startTimer").textContent="Start again";}},1000);});
$("resetTimer").addEventListener("click",()=>{stopTimer();remaining=duration;$("timerStatus").textContent="Ready when you are";updateTimer();});
renderTasks();renderNotes();renderSlots();refreshDashboard();updateTimer();
