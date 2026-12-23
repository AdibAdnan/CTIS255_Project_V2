// Money is stored as integer cents so that addition and subtraction are exact.
const categories = {
  Income: ["Scholarship", "Family Support", "Part-time Job", "Other income"],
  Expense: ["Food", "Transportation", "Education", "Entertainment", "Housing", "Health", "Other expense"]
};

function validAmount(cents) {
  return Number.isSafeInteger(cents) && cents > 0 && cents <= 99999999900;
}

function validMonth(month) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && !month.startsWith("0000");
}

function validDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date)) return false;
  if (!validMonth(date.slice(0, 7))) return false;
  // JavaScript can turn February 30 into a March date. Check the result.
  const parsed = new Date(date);
  return !isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function validData(data) {
  if (!data || !Array.isArray(data.transactions)) return false;
  if (!data.budgets || typeof data.budgets !== "object" || Array.isArray(data.budgets)) return false;

  for (const [month, limit] of Object.entries(data.budgets)) {
    if (!validMonth(month) || !validAmount(limit)) return false;
  }

  const ids = new Set();
  for (const item of data.transactions) {
    if (!item || !Number.isSafeInteger(item.id) || item.id < 1 || ids.has(item.id)) return false;
    ids.add(item.id);
    if (item.type !== "Income" && item.type !== "Expense") return false;
    if (!categories[item.type].includes(item.category)) return false;
    if (!validDate(item.date) || !validAmount(item.amount)) return false;
    if (typeof item.description !== "string" || !item.description.trim() || item.description.length > 100) return false;
  }
  return true;
}

// Keep the previous project's storage untouched.
const storageKey = "pocket.student.v2";

function loadData() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === null) {
      const sample = createSampleData();
      localStorage.setItem(storageKey, JSON.stringify(sample));
      return sample;
    }
    const savedData = JSON.parse(saved);
    if (validData(savedData)) return savedData;
  } catch (error) {
    console.error(error);
  }
  alert("Could not read Pocket data. Check browser storage or restore a backup before editing.");
  return { transactions: [], budgets: {} };
}

let data = loadData();

// Each action prepares a new list or budget. Only use it if saving succeeds.
function save(newData) {
  if (!validData(newData)) {
    alert("Check the transaction and budget values.");
    return false;
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(newData));
  } catch {
    alert("Saving failed. Check your browser's local storage settings and free space.");
    return false;
  }
  data = newData;
  return true;
}

// ISO dates let us select a month ("2026-09") or a year ("2026") the same way.
function transactionsFor(period) {
  return data.transactions.filter(item => item.date.startsWith(period));
}

function calculateTotals(items) {
  let income = 0;
  let expenses = 0;
  let incomeCount = 0;
  const byCategory = {};

  for (const item of items) {
    if (item.type === "Income") {
      income += item.amount;
      incomeCount++;
    } else {
      expenses += item.amount;
      const name = item.category;
      if (!byCategory[name]) byCategory[name] = 0;
      byCategory[name] += item.amount;
    }
  }

  return {
    income, expenses, incomeCount, byCategory,
    expenseCount: items.length - incomeCount,
    balance: income - expenses
  };
}
