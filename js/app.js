// Each navigation button has a data-page matching a section in index.html.
const headings = {
  overview: ["Make room for what matters.", "Keep track of your spending. Stay on top of your student life."],
  history: ["Your money, transaction by transaction.", "Search, filter, and manage the transactions for your selected month."],
  reports: ["A year in perspective.", "See your monthly patterns and the bigger picture for your selected year."],
  backup: ["Your data, in your hands.", "Download a backup or restore your transactions and budgets."],
  about: ["A little about Pocket.", "Meet the team and explore how the project came together."]
};

let page = "overview";
let month = get("month").value;
let year = get("year").value;

// Renders the section based on the page selected
function render() {

  // Setting the title and subtitle
  get("title").textContent = headings[page][0];
  get("subtitle").textContent = headings[page][1];


  for (const button of document.querySelectorAll("nav button")) {
    if (button.dataset.page === page) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  for (const section of document.querySelectorAll("main section")) {
    section.hidden = section.id !== page;
  }

  get("monthPicker").hidden = page !== "overview" && page !== "history";
  get("yearPicker").hidden = page !== "reports";
  get("month").value = month;
  get("year").value = year;
  get("add").hidden = page === "about";

  if (page === "overview") {
    const totals = calculateTotals(transactionsFor(month));
    showOverviewSummary(totals);
    showBudget(month, totals.expenses);
    showBreakdown(totals);
  }
  if (page === "history") showHistory(month);
  if (page === "reports") showReport(year);
}


// Add event listeners for nav buttons
for (const button of document.querySelectorAll("nav button")) {
  button.addEventListener("click", () => {
    page = button.dataset.page;
    window.scrollTo(0, 0);
    render();
  });
}

get("month").addEventListener("change", () => {
  if (validMonth(get("month").value)) {
    month = get("month").value;
    year = month.slice(0, 4);
  }
  render();
});

// Exploring a report year leaves the selected overview month unchanged.
get("year").addEventListener("input", () => {
  if (get("year").checkValidity()) {
    year = String(get("year").valueAsNumber).padStart(4, "0");
    showReport(year);
  }
});

get("year").addEventListener("change", () => get("year").value = year);

// Monthly spending limit
function readCents(id) {
  return Math.round(get(id).valueAsNumber * 100);
}

get("limitForm").addEventListener("submit", event => {
  event.preventDefault();
  const budgets = { ...data.budgets };
  budgets[month] = readCents("limit");
  if (save({ transactions: data.transactions, budgets })) render();
});

get("remove").addEventListener("click", () => {
  const budgets = { ...data.budgets };
  delete budgets[month];
  if (save({ transactions: data.transactions, budgets })) render();
});

// History filters and the editor use the same category lists.
function fillCategories(select, type) {
  select.innerHTML = "";
  if (select.id === "categoryFilter") select.innerHTML = '<option value="">All categories</option>';
  const names = type ? categories[type] : categories.Income.concat(categories.Expense);
  for (const name of names) {
    select.innerHTML += `<option>${name}</option>`;
  }
}

fillCategories(get("categoryFilter"), "");

get("filters").addEventListener("input", event => {
  if (event.target.id === "typeFilter") {
    fillCategories(get("categoryFilter"), event.target.value);
  }
  showHistory(month);
});

// One form handles both adding and editing. A null ID means a new entry.
const form = get("entry");
const typeChoice = form.elements.type;
let editingId = null;

function defaultDate() {
  let period = month;
  if (page === "reports") period = year + month.slice(4);
  const now = new Date();
  const today = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0")
    + "-" + String(now.getDate()).padStart(2, "0");
  return today.startsWith(period) ? today : period + "-01";
}

function openEditor(item) {
  editingId = item ? item.id : null;
  get("editorTitle").textContent = item ? "Edit transaction" : "Add a transaction";
  get("submitEntry").textContent = item ? "Save changes" : "Add transaction";
  typeChoice.value = item ? item.type : "Expense";
  fillCategories(get("category"), typeChoice.value);
  if (item) get("category").value = item.category;
  get("amount").value = item ? (item.amount / 100).toFixed(2) : "";
  get("description").value = item ? item.description : "";
  get("date").value = item ? item.date : defaultDate();
  get("editor").showModal();
}

get("types").addEventListener("change", () => fillCategories(get("category"), typeChoice.value));
get("add").addEventListener("click", () => openEditor());
function closeEditor() {
  get("editor").close();
}

get("close").addEventListener("click", closeEditor);
get("cancel").addEventListener("click", closeEditor);

form.addEventListener("submit", event => {
  event.preventDefault();
  const item = {
    id: editingId || Date.now(),
    type: typeChoice.value,
    amount: readCents("amount"),
    category: get("category").value,
    date: get("date").value,
    description: get("description").value.trim()
  };

  const transactions = data.transactions.slice();
  if (editingId === null) {
    transactions.push(item);
  } else {
    // Use the ID because the visible rows may have been filtered or sorted.
    const index = transactions.findIndex(old => old.id === editingId);
    transactions[index] = item;
  }

  if (save({ transactions, budgets: data.budgets })) {
    get("editor").close();
    month = item.date.slice(0, 7);
    year = item.date.slice(0, 4);
    if (page === "backup") page = "overview";
    render();
  }
});

function deleteTransaction(item) {
  if (!confirm('Delete "' + item.description + '"?')) return;
  const transactions = data.transactions.filter(old => old.id !== item.id);
  if (save({ transactions, budgets: data.budgets })) render();
}

// Backup and restore
get("download").addEventListener("click", () => {
  const file = new Blob([JSON.stringify(data)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "pocket-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

get("file").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = "";
  const message = get("message");
  if (file.size > 5 * 1024 * 1024) {
    message.textContent = "Choose a backup up to 5 MB.";
    return;
  }

  let backup;
  try {
    backup = JSON.parse(await file.text());
  } catch {
    message.textContent = "Could not read this file as JSON.";
    return;
  }
  if (!validData(backup)) {
    message.textContent = "Invalid Pocket backup. No data was changed.";
    return;
  }

  const count = backup.transactions.length;
  const limits = Object.keys(backup.budgets).length;
  if (!confirm("Replace all current data with " + count + " transactions and " + limits + " monthly budgets?")) {
    message.textContent = "Import canceled. No data was changed.";
    return;
  }
  if (save(backup)) {
    message.textContent = "Backup restored. All transactions and budgets were replaced and saved in this browser.";
    render();
  } else {
    message.textContent = "Restore failed. No data was changed.";
  }
});

render();
