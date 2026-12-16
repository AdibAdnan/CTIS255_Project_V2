// Build two complete school years of examples once, on the first visit.
function sampleData() {
  const data = { transactions: [], budgets: {} };
  const extras = [
    "Winter coat", "Lab supplies", "Train home", "Spring concert",
    "Exam prep books", "Summer bus pass", "Outdoor cinema", "Desk lamp",
    "Course textbooks", "Campus festival", "Running shoes", "Holiday gifts"
  ];
  const prices = [95, 42, 80, 35, 60, 48, 25, 55, 230, 45, 79, 110];

  for (const year of [2025, 2026]) {
    for (let m = 0; m < 12; m++) {
      const month = year + "-" + String(m + 1).padStart(2, "0");
      const summer = m >= 5 && m <= 7;
      const rent = year === 2025 ? 450 : 485;
      data.budgets[month] = (summer ? 850 : 1000) * 100;

      function add(day, type, category, description, dollars) {
        data.transactions.push({
          id: data.transactions.length + 1,
          date: month + "-" + day, type, category, description,
          amount: dollars * 100
        });
      }

      add("01", "Income", "Family Support", "Monthly allowance", 550);
      add("02", "Expense", "Housing", "Shared apartment rent", rent);
      add("03", "Expense", "Transportation", "Student transit card", 35);
      add("05", "Expense", "Food", "Groceries", 85 + (m * 7) % 30);
      if (summer) {
        add("08", "Income", "Salary", "Summer internship", 800);
      } else {
        add("08", "Income", "Scholarship", "University grant", 600);
      }
      add("12", "Expense", "Entertainment", "Movie night", 16 + m);
      add("16", "Expense", "Food", "Campus meals", summer ? 48 : 108);
      add("20", "Expense", "Housing", "Utilities", 45 + Math.abs(6 - m) * 6);
      add("24", "Expense", "Food", "Weekend market", 42 + m);
      let category = "Shopping";
      if ([1, 4, 8].includes(m)) category = "Education";
      if ([2, 5].includes(m)) category = "Transportation";
      if ([3, 6, 9].includes(m)) category = "Entertainment";
      add("26", "Expense", category, extras[m], prices[m]);
    }
  }
  return data;
}
