
(() => {
  "use strict";

  const STORAGE_KEY = "ma-routine-preferences-v1";
  let supabaseClient = null;
  let householdId = null;
  let currentUser = null;

  let state = {
    routines: [],
    todos: [],
    statuses: {},
    theme: "#927ac8",
    symbol: "🌸"
  };

  let active = "morning";
  let editing = "morning";
  let loading = false;

  const $ = id => document.getElementById(id);

  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

  const defaults = [
    {
      id: "morning",
      name: "Matin avant l’école",
      emoji: "🌞",
      tasks: [
        ["🛏️", "Je me lève et je fais mon lit"],
        ["🚽", "Je vais aux toilettes"],
        ["👕", "Je m’habille"],
        ["🥐", "Je prends mon petit-déjeuner"],
        ["🪥", "Je me brosse les dents"],
        ["🎒", "Je vérifie mon cartable"]
      ]
    },
    {
      id: "return",
      name: "Retour de l’école",
      emoji: "🏡",
      tasks: [
        ["👟", "Je range mes chaussures et mon manteau"],
        ["🎒", "Je pose mon cartable"],
        ["🍎", "Je prends mon goûter"],
        ["📚", "Je regarde s’il y a des devoirs"],
        ["🎨", "Je profite de mon temps libre"]
      ]
    },
    {
      id: "evening",
      name: "Soir avant le coucher",
      emoji: "🌙",
      tasks: [
        ["🧸", "Je range mes affaires"],
        ["👚", "Je prépare mes vêtements pour demain"],
        ["🚿", "Je me lave"],
        ["🪥", "Je me brosse les dents"],
        ["📖", "Je prends un temps calme"],
        ["🛌", "Je me couche"]
      ]
    },
    {
      id: "shower",
      name: "Douche et soins",
      emoji: "🚿",
      tasks: [
        ["🧴", "Pendant la douche : je me lave le corps"],
        ["🫧", "Je lave mes cheveux si c’est le jour prévu"],
        ["🚿", "Je me rince soigneusement"],
        ["🧖‍♀️", "Après la douche : je m’essuie"],
        ["🪮", "Je démêle mes cheveux"],
        ["🧴", "J’applique mes soins habituels"],
        ["👚", "Je m’habille avec des vêtements propres"],
        ["🧺", "Je range mes affaires de toilette"]
      ]
    },
    {
      id: "weekend",
      name: "Week-end",
      emoji: "🌈",
      tasks: [
        ["🛏️", "Je fais mon lit"],
        ["👕", "Je m’habille"],
        ["🍽️", "Je participe à un petit rangement"],
        ["🎲", "Je choisis une activité"],
        ["🎒", "Je vérifie mes affaires pour lundi"]
      ]
    },
    {
      id: "room",
      name: "Rangement de la chambre",
      emoji: "🧺",
      tasks: [
        ["🧸", "Je range les jouets"],
        ["📚", "Je range les livres"],
        ["👗", "Je range les vêtements"],
        ["🗑️", "Je jette les papiers"],
        ["✨", "Je regarde si tout est à sa place"]
      ]
    }
  ];

  function message(text, error = false) {
    let box = $("app-message");

    if (!box) {
      box = document.createElement("div");
      box.id = "app-message";
      box.style.cssText =
        "padding:12px;margin:12px 0;border-radius:12px;text-align:center;font-weight:bold;";
      document.querySelector("main").prepend(box);
    }

    box.textContent = text;
    box.style.background = error ? "#fee2e2" : "#d1fae5";
    box.style.color = error ? "#991b1b" : "#065f46";
    box.hidden = false;
  }

  function clearMessage() {
    if ($("app-message")) $("app-message").hidden = true;
  }

  function loadPreferences() {
    try {
      const p = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (p) {
        state.theme = p.theme || state.theme;
        state.symbol = p.symbol || state.symbol;
      }
    } catch (_) {}
  }

  function savePreferences() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      theme: state.theme,
      symbol: state.symbol
    }));
  }

  function routine(id) {
    return state.routines.find(r => r.id === id);
  }

  function isDone(id) {
    return !!state.statuses[id];
  }

  function periodDb(p) {
    return ({
      "Aujourd’hui": "today",
      "Cette semaine": "week",
      "Plus tard": "later"
    })[p] || "today";
  }

  function periodFr(p) {
    return ({
      today: "Aujourd’hui",
      week: "Cette semaine",
      later: "Plus tard"
    })[p] || "Aujourd’hui";
  }

  
  async function connectSupabase() {
    try {
      const response = await fetch("/api/config.js");
      if (!response.ok) throw new Error("Configuration Supabase introuvable.");

      const config = await response.json();

      if (!config.supabaseUrl || !config.supabaseAnonKey) {
        throw new Error("Clés Supabase manquantes dans Vercel.");
      }

      supabaseClient = window.supabase.createClient(
        config.supabaseUrl,
        config.supabaseAnonKey
      );

      createAuthPanel();

      const { data } = await supabaseClient.auth.getSession();
      if (data.session) {
        currentUser = data.session.user;
        await startApp();
      }

      supabaseClient.auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_OUT") {
          currentUser = null;
          location.reload();
        }
      });

    } catch (error) {
      console.error(error);
      message("Erreur de connexion : " + error.message, true);
    }
  }

  function createAuthPanel() {
    const main = document.querySelector("main");
    if (!main) throw new Error("Élément main introuvable.");

    let panel = $("auth-panel");

    if (!panel) {
      panel = document.createElement("section");
      panel.id = "auth-panel";
      panel.style.cssText =
        "max-width:420px;margin:25px auto;padding:22px;border-radius:20px;background:#fff;box-shadow:0 4px 20px #0001;text-align:center;";

      panel.innerHTML = `
        <h2>🌸 Bienvenue dans Ma routine</h2>
        <p>Connecte-toi pour retrouver tes routines sur tes appareils.</p>
        /* <input id="auth-email" type="email" placeholder="Adresse e-mail"
          autocomplete="email" style="width:100%;padding:12px;margin:8px 0;box-sizing:border-box;"> */

          <input id="auth-email" type="text" placeholder="Identifiant"
  autocomplete="username" style="width:100%;padding:12px;margin:8px 0;box-sizing:border-box;">
  
        <input id="auth-password" type="password" placeholder="Mot de passe"
          autocomplete="current-password" style="width:100%;padding:12px;margin:8px 0;box-sizing:border-box;">
        <button id="auth-login" style="padding:12px 20px;margin:6px;">Se connecter</button>
        <button id="auth-register" style="padding:12px 20px;margin:6px;">Créer un compte</button>
        <p id="auth-message" aria-live="polite"></p>
      `;

      main.prepend(panel);
    }

    $("auth-login").onclick = () => authenticate(false);
    $("auth-register").onclick = () => authenticate(true);
  }

  /* async function authenticate(register) {
    const email = $("auth-email").value.trim();
    const password = $("auth-password").value;
    const output = $("auth-message");

    if (!email || !password) {
      output.textContent = "Renseigne ton e-mail et ton mot de passe.";
      return;
    } 

    output.textContent = "Connexion en cours…";

    try {
      const result = register
        ? await supabaseClient.auth.signUp({ email, password })
        : await supabaseClient.auth.signInWithPassword({ email, password });

      if (result.error) throw result.error;

      if (register && !result.data.session) {
        output.textContent =
          "Compte créé ! Vérifie tes e-mails pour confirmer ton inscription.";
        return;
      }

      currentUser = result.data.user;
      output.textContent = "Connexion réussie !";
      await startApp();

    } catch (error) {
      output.textContent = error.message;
    }
  }
*/

  
  async function authenticate(register) {
    const username = $("auth-email").value.trim().toLowerCase();
    const password = $("auth-password").value;
    const output = $("auth-message");

    if (!username || !password) {
      output.textContent = "Renseigne ton identifiant et ton mot de passe.";
      return;
    }

    output.textContent = "Connexion en cours…";

    // Identifiant technique compatible avec Supabase
    const email = username + "@ma-routine.local";

    try {
      const result = register
        ? await supabaseClient.auth.signUp({ email, password })
        : await supabaseClient.auth.signInWithPassword({ email, password });

      if (result.error) throw result.error;

      if (register && !result.data.session) {
        output.textContent = "Compte créé, mais une confirmation est nécessaire.";
        return;
      }

      currentUser = result.data.user;
      output.textContent = "Connexion réussie !";
      await startApp();

    } catch (error) {
      output.textContent = "Identifiant ou mot de passe incorrect.";
      console.error(error);
    }
  }

  async function startApp() {
    $("auth-panel").hidden = true;

    try {
      await loadHousehold();
      await loadData();

      $("child-view").hidden = false;
      $("parent-view").hidden = false;

      applyTheme();
      renderMenu();
      renderRoutine();
      renderTodos();
      fillRoutineSelects();

      const signout = document.createElement("button");
      signout.textContent = "Déconnexion";
      signout.onclick = async () => {
        await supabaseClient.auth.signOut();
      };

      if (!$("signout-button")) {
        signout.id = "signout-button";
        document.querySelector("main").append(signout);
      }

      clearMessage();

    } catch (error) {
      console.error(error);
      message("Impossible de charger les données : " + error.message, true);
    }
  }

  async function loadHousehold() {
    const { data, error } = await supabaseClient
      .from("households")
      .select("id")
      .eq("owner_id", currentUser.id)
      .limit(1);

    if (error) throw error;

    if (data && data.length) {
      householdId = data[0].id;
      return;
    }

    const { data: created, error: createError } = await supabaseClient
      .from("households")
      .insert({
        name: "Ma famille",
        owner_id: currentUser.id
      })
      .select("id")
      .single();

    if (createError) throw createError;

    householdId = created.id;
  }

  
  async function loadData() {
    const { data: routines, error: routineError } = await supabaseClient
      .from("routines")
      .select("id, slug, name, emoji, position")
      .eq("household_id", householdId)
      .order("position");

    if (routineError) throw routineError;

    if (!routines.length) {
      await seedDefaults();
      return loadData();
    }

    const { data: steps, error: stepError } = await supabaseClient
      .from("routine_steps")
      .select("id, routine_id, label, emoji, position")
      .order("position");

    if (stepError) throw stepError;

    const { data: statuses, error: statusError } = await supabaseClient
      .from("routine_step_status")
      .select("routine_step_id, is_done")
      .eq("household_id", householdId);

    if (statusError) throw statusError;

    const { data: todos, error: todoError } = await supabaseClient
      .from("todo_items")
      .select("id, title, period, is_done, position")
      .eq("household_id", householdId)
      .order("position");

    if (todoError) throw todoError;

    state.routines = routines.map(r => ({
      ...r,
      id: r.slug,
      dbId: r.id,
      tasks: steps
        .filter(s => s.routine_id === r.id)
        .map(s => ({
          id: s.id,
          label: s.label,
          emoji: s.emoji
        }))
    }));

    state.statuses = {};
    statuses.forEach(s => {
      state.statuses[s.routine_step_id] = s.is_done;
    });

    state.todos = todos || [];
  }

  async function seedDefaults() {
    for (let i = 0; i < defaults.length; i++) {
      const r = defaults[i];

      const { data: created, error } = await supabaseClient
        .from("routines")
        .insert({
          household_id: householdId,
          slug: r.id,
          name: r.name,
          emoji: r.emoji,
          position: i,
          active: true
        })
        .select("id")
        .single();

      if (error) throw error;

      const rows = r.tasks.map((task, index) => ({
        routine_id: created.id,
        emoji: task[0],
        label: task[1],
        position: index
      }));

      const { error: stepError } = await supabaseClient
        .from("routine_steps")
        .insert(rows);

      if (stepError) throw stepError;
    }
  }

  async function saveStatus(stepId, done) {
    const { error } = await supabaseClient
      .from("routine_step_status")
      .upsert({
        routine_step_id: stepId,
        household_id: householdId,
        is_done: done,
        updated_at: new Date().toISOString()
      }, {
        onConflict: "routine_step_id"
      });

    if (error) throw error;
  }

  async function saveTodo(item) {
    const payload = {
      household_id: householdId,
      title: item.title,
      period: item.period,
      is_done: item.is_done,
      position: item.position
    };

    if (item.id) {
      const { error } = await supabaseClient
        .from("todo_items")
        .update(payload)
        .eq("id", item.id);

      if (error) throw error;
    } else {
      const { data, error } = await supabaseClient
        .from("todo_items")
        .insert(payload)
        .select()
        .single();

      if (error) throw error;
      item.id = data.id;
    }
  }

  async function deleteTodo(id) {
    const { error } = await supabaseClient
      .from("todo_items")
      .delete()
      .eq("id", id);

    if (error) throw error;
  }

  async function saveRoutineSteps(r) {
    const dbRoutine = routine(r.id);
    if (!dbRoutine) return;

    const { error: deleteError } = await supabaseClient
      .from("routine_steps")
      .delete()
      .eq("routine_id", dbRoutine.dbId);

    if (deleteError) throw deleteError;

    const rows = r.tasks.map((task, index) => ({
      routine_id: dbRoutine.dbId,
      label: task.label,
      emoji: task.emoji,
      position: index
    }));

    if (rows.length) {
      const { error } = await supabaseClient
        .from("routine_steps")
        .insert(rows);

      if (error) throw error;
    }

    await loadData();
  }

  
  function applyTheme() {
    document.documentElement.style.setProperty("--primary", state.theme);
    if ($("brand-symbol")) $("brand-symbol").textContent = state.symbol;
    savePreferences();
  }

  function renderMenu() {
    const menu = $("routine-menu");
    if (!menu) return;

    menu.innerHTML = "";

    state.routines.forEach(r => {
      const button = document.createElement("button");
      button.textContent = `${r.emoji} ${r.name}`;
      button.classList.toggle("active", active === r.id);
      button.onclick = () => {
        active = r.id;
        renderMenu();
        renderRoutine();
      };
      menu.append(button);
    });
  }

  function renderRoutine() {
    const r = routine(active);
    if (!r) return;

    if ($("routine-name")) $("routine-name").textContent = r.name;
    if ($("routine-emoji")) $("routine-emoji").textContent = r.emoji;

    const list = $("task-list");
    list.innerHTML = "";

    let completed = 0;

    r.tasks.forEach(task => {
      const done = isDone(task.id);
      if (done) completed++;

      const item = document.createElement("label");
      item.className = "task-item";
      item.innerHTML = `
        <input type="checkbox" ${done ? "checked" : ""}>
        <span>${esc(task.emoji)}</span>
        <span>${esc(task.label)}</span>
      `;

      item.querySelector("input").onchange = async event => {
        const checked = event.target.checked;
        state.statuses[task.id] = checked;

        try {
          await saveStatus(task.id, checked);
          renderRoutine();
        } catch (error) {
          event.target.checked = !checked;
          state.statuses[task.id] = !checked;
          message(error.message, true);
        }
      };

      list.append(item);
    });

    const percent = r.tasks.length
      ? Math.round(completed / r.tasks.length * 100)
      : 0;

    if ($("progress-label")) {
      $("progress-label").textContent = `${completed}/${r.tasks.length} étapes`;
    }
    if ($("progress-percent")) $("progress-percent").textContent = `${percent}%`;
    if ($("progress-bar")) $("progress-bar").style.width = `${percent}%`;
    if ($("finished-message")) $("finished-message").hidden = percent !== 100;
  }

  function renderTodos() {
    const container = $("todo-lists");
    if (!container) return;

    container.innerHTML = "";

    ["today", "week", "later"].forEach(period => {
      const section = document.createElement("section");
      const heading = document.createElement("h3");
      heading.textContent = periodFr(period);
      section.append(heading);

      state.todos
        .filter(t => t.period === period)
        .forEach(todo => {
          const label = document.createElement("label");
          label.style.display = "block";
          label.innerHTML = `
            <input type="checkbox" ${todo.is_done ? "checked" : ""}>
            <span>${esc(todo.title)}</span>
            <button type="button" aria-label="Supprimer">✕</button>
          `;

          label.querySelector("input").onchange = async event => {
            todo.is_done = event.target.checked;
            try {
              await saveTodo(todo);
            } catch (error) {
              message(error.message, true);
            }
          };

          label.querySelector("button").onclick = async event => {
            event.preventDefault();
            try {
              await deleteTodo(todo.id);
              state.todos = state.todos.filter(t => t.id !== todo.id);
              renderTodos();
            } catch (error) {
              message(error.message, true);
            }
          };

          section.append(label);
        });

      container.append(section);
    });
  }

  function fillRoutineSelects() {
    ["edit-routine-select", "print-select"].forEach(id => {
      const select = $(id);
      if (!select) return;

      select.innerHTML = "";

      state.routines.forEach(r => {
        const option = document.createElement("option");
        option.value = r.id;
        option.textContent = `${r.emoji} ${r.name}`;
        select.append(option);
      });
    });

    if ($("edit-routine-select")) {
      $("edit-routine-select").value = editing;
      $("edit-routine-select").onchange = event => {
        editing = event.target.value;
        renderEditor();
      };
    }
  }

  function renderEditor() {
    const r = routine(editing);
    const list = $("editor-list");
    if (!r || !list) return;

    list.innerHTML = "";

    r.tasks.forEach((task, index) => {
      const row = document.createElement("div");
      row.style.cssText = "display:flex;gap:8px;margin:8px 0;align-items:center;";
      row.innerHTML = `
        <input class="task-emoji" value="${esc(task.emoji)}" maxlength="8" style="width:55px;">
        <input class="task-label" value="${esc(task.label)}" style="flex:1;min-width:0;">
        <button type="button" class="remove-task">✕</button>
      `;

      row.querySelector(".task-emoji").oninput = e => {
        task.emoji = e.target.value;
      };
      row.querySelector(".task-label").oninput = e => {
        task.label = e.target.value;
      };
      row.querySelector(".remove-task").onclick = () => {
        r.tasks.splice(index, 1);
        renderEditor();
      };

      list.append(row);
    });
  }

  function bindEvents() {
    if ($("routine-menu")) renderMenu();

    if ($("reset-routine")) {
      $("reset-routine").onclick = async () => {
        const r = routine(active);
        if (!r || !confirm("Réinitialiser cette routine ?")) return;

        try {
          for (const task of r.tasks) {
            if (task.id) await saveStatus(task.id, false);
            state.statuses[task.id] = false;
          }
          renderRoutine();
        } catch (error) {
          message(error.message, true);
        }
      };
    }

    if ($("todo-form")) {
      $("todo-form").onsubmit = async event => {
        event.preventDefault();

        const input = $("todo-input");
        const title = input.value.trim();
        if (!title) return;

        const item = {
          title,
          period: periodDb($("todo-period").value),
          is_done: false,
          position: state.todos.length
        };

        try {
          await saveTodo(item);
          state.todos.push(item);
          input.value = "";
          renderTodos();
        } catch (error) {
          message(error.message, true);
        }
      };
    }

    if ($("add-task")) {
      $("add-task").onclick = () => {
        const r = routine(editing);
        if (!r) return;
        r.tasks.push({ emoji: "⭐", label: "Nouvelle étape" });
        renderEditor();
      };
    }

    if ($("save-tasks")) {
      $("save-tasks").onclick = async () => {
        try {
          const r = routine(editing);
          await saveRoutineSteps(r);
          renderEditor();
          renderRoutine();
          message("Routine enregistrée !");
        } catch (error) {
          message(error.message, true);
        }
      };
    }

    if ($("save-theme")) {
      $("save-theme").onclick = () => {
        if ($("theme-select")) state.theme = $("theme-select").value;
        if ($("symbol-input")) state.symbol = $("symbol-input").value || "🌸";
        applyTheme();
        message("Personnalisation enregistrée !");
      };
    }

    if ($("print-button")) {
      $("print-button").onclick = () => {
        const r = routine($("print-select").value);
        if (!r) return;

        $("print-title").textContent = r.name;
        $("print-symbol").textContent = r.emoji;
        $("print-tasks").innerHTML = r.tasks.map(t =>
          `<li>${esc(t.emoji)} ${esc(t.label)}</li>`
        ).join("");

        window.print();
      };
    }

    document.querySelectorAll('[data-view]').forEach(button => {
      button.onclick = () => {
        const view = button.dataset.view;
        $("child-view").hidden = view !== "child";
        $("parent-view").hidden = view !== "parent";
        document.querySelectorAll('[data-view]').forEach(b =>
          b.classList.toggle("active", b === button)
        );
        if (view === "parent") renderEditor();
      };
    });
  }

  function init() {
    loadPreferences();
    bindEvents();
    connectSupabase();
  }

  init();
})();
