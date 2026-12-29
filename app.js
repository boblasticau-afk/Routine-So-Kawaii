(() => {
  "use strict";
  const STORAGE_KEY = "ma-routine-v1";

  let supabaseClient = null;

async function connectSupabase() {
  try {
    const response = await fetch("/api/config.js");
    const config = await response.json();

    supabaseClient = window.supabase.createClient(
      config.supabaseUrl,
      config.supabaseAnonKey
    );

    const { data, error } = await supabaseClient
  .from("routines")
  .select("id")
  .limit(1);

if (error) throw error;

document.body.insertAdjacentHTML(
  "afterbegin",
  '<div style="background:#d1fae5;color:#065f46;padding:12px;text-align:center;font-weight:bold;">✅ Lecture Supabase réussie !</div>'
);

    // console.log("Supabase connecté !");

    document.body.insertAdjacentHTML(
  "afterbegin",
  '<div style="background:#d1fae5;color:#065f46;padding:12px;text-align:center;font-weight:bold;">✅ Supabase initialisé !</div>'
);
    
  } catch (error) {
    console.error("Erreur Supabase :", error);
  }
}
  
  const defaults = [
    {id:"morning",name:"Matin avant l’école",emoji:"🌞",tasks:[["🛏️","Je me lève et je fais mon lit"],["🚽","Je vais aux toilettes"],["👕","Je m’habille"],["🥐","Je prends mon petit-déjeuner"],["🪥","Je me brosse les dents"],["🎒","Je vérifie mon cartable"]]},
    {id:"return",name:"Retour de l’école",emoji:"🏡",tasks:[["👟","Je range mes chaussures et mon manteau"],["🎒","Je pose mon cartable"],["🍎","Je prends mon goûter"],["📚","Je regarde s’il y a des devoirs"],["🎨","Je profite de mon temps libre"]]},
    {id:"evening",name:"Soir avant le coucher",emoji:"🌙",tasks:[["🧸","Je range mes affaires"],["👚","Je prépare mes vêtements pour demain"],["🚿","Je me lave"],["🪥","Je me brosse les dents"],["📖","Je prends un temps calme"],["🛌","Je me couche"]]},
    {id:"shower",name:"Douche et soins",emoji:"🚿",tasks:[["🧴","Pendant la douche : je me lave le corps"],["🫧","Je lave mes cheveux si c’est le jour prévu"],["🚿","Je me rince soigneusement"],["🧖‍♀️","Après la douche : je m’essuie"],["🪮","Je démêle mes cheveux"],["🧴","J’applique mes soins habituels"],["👚","Je m’habille avec des vêtements propres"],["🧺","Je range mes affaires de toilette"]]},
    {id:"weekend",name:"Week-end",emoji:"🌈",tasks:[["🛏️","Je fais mon lit"],["👕","Je m’habille"],["🍽️","Je participe à un petit rangement"],["🎲","Je choisis une activité"],["🎒","Je vérifie mes affaires pour lundi"]]},
    {id:"room",name:"Rangement de la chambre",emoji:"🧺",tasks:[["🧸","Je range les jouets"],["📚","Je range les livres"],["👗","Je range les vêtements"],["🗑️","Je jette les papiers"],["✨","Je regarde si tout est à sa place"]]}
  ];
  const initialState = () => ({routines:structuredClone(defaults),todos:[],theme:"#927ac8",symbol:"🌸"});
  let state = loadState(), active = "morning", editing = "morning";
  const $ = id => document.getElementById(id);
  const esc = value => String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function loadState(){try{const raw=localStorage.getItem(STORAGE_KEY);if(!raw)return initialState();const parsed=JSON.parse(raw);return {...initialState(),...parsed};}catch{return initialState();}}
  function persist(){localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}
  function routine(id){return state.routines.find(r=>r.id===id);}
  function doneKey(id,index){return `done:${id}:${index}`;}
  function isDone(id,index){return !!state[doneKey(id,index)];}
  function setDone(id,index,value){state[doneKey(id,index)]=value;persist();}
  function renderMenu(){
    $("routine-menu").innerHTML=state.routines.map(r=>`<button class="routine-card ${r.id===active?"selected":""}" data-routine="${esc(r.id)}"><span class="emoji">${esc(r.emoji)}</span><strong>${esc(r.name)}</strong><small>${r.tasks.length} étapes</small></button>`).join("");
    $("routine-menu").querySelectorAll("[data-routine]").forEach(b=>b.addEventListener("click",()=>{active=b.dataset.routine;renderRoutine();renderMenu();}));
  }
  function renderRoutine(){
    const r=routine(active); if(!r)return;
    $("routine-name").textContent=r.name;$("routine-emoji").textContent=r.emoji;
    const count=r.tasks.filter((_,i)=>isDone(active,i)).length, total=r.tasks.length, percent=total?Math.round(count/total*100):0;
    $("progress-label").textContent=`${count} / ${total} étape${total>1?"s":""} terminée${count>1?"s":""}`;
    $("progress-percent").textContent=`${percent} %`;$("progress-bar").style.width=`${percent}%`;
    $("task-list").innerHTML=r.tasks.map(([emoji,label],i)=>`<div class="task"><button class="tick ${isDone(active,i)?"done":""}" data-index="${i}" aria-label="Valider ${esc(label)}">${isDone(active,i)?"✓":""}</button><span class="task-emoji">${esc(emoji)}</span><span class="task-text ${isDone(active,i)?"done":""}">${esc(label)}</span></div>`).join("");
    $("task-list").querySelectorAll("[data-index]").forEach(b=>b.addEventListener("click",()=>{const i=Number(b.dataset.index);setDone(active,i,!isDone(active,i));renderRoutine();}));
    $("finished-message").hidden=!(total&&count===total);
  }
  $("reset-routine").addEventListener("click",()=>{routine(active).tasks.forEach((_,i)=>delete state[doneKey(active,i)]);persist();renderRoutine();});
  function renderTodos(){
    const periods=["Aujourd’hui","Cette semaine","Plus tard"];
    $("todo-lists").innerHTML=periods.map(period=>{
      const items=state.todos.filter(t=>t.period===period);
      return `<section class="todo-group"><h4>${period} <span class="help">(${items.length})</span></h4>${items.length?items.map(t=>`<div class="todo-item"><button class="tick ${t.done?"done":""}" data-toggle="${t.id}" aria-label="Changer le statut">${t.done?"✓":""}</button><span class="${t.done?"done":""}">${esc(t.text)}</span><button class="icon-button" data-delete="${t.id}" aria-label="Supprimer la tâche">×</button></div>`).join(""):'<p class="help">Rien de prévu ici.</p>'}</section>`;
    }).join("");
    $("todo-lists").querySelectorAll("[data-toggle]").forEach(b=>b.addEventListener("click",()=>{const t=state.todos.find(x=>x.id===b.dataset.toggle);t.done=!t.done;persist();renderTodos();}));
    $("todo-lists").querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>{state.todos=state.todos.filter(t=>t.id!==b.dataset.delete);persist();renderTodos();}));
  }
  $("todo-form").addEventListener("submit",e=>{e.preventDefault();const input=$("todo-input"),text=input.value.trim();if(!text)return;state.todos.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),text,period:$("todo-period").value,done:false});persist();input.value="";renderTodos();});
  function switchView(which){document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.view===which));$("child-view").hidden=which!=="child";$("parent-view").hidden=which!=="parent";if(which==="parent")renderEditor();}
  document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>switchView(b.dataset.view)));
  function fillRoutineSelects(){
    const options=state.routines.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join("");
    $("edit-routine-select").innerHTML=options;$("print-select").innerHTML=options;$("edit-routine-select").value=editing;
  }
  function renderEditor(){
    fillRoutineSelects();const r=routine(editing);if(!r)return;
    $("editor-list").innerHTML=r.tasks.map(([emoji,label],i)=>`<div class="edit-row"><label class="sr-only" for="emoji-${i}">Pictogramme</label><input id="emoji-${i}" data-emoji="${i}" maxlength="4" value="${esc(emoji)}"><label class="sr-only" for="task-${i}">Étape</label><input id="task-${i}" data-task="${i}" maxlength="100" value="${esc(label)}"><button class="secondary" data-remove="${i}" aria-label="Supprimer l’étape">×</button></div>`).join("");
    $("editor-list").querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",()=>{r.tasks.splice(Number(b.dataset.remove),1);renderEditor();}));
  }
  $("edit-routine-select").addEventListener("change",e=>{editing=e.target.value;renderEditor();});
  $("add-task").addEventListener("click",()=>{routine(editing).tasks.push(["⭐","Nouvelle étape à personnaliser"]);renderEditor();});
  $("save-tasks").addEventListener("click",()=>{
    const r=routine(editing);r.tasks=r.tasks.map((task,i)=>[$("editor-list").querySelector(`[data-emoji="${i}"]`)?.value.trim()||"⭐",$("editor-list").querySelector(`[data-task="${i}"]`)?.value.trim()||"Nouvelle étape"]);
    persist();renderMenu();if(active===editing)renderRoutine();renderEditor();
    alert("Routine enregistrée sur cet appareil.");
  });
  $("save-theme").addEventListener("click",()=>{
    state.theme=$("theme-select").value;state.symbol=$("symbol-input").value.trim()||"🌸";persist();applyTheme();
  });
  function applyTheme(){document.documentElement.style.setProperty("--accent",state.theme);document.documentElement.style.setProperty("--accent-soft",state.theme+"25");$("brand-symbol").textContent=state.symbol;$("print-symbol").textContent=state.symbol;$("theme-select").value=state.theme;$("symbol-input").value=state.symbol;}
  $("print-button").addEventListener("click",()=>{
    const r=routine($("print-select").value);$("print-title").textContent=r.name;
    $("print-tasks").innerHTML=r.tasks.map(([emoji,label])=>`<div class="print-task"><span class="pemoji">${esc(emoji)}</span><span>${esc(label)}</span><span class="print-box"></span></div>`).join("");
    window.print();
  });
  // applyTheme();renderMenu();renderRoutine();renderTodos();fillRoutineSelects();
  connectSupabase();

applyTheme();
renderMenu();
renderRoutine();
renderTodos();
fillRoutineSelects();
  
  if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
})();
