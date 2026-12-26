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

// Refresh the selected page using the current month or year.
function render() {

  // Setting the title and subtitle
  get("title").textContent = headings[page][0];
  get("subtitle").textContent = headings[page][1];

  // Adding active class for the selected page
  for (const button of document.querySelectorAll("nav button")) {
    button.classList.toggle("active", button.dataset.page === page);
  }

  // Hiding the other page/section is it is not selected
  for (const section of document.querySelectorAll("main section")) {
    section.hidden = section.id !== page;
  }

  // Adding month picker for overview and history page
  get("monthPicker").hidden = page !== "overview" && page !== "history";

  // Adding year picker for report page
  get("yearPicker").hidden = page !== "reports";


  get("month").value = month;
  get("year").value = year;

  // hiding add traction button in the about page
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

// Switch pages when a navigation button is clicked.
for (const button of document.querySelectorAll("nav button")) {
  button.addEventListener("click", () => {
    page = button.dataset.page;
    window.scrollTo(0, 0);
    render();
  });
}

// Update the selected month and its matching report year.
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

// Restore the last valid year when editing ends.
get("year").addEventListener("change", () => get("year").value = year);

// Convert the entered dollar amount to whole cents.
function readCents(id) {
  return Math.round(get(id).valueAsNumber * 100);
}

// Save the limit for the selected month.
get("limitForm").addEventListener("submit", event => {
  event.preventDefault();
  const budgets = { ...data.budgets };
  budgets[month] = readCents("limit");
  if (save({ transactions: data.transactions, budgets })) render();
});

// Remove only the selected month's limit.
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

// Refresh history as the user types or changes filters.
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

// Use today in the current month and day one in other months.
function defaultDate() {
  let period = month;
  if (page === "reports") period = year + month.slice(4);
  const now = new Date();
  const today = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0")
    + "-" + String(now.getDate()).padStart(2, "0");
  return today.startsWith(period) ? today : period + "-01";
}

// Fill the form with an existing transaction or new entry defaults.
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

// Update categories when switching between income and expense.
get("types").addEventListener("change", () => fillCategories(get("category"), typeChoice.value));

// Open the form for a new transaction.
get("add").addEventListener("click", () => openEditor());

// Dismiss the form without saving.
function closeEditor() {
  get("editor").close();
}

// Both the × and Cancel buttons dismiss the dialog.
get("close").addEventListener("click", closeEditor);
get("cancel").addEventListener("click", closeEditor);

// Add a transaction or update the one being edited.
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

// Ask before removing the selected transaction.
function deleteTransaction(item) {
  if (!confirm('Delete "' + item.description + '"?')) return;
  const transactions = data.transactions.filter(old => old.id !== item.id);
  if (save({ transactions, budgets: data.budgets })) render();
}

// Export functionality: Download all transactions and budgets as JSON.
get("download").addEventListener("click", () => {

  // We used blob to store our JSON data in a file like structure
  const file = new Blob([JSON.stringify(data)], { type: "application/json" });
  const link = document.createElement("a");

  // Creating a blob url to point to the file in the memory
  link.href = URL.createObjectURL(file);

  // craeting the file name and save that in the download attrbute which is suggested fileName
  link.download = "pocket-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  
  // the click button programmitacly simulate clicking on the ancor element that we have created
  link.click();

  // remove the url. stop memory leak. harmless for small downloads.
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

// Import functionality: Validate the backup and ask before replacing saved data.
// change was used as event becuse we want to exceulte this handler when file will be choosen
// We have used async await because file.text is an asyncronous function
get("file").addEventListener("change", async event => {
  const file = event.target.files[0];

  //Checking whether a file exists
  if (!file) return;

  // Clearing the file input. Clearing it is important because selecting the same file again might not trigger the event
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
