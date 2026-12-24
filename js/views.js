// Helpers for finding elements and formatting amounts.
//setting the text value for a specific part by its id
function get(id) {
  return document.getElementById(id);
}

function money(cents) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

// generate the label for number of income and expence
function countText(count, type) {
  return count + " " + type + (count === 1 ? " transaction" : " transactions");
}

// Show the three osummary cards in the overview page
function showOverviewSummary(totals) {
  get("monthlyBalance").textContent = money(totals.balance);
  get("monthlyIncome").textContent = money(totals.income);
  get("monthlyExpenses").textContent = money(totals.expenses);
  get("incomeNote").textContent = countText(totals.incomeCount, "income");
  get("expenseNote").textContent = countText(totals.expenseCount, "expense");
}

// Monthly Budget section in overview page
function showBudget(month, spent) {
  const limit = data.budgets[month] || 0;
  const over = limit > 0 && spent > limit;
  const percent = limit ? spent / limit * 100 : 0;

  get("spent").textContent = money(spent);

  // changing the warning color
  get("budget").classList.toggle("over", over);

  // update the progress bar with the percentage
  get("progress").style.width = Math.min(percent, 100) + "%";

  // showing and hiding the remove button based on the existance of limit
  get("remove").hidden = !limit;
  
  // Filling the spending limit input with selected month's previously selected budget
  get("limit").value = limit ? (limit / 100).toFixed(2) : "";

  // showing the limit text underneth the progress bar
  get("limitText").textContent = limit ? "Limit: " + money(limit) : "Limit: —";

  // Displaying the usage percentage underneth the progress bar
  get("usage").textContent = limit ? percent.toFixed(1) + "% used" : "No budget yet";

  // Determing the budget status (No budget, over budget, within budget)
  if (!limit) {
    get("status").textContent = "Not set";
    get("remaining").textContent = "Set a limit to start planning.";
  } else if (over) {
    get("status").textContent = "Over budget";
    get("remaining").textContent = money(spent - limit) + " over budget";
  } else {
    get("status").textContent = "On track";
    get("remaining").textContent = money(limit - spent) + " left to spend";
  }
}

// Calculate the percentage of total expence for each category
function categoryShares(totals) {
  const shares = [];
  for (const [name, amount] of Object.entries(totals.byCategory)) {
    shares.push({ name, amount, percent: amount / totals.expenses * 100 });
  }
  return shares.sort((a, b) => b.amount - a.amount);
}

// Breakdown section in overview page
function showBreakdown(totals) {
  const list = get("breakdown");
  list.innerHTML = "";
  if (!totals.expenses) {
    list.innerHTML = "<p>Your expense categories will appear here when you add a transaction.</p>";
    return;
  }
  for (const part of categoryShares(totals)) {
    list.innerHTML += `
      <div class="row">
        <span>${part.name}</span>
        <b>${money(part.amount)} <small>${part.percent.toFixed(1)}%</small></b>
      </div>
      <div class="track">
        <div style="width: ${part.percent}%"></div>
      </div>`;
  }
}

// History filters only affect the rows in the table.
// Aray's Part
function showHistory(month) {
  const items = transactionsFor(month);
  const search = get("search").value.trim().toLowerCase();
  const type = get("typeFilter").value;
  const category = get("categoryFilter").value;
  const matches = items.filter(item => {
    if (type && item.type !== type) return false;
    if (category && item.category !== category) return false;
    return item.description.toLowerCase().includes(search);
  });

  const sort = get("sort").value;
  if (sort === "newest") matches.sort((a, b) => b.date.localeCompare(a.date));
  if (sort === "oldest") matches.sort((a, b) => a.date.localeCompare(b.date));
  if (sort === "high") matches.sort((a, b) => b.amount - a.amount);
  if (sort === "low") matches.sort((a, b) => a.amount - b.amount);

  get("count").textContent = matches.length + " of " + items.length + " shown";
  get("noResults").hidden = matches.length > 0;
  const table = get("transactions");
  let rows = "";
  for (const item of matches) {
    const date = new Date(item.date + "T00:00:00");
    const sign = item.type === "Income" ? "+" : "−";
    rows += `
      <tr>
        <td><span></span><small>${item.category} · ${item.type}</small></td>
        <td>${date.toLocaleDateString("en-US", { dateStyle: "medium" })}</td>
        <td class="${item.type.toLowerCase()}">${sign}${money(item.amount)}</td>
        <td class="actions">${get("buttons").innerHTML}</td>
      </tr>`;
  }
  table.innerHTML = rows;

  matches.forEach((item, index) => {
    const row = table.rows[index];
    // Descriptions can contain user-entered HTML. Always display them as text.
    row.querySelector("span").textContent = item.description;
    row.querySelector(".edit").addEventListener("click", () => openEditor(item));
    row.querySelector(".delete").addEventListener("click", () => deleteTransaction(item));
  });
}

const monthNames = ["January", "February", "March", "April", "May", "June",
                    "July", "August", "September", "October", "November", "December"];


// show the three cards in the report page    
// Miray's Part              
function showReportSummary(annual) {
  get("annualBalance").textContent = money(annual.balance);
  get("annualIncome").textContent = money(annual.income);
  get("annualExpenses").textContent = money(annual.expenses);
}



function showReport(year) {
  const annual = calculateTotals(transactionsFor(year));
  showReportSummary(annual);
  get("average").textContent = money(annual.expenses / 12);

  const months = [];
  let peak = null;
  let scale = 0;
  for (let i = 0; i < 12; i++) {
    const period = year + "-" + String(i + 1).padStart(2, "0");
    const month = calculateTotals(transactionsFor(period));
    month.name = monthNames[i];
    months.push(month);
    if (!peak || month.expenses > peak.expenses) peak = month;
    scale = Math.max(scale, month.income, month.expenses);
  }

  get("peak").textContent = peak.expenses ? peak.name : "No expenses yet";
  get("peakNote").textContent = peak.expenses ? money(peak.expenses) + " in expenses" : "Add expenses to compare months.";
  showMonths(months, scale);
  showPie(annual);
}

function showMonths(months, scale) {
  const hint = "Hover over a month or focus it with Tab to see income, expenses, and net balance.";
  get("chartNote").textContent = hint;
  get("scale").textContent = "Scale: $0.00 to " + money(scale);
  let rows = "";
  let bars = "";
  for (const month of months) {
    rows += `
      <tr>
        <td>${month.name}</td>
        <td>${money(month.income)}</td>
        <td>${money(month.expenses)}</td>
        <td>${money(month.balance)}</td>
      </tr>`;

    const incomeHeight = scale ? month.income / scale * 100 : 0;
    const expenseHeight = scale ? month.expenses / scale * 100 : 0;
    bars += `
      <button>
        <i style="height: ${incomeHeight}%"></i>
        <i class="red" style="height: ${expenseHeight}%"></i>
        <span>${month.name.slice(0, 3)}</span>
      </button>`;
  }
  get("monthlyRows").innerHTML = rows;
  get("chart").innerHTML = bars;

  // Attach listeners after all the buttons are in the page.
  months.forEach((month, index) => {
    const column = get("chart").children[index];
    const info = month.name + " · Income " + money(month.income)
      + " · Expenses " + money(month.expenses) + " · Net balance " + money(month.balance);
    column.setAttribute("aria-label", info);

    function showInfo() {
      get("chartNote").textContent = info;
    }

    function showHint() {
      get("chartNote").textContent = hint;
    }

    column.addEventListener("mouseenter", showInfo);
    column.addEventListener("focus", showInfo);
    column.addEventListener("click", showInfo);
    column.addEventListener("mouseleave", showHint);
    column.addEventListener("blur", showHint);
  });
}

function showPie(annual) {
  const colors = {
    Housing: "#d3ac40", Food: "#216953", Education: "#6285ac",
    Transportation: "#d27e43", Entertainment: "#9777aa",
    Health: "#4ca7a4", "Other expense": "#987b68"
  };
  const legend = get("legend");
  legend.innerHTML = "";
  get("pie").hidden = !annual.expenses;
  if (!annual.expenses) {
    legend.innerHTML = "<p>No expenses recorded for this year.</p>";
    return;
  }

  // A conic gradient draws slices from the top, moving clockwise.
  const slices = [];
  let start = 0;
  for (const part of categoryShares(annual)) {
    const color = colors[part.name];
    const end = start + part.percent;
    slices.push(color + " " + start + "% " + end + "%");
    start = end;

    legend.innerHTML += `
      <div class="row" title="${money(part.amount)}">
        <span><i style="background: ${color}"></i>${part.name}</span>
        <b>${part.percent.toFixed(1)}%</b>
      </div>`;
  }
  get("pie").style.background = "conic-gradient(" + slices.join(",") + ")";
}
