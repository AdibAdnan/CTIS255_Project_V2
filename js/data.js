// This file is for data calculation, validation and storage



// Money is stored as integer cents so that addition and subtraction are exact.
const categories = {
  Income: ["Scholarship", "Family Support", "Part-time Job", "Other income"],
  Expense: ["Food", "Transportation", "Education", "Entertainment", "Housing", "Health", "Other expense"]
};

// Accept positive whole cents within the form's maximum.
function validAmount(cents) {
  return Number.isSafeInteger(cents) && cents > 0 && cents <= 99999999900;
}

// Check the YYYY-MM format and the month range.
function validMonth(month) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month) && !month.startsWith("0000");
}

// Reject dates that do not exist on the calendar.
function validDate(date) {

  // Check the data type and format. We use a regular expression (regex) to check the format.
  // .test(date)	Checks whether the string matches the pattern
  if (typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date)) return false;

  // Check the year and month . "2026-13-15" is rejected because month 13 does not exist.
  if (!validMonth(date.slice(0, 7))) return false;
  
  // Convert the string into a JavaScript Date object
  const parsed = new Date(date);

  // Check whether the parsed date matches the original date
  return !isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

// Checks if the data object follows our data object format or not
function validData(data) {

  // is data is null or if data.transaction is an array or not
  if (!data || !Array.isArray(data.transactions)) return false;

  // if data.budgets is null or if data.budget is a array or not
  if (!data.budgets || typeof data.budgets !== "object" || Array.isArray(data.budgets)) return false;

  // if all the months are in valid format in budeget array and the amount is valid amount or not
  for (const [month, limit] of Object.entries(data.budgets)) {
    if (!validMonth(month) || !validAmount(limit)) return false;
  }

  const ids = new Set();
  for (const item of data.transactions) {

    // if it is out of range or not ?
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

// Restore saved data or create examples on the first visit.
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

// The data object holds all the transaction data and budget.
let data = loadData();

// Saved the data object to local storage and update the data Variable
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

// Filters through the data.transations array and give transation data for a month or a year
function transactionsFor(period) {
  return data.transactions.filter(item => item.date.startsWith(period));
}

// Add income and expenses and group spending by category.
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
