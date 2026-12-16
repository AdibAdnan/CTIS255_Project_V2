// Navigation and calendar
const titles = {
  overview: "Monthly overview", history: "Transactions",
  reports: "Annual report", backup: "Import & export"
};
let page = "overview";
const today = new Date();
const localDate = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0")
  + "-" + String(today.getDate()).padStart(2, "0");
const monthInput = get("month");
const yearInput = get("year");
monthInput.value = localDate.slice(0, 7);
if (!transactionsFor(monthInput.value).length && data.transactions.length) {
  monthInput.value = [...data.transactions].sort(newest)[0].date.slice(0, 7);
}
yearInput.value = monthInput.value.slice(0, 4);

function render() {
  get("title").textContent = titles[page];
  for (const section of document.querySelectorAll("section")) {
    section.hidden = section.id !== page;
  }
  for (const button of document.querySelectorAll("nav button")) {
    button.classList.toggle("active", button.dataset.page === page);
  }
  get("calendar").hidden = page === "backup";
  monthInput.hidden = page === "reports";
  yearInput.hidden = page !== "reports";
  get("summary").hidden = page !== "overview" && page !== "reports";

  if (page === "history") showHistory();
  if (page === "overview") {
    const items = transactionsFor(monthInput.value);
    const totals = summarize(items);
    showSummary(totals);
    showBudget(totals.expenses);
    showDistribution(get("breakdown"), totals);
    showTransactions(get("recent"), items.sort(newest).slice(0, 4), false);
  }
  if (page === "reports") {
    const year = yearInput.value.padStart(4, "0");
    const annual = summarize(transactionsFor(year));
    showSummary(annual);
    showReport(year, annual);
  }
}

for (const button of document.querySelectorAll("nav button")) {
  button.onclick = () => {
    page = button.dataset.page;
    render();
  };
}
get("all").onclick = () => {
  get("filters").reset();
  page = "history";
  render();
};

let lastMonth = monthInput.value;
function changePeriod() {
  if (page === "reports") {
    if (!yearInput.value || !yearInput.checkValidity()) yearInput.value = lastMonth.slice(0, 4);
    monthInput.value = yearInput.value.padStart(4, "0") + lastMonth.slice(4);
  }
  if (!validMonth(monthInput.value)) monthInput.value = lastMonth;
  lastMonth = monthInput.value;
  yearInput.value = lastMonth.slice(0, 4);
  render();
}
monthInput.onchange = yearInput.onchange = changePeriod;
function movePeriod(direction) {
  const input = page === "reports" ? yearInput : monthInput;
  input.stepUp(direction);
  changePeriod();
}
get("prev").onclick = () => movePeriod(-1);
get("next").onclick = () => movePeriod(1);

function fillCategories(select, type, filter) {
  select.replaceChildren();
  if (filter) select.add(new Option("All categories", ""));
  const names = type ? categories[type] : categories.Income.concat(categories.Expense);
  for (const name of names) select.add(new Option(name));
}
fillCategories(get("group"), "", true);
get("filters").oninput = event => {
  if (event.target === get("kind")) fillCategories(get("group"), get("kind").value, true);
  showHistory();
};
get("filters").onsubmit = event => event.preventDefault();
get("filters").onreset = () => {
  fillCategories(get("group"), "", true);
  // The reset event happens before the browser clears the inputs.
  setTimeout(showHistory, 0);
};

// Monthly limits
function cents(id) {
  return Math.round(Number(get(id).value) * 100);
}
get("budget").onsubmit = event => {
  event.preventDefault();
  const budgets = { ...data.budgets };
  budgets[monthInput.value] = cents("limit");
  saveData({ ...data, budgets });
};
get("remove").onclick = () => {
  const budgets = { ...data.budgets };
  delete budgets[monthInput.value];
  saveData({ ...data, budgets });
};

// The same dialog handles new and existing transactions.
let editingId = null;
function openEditor(item) {
  editingId = item ? item.id : null;
  get("action").textContent = item ? "Edit transaction" : "Add transaction";
  get("type").value = item ? item.type : "Expense";
  fillCategories(get("category"), get("type").value, false);
  if (item) get("category").value = item.category;
  get("amount").value = item ? (item.amount / 100).toFixed(2) : "";
  get("description").value = item ? item.description : "";
  const defaultDate = localDate.startsWith(monthInput.value) ? localDate : monthInput.value + "-01";
  get("date").value = item ? item.date : defaultDate;
  get("editor").showModal();
}
get("type").onchange = () => fillCategories(get("category"), get("type").value, false);
get("add").onclick = () => openEditor();
get("close").onclick = () => get("editor").close();

get("entry").onsubmit = event => {
  event.preventDefault();
  const transactions = [...data.transactions];
  // Reuse an available ID even if earlier transactions were deleted.
  const ids = new Set(transactions.map(item => item.id));
  let nextId = transactions.length + 1;
  while (ids.has(nextId)) nextId++;

  const item = {
    id: editingId || nextId,
    type: get("type").value,
    category: get("category").value,
    amount: cents("amount"),
    date: get("date").value,
    description: get("description").value.trim()
  };
  if (editingId) {
    const index = transactions.findIndex(old => old.id === editingId);
    transactions[index] = item;
  } else {
    transactions.push(item);
  }
  if (saveData({ ...data, transactions })) {
    get("editor").close();
    monthInput.value = item.date.slice(0, 7);
    yearInput.value = item.date.slice(0, 4);
    if (page === "history") get("filters").reset();
    if (page === "backup") page = "overview";
    changePeriod();
  }
};

function deleteItem(item) {
  if (!confirm('Delete "' + item.description + '"?')) return;
  const transactions = data.transactions.filter(old => old.id !== item.id);
  saveData({ ...data, transactions });
}

// Backup files contain exactly the same data as localStorage.
get("download").onclick = () => {
  const file = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const link = element("a");
  link.href = URL.createObjectURL(file);
  link.download = "pocket-backup.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

get("file").onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = "";
  const message = get("message");
  message.textContent = "";
  try {
    const backup = JSON.parse(await file.text());
    if (!validData(backup)) throw new Error("Invalid backup");
    if (!confirm("Replace all data with " + backup.transactions.length + " transactions and "
        + Object.keys(backup.budgets).length + " budgets?")) {
      message.textContent = "Import canceled.";
      return;
    }
    if (saveData(backup)) message.textContent = "Backup restored.";
  } catch {
    message.textContent = "Invalid Pocket backup. Check the file format and values.";
  }
};

render();
