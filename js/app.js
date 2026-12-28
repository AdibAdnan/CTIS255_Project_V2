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

// Render the selected section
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

// Update the page variable when a nav button is clicked
function switchPage(event) {
  page = event.currentTarget.dataset.page;
  window.scrollTo(0, 0);
  render();
}

// Update the selected month and its matching report year.
function changeMonth() {
  if (validMonth(get("month").value)) {
    month = get("month").value;
    year = month.slice(0, 4);
  }
  render();
}

// Exploring a report year leaves the selected overview month unchanged.
function changeYear() {
  if (get("year").checkValidity()) {
    year = String(get("year").valueAsNumber).padStart(4, "0");
    showReport(year);
  }
}

// Restore the last valid year when editing ends.
function restoreYear() {
  get("year").value = year;
}

// Convert the entered dollar amount to whole cents.
function readCents(id) {
  return Math.round(get(id).valueAsNumber * 100);
}

// Save the limit for the selected month.
function saveBudget(event) {
  event.preventDefault();

  // make a copy of the budget object
  const budgets = { ...data.budgets };

  // it saves the budget with the key of month variable
  budgets[month] = readCents("limit");

  // it saves the budget in our data object and call the render function
  if (save({ transactions: data.transactions, budgets })) render();
}

// Remove only the selected month's limit.
function removeBudget() {
  const budgets = { ...data.budgets };
  delete budgets[month];
  if (save({ transactions: data.transactions, budgets })) render();
}

// History can show all categories or just those for the selected type.
function fillFilterCategories() {
  const select = get("categoryFilter");
  const type = get("typeFilter").value;
  select.innerHTML = '<option value="">All categories</option>';

  let names;
  if (type === "") {
    names = categories.Income.concat(categories.Expense);
  } else {
    names = categories[type];
  }

  for (const name of names) {
    select.innerHTML += `<option>${name}</option>`;
  }
}

// Refresh history as the user types or changes filters.
function filterHistory(event) {
  if (event.target.id === "typeFilter") {
    fillFilterCategories();
  }
  showHistory(month);
}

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

// Show the categories for the selected transaction type.
function fillEditorCategories() {
  const select = get("category");
  const type = typeChoice.value;
  select.innerHTML = "";

  for (const name of categories[type]) {
    select.innerHTML += `<option>${name}</option>`;
  }
}

// Start with an empty form and the default expense type.
function openAddForm() {
  editingId = null;
  form.reset();
  get("editorTitle").textContent = "Add a transaction";
  get("submitEntry").textContent = "Add transaction";
  fillEditorCategories();
  get("date").value = defaultDate();
  get("editor").showModal();
}

// Load the selected transaction into the shared dialog.
function openEditForm(item) {
  editingId = item.id;
  get("editorTitle").textContent = "Edit transaction";
  get("submitEntry").textContent = "Save changes";
  typeChoice.value = item.type;
  fillEditorCategories();
  get("category").value = item.category;
  get("amount").value = (item.amount / 100).toFixed(2);
  get("description").value = item.description;
  get("date").value = item.date;
  get("editor").showModal();
}

// Dismiss the form without submitting it.
function closeEditor() {
  get("editor").close();
}

// Give the new transaction an ID and append it to a copy of the list.
function addTransaction(item) {
  const transactions = data.transactions.slice();
  item.id = Date.now();
  transactions.push(item);
  return save({ transactions, budgets: data.budgets });
}

// Find the original record by ID even when history is sorted or filtered.
function editTransaction(item) {
  const transactions = data.transactions.slice();
  const index = transactions.findIndex(old => old.id === editingId);
  if (index === -1) {
    alert("The selected transaction could not be found.");
    return false;
  }
  item.id = editingId;
  transactions[index] = item;
  return save({ transactions, budgets: data.budgets });
}

// Read the shared fields and choose the correct save operation.
function submitTransaction(event) {
  event.preventDefault();
  const item = {
    type: typeChoice.value,
    amount: readCents("amount"),
    category: get("category").value,
    date: get("date").value,
    description: get("description").value.trim()
  };

  let success;
  if (editingId === null) {
    success = addTransaction(item);
  } else {
    success = editTransaction(item);
  }

  if (success) {
    closeEditor();
    month = item.date.slice(0, 7);
    year = item.date.slice(0, 4);
    if (page === "backup") page = "overview";
    render();
  }
}

// Basically create a new  except the one that I am deleting
function deleteTransaction(item) {
  if (!confirm('Delete "' + item.description + '"?')) return;
  const transactions = data.transactions.filter(old => old.id !== item.id);
  if (save({ transactions, budgets: data.budgets })) render();
}

// Export functionality: Download all transactions and budgets as JSON.
function exportBackup() {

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
}

// Import functionality: Validate the backup and ask before replacing saved data.
// change was used as event becuse we want to exceulte this handler when file will be choosen
// We have used async await because file.text is an asyncronous function
async function importBackup(event) {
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
}


// Event Listners


// Navigation and date selection
for (const button of document.querySelectorAll("nav button")) {
  button.addEventListener("click", switchPage);
}



get("month").addEventListener("change", changeMonth);
get("year").addEventListener("input", changeYear);
get("year").addEventListener("change", restoreYear);

// Budget and history controls
get("limitForm").addEventListener("submit", saveBudget);
get("remove").addEventListener("click", removeBudget);
get("filters").addEventListener("input", filterHistory);

// Shared transaction dialog
get("add").addEventListener("click", openAddForm);
get("types").addEventListener("change", fillEditorCategories);
get("close").addEventListener("click", closeEditor);
get("cancel").addEventListener("click", closeEditor);
form.addEventListener("submit", submitTransaction);

// Backup controls
get("download").addEventListener("click", exportBackup);
get("file").addEventListener("change", importBackup);

// Prepare the initial category list and display the overview.
fillFilterCategories();
render();
