const matrix = document.querySelector("#heroMatrix");
const demo = "RAHASIA";
for (let i = 0; i < 21; i++) {
  const cell = document.createElement("div");
  cell.className = "matrix-cell";
  cell.textContent = i < demo.length ? demo[i] : "·";
  matrix.appendChild(cell);
}

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.classList.add("visible");
  });
}, { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

const tabs = document.querySelectorAll(".tab");
const plainText = document.querySelector("#plainText");
const keyInput = document.querySelector("#keyInput");
const keyLabel = document.querySelector("#keyLabel");
const modeSelect = document.querySelector("#modeSelect");
const resultText = document.querySelector("#resultText");
const runButton = document.querySelector("#runButton");
const copyButton = document.querySelector("#copyButton");
const processStatus = document.querySelector("#processStatus");
const processMap = document.querySelector("#processMap");
const charCount = document.querySelector("#charCount");
const swapButton = document.querySelector("#swapButton");
const menuButton = document.querySelector("#menuButton");
const nav = document.querySelector(".nav-shell nav");
const methodCards = document.querySelectorAll(".method-card");
const matrixPlay = document.querySelector("#matrixPlay");
const randomButton = document.querySelector("#randomButton");
const autoProcess = document.querySelector("#autoProcess");
const themeButton = document.querySelector("#themeButton");
const cursorGlow = document.querySelector("#cursorGlow");
const scrollProgress = document.querySelector("#scrollProgress");
let method = "columnar";
let autoMode = true;
let historyEntries = [];
try {
  historyEntries = JSON.parse(sessionStorage.getItem("transcipher-history") || "[]");
} catch {
  historyEntries = [];
}

function selectMethod(selectedMethod) {
  method = selectedMethod;
  tabs.forEach((tab) => {
    const isActive = tab.dataset.method === selectedMethod;
    tab.classList.toggle("active", isActive);
    tab.setAttribute("aria-selected", isActive ? "true" : "false");
  });
  methodCards.forEach((card) => {
    card.classList.toggle("active", card.dataset.method === selectedMethod);
  });
  keyLabel.textContent = selectedMethod === "rail" ? "JUMLAH RAIL" : "KUNCI";
  keyInput.value = selectedMethod === "rail" ? "3" : "KUNCI";
  processStatus.classList.remove("error");
  processStatus.querySelector("span").textContent = "SIAP DIPROSES";
  updateProcessMap(plainText.value);
  updateAnalysis();
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => selectMethod(tab.dataset.method));
});

methodCards.forEach((card) => {
  card.addEventListener("click", () => {
    selectMethod(card.dataset.method);
    document.querySelector("#simulator").scrollIntoView({ behavior: "smooth" });
  });
});

function columnarEncrypt(text, key) {
  const cleanKey = key.toUpperCase().replace(/[^A-Z]/g, "");
  if (!cleanKey) return "Kunci harus mengandung huruf A-Z.";
  const cleanText = text.toUpperCase().replace(/\n/g, " ");
  const columns = cleanKey.length;
  const sorted = cleanKey.split("").map((character, index) => ({ character, index }))
    .sort((a, b) => a.character.localeCompare(b.character) || a.index - b.index);

  let output = "";
  sorted.forEach(({ index }) => {
    for (let row = index; row < cleanText.length; row += columns) {
      output += cleanText[row] ?? "";
    }
  });
  return output;
}

function columnarDecrypt(text, key) {
  const cleanKey = key.toUpperCase().replace(/[^A-Z]/g, "");
  if (!cleanKey) return "Kunci harus mengandung huruf A-Z.";
  const cleanText = text.toUpperCase().replace(/\n/g, " ");
  const columns = cleanKey.length;
  const rows = Math.ceil(cleanText.length / columns);
  const sorted = cleanKey.split("").map((character, index) => ({ character, index }))
    .sort((a, b) => a.character.localeCompare(b.character) || a.index - b.index);

  const lengths = Array(columns).fill(rows);
  const remainder = cleanText.length % columns;
  for (let i = 0; i < columns; i++) {
    if (i >= remainder && remainder !== 0) lengths[i] = rows - 1;
  }

  const grid = Array(columns).fill("");
  let cursor = 0;
  sorted.forEach(({ index }) => {
    grid[index] = cleanText.slice(cursor, cursor + lengths[index]);
    cursor += lengths[index];
  });

  let output = "";
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) output += grid[column][row] || "";
  }
  return output;
}

function railEncrypt(text, rails) {
  if (rails < 2) return "Jumlah rail minimal 2.";
  const cleanText = text.toUpperCase().replace(/\n/g, " ");
  const rows = Array.from({ length: rails }, () => []);
  let rail = 0;
  let direction = 1;
  [...cleanText].forEach((character) => {
    rows[rail].push(character);
    rail += direction;
    if (rail === rails - 1 || rail === 0) direction *= -1;
  });
  return rows.map((row) => row.join("")).join("");
}

function railDecrypt(text, rails) {
  if (rails < 2) return "Jumlah rail minimal 2.";
  const cleanText = text.toUpperCase().replace(/\n/g, " ");
  const pattern = Array(cleanText.length).fill(0);
  let rail = 0;
  let direction = 1;
  for (let i = 0; i < cleanText.length; i++) {
    pattern[i] = rail;
    rail += direction;
    if (rail === rails - 1 || rail === 0) direction *= -1;
  }

  const counts = Array(rails).fill(0);
  pattern.forEach((row) => counts[row]++);
  const rows = [];
  let cursor = 0;
  counts.forEach((count) => {
    rows.push(cleanText.slice(cursor, cursor + count).split(""));
    cursor += count;
  });

  const indexes = Array(rails).fill(0);
  let output = "";
  pattern.forEach((row) => {
    output += rows[row][indexes[row]++];
  });
  return output;
}

runButton.addEventListener("click", () => {
  const text = plainText.value.trim();
  if (!text) {
    resultText.textContent = "Masukkan teks terlebih dahulu.";
    processStatus.classList.add("error");
    processStatus.querySelector("span").textContent = "INPUT TIDAK BOLEH KOSONG";
    updateProcessMap("");
    return;
  }
  const mode = modeSelect.value;
  if (method === "rail") {
    const rails = parseInt(keyInput.value, 10);
    if (!Number.isInteger(rails) || rails < 2 || rails > 20) {
      resultText.textContent = "Jumlah rail harus berupa angka dari 2 sampai 20.";
      processStatus.classList.add("error");
      processStatus.querySelector("span").textContent = "KUNCI TIDAK VALID";
      updateProcessMap(text);
      return;
    }
    resultText.textContent = mode === "encrypt"
      ? railEncrypt(text, rails)
      : railDecrypt(text, rails);
  } else {
    const key = keyInput.value.trim();
    if (!/[A-Z]/i.test(key)) {
      resultText.textContent = "Kunci harus mengandung huruf A-Z.";
      processStatus.classList.add("error");
      processStatus.querySelector("span").textContent = "KUNCI TIDAK VALID";
      updateProcessMap(text);
      return;
    }
    resultText.textContent = mode === "encrypt"
      ? columnarEncrypt(text, key)
      : columnarDecrypt(text, key);
  }
  processStatus.classList.remove("error");
  processStatus.querySelector("span").textContent =
    mode === "encrypt" ? "PENGODEAN BERHASIL" : "PENGURAIAN BERHASIL";
  updateProcessMap(resultText.textContent);
  addHistoryEntry(method, mode, text, resultText.textContent);
});

copyButton.addEventListener("click", async () => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(resultText.textContent);
    } else {
      const helper = document.createElement("textarea");
      helper.value = resultText.textContent;
      document.body.appendChild(helper);
      helper.select();
      document.execCommand("copy");
      helper.remove();
    }
  } catch {
    processStatus.classList.add("error");
    processStatus.querySelector("span").textContent = "TIDAK DAPAT MENYALIN";
    return;
  }
  copyButton.style.borderColor = "var(--green)";
  processStatus.classList.remove("error");
  processStatus.querySelector("span").textContent = "HASIL DISALIN";
  setTimeout(() => copyButton.style.borderColor = "", 700);
});

function addHistoryEntry(usedMethod, mode, input, output) {
  if (!output || output.startsWith("Masukkan") || output.includes("harus")) return;
  historyEntries.unshift({
    usedMethod,
    mode,
    input,
    output,
    time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
  });
  historyEntries = historyEntries.slice(0, 6);
  sessionStorage.setItem("transcipher-history", JSON.stringify(historyEntries));
  renderHistory();
}

function renderHistory() {
  const list = document.querySelector("#historyList");
  list.replaceChildren();
  if (!historyEntries.length) {
    const empty = document.createElement("span");
    empty.className = "empty-history";
    empty.textContent = "Belum ada hasil";
    list.appendChild(empty);
    return;
  }
  historyEntries.forEach((entry, index) => {
    const item = document.createElement("div");
    item.className = "history-item";

    const label = document.createElement("b");
    label.textContent = `${entry.time} / ${entry.mode === "encrypt" ? "KODE" : "URAI"}`;
    const output = document.createElement("span");
    output.textContent = entry.output;
    output.title = entry.output;
    const restore = document.createElement("button");
    restore.type = "button";
    restore.textContent = "↗";
    restore.title = "Gunakan hasil ini";
    restore.addEventListener("click", () => {
      plainText.value = entry.output;
      selectMethod(entry.usedMethod);
      modeSelect.value = entry.mode === "encrypt" ? "decrypt" : "encrypt";
      plainText.dispatchEvent(new Event("input"));
      document.querySelector("#simulator").scrollIntoView({ behavior: "smooth" });
    });

    item.append(label, output, restore);
    list.appendChild(item);
  });
}

document.querySelector("#clearHistory").addEventListener("click", () => {
  historyEntries = [];
  sessionStorage.removeItem("transcipher-history");
  renderHistory();
});

document.querySelector("#exportButton").addEventListener("click", () => {
  const value = resultText.textContent.trim();
  if (!value) return;
  const report = [
    "TRANSCIPHER // TRANSPOSITION CIPHER",
    `METODE: ${method === "rail" ? "RAIL FENCE" : "COLUMNAR TRANSPOSITION"}`,
    `MODE: ${modeSelect.value === "encrypt" ? "KODEKAN" : "URAIKAN"}`,
    `KUNCI: ${keyInput.value}`,
    `TEKS MASUKAN: ${plainText.value}`,
    `HASIL: ${value}`,
  ].join("\n");
  const blob = new Blob([report], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `transcipher-${Date.now()}.txt`;
  link.click();
  URL.revokeObjectURL(url);
});

document.querySelector("#compareButton").addEventListener("click", () => {
  const text = plainText.value.trim();
  if (!text) {
    processStatus.classList.add("error");
    processStatus.querySelector("span").textContent = "INPUT TIDAK BOLEH KOSONG";
    return;
  }
  const columnarKey = /[A-Z]/i.test(keyInput.value)
    ? keyInput.value.trim()
    : "TRANSCIPHER";
  const rails = parseInt(keyInput.value, 10);
  const columnarValue = /[A-Z]/i.test(columnarKey)
    ? columnarEncrypt(text, columnarKey)
    : "KUNCI TRANSPOSISI KOLOM TIDAK VALID";
  const railValue = Number.isInteger(rails) && rails >= 2 && rails <= 20
    ? railEncrypt(text, rails)
    : railEncrypt(text, 3);

  document.querySelector("#comparisonOutput").hidden = false;
  document.querySelector("#columnarComparison").textContent = columnarValue;
  document.querySelector("#railComparison").textContent = railValue;
  document.querySelector("#comparisonOutput").scrollIntoView({ behavior: "smooth", block: "nearest" });
});

function updateProcessMap(text) {
  processMap.replaceChildren();
  [...text.toUpperCase().replace(/\s/g, "")].slice(0, 24).forEach((character) => {
    const cell = document.createElement("span");
    cell.textContent = character;
    processMap.appendChild(cell);
  });
}

plainText.addEventListener("input", () => {
  const length = plainText.value.length;
  charCount.textContent = `${length} KARAKTER`;
  updateProcessMap(plainText.value);
});

swapButton.addEventListener("click", () => {
  const result = resultText.textContent.trim();
  if (!result || processStatus.classList.contains("error")) return;
  plainText.value = resultText.textContent;
  plainText.dispatchEvent(new Event("input"));
  modeSelect.value = modeSelect.value === "encrypt" ? "decrypt" : "encrypt";
  plainText.focus();
});

menuButton.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", open ? "true" : "false");
});

document.querySelectorAll(".nav-shell nav a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  });
});

const sections = ["beranda", "konsep", "analisis", "simulator"]
  .map((id) => document.getElementById(id));
const navLinks = [...document.querySelectorAll(".nav-shell nav a")];
const navObserver = new IntersectionObserver((entries) => {
  const visible = entries
    .filter((entry) => entry.isIntersecting)
    .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
  if (!visible) return;
  navLinks.forEach((link) => {
    link.classList.toggle("active", link.getAttribute("href") === `#${visible.target.id}`);
  });
}, { threshold: [0.2, 0.45, 0.7] });
sections.forEach((section) => navObserver.observe(section));

charCount.textContent = `${plainText.value.length} KARAKTER`;
updateProcessMap(plainText.value);
renderHistory();

function animateHeroMatrix() {
  const text = plainText.value.toUpperCase().replace(/\s/g, "");
  const sample = (text || "RAHASIA").split("");
  [...document.querySelectorAll(".matrix-cell")].forEach((cell, index) => {
    cell.style.opacity = "0";
    setTimeout(() => {
      cell.textContent = sample[index % sample.length] || "·";
      cell.style.transition = "opacity .18s, border-color .18s";
      cell.style.opacity = "1";
    }, index * 28);
  });
  setTimeout(() => matrixPlay.textContent = "LANGSUNG ↻", 700);
}

matrixPlay.addEventListener("click", () => {
  matrixPlay.textContent = "PROSES...";
  animateHeroMatrix();
});

const stepDetails = [
  ["02.1 // SUSUN MATRIKS", "Isi teks disusun menjadi baris matriks agar posisi setiap karakter dapat dilacak secara deterministik.", "RAHASIA"],
  ["02.2 // URUTAN BACA", "Urutan kolom ditentukan oleh kunci atau jalur zig-zag tanpa mengubah karakter asli.", "URTAN"],
  ["02.3 // HASIL TEKS TERKODE", "Karakter dibaca kembali dalam urutan baru untuk menghasilkan teks terkode.", "SASRAI"],
  ["02.4 // INVERSI TEKS", "Mode dekripsi mengembalikan karakter ke matriks asal menggunakan kunci yang sama.", "BALIK"],
];

const stepDetail = document.querySelector("#stepDetail");
document.querySelectorAll(".step").forEach((step) => {
  step.addEventListener("click", () => {
    document.querySelectorAll(".step").forEach((item) => item.classList.remove("active"));
    step.classList.add("active");
    const [label, description, sample] = stepDetails[Number(step.dataset.step) - 1];
    stepDetail.querySelector("span").textContent = label;
    stepDetail.querySelector("p").textContent = description;
    stepDetail.querySelectorAll("i").forEach((cell, index) => {
      cell.textContent = sample[index] || "·";
    });
  });
});

function calculateEntropy(text) {
  if (!text) return 0;
  const counts = {};
  [...text.toUpperCase()].forEach((character) => counts[character] = (counts[character] || 0) + 1);
  return -Object.values(counts).reduce((sum, count) => {
    const probability = count / text.length;
    return sum + probability * Math.log2(probability);
  }, 0);
}

function updateAnalysis() {
  const text = plainText.value.toUpperCase();
  const clean = text.replace(/\s/g, "");
  document.querySelector("#lengthSignal").textContent = clean.length;
  document.querySelector("#lengthBars").replaceChildren();
  [...clean].slice(0, 18).forEach((character, index) => {
    const bar = document.createElement("i");
    bar.style.height = `${18 + ((character.charCodeAt(0) + index * 7) % 82)}%`;
    document.querySelector("#lengthBars").appendChild(bar);
  });

  const counts = {};
  [...clean].forEach((character) => counts[character] = (counts[character] || 0) + 1);
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const chart = document.querySelector("#frequencyChart");
  chart.replaceChildren();
  entries.forEach(([character, count]) => {
    const bar = document.createElement("i");
    bar.style.height = `${Math.max(12, count / Math.max(...entries.map((entry) => entry[1])) * 100)}%`;
    const label = document.createElement("span");
    label.textContent = character;
    bar.appendChild(label);
    chart.appendChild(bar);
  });

  const entropy = calculateEntropy(clean);
  const percent = Math.min(100, Math.round(entropy / 4.7 * 100));
  document.querySelector("#entropyValue").textContent = entropy.toFixed(2);
  document.querySelector("#entropyPercent").textContent = percent;
  document.querySelector("#entropyRing").style.background =
    `conic-gradient(var(--green) ${percent}%, #242924 0)`;

  const key = keyInput.value.toUpperCase();
  const unique = new Set(key.replace(/[^A-Z]/g, "")).size;
  let strength = 20;
  if (method === "rail") {
    const rails = parseInt(key, 10);
    strength = rails >= 3 && rails <= 20 ? Math.min(100, rails * 7) : 20;
  } else {
    strength = Math.min(100, unique * 14);
  }
  document.querySelector("#strengthBar").style.width = `${strength}%`;
  document.querySelector("#strengthLabel").textContent =
    strength >= 70 ? "KUAT" : strength >= 40 ? "SEDANG" : "LEMAH";
  document.querySelector("#strengthDetail").textContent =
    method === "rail" ? `${parseInt(key, 10) || 0} lintasan` : `${unique} karakter unik`;
  document.querySelector("#keyStatus").textContent =
    strength >= 40 ? "SIAP" : "PERLU KEY";
}

let processTimer;
plainText.addEventListener("input", () => {
  updateAnalysis();
  if (autoMode) {
    clearTimeout(processTimer);
    processTimer = setTimeout(() => runButton.click(), 450);
  }
});
keyInput.addEventListener("input", () => {
  updateAnalysis();
  if (autoMode) {
    clearTimeout(processTimer);
    processTimer = setTimeout(() => runButton.click(), 450);
  }
});
modeSelect.addEventListener("change", () => {
  if (autoMode) runButton.click();
});

document.querySelectorAll(".preset-row button").forEach((button) => {
  button.addEventListener("click", () => {
    plainText.value = button.dataset.preset;
    plainText.dispatchEvent(new Event("input"));
  });
});

randomButton.addEventListener("click", () => {
  const examples = [
    ["TEMUI AKU JAM 20.00", "NIGHT"],
    ["SERANG TEPAT Fajar", "PAGI"],
    ["DATA RAHASIA 2026", "TRANS"],
  ];
  const [text, key] = examples[Math.floor(Math.random() * examples.length)];
  plainText.value = text;
  keyInput.value = method === "rail" ? "4" : key;
  plainText.dispatchEvent(new Event("input"));
  keyInput.dispatchEvent(new Event("input"));
  animateHeroMatrix();
});

autoProcess.addEventListener("click", () => {
  autoMode = !autoMode;
  autoProcess.setAttribute("aria-pressed", autoMode ? "true" : "false");
  autoProcess.querySelector("span").textContent = autoMode ? "NYALA" : "MATI";
});

themeButton.addEventListener("click", () => {
  document.body.classList.toggle("amber-mode");
  localStorage.setItem("transcipher-theme", document.body.classList.contains("amber-mode") ? "amber" : "green");
});
if (localStorage.getItem("transcipher-theme") === "amber") {
  document.body.classList.add("amber-mode");
}

window.addEventListener("mousemove", (event) => {
  cursorGlow.style.left = `${event.clientX}px`;
  cursorGlow.style.top = `${event.clientY}px`;
});

window.addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  scrollProgress.style.width = `${max > 0 ? window.scrollY / max * 100 : 0}%`;
}, { passive: true });

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey && event.key === "Enter") {
    event.preventDefault();
    runButton.click();
  }
  if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "c") {
    event.preventDefault();
    copyButton.click();
  }
});

const rainCanvas = document.querySelector("#matrixRain");
const rainContext = rainCanvas.getContext("2d");
let rainColumns = [];
function resizeRain() {
  rainCanvas.width = window.innerWidth;
  rainCanvas.height = window.innerHeight;
  rainColumns = Array(Math.ceil(rainCanvas.width / 22)).fill(0);
}
function drawRain() {
  rainContext.fillStyle = "rgba(8, 10, 8, 0.06)";
  rainContext.fillRect(0, 0, rainCanvas.width, rainCanvas.height);
  rainContext.fillStyle = getComputedStyle(document.body).getPropertyValue("--green").trim();
  rainContext.font = "10px DM Mono";
  rainColumns.forEach((value, index) => {
    const character = "01アイウエオ"[Math.floor(Math.random() * 10)];
    rainContext.fillText(character, index * 22, value);
    rainColumns[index] = value > rainCanvas.height + Math.random() * 500 ? 0 : value + 22;
  });
  requestAnimationFrame(drawRain);
}
window.addEventListener("resize", resizeRain);
resizeRain();
drawRain();
updateAnalysis();
