// Generating sample transaction and budget


// One row per month, starting in January 2024 and ending in November 2026.
// Dollar amounts: job pay, rent, food, education, transport, fun, health, other.
// income or expense
const examples = [
  // 2024
  [ 75, 320, 140,  28,  40,  32,  25,  24],
  [ 90, 320, 146,  50,  40,  35,  14,  23],
  [ 95, 320, 133,  36,  40,  54,  25,  18],
  [ 80, 320, 155,  22,  55,  42,  15,  19],
  [120, 320, 150,  85,  40,  65,  22,  16],
  [235, 320, 174,  12,  55,  75,  20,  24],
  [350, 320, 202,  45, 105, 100,  48,  40],
  [250, 320, 160,  15,  80,  88,  17,  28],
  [ 45, 320, 177, 245,  65,  65,  44,  32],
  [ 80, 320, 148,  62,  40,  53,  25,  20],
  [105, 320, 158,  42,  40,  55,  32,  17],
  [165, 320, 173,  52,  65,  86,  35,  39],
  // 2025
  [ 65, 350, 147,  35,  47,  45,  20,  16],
  [ 85, 350, 150,  50,  45,  55,  18,  22],
  [ 45, 350, 164,  36,  45,  45,  16,  24],
  [105, 350, 138,  26,  50,  54,  24,  18],
  [130, 350, 160,  92,  45,  65,  23,  30],
  [335, 350, 155,  15,  60,  60,  12,  23],
  [240, 350, 210,  78, 120, 118,  74,  45],
  [210, 350, 175,  20,  85,  72,   0,  23],
  [ 50, 350, 177, 270,  65,  67,  55,  35],
  [ 90, 350, 180,  55,  45,  60,  27,  23],
  [120, 350, 165,  50,  45,  49,  30,  21],
  [230, 350, 187,  68,  65,  80,  41,  43],
  // 2026
  [175, 390, 160,  45,  47,  29,  25,  29],
  [195, 390, 175,  60,  50,  40,  20,  20],
  [160, 390, 180,  42,  50,  42,  15,  21],
  [215, 390, 162,  30,  65,  36,  20,  17],
  [240, 390, 190,  95,  50,  35,  30,  20],
  [495, 390, 170,  20,  90,  55,   0,  10],
  [360, 390, 245, 120, 165,  95,  65,  40],
  [340, 390, 178,  25,  90,  66,   0,  26],
  [170, 390, 190, 345,  70,  42,  80,  50],
  [205, 390, 180,  62,  50,  35,  38,  35],
  [250, 390, 182,  70,  50,  37,  35,  34],
];

// Turn each monthly row into a budget and individual transactions.
function createSampleData() {
  const transactions = [];
  const budgets = {};

  examples.forEach((row, index) => {

    // creating the year and month with the YYYY-MM format for each row like "2024-01"
    const year = 2024 + Math.floor(index / 12);
    const month = String(index % 12 + 1).padStart(2, "0");
    const period = year + "-" + month;

    // Array destructering. stroing months income and expense into 8 variables
    const [pay, rent, food, study, travel, fun, health, other] = row;

    // Caculating the months budget by ading 450 to the rent
    budgets[period] = (rent + 450) * 100;

    // A helper function that creates the transaction for the transation array
    function add(day, type, category, description, dollars) {
      if (dollars === 0) return;
      transactions.push({
        id: transactions.length + 1,
        date: period + "-" + day,
        type, category, description,
        amount: dollars * 100
      });
    }

    // call this add function for all the variables
    add("01", "Income", "Family Support", "Monthly family support", 500);
    add("02", "Income", "Scholarship", "University scholarship", 300);
    add("03", "Expense", "Housing", "Shared apartment rent", rent);
    add("04", "Expense", "Transportation", travel > 80 ? "Train home and transit pass" : "Student transit pass", travel);
    add("06", "Expense", "Food", "Groceries", food - 60);
    add("08", "Expense", "Education", study > 150 ? "Semester textbooks" : "Printing and study materials", study);
    add("12", "Expense", "Health", "Pharmacy and personal care", health);
    add("15", "Income", "Part-time Job", "Campus café shifts", pay);
    add("18", "Expense", "Food", "Dining hall card", 60);
    add("21", "Expense", "Entertainment", fun > 70 ? "Concert tickets" : "Movie nights", fun);
    add("24", "Expense", "Other expense", "Laundry and supplies", other);
  });

  // returns the transactions and the budget
  return { transactions, budgets };
}
