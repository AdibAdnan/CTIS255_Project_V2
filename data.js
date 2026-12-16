// Every money value in storage is an integer number of cents.
const categories = {
  Income: ["Scholarship", "Family Support", "Salary", "Other Income"],
  Expense: ["Housing", "Food", "Transportation", "Education", "Entertainment",
            "Shopping", "Health", "Other Expense"]
};
const storageKey = "pocket.student.v1";

function validMonth(value) {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
    && !value.startsWith("0000");
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (!validMonth(value.slice(0, 7))) return false;
  // A date such as February 30 rolls into March. Compare it back to the input.
  const date = new Date(value);
  return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validMoney(value) {
  return Number.isSafeInteger(value) && value > 0 && value <= 99999999900;
}

function validTransaction(item) {
  return item && Number.isSafeInteger(item.id) && item.id > 0
    && (item.type === "Income" || item.type === "Expense")
    && categories[item.type].includes(item.category)
    && validDate(item.date) && validMoney(item.amount)
    && typeof item.description === "string" && item.description.trim().length > 0
    && item.description.length <= 100;
}

function validData(data) {
  if (!data || !Array.isArray(data.transactions)) return false;
  if (!data.budgets || typeof data.budgets !== "object" || Array.isArray(data.budgets)) return false;

  const ids = new Set();
  let total = 0;
  for (const item of data.transactions) {
    if (!validTransaction(item) || ids.has(item.id)) return false;
    ids.add(item.id);
    total += item.amount;
  }
  if (!Number.isSafeInteger(total)) return false;
  for (const [month, limit] of Object.entries(data.budgets)) {
    if (!validMonth(month) || !validMoney(limit)) return false;
  }
  return true;
}

function loadData() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === null) {
      const examples = sampleData();
      localStorage.setItem(storageKey, JSON.stringify(examples));
      return examples;
    }
    const parsed = JSON.parse(saved);
    if (validData(parsed)) return parsed;
  } catch (error) {
    console.error(error);
  }
  alert("Cannot load saved data. Check browser storage or restore a backup before making changes.");
  return { transactions: [], budgets: {} };
}

let data = loadData();

// Save first so the page never claims an unsuccessful change was saved.
function saveData(updated) {
  if (!validData(updated)) {
    alert("Check the transaction details and budget amounts.");
    return false;
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(updated));
  } catch {
    alert("Could not save. Check available browser storage.");
    return false;
  }
  data = updated;
  render();
  return true;
}

// Both "2026" and "2026-09" are prefixes of "2026-09-12".
function transactionsFor(period) {
  return data.transactions.filter(item => item.date.startsWith(period));
}

function summarize(items) {
  let income = 0;
  let expenses = 0;
  const byCategory = {};
  for (const item of items) {
    if (item.type === "Income") {
      income += item.amount;
    } else {
      expenses += item.amount;
      const previous = byCategory[item.category] || 0;
      byCategory[item.category] = previous + item.amount;
    }
  }
  return { income, expenses, balance: income - expenses, byCategory };
}
