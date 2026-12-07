(function () {
  "use strict";
  window.__appLoaded = true;

  var BUILD = "v4";                    // keep in step with VERSION in sw.js
  var APP_ID = "swat-training-tracker";
  var KEYS = {
    day: "swatTT.day.v1",
    roster: "swatTT.roster.v1",
    history: "swatTT.history.v1",
    legacy: "swatTraining.v1"          // training data from the Callout Tracker (Build v10 and earlier)
  };
  var STALE_MS = 16 * 60 * 60 * 1000;  // offer to end a training day that started more than 16 hours ago
  var ARM_MS = 4000;
  var UNDO_MS = 15000;
  var HISTORY_MAX = 100;
  var PREVIEW = !!window.CALLOUT_PREVIEW;
  var ITEMS = window.TRAINING_ITEMS || [];
  var TEAMS = ["command", "blue", "red"];
  var TEAM_LABEL = { command: "Command", blue: "Blue Team", red: "Red Team" };

  var storageOk = testStorage();
  var roster = loadRoster();
  var day = loadDay();
  var history = loadHistory();
  var query = "";

  /* ================= storage ================= */

  function testStorage() {
    try { localStorage.setItem("swatTT.test", "1"); localStorage.removeItem("swatTT.test"); return true; }
    catch (e) { return false; }
  }
  function readJSON(key) {
    try { var s = JSON.parse(localStorage.getItem(key)); return s && typeof s === "object" ? s : null; }
    catch (e) { return null; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); storageOk = true; }
    catch (e) { storageOk = false; }
  }
  function num(v) { return typeof v === "number" ? v : null; }
  function str(v) { return typeof v === "string" ? v.trim() : ""; }

  function defaultMembers() {
    var R = window.ROSTER || {};
    var out = [];
    TEAMS.forEach(function (t) {
      (R[t] || []).forEach(function (m) { out.push({ id: m.id, name: m.name, unit: m.unit || "", role: m.role || "", team: t }); });
    });
    return out;
  }

  function cleanMembers(list) {
    var seen = {};
    return (Array.isArray(list) ? list : []).filter(function (m) {
      if (!m || !str(m.id) || !str(m.name) || seen[m.id] || TEAMS.indexOf(m.team) < 0) return false;
      seen[m.id] = 1;
      return true;
    }).map(function (m) { return { id: str(m.id), name: str(m.name), unit: str(m.unit), role: str(m.role), team: m.team }; });
  }

  function loadRoster() {
    var s = readJSON(KEYS.roster);
    if (s && Array.isArray(s.members)) {
      var members = cleanMembers(s.members), fixed = false;
      // 2026-12-06: Fritzel (D-7) and Sohm (D-4) are Operators. Fill in the role on device copies that still have it blank.
      members.forEach(function (m) { if ((m.id === "r11" || m.id === "r12") && !m.role) { m.role = "Operator"; fixed = true; } });
      if (fixed) writeJSON(KEYS.roster, { members: members, updated: num(s.updated) });
      return { members: members, edited: true, updated: num(s.updated) };
    }
    return { members: defaultMembers(), edited: false, updated: null };
  }

  function cleanChecks(obj) {
    var checks = {};
    if (obj && typeof obj === "object") {
      Object.keys(obj).forEach(function (mid) {
        var c = obj[mid];
        if (!c || typeof c !== "object") return;
        var clean = {};
        ITEMS.forEach(function (it) { if (c[it.id] === true) clean[it.id] = true; });
        if (Object.keys(clean).length) checks[mid] = clean;
      });
    }
    return checks;
  }

  function loadDay() {
    var s = readJSON(KEYS.day);
    if (!s) {
      // First run: carry over checks made in the Callout Tracker's old Training tab, if any.
      var legacy = readJSON(KEYS.legacy);
      var checks = cleanChecks(legacy && legacy.checks);
      return { mode: "training", checks: checks, started: Object.keys(checks).length ? (num(legacy.updated) || Date.now()) : null, updated: legacy ? num(legacy.updated) : null, staleAck: null };
    }
    return {
      mode: ["training", "history", "roster"].indexOf(s.mode) >= 0 ? s.mode : "training",
      checks: cleanChecks(s.checks), started: num(s.started), updated: num(s.updated), staleAck: num(s.staleAck)
    };
  }

  function cleanHistory(list) {
    return (Array.isArray(list) ? list : []).filter(function (h) {
      return h && typeof h.id === "string" && typeof h.ended === "number";
    }).map(function (h) {
      return { id: h.id, started: num(h.started), ended: h.ended, members: cleanMembers(h.members), checks: cleanChecks(h.checks) };
    }).slice(0, HISTORY_MAX);
  }

  function loadHistory() {
    var s = readJSON(KEYS.history);
    return { items: cleanHistory(s && s.items) };
  }

  function saveRoster() { roster.edited = true; roster.updated = Date.now(); writeJSON(KEYS.roster, { members: roster.members, updated: roster.updated }); }
  function saveDay() { writeJSON(KEYS.day, day); }
  function saveHistory() { writeJSON(KEYS.history, history); }

  window.addEventListener("storage", function (e) {
    if (e.key === KEYS.day) day = loadDay();
    else if (e.key === KEYS.roster) roster = loadRoster();
    else if (e.key === KEYS.history) history = loadHistory();
    else return;
    render();
  });

  /* ================= helpers ================= */

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function button(cls, text, onClick) {
    var b = el("button", cls, text);
    b.type = "button";
    if (onClick) b.addEventListener("click", onClick);
    return b;
  }

  function teamOf(members, t) { return members.filter(function (m) { return m.team === t; }); }
  function commandLabel(list) { return list.length === 1 && /sergeant/i.test(list[0].role) ? "Team Sergeant" : "Command"; }

  function sections(members) {
    var cmd = teamOf(members, "command");
    var out = [];
    if (cmd.length) out.push({ label: commandLabel(cmd), cls: "command", members: cmd });
    return out.concat([
      { label: "Blue Team", cls: "blue", members: teamOf(members, "blue") },
      { label: "Red Team", cls: "red", members: teamOf(members, "red") }
    ]);
  }
  function flat(secs) { var out = []; secs.forEach(function (s) { out = out.concat(s.members); }); return out; }
  function byId(id) { for (var i = 0; i < roster.members.length; i++) if (roster.members[i].id === id) return roster.members[i]; return null; }
  function matches(m, q) { return !q || (m.name + " " + m.unit + " " + m.role).toLowerCase().indexOf(q) >= 0; }

  function fmtTime(t) {
    var d = new Date(t);
    return d.toLocaleDateString([], { weekday: "short", month: "numeric", day: "numeric" }) + " " +
      d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  function fmtDate(t) { return new Date(t).toLocaleDateString([], { weekday: "short", month: "numeric", day: "numeric", year: "numeric" }); }

  // Export order: Team Sergeant, then Team Leaders, then Assistant Team Leaders,
  // then everyone else in roster order. Shows who the TLs are over the ATLs.
  function leadRank(m) {
    var r = (m.role || "").toLowerCase();
    return r === "team sergeant" ? 0 : r === "team leader" ? 1 : r === "assistant team leader" ? 2 : 3;
  }
  function leadOrder(list) {
    return list.map(function (m, i) { return { m: m, i: i }; })
      .sort(function (a, b) { return (leadRank(a.m) - leadRank(b.m)) || (a.i - b.i); })
      .map(function (x) { return x.m; });
  }

  // e.g. "Sgt. Matt Barth (D-14, Team Leader)"
  function label(m) {
    var extra = [m.unit, m.role].filter(Boolean).join(", ");
    return m.name + (extra ? " (" + extra + ")" : "");
  }

  function checked(checks, m, it) { return !!(checks[m.id] && checks[m.id][it.id]); }
  function anyDaily() {
    return Object.keys(day.checks).some(function (k) { return ITEMS.some(function (it) { return it.daily && day.checks[k][it.id]; }); });
  }

  function groupHead(text, countText) {
    var head = el("h3", "group-head", text);
    head.appendChild(el("span", "group-count", countText));
    return head;
  }
  function memberInfo(m) {
    var info = el("div", "info");
    info.appendChild(el("div", "name", m.name));
    info.appendChild(el("div", "sub", [m.unit, m.role].filter(Boolean).join(" · ")));
    return info;
  }

  /* ================= render ================= */

  function render() {
    ["training", "history", "roster"].forEach(function (k) {
      $("mode-" + k).setAttribute("aria-selected", String(day.mode === k));
      $("view-" + k).hidden = day.mode !== k;
    });
    $("storage-warn").hidden = storageOk;
    if (day.mode === "training") renderTraining();
    else if (day.mode === "history") renderHistory();
    else renderRoster();
  }

  function renderTraining() {
    var secs = sections(roster.members);
    var all = flat(secs);
    $("t-size").textContent = all.length + " members";

    var stats = $("t-stats");
    stats.textContent = "";
    ITEMS.forEach(function (it) {
      var n = all.filter(function (m) { return checked(day.checks, m, it); }).length;
      var s = el("div", "stat");
      s.appendChild(el("span", "label", it.label));
      s.appendChild(el("span", "num", n + " / " + all.length));
      stats.appendChild(s);
    });
    $("t-started").textContent = day.started && anyDaily() ? "Training day started " + fmtTime(day.started) + " (first check)" : "";

    var list = $("list");
    list.textContent = "";
    var shown = 0;
    secs.forEach(function (sec) {
      var vis = sec.members.filter(function (m) { return matches(m, query); });
      if (!vis.length && (query || !sec.members.length)) return;
      var wrap = el("section", "group " + sec.cls);
      var first = ITEMS[0];
      var cnt = first ? sec.members.filter(function (m) { return checked(day.checks, m, first); }).length : 0;
      wrap.appendChild(groupHead(sec.label.toUpperCase(), first ? cnt + " / " + sec.members.length + " " + first.label.toLowerCase().split(" ")[0] : ""));
      vis.forEach(function (m) {
        shown++;
        var any = ITEMS.some(function (it) { return checked(day.checks, m, it); });
        var card = el("div", "member" + (any ? " is-checked" : ""));
        card.appendChild(memberInfo(m));
        var btns = el("div", "checks");
        ITEMS.forEach(function (it) {
          var on = checked(day.checks, m, it);
          var b = button("check", (on ? "☑ " : "☐ ") + it.label, function () { toggle(m.id, it.id); });
          b.setAttribute("aria-pressed", String(on));
          b.setAttribute("aria-label", it.label + ": " + m.name);
          btns.appendChild(b);
        });
        card.appendChild(btns);
        wrap.appendChild(card);
      });
      list.appendChild(wrap);
    });
    if (query && !shown) list.appendChild(el("p", "muted empty", "No members match “" + query + "”."));

    var daily = ITEMS.filter(function (it) { return it.daily; }).map(function (it) { return it.label; });
    var kept = ITEMS.filter(function (it) { return !it.daily; }).map(function (it) { return it.label; });
    $("end-help").textContent = "End training day saves today's checks to History, then clears: " + (daily.join(", ") || "nothing") + "." +
      (kept.length ? " It keeps: " + kept.join(", ") + " (un-check those one at a time)." : "");
    $("saved-note").textContent = day.updated ? "Last change saved on this device: " + fmtTime(day.updated) : "";

    var stale = anyDaily() && day.started && (Date.now() - day.started > STALE_MS) && day.staleAck !== day.started;
    $("stale").hidden = !stale;
    if (stale) $("stale-text").textContent = "This training day started " + fmtTime(day.started) + ". Is today a new training day?";
  }

  function renderHistory() {
    var box = $("history");
    box.textContent = "";
    if (!history.items.length) { box.appendChild(el("p", "muted empty", "No saved training days yet. Use End training day to save one.")); return; }
    history.items.forEach(function (h) {
      var hm = flat(sections(h.members.length ? h.members : roster.members));
      var d = el("details", "panel hist");
      var sum = el("summary", null);
      sum.appendChild(el("span", "hist-date", fmtDate(h.started || h.ended)));
      var first = ITEMS[0];
      if (first) sum.appendChild(el("span", "hist-count", hm.filter(function (m) { return checked(h.checks, m, first); }).length + "/" + hm.length + " " + first.label.toLowerCase().split(" ")[0]));
      d.appendChild(sum);
      ITEMS.forEach(function (it) {
        var yes = hm.filter(function (m) { return checked(h.checks, m, it); });
        d.appendChild(el("h4", "hist-item", it.label + " " + yes.length + "/" + hm.length));
        var ul = el("ul", "plain");
        if (!yes.length) ul.appendChild(el("li", "muted", "None"));
        yes.forEach(function (m) { ul.appendChild(el("li", null, label(m))); });
        d.appendChild(ul);
      });
      var row = el("div", "form-btns");
      row.appendChild(button("secondary", "Share record", function () { shareOrShow(buildRecord(h), "history-text", "history-note"); }));
      var del = button("reset", "Delete", null);
      armedButton(del, "Delete", "Tap again to delete", function () { deleteHistory(h.id); });
      row.appendChild(del);
      d.appendChild(row);
      box.appendChild(d);
    });
  }

  var editingId = null;

  function renderRoster() {
    var all = roster.members;
    $("r-size").textContent = all.length + " members";
    $("r-source").textContent = roster.edited
      ? "Edited on this device" + (roster.updated ? " (last change " + fmtTime(roster.updated) + ")" : "") + ". Changes to roster.js on GitHub do not replace it unless you load the app file below. This roster is separate from the Callout Tracker's."
      : "Using the roster from the app file (roster.js). Editing here saves your own copy on this device. This roster is separate from the Callout Tracker's.";
    var roles = {};
    all.forEach(function (m) { if (m.role) roles[m.role] = 1; });
    var dl = $("role-list");
    dl.textContent = "";
    Object.keys(roles).sort().forEach(function (r) { var o = el("option"); o.value = r; dl.appendChild(o); });

    var list = $("r-list");
    list.textContent = "";
    TEAMS.forEach(function (t) {
      var ms = teamOf(all, t);
      var wrap = el("section", "group " + t);
      wrap.appendChild(groupHead((t === "command" ? commandLabel(ms) : TEAM_LABEL[t]).toUpperCase(), ms.length + (ms.length === 1 ? " member" : " members")));
      if (!ms.length) wrap.appendChild(el("p", "muted small", "None"));
      ms.forEach(function (m) {
        var card = el("div", "member row-edit");
        card.appendChild(memberInfo(m));
        card.appendChild(button("secondary small-btn", "Edit", function () { openForm(m.id); }));
        wrap.appendChild(card);
      });
      list.appendChild(wrap);
    });
  }

  /* ================= training actions ================= */

  function toggle(mid, iid) {
    var c = day.checks[mid] || {};
    if (c[iid]) delete c[iid]; else c[iid] = true;
    if (Object.keys(c).length) day.checks[mid] = c; else delete day.checks[mid];
    var now = Date.now();
    if (!anyDaily()) day.started = null;
    else if (!day.started) day.started = now;
    day.updated = now;
    saveDay();
    render();
  }

  function endDay() {
    var backupDay = JSON.parse(JSON.stringify(day));
    var saved = null;
    if (Object.keys(day.checks).length) {
      saved = {
        id: "d" + Date.now(),
        started: day.started || Date.now(),
        ended: Date.now(),
        members: JSON.parse(JSON.stringify(roster.members)),
        checks: JSON.parse(JSON.stringify(day.checks))
      };
      history.items.unshift(saved);
      history.items = history.items.slice(0, HISTORY_MAX);
      saveHistory();
    }
    Object.keys(day.checks).forEach(function (mid) {
      var c = day.checks[mid];
      ITEMS.forEach(function (it) { if (it.daily) delete c[it.id]; });
      if (!Object.keys(c).length) delete day.checks[mid];
    });
    day.started = null;
    day.staleAck = null;
    day.updated = Date.now();
    saveDay();
    render();
    hideShareText("share-text");
    offerUndo("end-note", saved ? "Training day saved to History." : "Nothing to save.", function () {
      day = backupDay;
      if (saved) { history.items = history.items.filter(function (h) { return h.id !== saved.id; }); saveHistory(); }
      saveDay();
      render();
    });
    window.scrollTo(0, 0);
  }

  function deleteHistory(id) {
    var idx = -1;
    history.items.forEach(function (h, i) { if (h.id === id) idx = i; });
    if (idx < 0) return;
    var removed = history.items.splice(idx, 1)[0];
    saveHistory();
    render();
    offerUndo("history-note", "Saved training day deleted.", function () { history.items.splice(idx, 0, removed); saveHistory(); render(); });
  }

  /* ================= roster actions ================= */

  function openForm(id) {
    editingId = id;
    var m = id ? byId(id) : null;
    $("r-form-title").textContent = m ? "Edit member" : "Add member";
    $("f-name").value = m ? m.name : "";
    $("f-unit").value = m ? m.unit : "";
    $("f-role").value = m ? m.role : "";
    $("f-team").value = m ? m.team : "blue";
    $("f-error").textContent = "";
    $("f-delete").hidden = !m;
    $("r-form").hidden = false;
    $("r-form").scrollIntoView({ block: "start" });
    window.scrollBy(0, -90);
  }
  function closeForm() { editingId = null; $("r-form").hidden = true; }

  function submitForm(ev) {
    ev.preventDefault();
    var name = str($("f-name").value), unit = str($("f-unit").value), role = str($("f-role").value), team = $("f-team").value;
    if (!name) { $("f-error").textContent = "Enter a name."; return; }
    var dup = roster.members.filter(function (m) { return m.id !== editingId && unit && m.unit.toLowerCase() === unit.toLowerCase(); })[0];
    if (dup) { $("f-error").textContent = "Unit " + unit + " is already assigned to " + dup.name + "."; return; }
    if (TEAMS.indexOf(team) < 0) team = "blue";
    if (editingId) { var m = byId(editingId); m.name = name; m.unit = unit; m.role = role; m.team = team; }
    else roster.members.push({ id: "m" + Date.now().toString(36), name: name, unit: unit, role: role, team: team });
    saveRoster();
    closeForm();
    note("r-note", "Roster saved.");
    render();
  }

  function removeMember() {
    if (!editingId) return;
    var id = editingId, idx = -1;
    roster.members.forEach(function (m, i) { if (m.id === id) idx = i; });
    if (idx < 0) return;
    var removed = roster.members.splice(idx, 1)[0];
    var c = day.checks[id];
    delete day.checks[id];
    saveRoster(); saveDay();
    closeForm();
    render();
    offerUndo("r-note", removed.name + " removed.", function () {
      roster.members.splice(idx, 0, removed);
      if (c) day.checks[id] = c;
      saveRoster(); saveDay();
      render();
    });
  }

  function loadDefaultRoster() {
    var backup = { roster: JSON.parse(JSON.stringify(roster)), day: JSON.parse(JSON.stringify(day)) };
    var defs = defaultMembers(), ids = {};
    defs.forEach(function (m) { ids[m.id] = 1; });
    Object.keys(day.checks).forEach(function (k) { if (!ids[k]) delete day.checks[k]; });
    try { localStorage.removeItem(KEYS.roster); } catch (e) { /* ignore */ }
    roster = { members: defs, edited: false, updated: null };
    saveDay();
    closeForm();
    render();
    offerUndo("r-note", "Roster loaded from the app file.", function () {
      roster = backup.roster; day = backup.day;
      if (roster.edited) writeJSON(KEYS.roster, { members: roster.members, updated: roster.updated });
      saveDay();
      render();
    });
  }

  /* ================= backup and restore ================= */

  var pendingImport = null;

  function backupData() {
    return { app: APP_ID, format: 1, build: BUILD, exported: Date.now(), roster: roster.edited ? roster.members : null, day: day, history: history.items };
  }

  function exportBackup() {
    var json = JSON.stringify(backupData(), null, 1);
    var d = new Date();
    var name = "swat-training-backup-" + d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2) + ".json";
    var file = null;
    try { file = new File([json], name, { type: "application/json" }); } catch (e) { file = null; }
    if (!PREVIEW && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: name }).then(function () { note("b-note", "Backup shared. Pick Save to Files to keep it."); },
        function (err) { if (!err || err.name !== "AbortError") download(json, name); });
    } else {
      download(json, name);
    }
  }

  function download(json, name) {
    try {
      var url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      var a = el("a");
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
      note("b-note", "Backup file created: " + name);
    } catch (e) { note("b-note", "Could not create the backup file on this device."); }
  }

  function parseBackup(text) {
    var d;
    try { d = JSON.parse(text); } catch (e) { return null; }
    return d && d.app === APP_ID && d.format === 1 ? d : null;
  }

  function onImportFile(ev) {
    var f = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      var d = parseBackup(String(reader.result));
      if (!d) { pendingImport = null; $("b-confirm").hidden = true; note("b-note", "That file is not a backup from the Training Tracker."); return; }
      pendingImport = d;
      var h = Array.isArray(d.history) ? d.history.length : 0;
      $("b-note").textContent = "Backup from " + (d.exported ? fmtTime(d.exported) : "unknown date") + " (Build " + (d.build || "?") + ", " + h + " saved training days). Restoring replaces ALL training data on this device.";
      $("b-confirm").hidden = false;
    };
    reader.onerror = function () { note("b-note", "Could not read that file."); };
    reader.readAsText(f);
  }

  function applyImport() {
    if (!pendingImport) return;
    var before = backupData();
    restoreFrom(pendingImport);
    pendingImport = null;
    $("b-confirm").hidden = true;
    offerUndo("b-note", "Backup restored.", function () { restoreFrom(before); });
  }

  function restoreFrom(d) {
    if (Array.isArray(d.roster)) {
      roster = { members: cleanMembers(d.roster), edited: true, updated: Date.now() };
      writeJSON(KEYS.roster, { members: roster.members, updated: roster.updated });
    } else {
      try { localStorage.removeItem(KEYS.roster); } catch (e) { /* ignore */ }
      roster = { members: defaultMembers(), edited: false, updated: null };
    }
    var s = d.day || {};
    day = { mode: "roster", checks: cleanChecks(s.checks), started: num(s.started), updated: num(s.updated), staleAck: num(s.staleAck) };
    history = { items: cleanHistory(d.history) };
    saveDay(); saveHistory();
    render();
  }

  /* ================= shared UI pieces ================= */

  function armedButton(btn, idleText, armedText, action) {
    var timer = null;
    function disarm() { btn.classList.remove("armed"); btn.textContent = idleText; clearTimeout(timer); }
    btn.addEventListener("click", function () {
      if (!btn.classList.contains("armed")) {
        btn.classList.add("armed");
        btn.textContent = armedText;
        clearTimeout(timer);
        timer = setTimeout(disarm, ARM_MS);
        return;
      }
      disarm();
      action();
    });
  }

  function offerUndo(noteId, msg, restore) {
    var n = $(noteId), used = false;
    n.textContent = msg;
    var u = button(null, "Undo", function () {
      if (used) return;
      used = true;
      restore();
      n.textContent = "Restored.";
      setTimeout(function () { if (n.textContent === "Restored.") n.textContent = ""; }, 3000);
    });
    n.appendChild(u);
    clearTimeout(n._t);
    n._t = setTimeout(function () { used = true; if (n.contains(u)) n.textContent = ""; }, UNDO_MS);
  }

  function note(id, msg) {
    var n = $(id);
    clearTimeout(n._t);
    n.textContent = msg;
    n._t = setTimeout(function () { if (n.textContent === msg) n.textContent = ""; }, 6000);
  }

  /* ================= share texts ================= */

  function itemLines(all, checks, lines) {
    ITEMS.forEach(function (it) {
      var yes = leadOrder(all.filter(function (m) { return checked(checks, m, it); }));
      var no = leadOrder(all.filter(function (m) { return !checked(checks, m, it); }));
      lines.push("");
      lines.push(it.label.toUpperCase() + " " + yes.length + "/" + all.length);
      if (!yes.length) lines.push("- none");
      yes.forEach(function (m) { lines.push("- " + label(m)); });
      lines.push("Not checked " + no.length + ":");
      no.forEach(function (m) { lines.push("- " + label(m)); });
    });
  }

  function buildSummary() {
    var lines = ["SWAT TRAINING STATUS - Full Team", "As of " + fmtTime(Date.now())];
    if (day.started && anyDaily()) lines.push("Training day started " + fmtTime(day.started));
    itemLines(flat(sections(roster.members)), day.checks, lines);
    return lines.join("\n");
  }

  function buildRecord(h) {
    var lines = ["SWAT TRAINING RECORD - Full Team", "Training day " + fmtDate(h.started || h.ended), "Saved " + fmtTime(h.ended)];
    itemLines(flat(sections(h.members.length ? h.members : roster.members)), h.checks, lines);
    return lines.join("\n");
  }

  function hideShareText(id) { var t = $(id); t.hidden = true; t.value = ""; }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "0"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) resolve(); else reject(new Error("copy failed"));
    });
  }

  function shareOrShow(text, textId, noteId) {
    function fallback() {
      var t = $(textId);
      t.value = text;
      t.hidden = false;
      copyText(text).then(
        function () { note(noteId, "Copied. Paste it into a message. The text is also shown below."); },
        function () { note(noteId, "Could not copy automatically. Select the text below and copy it."); }
      );
    }
    if (!PREVIEW && navigator.share) navigator.share({ text: text }).catch(function (err) { if (!err || err.name !== "AbortError") fallback(); });
    else fallback();
  }

  /* ================= wiring ================= */

  armedButton($("end"), "End training day", "Tap again to end and save the training day", endDay);
  armedButton($("f-delete"), "Remove from roster", "Tap again to remove this member", removeMember);
  armedButton($("r-default"), "Load roster from app file", "Tap again to replace the roster", loadDefaultRoster);
  armedButton($("b-confirm"), "Replace all data with this backup", "Tap again to replace ALL data", applyImport);

  document.querySelectorAll("[data-mode]").forEach(function (b) {
    b.addEventListener("click", function () { day.mode = b.getAttribute("data-mode"); saveDay(); render(); window.scrollTo(0, 0); });
  });
  $("search").addEventListener("input", function () { query = this.value.trim().toLowerCase(); render(); });
  $("stale-end").addEventListener("click", endDay);
  $("stale-keep").addEventListener("click", function () { day.staleAck = day.started; saveDay(); render(); });
  $("share").addEventListener("click", function () { shareOrShow(buildSummary(), "share-text", "share-note"); });
  $("r-add").addEventListener("click", function () { openForm(null); });
  $("r-form").addEventListener("submit", submitForm);
  $("f-cancel").addEventListener("click", closeForm);
  $("b-export").addEventListener("click", exportBackup);
  $("b-import").addEventListener("change", onImportFile);

  // Used by tests.
  window.__training = {
    summary: buildSummary, record: function (i) { return buildRecord(history.items[i || 0]); },
    backup: backupData, restore: function (d) { pendingImport = parseBackup(JSON.stringify(d)); return !!pendingImport; }
  };

  $("build").textContent = "Build " + BUILD;
  render();
  window.__appStarted = true;

  if (!PREVIEW && "serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
        .then(function (reg) { if (reg && reg.update) reg.update(); })
        .catch(function () { /* offline support unavailable */ });
    });
  }
})();
