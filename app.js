const STORAGE_KEY = "luhambo.local.v1";
const initialState = { medicines: [], doses: {}, moods: [], journal: [], symptoms: [], contacts: [], favoriteQuotes: [], blockedQuotes: [], recentQuotes: [] };
let state = loadState();
let activePage = "home";
let toastTimer;

const pageContainer = document.getElementById("page-container");
const modalBackdrop = document.getElementById("modal-backdrop");
const modalContent = document.getElementById("modal-content");
const pageLabels = { home: "HOME", treatment: "TREATMENT", wellness: "WELLNESS", health: "MY HEALTH", community: "COMMUNITY", help: "HELP & SETTINGS" };

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved || typeof saved !== "object") return structuredClone(initialState);
    return { ...structuredClone(initialState), ...saved };
  } catch {
    return structuredClone(initialState);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    showToast("Could not save. This browser may be out of storage space.");
    return false;
  }
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function todayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDate(value, options = { month: "short", day: "numeric" }) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, options);
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}

function icon(name) {
  const icons = { pill: "◉", leaf: "✳", note: "▤", pulse: "⌁", heart: "♡", arrow: "↗" };
  return icons[name] || "·";
}

function navigate(page) {
  if (!pageLabels[page]) return;
  activePage = page;
  document.querySelectorAll(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.page === page));
  document.getElementById("current-section").textContent = pageLabels[page];
  document.getElementById("sidebar").classList.remove("open");
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function render() {
  document.getElementById("med-count").textContent = state.medicines.length;
  const pages = { home: renderHome, treatment: renderTreatment, wellness: renderWellness, health: renderHealth, community: renderCommunity, help: renderHelp };
  pageContainer.innerHTML = pages[activePage]();
}

function getTodayDoses() {
  const today = todayKey();
  return state.medicines.flatMap((medicine) => {
    const phase = medicine.phases?.at(-1);
    if (!phase || phase.status !== "active") return [];
    return (phase.times || []).map((time, index) => {
      const id = `${medicine.id}:${today}:${index}`;
      return { medicine, phase, time, index, id, status: state.doses[id]?.status || "upcoming" };
    });
  }).sort((a, b) => a.time.localeCompare(b.time));
}

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

function renderHome() {
  const doses = getTodayDoses();
  const completed = doses.filter((dose) => dose.status === "taken").length;
  const due = doses.find((dose) => dose.status === "upcoming");
  const lastMood = state.moods.find((mood) => mood.date === todayKey());
  const availableQuotes = quotes.filter((quote) => !state.blockedQuotes.includes(quote.text));
  const latestQuote = availableQuotes[(new Date().getDate() + new Date().getMonth()) % Math.max(availableQuotes.length, 1)] || { text: "You deserve care, even on the days when caring for yourself feels difficult." };
  return `
    <section class="welcome-row">
      <div><div class="eyebrow">${new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date()).toUpperCase()}</div><h1>${greeting()}<span class="sun-mark">✳</span></h1><p class="lead">Take today at your own pace. You deserve care, too.</p></div>
      <button class="button button-outline" data-page="health">${icon("pulse")} Log a symptom</button>
    </section>
    <section class="hero-grid">
      <article class="card treatment-card">
        <div class="card-top"><div><div class="eyebrow light-eyebrow">YOUR TREATMENT</div><h2>Today, one step at a time</h2></div><span class="round-icon">◷</span></div>
        ${doses.length ? `
          <div class="dose-progress"><span>${completed} of ${doses.length} doses recorded</span><span class="progress-track"><i style="width:${Math.round(completed / doses.length * 100)}%"></i></span></div>
          <div class="dose-list">${doses.slice(0, 3).map((dose) => `<div class="dose-row"><div class="dose-time">${escapeHtml(dose.time)}</div><div class="dose-info"><strong>${escapeHtml(dose.medicine.name)}</strong><small>${escapeHtml(dose.phase.dose)} · ${escapeHtml(dose.phase.frequency || "as prescribed")}</small></div>${dose.status === "taken" ? `<span class="status-done">✓ Taken</span>` : `<button class="small-action" data-action="record-dose" data-id="${escapeHtml(dose.id)}">Record dose</button>`}</div>`).join("")}</div>
          ${due ? `<p class="next-dose">Next planned time <strong>${escapeHtml(due.time)}</strong> <span>· based on your entry</span></p>` : `<p class="next-dose">Your scheduled doses are recorded for today.</p>`}
        ` : `<div class="empty-inline"><span class="empty-illustration">◉</span><div><strong>Your schedule starts here</strong><p>Add a medicine and the time you take it. Your routine is yours.</p><button class="text-button" data-page="treatment">Set up treatment <span>→</span></button></div></div>`}
        <button class="card-link light-link" data-page="treatment">View treatment history <span>→</span></button>
      </article>
      <article class="card mood-card">
        <div class="card-top"><div><div class="eyebrow">A MOMENT FOR YOU</div><h2>How are you feeling?</h2></div><span class="mood-spark">✳</span></div>
        <p>There’s no right answer. Check in if it feels helpful.</p>
        ${lastMood ? `<div class="mood-saved"><span class="mood-emoji">${moodChoices.find((m) => m.value === lastMood.mood)?.emoji || "◌"}</span><span>You checked in as <strong>${escapeHtml(moodChoices.find((m) => m.value === lastMood.mood)?.label || lastMood.mood)}</strong><small>Today · private on this device</small></span></div><button class="button button-soft full-button" data-action="open-mood">Add a reflection</button>` : `<div class="mood-preview">${moodChoices.map((mood) => `<button aria-label="${mood.label}" title="${mood.label}" data-action="select-mood" data-mood="${mood.value}">${mood.emoji}</button>`).join("")}</div><button class="text-button" data-page="wellness">Check in or explore wellness <span>→</span></button>`}
      </article>
    </section>
    <section class="section-heading"><div><div class="eyebrow">YOUR JOURNEY</div><h2>A little overview</h2></div><span class="quiet-label">Just for you</span></section>
    <section class="overview-grid">
      <button class="overview-card" data-page="treatment"><span class="overview-icon icon-peach">${icon("pill")}</span><span><small>ACTIVE MEDICINES</small><strong>${state.medicines.length}</strong><em>${state.medicines.length === 1 ? "medicine in your list" : "medicines in your list"}</em></span><span class="overview-arrow">↗</span></button>
      <button class="overview-card" data-page="health"><span class="overview-icon icon-blue">${icon("pulse")}</span><span><small>HEALTH NOTES</small><strong>${state.symptoms.filter((item) => item.date === todayKey()).length}</strong><em>symptoms recorded today</em></span><span class="overview-arrow">↗</span></button>
      <button class="overview-card quote-card" data-action="open-quote"><span class="quote-mark">“</span><span><small>A THOUGHT FOR TODAY</small><strong class="quote-text">${escapeHtml(latestQuote.text)}</strong><em>Save a message for another day</em></span><span class="overview-arrow">♡</span></button>
    </section>
    <section class="support-banner"><span class="banner-icon">✳</span><div><strong>Some days ask more of us.</strong><p>Support doesn’t have to be earned. Find a small next step, or simply pause.</p></div><button class="text-button" data-page="help">Find support <span>→</span></button></section>
  `;
}

function renderTreatment() {
  const medicines = state.medicines;
  return `
    <section class="page-heading"><div><div class="eyebrow">TREATMENT</div><h1>Your treatment, your record</h1><p class="lead">Keep your own schedule and treatment history in one place. Changes you add are saved as new phases.</p></div><button class="button button-primary" data-action="add-medicine">＋ Add medicine</button></section>
    <section class="notice notice-warm"><span>ⓘ</span><p><strong>A note about treatment</strong><br>This is your personal record, not prescribing advice. Follow your prescription and check changes with a healthcare professional.</p></section>
    ${medicines.length ? `<div class="medicine-list">${medicines.map(renderMedicine).join("")}</div>` : `<section class="empty-state card"><span class="empty-illustration">◉</span><h2>Your list can start small</h2><p>Add a prescribed medicine to keep your own schedule and treatment notes together. Custom entries are welcome.</p><button class="button button-primary" data-action="add-medicine">＋ Add your first medicine</button></section>`}
    <section class="disclaimer-strip"><span>◷</span><p>Reminders are not active in this prototype. Keep using any reminder method recommended by your care team.</p></section>
  `;
}

function renderMedicine(medicine) {
  const current = medicine.phases?.at(-1);
  const isActive = current?.status === "active";
  return `<article class="medicine-card card">
    <div class="medicine-header"><span class="overview-icon icon-peach">${icon("pill")}</span><div class="medicine-title"><h2>${escapeHtml(medicine.name)}</h2><p>${escapeHtml(medicine.strength || "Strength not added")}${medicine.form ? ` · ${escapeHtml(medicine.form)}` : ""}</p></div><span class="med-badge ${isActive ? "" : "badge-muted"}">${isActive ? "CURRENT" : "STOPPED"}</span><button class="kebab-button" aria-label="Medicine actions" data-action="medicine-menu" data-id="${escapeHtml(medicine.id)}">•••</button></div>
    ${current ? `<div class="medicine-details"><div><small>CURRENT INSTRUCTIONS</small><strong>${escapeHtml(current.dose)} ${current.frequency ? `· ${escapeHtml(current.frequency)}` : ""}</strong></div><div><small>PLANNED TIMES</small><strong>${(current.times || []).map(escapeHtml).join(" · ") || "No reminder times"}</strong></div><div><small>STARTED</small><strong>${escapeHtml(formatDate(current.startDate))}</strong></div></div>` : ""}
    ${medicine.phases?.length > 1 ? `<details class="phase-history"><summary>View treatment history (${medicine.phases.length} phases)</summary><div class="phase-list">${medicine.phases.map((phase, index) => `<div class="phase-row"><span class="phase-dot"></span><span><strong>Phase ${index + 1} · ${escapeHtml(phase.dose)}</strong><small>${escapeHtml(formatDate(phase.startDate))}${phase.endDate ? ` – ${escapeHtml(formatDate(phase.endDate))}` : " – Ongoing"} · ${escapeHtml(phase.status)}</small></span></div>`).join("")}</div></details>` : ""}
    <div class="medicine-actions"><button class="text-button" data-action="change-phase" data-id="${escapeHtml(medicine.id)}">＋ Record a treatment change</button>${isActive ? `<button class="quiet-action" data-action="stop-medicine" data-id="${escapeHtml(medicine.id)}">Mark stopped</button>` : ""}</div>
  </article>`;
}

function renderWellness() {
  const latest = state.moods[0];
  const modules = [
    ["Treatment fatigue", "Making room for the weight of a long-term routine.", "treatment"],
    ["A difficult day", "A gentle path through a moment that feels heavy.", "emotional"],
    ["Asking for support", "Finding words for what you need from someone you trust.", "relationships"],
    ["Sleep and routines", "Small ideas for when rest and treatment feel tangled.", "physical"],
    ["Self-compassion", "Meeting yourself where you are, without a scorecard.", "identity"],
    ["Preparing for a visit", "Making space for the questions you want to ask.", "physical"]
  ];
  return `
    <section class="page-heading"><div><div class="eyebrow">WELLNESS</div><h1>Your feelings belong here.</h1><p class="lead">A space to pause, reflect or find a practical next step. Nothing here is a test.</p></div></section>
    <section class="wellness-feature card"><div class="wellness-feature-copy"><div class="eyebrow">A SMALL CHECK-IN</div><h2>How are you feeling today?</h2><p>Your mood is yours to name. This reflection is not a diagnosis or mental-health screening.</p><button class="button button-primary" data-action="open-mood">${latest?.date === todayKey() ? "Add to today’s reflection" : "Check in, if you’d like"}</button></div><div class="wellness-art"><span>☼</span><i></i><b></b></div></section>
    <section class="section-heading"><div><div class="eyebrow">EXPLORE AT YOUR OWN PACE</div><h2>Thoughts & tools</h2></div><span class="quiet-label">Choose what feels useful</span></section>
    <section class="module-grid">${modules.map(([title, description, tag], index) => `<button class="module-card card" data-action="open-module" data-module="${index}"><span class="module-number">0${index + 1}</span><span class="module-tag">${escapeHtml(tag)}</span><h3>${escapeHtml(title)}</h3><p>${escapeHtml(description)}</p><span class="module-arrow">Explore →</span></button>`).join("")}</section>
    <section class="journal-card card"><div><div class="eyebrow">YOUR PRIVATE SPACE</div><h2>Would writing help?</h2><p>A few words are enough. You can save a note, or leave it unfinished.</p></div><button class="button button-outline" data-action="open-journal">＋ Write a journal entry</button></section>
    ${state.journal.length ? `<section class="section-heading"><div><div class="eyebrow">YOUR NOTES</div><h2>Journal entries</h2></div><span class="quiet-label">Only in this browser</span></section><div class="journal-list">${state.journal.slice(0, 3).map((entry) => `<article class="journal-entry card"><small>${escapeHtml(formatDate(entry.date, { month: "long", day: "numeric", year: "numeric" }))}</small><p>${escapeHtml(entry.text)}</p></article>`).join("")}</div>` : ""}
    ${state.favoriteQuotes.length ? `<section class="section-heading"><div><div class="eyebrow">SAVED FOR ANOTHER DAY</div><h2>Messages you’ve kept</h2></div><span class="quiet-label">Only in this browser</span></section><div class="journal-list">${state.favoriteQuotes.map((quote) => `<article class="journal-entry card favorite-entry"><p>“${escapeHtml(quote)}”</p><button class="quiet-action" data-action="unfavorite-quote" data-quote-value="${escapeHtml(quote)}">Remove</button></article>`).join("")}</div>` : ""}
    <p class="safety-footnote">These reflections are for self-understanding, not a substitute for professional care. If you may be in immediate danger or cannot stay safe, contact local emergency services or someone you trust now.</p>
  `;
}

function renderHealth() {
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weekKey = todayKey(weekAgo);
  const recent = state.symptoms.filter((item) => item.date >= weekKey).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const moodWeek = state.moods.filter((item) => item.date >= weekKey).length;
  return `
    <section class="page-heading"><div><div class="eyebrow">MY HEALTH</div><h1>Notice what you’re experiencing</h1><p class="lead">Your notes can help you remember what to discuss. A symptom entry does not show what caused it.</p></div><button class="button button-primary" data-action="add-symptom">＋ Log a symptom</button></section>
    <section class="notice notice-blue"><span>ⓘ</span><p>These are self-recorded notes, not a medical record or diagnosis. Seek professional advice about new, severe or worrying symptoms.</p></section>
    <section class="section-heading"><div><div class="eyebrow">YOUR NOTES</div><h2>Last 7 days</h2></div><span class="quiet-label">${recent.length} symptom ${recent.length === 1 ? "entry" : "entries"}</span></section>
    <section class="stats-grid"><article class="stat-card card"><span class="stat-icon icon-peach">⌁</span><small>SYMPTOM ENTRIES</small><strong>${recent.length}</strong><span>in the last 7 days</span></article><article class="stat-card card"><span class="stat-icon icon-lilac">♡</span><small>WELLNESS CHECK-INS</small><strong>${moodWeek}</strong><span>in the last 7 days</span></article><article class="stat-card card"><span class="stat-icon icon-green">◷</span><small>ACTIVE MEDICINES</small><strong>${state.medicines.filter((m) => m.phases?.at(-1)?.status === "active").length}</strong><span>in your personal list</span></article></section>
    <section class="section-heading"><div><div class="eyebrow">RECENTLY RECORDED</div><h2>Symptom notes</h2></div></section>
    ${recent.length ? `<div class="symptom-list">${recent.map((item) => `<article class="symptom-row card"><div class="symptom-date">${escapeHtml(formatDate(item.date))}<small>${escapeHtml(item.time || "")}</small></div><div class="symptom-main"><strong>${escapeHtml(item.name)}</strong><p>${item.notes ? escapeHtml(item.notes) : "No additional notes"}${item.related ? ` · Related medicine: ${escapeHtml(item.related)}` : ""}</p></div><span class="severity-pill">Severity ${escapeHtml(item.severity)}/10</span><button class="delete-button" aria-label="Delete symptom note" data-action="delete-symptom" data-id="${escapeHtml(item.id)}">×</button></article>`).join("")}</div>` : `<section class="empty-state card"><span class="empty-illustration">⌁</span><h2>No notes yet</h2><p>If something is on your mind, jot it down for yourself or a future care conversation.</p><button class="button button-outline" data-action="add-symptom">＋ Add a note</button></section>`}
    <section class="disclaimer-strip"><span>▤</span><p>Reports and PDF/CSV export are not included yet. Your notes remain in this browser.</p></section>
  `;
}

function renderCommunity() {
  return `
    <section class="page-heading"><div><div class="eyebrow">COMMUNITY</div><h1>Connection, at your pace.</h1><p class="lead">You deserve support that respects your privacy, your boundaries and your own experience.</p></div></section>
    <section class="community-hero card"><span class="community-art">◌</span><div class="eyebrow">A THOUGHTFUL START</div><h2>You don’t have to share your story to belong.</h2><p>Community spaces are not connected in this prototype. We’d rather be honest about that than send you to unverified groups.</p><span class="coming-soon">COMMUNITY FEATURES IN DEVELOPMENT</span></section>
    <section class="section-heading"><div><div class="eyebrow">SAFER CONNECTION</div><h2>What good support can look like</h2></div></section>
    <section class="principles-grid"><article class="principle-card card"><span>01</span><h3>Your choice</h3><p>Share only what feels right. You do not owe anyone details about your health.</p></article><article class="principle-card card"><span>02</span><h3>Peer, not clinician</h3><p>Shared experiences can help us feel less alone, but they are not medical advice.</p></article><article class="principle-card card"><span>03</span><h3>Boundaries matter</h3><p>Healthy support makes room for privacy, respect and the ability to say no.</p></article></section>
    <section class="notice notice-warm"><span>ⓘ</span><p>A future hosted forum or messaging service would need separate pseudonymous identity, moderation and an honest privacy review. It is not available here.</p></section>
  `;
}

function renderHelp() {
  return `
    <section class="page-heading"><div><div class="eyebrow">HELP & SETTINGS</div><h1>Help, when you need it.</h1><p class="lead">Emergency actions and preferences, kept straightforward.</p></div></section>
    <section class="emergency-card"><div class="emergency-intro"><span class="emergency-icon">!</span><div><div class="eyebrow light-eyebrow">ESWATINI · VERIFY BEFORE RELYING ON THESE</div><h2>Emergency contacts</h2><p>These numbers are preliminary and have not been independently verified by this prototype. Tap to open your dialler and confirm before calling.</p></div></div><div class="emergency-numbers">${emergencyNumbers.map(([service, number]) => `<a class="emergency-number" href="tel:${number}"><span><small>${service}</small><strong>${number}</strong></span><span>↗</span></a>`).join("")}</div><div class="emergency-disclaimer">If a number does not connect, use another verified local route to urgent help. Calls are not placed by this app.</div></section>
    <section class="section-heading"><div><div class="eyebrow">YOUR PREFERENCES</div><h2>Make it yours</h2></div></section>
    <section class="settings-list card"><div class="setting-row"><span class="setting-icon">◎</span><span><strong>Language</strong><small>English is available. siSwati translation requires professional review.</small></span><span class="setting-value">English</span></div><div class="setting-row"><span class="setting-icon">◷</span><span><strong>Medication reminders</strong><small>Not available in this web prototype.</small></span><span class="setting-value">Not active</span></div><div class="setting-row"><span class="setting-icon">♧</span><span><strong>Trusted contacts</strong><small>Add a contact to prepare a message on your device.</small></span><button class="text-button" data-action="add-contact">＋ Add</button></div>${state.contacts.map((contact) => `<div class="setting-row contact-row"><span class="setting-icon">♡</span><span><strong>${escapeHtml(contact.name)}</strong><small>${escapeHtml(contact.phone)}</small></span><button class="quiet-action" data-action="remove-contact" data-id="${escapeHtml(contact.id)}">Remove</button></div>`).join("")}${state.contacts.length ? `<div class="setting-row"><span class="setting-icon">✉</span><span><strong>Prepare a check-in</strong><small>Opens your SMS app; nothing is sent automatically.</small></span><button class="text-button" data-action="prepare-message">Open SMS ↗</button></div>` : ""}</section>
    <section class="settings-bottom-grid"><article class="card privacy-card"><span class="settings-illustration">▣</span><div class="eyebrow">YOUR DATA</div><h2>Stored in this browser</h2><p>Your entries are saved in local browser storage on this device. They are not encrypted, backed up or sent to a server. Avoid entering sensitive details on a shared device.</p><button class="quiet-action danger-text" data-action="delete-data">Delete all local data</button></article><article class="card privacy-card"><span class="settings-illustration">ⓘ</span><div class="eyebrow">A SUPPORT TOOL</div><h2>Not medical advice</h2><p>Luhambo supports reflection and record-keeping. It does not diagnose, determine causes, prescribe treatment or replace a healthcare professional.</p><button class="text-button" data-action="open-safety">Read safety note →</button></article></section>
  `;
}

const moodChoices = [
  { value: "good", emoji: "🌤️", label: "Good", detail: "I feel okay and able to manage." },
  { value: "mostly", emoji: "🙂", label: "Mostly okay", detail: "Some challenges, but I’m coping." },
  { value: "in-between", emoji: "😐", label: "In between", detail: "I’m not sure how I feel." },
  { value: "difficult", emoji: "😔", label: "Having a difficult day", detail: "Things feel heavier than usual." },
  { value: "not-okay", emoji: "🫂", label: "Not okay", detail: "I’m struggling and could use support." }
];
const quotes = [
  { text: "You deserve care, even on the days when caring for yourself feels difficult.", category: "Acknowledgement" },
  { text: "A difficult day does not make you a failure.", category: "Self-compassion" },
  { text: "You are allowed to feel tired of the routine.", category: "Treatment fatigue" },
  { text: "Your worth is not measured by how perfectly you manage your health.", category: "Autonomy" },
  { text: "You do not have to explain everything you feel to deserve understanding.", category: "Connection" },
  { text: "Taking care of yourself can be difficult. That difficulty deserves recognition.", category: "Acknowledgement" },
  { text: "You can take this one moment at a time.", category: "Hope" },
  { text: "Small steps still belong to your journey.", category: "Small achievements" },
  { text: "You are more than what your health asks of you.", category: "Identity" },
  { text: "Asking for support is one way of looking after yourself.", category: "Connection" },
  { text: "You can choose what you share, and with whom.", category: "Autonomy" },
  { text: "Rest is not something you have to earn.", category: "Self-compassion" }
];
const prompts = ["What has been weighing on me today?", "What feels most difficult about managing my health right now?", "Is there something I wish people understood about what I’m experiencing?", "What do I need from the people around me?", "What is one thing that might make tomorrow a little easier?", "Is there something I’ve been avoiding discussing with my healthcare provider?"];
const emergencyNumbers = [["Ambulance · preliminary", "977"], ["Police · preliminary", "999"], ["Fire & Rescue · preliminary", "933"], ["Disaster Management · preliminary", "112"]];
const moduleContent = [
  ["Treatment fatigue", "A routine that asks something of you day after day can feel heavy. Feeling tired of treatment does not mean you are careless or that you do not value your health.", ["Notice what part feels hardest: remembering, side effects, time, access, or the feeling of being on treatment.", "Consider one practical adjustment you can discuss with your care team, such as a reminder method or simpler routine.", "If access or cost is getting in the way, tell someone at your clinic or a local support service. You deserve help with the practical parts, too."], "If treatment feels impossible to continue, contact your healthcare professional to talk through options. Do not stop or change prescribed medicine based on this page."],
  ["A difficult day", "Some days carry more than others. You do not have to explain the feeling, fix it or find a lesson in it.", ["Name one thing that feels difficult, if that helps.", "Try one small grounding moment: notice what you can see, hear and feel around you.", "Choose whether you want company, quiet, practical help or professional support."], "If you might hurt yourself, are in immediate danger, or cannot stay safe, contact local emergency services and someone you trust now."],
  ["Asking for support", "It can be difficult to ask for help, especially when you are used to managing things on your own. You can decide how much to share.", ["Try a specific request: “Could you sit with me while I call the clinic?”", "You can set a boundary: “I’m not ready to discuss the details, but I could use your company.”", "If one person cannot help, that does not mean your need was unreasonable."], "If you need immediate support, contact someone you trust or a qualified local service."],
  ["Sleep and routines", "Sleep can be affected by many things, including stress, surroundings, symptoms and daily routines. A note can help you discuss a pattern with a professional.", ["Record what you notice without assuming a cause.", "A consistent wind-down routine may feel helpful for some people; choose what fits your life.", "Ask a healthcare professional before changing when you take medication."], "Seek professional advice if sleep problems persist or are affecting your wellbeing."],
  ["Self-compassion", "You are a person living a life, not a perfect health-management system. A missed step or hard day does not define your worth.", ["Notice if you are speaking to yourself more harshly than you would to someone you care about.", "Try a kinder, accurate sentence: “This is hard, and I can decide what would help next.”", "Progress can include asking a question, taking a rest or finding support."], "If distress is persistent or overwhelming, talking with a qualified professional may help."],
  ["Preparing for a visit", "A short note can help you remember what matters when you meet with a healthcare professional.", ["Write down changes you have noticed and when they began.", "Bring your questions and your current medicine list if you have one.", "Ask what to do if a symptom changes or a dose is missed."], "For urgent symptoms, do not wait for a routine appointment."]
];

function openModal(content) {
  modalContent.innerHTML = content;
  modalBackdrop.hidden = false;
  document.body.classList.add("modal-open");
  modalBackdrop.querySelector("input, textarea, button")?.focus();
}

function closeModal() {
  modalBackdrop.hidden = true;
  document.body.classList.remove("modal-open");
}

function moodModal(prefill) {
  openModal(`<div class="eyebrow">A MOMENT FOR YOU</div><h2 id="modal-title">How are you feeling?</h2><p class="modal-lead">There is no right answer. This is a self-reflection, not a screening or diagnosis.</p>
    <form id="mood-form"><div class="mood-options">${moodChoices.map((mood) => `<label class="mood-option"><input type="radio" name="mood" value="${mood.value}" ${prefill === mood.value ? "checked" : ""} required><span class="mood-option-emoji">${mood.emoji}</span><span><strong>${mood.label}</strong><small>${mood.detail}</small></span></label>`).join("")}</div>
    <label class="form-label">What might be contributing? <span class="optional">Choose any, or skip</span></label><div class="chip-options">${["Treatment", "Physical health", "Relationships", "Work or studies", "Finances", "Something else", "I don’t know"].map((item) => `<label class="choice-chip"><input type="checkbox" name="factor" value="${item}"><span>${item}</span></label>`).join("")}</div>
    <label class="form-label" for="mood-note">Would you like to write anything? <span class="optional">Optional</span></label><textarea id="mood-note" name="note" rows="3" placeholder="A few words, or leave it blank..."></textarea>
    <div class="modal-actions"><button type="button" class="button button-outline" data-action="close-modal">Leave it here</button><button class="button button-primary" type="submit">Save check-in</button></div></form>`);
}

function medicineForm(medicine, phaseChange = false) {
  const phase = medicine?.phases?.at(-1);
  const editingDetails = Boolean(medicine && !phaseChange);
  openModal(`<div class="eyebrow">${phaseChange ? "TREATMENT HISTORY" : "YOUR TREATMENT"}</div><h2 id="modal-title">${phaseChange ? "Record a treatment change" : medicine ? "Edit your medicine" : "Add a medicine"}</h2><p class="modal-lead">Use the instructions from your prescription. This app does not recommend doses.</p>
    <form id="medicine-form" data-id="${medicine?.id || ""}" data-mode="${phaseChange ? "change" : medicine ? "edit" : "new"}">
      <label class="form-label" for="medicine-name">Medicine name</label><input id="medicine-name" name="name" required maxlength="80" placeholder="Generic, brand or your own label" value="${escapeHtml(medicine?.name || "")}" ${medicine && !phaseChange ? "readonly" : ""}>
      <div class="form-grid"><div><label class="form-label" for="medicine-strength">Strength <span class="optional">Optional</span></label><input id="medicine-strength" name="strength" maxlength="60" placeholder="e.g. 500 mg" value="${escapeHtml(medicine?.strength || "")}"></div><div><label class="form-label" for="medicine-formulation">Form <span class="optional">Optional</span></label><select id="medicine-formulation" name="form"><option value="">Choose if known</option>${["Tablet", "Capsule", "Liquid", "Injection", "Inhaler", "Drops", "Cream", "Other"].map((option) => `<option ${medicine?.form === option ? "selected" : ""}>${option}</option>`).join("")}</select></div></div>
      ${editingDetails ? `<div class="notice notice-blue"><span>◷</span><p><strong>Current instructions</strong><br>${escapeHtml(phase?.dose || "No instructions recorded")}${phase?.frequency ? ` · ${escapeHtml(phase.frequency)}` : ""}. To change the prescribed regimen, record a new treatment phase.</p></div>` : `<label class="form-label" for="medicine-dose">Prescribed dose / instructions</label><input id="medicine-dose" name="dose" required maxlength="100" placeholder="Use the wording from your prescription" value="${escapeHtml(phase?.dose || "")}">
      <div class="form-grid"><div><label class="form-label" for="medicine-frequency">Frequency <span class="optional">Optional</span></label><input id="medicine-frequency" name="frequency" maxlength="60" placeholder="e.g. Once daily" value="${escapeHtml(phase?.frequency || "")}"></div><div><label class="form-label" for="medicine-start">Phase start date</label><input id="medicine-start" name="startDate" type="date" required value="${todayKey()}"></div></div>
      <label class="form-label">Planned times <span class="optional">Optional · set times you were prescribed</span></label><div class="time-inputs"><input aria-label="Planned time 1" type="time" name="time"><input aria-label="Planned time 2" type="time" name="time"><button type="button" class="quiet-action" data-action="add-time">＋ Another time</button></div>`}
      <label class="form-label" for="medicine-note">Personal note <span class="optional">Optional</span></label><textarea id="medicine-note" name="note" rows="2" placeholder="Instructions or questions for your next visit">${escapeHtml(medicine?.note || "")}</textarea>
      <div class="modal-actions"><button type="button" class="button button-outline" data-action="close-modal">Cancel</button><button class="button button-primary" type="submit">${phaseChange ? "Save new phase" : medicine ? "Save details" : "Add to my list"}</button></div>
    </form>`);
}

function journalModal() {
  openModal(`<div class="eyebrow">YOUR PRIVATE SPACE</div><h2 id="modal-title">Write what feels true</h2><p class="modal-lead">This stays in this browser on this device. You can save only what you choose.</p><form id="journal-form"><label class="form-label" for="journal-prompt">A prompt, if useful</label><select id="journal-prompt"><option value="">Write freely</option>${prompts.map((prompt) => `<option>${prompt}</option>`).join("")}</select><label class="form-label" for="journal-text">Your words</label><textarea id="journal-text" name="text" rows="7" required maxlength="4000" placeholder="Start anywhere..."></textarea><div class="modal-actions"><button type="button" class="button button-outline" data-action="close-modal">Cancel</button><button class="button button-primary">Save entry</button></div></form>`);
}

function symptomModal() {
  openModal(`<div class="eyebrow">MY HEALTH</div><h2 id="modal-title">What have you noticed?</h2><p class="modal-lead">You decide what to record. Logging a symptom does not mean a medicine caused it.</p><form id="symptom-form"><label class="form-label" for="symptom-name">Symptom or experience</label><input name="name" id="symptom-name" required maxlength="80" placeholder="e.g. Headache, tiredness"><div class="form-grid"><div><label class="form-label" for="symptom-severity">Severity <span class="optional">1 = mild · 10 = severe</span></label><input type="range" min="1" max="10" value="5" id="symptom-severity" name="severity"><span class="range-current">Selected: <strong id="severity-value">5</strong>/10</span></div><div><label class="form-label" for="symptom-date">When did you notice it?</label><input name="date" id="symptom-date" type="date" required value="${todayKey()}"></div></div><label class="form-label" for="symptom-related">Related medicine <span class="optional">Optional · your observation only</span></label><select name="related" id="symptom-related"><option value="">Not sure / none</option>${state.medicines.map((medicine) => `<option>${escapeHtml(medicine.name)}</option>`).join("")}</select><label class="form-label" for="symptom-notes">Anything else? <span class="optional">Optional</span></label><textarea name="notes" id="symptom-notes" rows="3" maxlength="600" placeholder="Onset, duration or context"></textarea><div class="modal-actions"><button type="button" class="button button-outline" data-action="close-modal">Cancel</button><button class="button button-primary">Save note</button></div></form>`);
}

function contactModal() {
  openModal(`<div class="eyebrow">HELP & SETTINGS</div><h2 id="modal-title">Add a trusted contact</h2><p class="modal-lead">The number stays in this browser. You choose if and when to contact them.</p><form id="contact-form"><label class="form-label" for="contact-name">Name</label><input id="contact-name" name="name" required maxlength="80" placeholder="What you call them"><label class="form-label" for="contact-phone">Phone number</label><input id="contact-phone" name="phone" type="tel" required maxlength="30" placeholder="+268 ..."><div class="modal-actions"><button type="button" class="button button-outline" data-action="close-modal">Cancel</button><button class="button button-primary">Save contact</button></div></form>`);
}

function moduleModal(index) {
  const [title, intro, tips, seek] = moduleContent[index] || moduleContent[0];
  openModal(`<div class="eyebrow">A MOMENT TO EXPLORE</div><h2 id="modal-title">${escapeHtml(title)}</h2><p class="module-intro">${escapeHtml(intro)}</p><div class="module-section"><h3>Things that may help</h3><ul>${tips.map((tip) => `<li>${escapeHtml(tip)}</li>`).join("")}</ul></div><div class="module-caution"><strong>When to seek help</strong><p>${escapeHtml(seek)}</p></div><p class="safety-footnote">This general information is not a diagnosis or a substitute for individual professional advice.</p><div class="modal-actions"><button class="button button-outline" data-action="open-journal">Reflect in journal</button><button class="button button-primary" data-action="close-modal">Close</button></div>`);
}

function quoteModal() {
  const available = quotes.filter((quote) => !state.blockedQuotes.includes(quote.text));
  if (!available.length) {
    openModal(`<div class="eyebrow">A THOUGHT FOR YOU</div><h2 id="modal-title">You’ve hidden these messages</h2><p class="modal-lead">You can restore the original message collection from Help & settings by deleting your local data.</p><div class="modal-actions"><button class="button button-primary" data-action="close-modal">Close</button></div>`);
    return;
  }
  const notRecent = available.filter((quote) => !state.recentQuotes.includes(quote.text));
  const quote = (notRecent.length ? notRecent : available)[Math.floor(Math.random() * (notRecent.length || available.length))];
  state.recentQuotes = [...state.recentQuotes.filter((item) => item !== quote.text), quote.text].slice(-4);
  saveState();
  const favorite = state.favoriteQuotes.includes(quote.text);
  openModal(`<div class="eyebrow">A THOUGHT FOR YOU</div><h2 id="modal-title">A moment of recognition</h2><blockquote class="quote-large">“${escapeHtml(quote.text)}”</blockquote><span class="quote-category">${escapeHtml(quote.category)}</span><div class="modal-actions"><button class="button button-outline" data-action="close-modal">Close</button><button class="button button-outline" data-action="block-quote" data-quote-value="${escapeHtml(quote.text)}">Not for me</button><button class="button button-primary" data-action="favorite-quote" data-quote-value="${escapeHtml(quote.text)}">${favorite ? "Saved ✓" : "♡ Save message"}</button><button class="button button-primary" data-action="open-quote">Another thought</button></div><p class="safety-footnote">A small collection of original English messages. siSwati versions need professional translation and review.</p>`);
}

function safetyModal() {
  openModal(`<div class="eyebrow">USING LUHAMBO</div><h2 id="modal-title">A support tool, not a clinic</h2><div class="module-section"><p>Luhambo can help you keep personal notes and explore general wellbeing ideas. It does not provide diagnosis, prescribe or change treatment, or determine the cause of a symptom.</p><p>Follow your prescription and ask a qualified healthcare professional about medicines, side effects and health concerns. For severe or urgent symptoms, seek urgent local medical help.</p><p>If you might be in immediate danger or cannot stay safe, contact local emergency services and someone you trust now.</p></div><div class="modal-actions"><button class="button button-primary" data-action="close-modal">I understand</button></div>`);
}

function handleAction(button) {
  const { action, id, mood, module } = button.dataset;
  if (action === "close-modal") closeModal();
  if (action === "open-mood") moodModal();
  if (action === "select-mood") moodModal(mood);
  if (action === "add-medicine") medicineForm();
  if (action === "change-phase") {
    const medicine = state.medicines.find((item) => item.id === id);
    if (medicine) medicineForm(medicine, true);
  }
  if (action === "medicine-menu") {
    const medicine = state.medicines.find((item) => item.id === id);
    if (medicine) openModal(`<div class="eyebrow">YOUR TREATMENT</div><h2 id="modal-title">${escapeHtml(medicine.name)}</h2><p class="modal-lead">Update personal details or record a new prescribed treatment phase.</p><div class="action-stack"><button class="button button-outline" data-action="edit-medicine" data-id="${id}">Edit details</button><button class="button button-primary" data-action="change-phase" data-id="${id}">＋ Record treatment change</button><button class="quiet-action danger-text" data-action="remove-medicine" data-id="${id}">Remove from this device</button></div>`);
  }
  if (action === "edit-medicine") {
    const medicine = state.medicines.find((item) => item.id === id);
    if (medicine) medicineForm(medicine);
  }
  if (action === "remove-medicine") {
    state.medicines = state.medicines.filter((item) => item.id !== id);
    saveState(); closeModal(); render(); showToast("Medicine removed from this device.");
  }
  if (action === "stop-medicine") {
    const medicine = state.medicines.find((item) => item.id === id);
    const current = medicine?.phases?.at(-1);
    if (current && confirm("Mark this medicine as stopped in your personal record? This does not change your prescription.")) {
      current.status = "stopped"; current.endDate = todayKey(); saveState(); render(); showToast("Treatment history updated.");
    }
  }
  if (action === "record-dose") {
    state.doses[id] = { status: "taken", recordedAt: new Date().toISOString() };
    saveState(); render(); showToast("Dose recorded in your local history.");
  }
  if (action === "open-journal") journalModal();
  if (action === "add-symptom") symptomModal();
  if (action === "open-module") moduleModal(Number(module));
  if (action === "open-quote") quoteModal();
  if (action === "favorite-quote") {
    const quote = button.dataset.quoteValue;
    if (!state.favoriteQuotes.includes(quote)) state.favoriteQuotes.push(quote);
    saveState(); showToast("Message saved on this device.");
    quoteModalFor(quote);
  }
  if (action === "unfavorite-quote") {
    state.favoriteQuotes = state.favoriteQuotes.filter((quote) => quote !== button.dataset.quoteValue);
    saveState(); render(); showToast("Saved message removed.");
  }
  if (action === "block-quote") {
    const quote = button.dataset.quoteValue;
    if (!state.blockedQuotes.includes(quote)) state.blockedQuotes.push(quote);
    state.favoriteQuotes = state.favoriteQuotes.filter((item) => item !== quote);
    state.recentQuotes = state.recentQuotes.filter((item) => item !== quote);
    saveState(); closeModal(); render(); showToast("This message won’t be shown again.");
  }
  if (action === "open-safety") safetyModal();
  if (action === "add-contact") contactModal();
  if (action === "remove-contact") {
    state.contacts = state.contacts.filter((contact) => contact.id !== id);
    saveState(); render(); showToast("Contact removed.");
  }
  if (action === "prepare-message") {
    const contact = state.contacts[0];
    if (contact) window.location.href = `sms:${encodeURIComponent(contact.phone)}?body=${encodeURIComponent("I may need assistance. Please contact me as soon as possible.")}`;
  }
  if (action === "delete-data" && confirm("Permanently delete all Luhambo entries saved in this browser? This cannot be undone.")) {
    localStorage.removeItem(STORAGE_KEY); state = structuredClone(initialState); render(); showToast("Local data deleted.");
  }
  if (action === "add-time") {
    const container = button.closest(".time-inputs");
    if (container.querySelectorAll('input[type="time"]').length < 8) {
      const input = document.createElement("input"); input.type = "time"; input.name = "time"; input.setAttribute("aria-label", `Planned time ${container.querySelectorAll('input[type="time"]').length + 1}`);
      container.insertBefore(input, button);
    } else showToast("You can add up to eight planned times.");
  }
}

function handleSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  if (form.id === "mood-form") {
    const entry = { id: crypto.randomUUID(), date: todayKey(), mood: data.get("mood"), factors: data.getAll("factor"), note: String(data.get("note") || "").trim(), createdAt: new Date().toISOString() };
    state.moods = [entry, ...state.moods.filter((item) => item.date !== entry.date)]; saveState(); closeModal(); render(); showToast("Check-in saved on this device.");
  }
  if (form.id === "journal-form") {
    const prompt = document.getElementById("journal-prompt").value;
    const text = `${prompt ? `${prompt}\n\n` : ""}${String(data.get("text")).trim()}`;
    state.journal.unshift({ id: crypto.randomUUID(), date: todayKey(), text, createdAt: new Date().toISOString() }); saveState(); closeModal(); render(); showToast("Journal entry saved on this device.");
  }
  if (form.id === "symptom-form") {
    const item = { id: crypto.randomUUID(), name: String(data.get("name")).trim(), severity: Number(data.get("severity")), date: String(data.get("date")), time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), related: String(data.get("related") || ""), notes: String(data.get("notes") || "").trim(), createdAt: new Date().toISOString() };
    state.symptoms.unshift(item); saveState(); closeModal(); render(); showToast("Health note saved on this device.");
  }
  if (form.id === "contact-form") {
    state.contacts.push({ id: crypto.randomUUID(), name: String(data.get("name")).trim(), phone: String(data.get("phone")).trim() });
    saveState(); closeModal(); render(); showToast("Trusted contact saved on this device.");
  }
  if (form.id === "medicine-form") {
    const id = form.dataset.id || crypto.randomUUID();
    const existing = state.medicines.find((item) => item.id === id);
    const note = String(data.get("note") || "").trim();
    if (existing) {
      if (form.dataset.mode === "change") {
        const times = data.getAll("time").map(String).filter(Boolean);
        const phase = { dose: String(data.get("dose")).trim(), frequency: String(data.get("frequency") || "").trim(), startDate: String(data.get("startDate")), endDate: "", status: "active", times, note };
        const previous = existing.phases.at(-1);
        if (previous?.status === "active") { previous.status = "changed"; previous.endDate = phase.startDate; }
        existing.phases.push(phase);
      } else if (form.dataset.mode === "edit") {
        existing.strength = String(data.get("strength") || "");
        existing.form = String(data.get("form") || "");
      } else {
        const times = data.getAll("time").map(String).filter(Boolean);
        const phase = { dose: String(data.get("dose")).trim(), frequency: String(data.get("frequency") || "").trim(), startDate: String(data.get("startDate")), endDate: "", status: "active", times, note };
        existing.phases.push(phase);
      }
      existing.note = note;
    } else {
      const times = data.getAll("time").map(String).filter(Boolean);
      const phase = { dose: String(data.get("dose")).trim(), frequency: String(data.get("frequency") || "").trim(), startDate: String(data.get("startDate")), endDate: "", status: "active", times, note };
      state.medicines.push({ id, name: String(data.get("name")).trim(), strength: String(data.get("strength") || "").trim(), form: String(data.get("form") || ""), note: phase.note, phases: [phase] });
    }
    saveState(); closeModal(); render(); showToast(existing ? "Treatment history updated." : "Medicine added to your personal list.");
  }
}

function quoteModalFor(text) {
  const quote = quotes.find((item) => item.text === text);
  if (!quote) return;
  openModal(`<div class="eyebrow">A THOUGHT FOR YOU</div><h2 id="modal-title">A moment of recognition</h2><blockquote class="quote-large">“${escapeHtml(quote.text)}”</blockquote><span class="quote-category">${escapeHtml(quote.category)}</span><div class="modal-actions"><button class="button button-outline" data-action="close-modal">Close</button><button class="button button-outline" data-action="block-quote" data-quote-value="${escapeHtml(quote.text)}">Not for me</button><button class="button button-primary" data-action="favorite-quote" data-quote-value="${escapeHtml(quote.text)}">Saved ✓</button><button class="button button-primary" data-action="open-quote">Another thought</button></div><p class="safety-footnote">A small collection of original English messages. siSwati versions need professional translation and review.</p>`);
}

document.addEventListener("click", (event) => {
  const nav = event.target.closest("[data-page]");
  if (nav) { event.preventDefault(); navigate(nav.dataset.page); return; }
  const action = event.target.closest("[data-action]");
  if (action) handleAction(action);
  if (event.target === modalBackdrop) closeModal();
});
document.addEventListener("submit", handleSubmit);
document.getElementById("modal-close").addEventListener("click", closeModal);
document.getElementById("menu-button").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));
document.addEventListener("input", (event) => {
  if (event.target.id === "symptom-severity") document.getElementById("severity-value").textContent = event.target.value;
});
document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !modalBackdrop.hidden) closeModal(); });
render();
