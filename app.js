
const $ = (id) => document.getElementById(id);

let db = {
  monsties: [],
  monsters: [],
  genes: [],
  eggs: [],
  weapons: [],
  armor: [],
  items: []
};

let currentPage = "dashboard";
let searchText = "";
let filterElement = "All";

const saved = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

let collection = saved("mhs2_collection", []);
let favorites = saved("mhs2_favorites", []);

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[c]);
}

async function loadDatabase() {
  try {
    const response = await fetch("data.json");
    if (!response.ok) throw new Error("Database unavailable");

    db = await response.json();
    render();
  } catch (error) {
    $("content").innerHTML =
      "<div class='result'>Database belum dapat dimuat. Jalankan website melalui server lokal atau HTTPS, bukan file://.</div>";
  }
}

function navigate(page) {
  currentPage = page;

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.classList.toggle(
      "active",
      btn.dataset.page === page
    );
  });

  searchText = "";
  filterElement = "All";
  render();
}

$("navigation").addEventListener("click", event => {
  const button = event.target.closest("[data-page]");
  if (button) navigate(button.dataset.page);
});

function updateStats() {
  $("monstieCount").textContent = db.monsties.length;
  $("geneCount").textContent = db.genes.length;
  $("ownedCount").textContent = collection.length;
}

function card(item, category) {
  const name = item.name || item.region || "Unknown";

  const detail = Object.entries(item)
    .filter(([key]) => !["id", "name"].includes(key))
    .map(([key, value]) =>
      `<span class="tag">${escapeHTML(key)}: ${escapeHTML(value)}</span>`
    ).join("");

  const owned = collection.includes(name);
  const favorite = favorites.includes(name);

  return `
    <article class="card">
      <h3>${escapeHTML(name)}</h3>
      <p>${detail}</p>
      ${category === "monsties" ? `
        <label>
          <input type="checkbox"
            data-owned="${escapeHTML(name)}"
            ${owned ? "checked" : ""}>
          Collected
        </label>
        <button class="action-btn"
          data-favorite="${escapeHTML(name)}">
          ${favorite ? "★ Favorite" : "☆ Favorite"}
        </button>
      ` : ""}
    </article>
  `;
}

function renderDashboard() {
  return `
    <h2 class="section-title">Hunter's Dashboard</h2>
    <div class="result">
      <h3>Welcome, Rider!</h3>
      <p>Explore the world of Monster Hunter Stories 2.</p>
      <p>Monstie collection: ${collection.length} / ${db.monsties.length}</p>
      <div class="progress">
        <div class="progress-bar" style="width:${
          db.monsties.length
            ? Math.min(100, collection.length / db.monsties.length * 100)
            : 0
        }%"></div>
      </div>
    </div>
    <div class="card-grid">
      ${[
        ["🐉", "Monsties", db.monsties.length],
        ["🧬", "Genes", db.genes.length],
        ["👹", "Monsters", db.monsters.length],
        ["⚔️", "Weapons", db.weapons.length],
        ["🛡️", "Armor", db.armor.length],
        ["🎒", "Items", db.items.length]
      ].map(x => `
        <div class="card">
          <h3>${x[0]} ${x[1]}</h3>
          <strong>${x[2]}</strong>
          <p>Database entries</p>
        </div>
      `).join("")}
    </div>
  `;
}

function renderCatalog(category, title) {
  const entries = db[category] || [];

  return `
    <h2 class="section-title">${title}</h2>
    <div class="toolbar">
      <input id="searchInput" placeholder="Search ${title}..."
        value="${escapeHTML(searchText)}">
      ${category === "monsties" ? `
        <select id="elementFilter">
          ${["All", "Fire", "Water", "Ice", "Thunder", "Non-element"]
            .map(x => `<option ${filterElement === x ? "selected" : ""}>${x}</option>`)
            .join("")}
        </select>
      ` : ""}
    </div>
    <div id="catalogResults" class="card-grid"></div>
  `;
}

function refreshCatalog(category) {
  const entries = db[category] || [];
  const results = entries.filter(item => {
    const text = Object.values(item).join(" ").toLowerCase();
    const matchesSearch = text.includes(searchText.toLowerCase());
    const matchesElement =
      category !== "monsties" ||
      filterElement === "All" ||
      item.element === filterElement;

    return matchesSearch && matchesElement;
  });

  $("catalogResults").innerHTML = results.length
    ? results.map(item => card(item, category)).join("")
    : "<p>No entries found.</p>";
}

function renderCollection() {
  return `
    <h2 class="section-title">My Monstie Collection</h2>
    <div class="result">
      <h3>${collection.length} / ${db.monsties.length} Collected</h3>
      <div class="progress">
        <div class="progress-bar" style="width:${
          db.monsties.length
            ? collection.length / db.monsties.length * 100
            : 0
        }%"></div>
      </div>
    </div>
    <div class="card-grid">
      ${db.monsties.map(m => `
        <div class="check-row">
          <input type="checkbox"
            data-owned="${escapeHTML(m.name)}"
            ${collection.includes(m.name) ? "checked" : ""}>
          <span>${escapeHTML(m.name)}</span>
        </div>
      `).join("")}
    </div>
    <button class="action-btn" id="exportCollection">
      Export Collection JSON
    </button>
  `;
}

function renderEggs() {
  return `
    <h2 class="section-title">Egg Location Guide</h2>
    <div class="card-grid">
      ${(db.eggs || []).map(x => card(x, "eggs")).join("")}
    </div>
  `;
}

const geneOptions = [
  ...new Set(db.genes.map(g => g.name)),
  "Empty"
];

const bingoLines = [
  [0,1,2], [3,4,5], [6,7,8],
  [0,3,6], [1,4,7], [2,5,8],
  [0,4,8], [2,4,6]
];

function renderBuilder() {
  return `
    <h2 class="section-title">Gene Bingo Builder</h2>
    <p>Select nine genes and calculate matching lines.</p>
    <div class="gene-board">
      ${Array.from({length: 9}, (_, i) => `
        <div class="gene-cell">
          <select class="gene-select" data-index="${i}">
            <option value="">Empty</option>
            ${db.genes.map(g => `
              <option value="${escapeHTML(g.name)}">${escapeHTML(g.name)}</option>
            `).join("")}
          </select>
        </div>
      `).join("")}
    </div>
    <button class="action-btn" id="calculateBingo">
      Calculate Bingo
    </button>
    <div id="bingoResult" class="result">
      Choose genes to begin.
    </div>
  `;
}

function calculateBingo() {
  const selects = [...document.querySelectorAll(".gene-select")];

  const board = selects.map(select =>
    db.genes.find(g => g.name === select.value)
  );

  let elementBingo = 0;
  let attackBingo = 0;

  bingoLines.forEach(line => {
    const genes = line.map(i => board[i]);

    if (genes.some(g => !g)) return;

    if (genes.every(g => g.element &&
      g.element === genes[0].element)) {
      elementBingo++;
    }

    if (genes.every(g => g.attack &&
      g.attack === genes[0].attack)) {
      attackBingo++;
    }
  });

  $("bingoResult").innerHTML = `
    <h3>Gene Bingo Result</h3>
    <p>Element matching lines: ${elementBingo}</p>
    <p>Attack matching lines: ${attackBingo}</p>
    <strong>Total matching lines: ${elementBingo + attackBingo}</strong>
  `;
}

function renderBuilds() {
  const types = ["Power", "Speed", "Technical"];

  return `
    <h2 class="section-title">Monstie Build Guide</h2>
    <p>Find Monsties by attack type.</p>
    <div class="card-grid">
      ${types.map(type => `
        <div class="card">
          <h3>${type} Build</h3>
          <p>${db.monsties.filter(m => m.attack === type)
            .map(m => escapeHTML(m.name)).join(", ") || "No entries yet."}</p>
        </div>
      `).join("")}
    </div>
  `;
}

function render() {
  updateStats();

  const content = $("content");

  const catalogs = {
    monsties: "Monstie Encyclopedia",
    monsters: "Monster Encyclopedia",
    genes: "Gene Database",
    weapons: "Weapon Database",
    armor: "Armor Database",
    items: "Item Database"
  };

  if (currentPage === "dashboard") {
    content.innerHTML = renderDashboard();
  } else if (catalogs[currentPage]) {
    content.innerHTML = renderCatalog(
      currentPage,
      catalogs[currentPage]
    );
    refreshCatalog(currentPage);
  } else if (currentPage === "collection") {
    content.innerHTML = renderCollection();
  } else if (currentPage === "eggs") {
    content.innerHTML = renderEggs();
  } else if (currentPage === "builder") {
    content.innerHTML = renderBuilder();
  } else if (currentPage === "builds") {
    content.innerHTML = renderBuilds();
  }
}

$("content").addEventListener("input", event => {
  if (event.target.id === "searchInput") {
    searchText = event.target.value;
    refreshCatalog(currentPage);
  }
});

$("content").addEventListener("change", event => {
  if (event.target.id === "elementFilter") {
    filterElement = event.target.value;
    refreshCatalog(currentPage);
  }

  const name = event.target.dataset.owned;

  if (name) {
    collection = event.target.checked
      ? [...new Set([...collection, name])]
      : collection.filter(x => x !== name);

    save("mhs2_collection", collection);
    render();
  }
});

$("content").addEventListener("click", event => {
  const favoriteName = event.target.dataset.favorite;

  if (favoriteName) {
    favorites = favorites.includes(favoriteName)
      ? favorites.filter(x => x !== favoriteName)
      : [...favorites, favoriteName];

    save("mhs2_favorites", favorites);
    render();
  }

  if (event.target.id === "calculateBingo") {
    calculateBingo();
  }

  if (event.target.id === "exportCollection") {
    const blob = new Blob(
      [JSON.stringify(collection, null, 2)],
      {type: "application/json"}
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mhs2-collection.json";
    a.click();
    URL.revokeObjectURL(url);
  }
});

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(console.error);
  });
}

window.addEventListener("online", updateConnection);
window.addEventListener("offline", updateConnection);

function updateConnection() {
  $("connection").textContent = navigator.onLine
    ? "● ONLINE"
    : "● OFFLINE";
}

updateConnection();
loadDatabase();
