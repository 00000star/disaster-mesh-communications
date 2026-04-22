const DB_NAME = "disaster-mesh-communications";
const DB_VERSION = 1;
const STORE = "workspace";
const WORKSPACE_KEY = "default";

const defaultWorkspace = {
  incident: {
    name: "Neighborhood outage coordination",
    area: "Local area",
    period: "Today 08:00-20:00",
    status: "Monitoring",
    updatedAt: new Date().toISOString(),
  },
  people: [
    {
      id: crypto.randomUUID(),
      name: "Household A",
      location: "North block",
      priority: "High",
      needs: "Needs water check-in and phone charging.",
      updatedAt: new Date().toISOString(),
    },
  ],
  supplies: [
    {
      id: crypto.randomUUID(),
      type: "Request",
      item: "Drinking water",
      quantity: "20 liters",
      urgency: "Critical",
      location: "Community hall",
      status: "Open",
      updatedAt: new Date().toISOString(),
    },
  ],
  tasks: [
    {
      id: crypto.randomUUID(),
      title: "Check on elderly residents near north block",
      owner: "Volunteer team 1",
      priority: "High",
      status: "Open",
      updatedAt: new Date().toISOString(),
    },
  ],
  radio: [
    {
      id: crypto.randomUUID(),
      channel: "FRS 3",
      purpose: "Neighborhood check-ins",
      checkin: "Every hour at :00",
      notes: "Keep messages short. Relay urgent needs to community hall.",
      updatedAt: new Date().toISOString(),
    },
  ],
  notes: [
    {
      id: crypto.randomUUID(),
      type: "Route",
      place: "Main road bridge",
      detail: "Passable by foot. Avoid heavy vehicles until inspected.",
      confidence: "Unverified",
      updatedAt: new Date().toISOString(),
    },
  ],
};

let db;
let workspace;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getWorkspace() {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, "readonly");
    const request = transaction.objectStore(STORE).get(WORKSPACE_KEY);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function saveWorkspace() {
  workspace.incident.updatedAt = new Date().toISOString();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, "readwrite");
    const request = transaction.objectStore(STORE).put(workspace, WORKSPACE_KEY);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

function formatTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function minutesSince(value) {
  return Math.floor((Date.now() - new Date(value).getTime()) / 60000);
}

function isStale(item) {
  return minutesSince(item.updatedAt) > 240;
}

function normalizeClass(value) {
  return String(value || "")
    .toLowerCase()
    .replaceAll(" ", "-");
}

function emptyState(text) {
  const node = document.createElement("p");
  node.className = "empty-state";
  node.textContent = text;
  return node;
}

function buildDefinitionList(fields) {
  const dl = document.createElement("dl");
  for (const [label, value] of fields) {
    if (!value) continue;
    const row = document.createElement("div");
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = label;
    dd.textContent = value;
    row.append(dt, dd);
    dl.append(row);
  }
  return dl;
}

function renderCards(collection, containerId, cardConfig) {
  const container = $(containerId);
  container.replaceChildren();

  if (collection.length === 0) {
    container.append(emptyState(cardConfig.empty));
    return;
  }

  for (const item of collection) {
    const template = $("#item-template").content.cloneNode(true);
    const card = template.querySelector(".data-card");
    const pill = template.querySelector(".pill");
    const title = template.querySelector("h3");
    const dl = template.querySelector("dl");
    const timestamp = template.querySelector(".timestamp");
    const removeButton = template.querySelector(".delete-button");
    const status = cardConfig.status(item);

    pill.textContent = status;
    pill.classList.add(normalizeClass(status));
    title.textContent = cardConfig.title(item);
    dl.replaceWith(buildDefinitionList(cardConfig.fields(item)));
    timestamp.textContent = `${isStale(item) ? "Stale - " : "Updated "} ${formatTime(item.updatedAt)}`;
    removeButton.addEventListener("click", async () => {
      workspace[cardConfig.key] = workspace[cardConfig.key].filter((entry) => entry.id !== item.id);
      await saveWorkspace();
      render();
    });

    container.append(card);
  }
}

function compactItem(title, meta) {
  const node = document.createElement("div");
  node.className = "compact-item";
  const strong = document.createElement("strong");
  const span = document.createElement("span");
  strong.textContent = title;
  span.textContent = meta;
  node.append(strong, span);
  return node;
}

function renderCompactList(containerId, items, emptyText, getTitle, getMeta) {
  const container = $(containerId);
  container.replaceChildren();
  if (items.length === 0) {
    container.append(emptyState(emptyText));
    return;
  }
  for (const item of items.slice(0, 5)) {
    container.append(compactItem(getTitle(item), getMeta(item)));
  }
}

function renderNotes() {
  const container = $("#notes-list");
  container.replaceChildren();

  if (workspace.notes.length === 0) {
    container.append(emptyState("No local map notes recorded yet."));
    return;
  }

  for (const note of workspace.notes) {
    const card = document.createElement("article");
    card.className = "map-note";
    const header = document.createElement("div");
    header.className = "card-header";
    const pill = document.createElement("span");
    pill.className = `pill ${normalizeClass(note.confidence)}`;
    pill.textContent = note.confidence;
    const removeButton = document.createElement("button");
    removeButton.className = "delete-button";
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", async () => {
      workspace.notes = workspace.notes.filter((entry) => entry.id !== note.id);
      await saveWorkspace();
      render();
    });
    header.append(pill, removeButton);

    const title = document.createElement("h3");
    title.textContent = `${note.type}: ${note.place}`;
    const detail = document.createElement("p");
    detail.textContent = note.detail || "No detail recorded.";
    const timestamp = document.createElement("p");
    timestamp.className = "timestamp";
    timestamp.textContent = `${isStale(note) ? "Stale - " : "Updated "} ${formatTime(note.updatedAt)}`;

    card.append(header, title, detail, timestamp);
    container.append(card);
  }
}

function renderDashboard() {
  const openSupplies = workspace.supplies.filter((entry) => entry.type === "Request" && entry.status !== "Done");
  const openTasks = workspace.tasks.filter((entry) => entry.status !== "Done");
  const priorityPeople = workspace.people.filter((entry) => ["High", "Urgent"].includes(entry.priority));
  const criticalSupplies = openSupplies.filter((entry) => entry.urgency === "Critical");
  const staleTasks = openTasks.filter(isStale);

  $("#people-count").textContent = workspace.people.length;
  $("#open-supplies-count").textContent = openSupplies.length;
  $("#open-tasks-count").textContent = openTasks.length;
  $("#radio-count").textContent = workspace.radio.length;

  $("#priority-people").textContent =
    priorityPeople.length > 0 ? `${priorityPeople.length} high-priority people or households need review.` : "No priority needs recorded.";
  $("#critical-supplies").textContent =
    criticalSupplies.length > 0 ? `${criticalSupplies.length} critical supply request(s) are open.` : "No critical supply needs recorded.";
  $("#stale-tasks").textContent =
    staleTasks.length > 0 ? `${staleTasks.length} open task(s) need re-checking.` : "No stale tasks detected.";
  $("#primary-radio").textContent =
    workspace.radio.length > 0 ? `${workspace.radio[0].channel}: ${workspace.radio[0].purpose}` : "No radio plan recorded.";

  renderCompactList(
    "#urgent-task-list",
    openTasks.sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority)),
    "No open tasks recorded.",
    (item) => item.title,
    (item) => `${item.priority} - ${item.status} - ${item.owner || "Unassigned"}`,
  );

  renderCompactList(
    "#supply-priority-list",
    openSupplies.sort((a, b) => priorityRank(b.urgency) - priorityRank(a.urgency)),
    "No open supply requests recorded.",
    (item) => `${item.item} (${item.quantity || "quantity unknown"})`,
    (item) => `${item.urgency} - ${item.location || "Location unknown"}`,
  );

  renderCompactList(
    "#recent-note-list",
    [...workspace.notes].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)),
    "No map notes recorded.",
    (item) => `${item.type}: ${item.place}`,
    (item) => `${item.confidence} - ${formatTime(item.updatedAt)}`,
  );
}

function priorityRank(value) {
  return { Critical: 3, Urgent: 3, High: 2, Blocked: 2, Routine: 1, Standard: 1 }[value] || 0;
}

function renderIncidentForm() {
  const form = $("#incident-form");
  form.elements.name.value = workspace.incident.name || "";
  form.elements.area.value = workspace.incident.area || "";
  form.elements.period.value = workspace.incident.period || "";
  form.elements.status.value = workspace.incident.status || "Monitoring";
}

function render() {
  renderIncidentForm();
  renderDashboard();
  renderCards(workspace.people, "#people-list", {
    key: "people",
    empty: "No people or households recorded yet.",
    status: (item) => item.priority,
    title: (item) => item.name,
    fields: (item) => [
      ["Location", item.location],
      ["Needs", item.needs],
    ],
  });
  renderCards(workspace.supplies, "#supplies-list", {
    key: "supplies",
    empty: "No supply requests or offers recorded yet.",
    status: (item) => item.urgency,
    title: (item) => `${item.type}: ${item.item}`,
    fields: (item) => [
      ["Quantity", item.quantity],
      ["Location", item.location],
      ["Status", item.status],
    ],
  });
  renderCards(workspace.tasks, "#tasks-list", {
    key: "tasks",
    empty: "No tasks recorded yet.",
    status: (item) => item.status === "Blocked" ? "Blocked" : item.priority,
    title: (item) => item.title,
    fields: (item) => [
      ["Owner", item.owner],
      ["Status", item.status],
      ["Priority", item.priority],
    ],
  });
  renderCards(workspace.radio, "#radio-list", {
    key: "radio",
    empty: "No radio channels recorded yet.",
    status: () => "Channel",
    title: (item) => item.channel,
    fields: (item) => [
      ["Purpose", item.purpose],
      ["Check-in", item.checkin],
      ["Notes", item.notes],
    ],
  });
  renderNotes();
}

function getFormData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function addEntry(formId, key, transform = (values) => values) {
  $(formId).addEventListener("submit", async (event) => {
    event.preventDefault();
    const values = transform(getFormData(event.currentTarget));
    workspace[key].unshift({
      id: crypto.randomUUID(),
      ...values,
      updatedAt: new Date().toISOString(),
    });
    event.currentTarget.reset();
    await saveWorkspace();
    render();
  });
}

function setupForms() {
  $("#incident-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    workspace.incident = {
      ...workspace.incident,
      ...getFormData(event.currentTarget),
      updatedAt: new Date().toISOString(),
    };
    await saveWorkspace();
    render();
  });

  addEntry("#people-form", "people");
  addEntry("#supplies-form", "supplies", (values) => ({ ...values, status: "Open" }));
  addEntry("#tasks-form", "tasks");
  addEntry("#radio-form", "radio");
  addEntry("#notes-form", "notes");
}

function setupTabs() {
  $$(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      $$(".tab").forEach((item) => item.classList.toggle("active", item === tab));
      $$(".view").forEach((view) => view.classList.toggle("active", view.id === `${tab.dataset.view}-view`));
    });
  });
}

function setupExportImport() {
  $("#export-button").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `disaster-mesh-${date}.json`;
    link.click();
    URL.revokeObjectURL(url);
  });

  $("#import-file").addEventListener("change", async (event) => {
    const [file] = event.target.files;
    if (!file) return;
    const imported = JSON.parse(await file.text());
    workspace = validateWorkspace(imported);
    await saveWorkspace();
    render();
    event.target.value = "";
  });

  $("#print-button").addEventListener("click", () => window.print());
}

function validateWorkspace(candidate) {
  const collections = ["people", "supplies", "tasks", "radio", "notes"];
  const next = {
    incident: { ...defaultWorkspace.incident, ...(candidate.incident || {}) },
  };
  for (const key of collections) {
    next[key] = Array.isArray(candidate[key]) ? candidate[key] : [];
  }
  return next;
}

async function setupServiceWorker() {
  if ("serviceWorker" in navigator) {
    await navigator.serviceWorker.register("./service-worker.js");
  }
}

async function init() {
  db = await openDb();
  workspace = validateWorkspace((await getWorkspace()) || defaultWorkspace);
  setupForms();
  setupTabs();
  setupExportImport();
  render();
  setupServiceWorker().catch(() => {});
}

init().catch((error) => {
  document.body.innerHTML = `<main class="app-shell"><p class="empty-state">Failed to start app: ${error.message}</p></main>`;
});
