// Helpers for finding existing HTML and creating new elements safely.
function get(id) {
  return document.getElementById(id);
}

function make(tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function money(cents) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function countText(count, type) {
  return count + " " + type + (count === 1 ? " transaction" : " transactions");
}

function showSummary(totals, annual) {
  get("summary").classList.toggle("annual", annual);
  get("balanceLabel").textContent = annual ? "Annual net balance" : "Remaining balance";
  get("incomeLabel").textContent = annual ? "Total annual income" : "Total income";
  get("expenseLabel").textContent = annual ? "Total annual expenses" : "Total expenses";
  get("balance").textContent = money(totals.balance);
  get("income").textContent = money(totals.income);
  get("expense").textContent = money(totals.expenses);

  if (annual) {
    get("balanceNote").textContent = "Annual income minus annual expenses";
    get("incomeNote").textContent = "All income for the selected year";
    get("expenseNote").textContent = "All expenses for the selected year";
  } else {
    get("balanceNote").textContent = "Income minus expenses this month";
    get("incomeNote").textContent = countText(totals.incomeCount, "income");
    get("expenseNote").textContent = countText(totals.expenseCount, "expense");
  }
}

function showBudget(month, spent) {
  const limit = data.budgets[month] || 0;
  const over = limit > 0 && spent > limit;
  const percent = limit ? spent / limit * 100 : 0;

  get("spent").textContent = money(spent);
  get("budget").classList.toggle("over", over);
  get("progress").style.width = Math.min(percent, 100) + "%";
  get("remove").hidden = !limit;
  get("limit").value = limit ? (limit / 100).toFixed(2) : "";
  get("limitText").textContent = limit ? "Limit: " + money(limit) : "Limit: —";
  get("usage").textContent = limit ? percent.toFixed(1) + "% used" : "No budget yet";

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

// Both the monthly bars and the annual pie list the biggest expense first.
function categoryShares(totals) {
  const shares = [];
  for (const [name, amount] of Object.entries(totals.byCategory)) {
    shares.push({ name, amount, percent: amount / totals.expenses * 100 });
  }
  return shares.sort((a, b) => b.amount - a.amount);
}

function showBreakdown(totals) {
  const list = get("breakdown");
  list.replaceChildren();
  if (!totals.expenses) {
    list.append(make("p", "Your expense categories will appear here when you add a transaction."));
  }
  for (const part of categoryShares(totals)) {
    const row = make("div", "", "row");
    const value = make("b", money(part.amount) + " ");
    value.append(make("small", part.percent.toFixed(1) + "%"));
    row.append(make("span", part.name), value);

    const track = make("div", "", "track");
    const bar = make("div");
    bar.style.width = part.percent + "%";
    track.append(bar);
    list.append(row, track);
  }
}

// History filters only affect the rows in the table.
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
  get("transactions").replaceChildren();
  for (const item of matches) {
    const row = get("transactions").insertRow();
    const details = row.insertCell();
    details.textContent = item.description;
    details.append(make("small", item.category + " · " + item.type));
    const date = new Date(item.date + "T00:00:00");
    row.insertCell().textContent = date.toLocaleDateString("en-US", { dateStyle: "medium" });

    const amount = row.insertCell();
    amount.className = item.type.toLowerCase();
    amount.textContent = (item.type === "Income" ? "+" : "−") + money(item.amount);

    const actions = row.insertCell();
    actions.className = "actions";
    actions.append(get("buttons").content.cloneNode(true));
    actions.querySelector(".edit").addEventListener("click", () => openEditor(item));
    actions.querySelector(".delete").addEventListener("click", () => deleteTransaction(item));
  }
}

const monthNames = ["January", "February", "March", "April", "May", "June",
                    "July", "August", "September", "October", "November", "December"];

function showReport(year) {
  const annual = calculateTotals(transactionsFor(year));
  showSummary(annual, true);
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
  get("chart").replaceChildren();
  get("monthlyRows").replaceChildren();

  for (const month of months) {
    const row = get("monthlyRows").insertRow();
    row.insertCell().textContent = month.name;
    row.insertCell().textContent = money(month.income);
    row.insertCell().textContent = money(month.expenses);
    row.insertCell().textContent = money(month.balance);

    // Both bars use the same maximum so their heights are comparable.
    const column = make("button");
    const income = make("i");
    const expenses = make("i", "", "red");
    if (scale > 0) {
      income.style.height = month.income / scale * 100 + "%";
      expenses.style.height = month.expenses / scale * 100 + "%";
    } else {
      income.hidden = expenses.hidden = true;
    }
    column.append(income, expenses, make("span", month.name.slice(0, 3)));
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
    get("chart").append(column);
  }
}

function showPie(annual) {
  const colors = {
    Housing: "#d3ac40", Food: "#216953", Education: "#6285ac",
    Transportation: "#d27e43", Entertainment: "#9777aa",
    Health: "#4ca7a4", "Other expense": "#987b68"
  };
  const legend = get("legend");
  legend.replaceChildren();
  get("pie").hidden = !annual.expenses;
  if (!annual.expenses) {
    legend.append(make("p", "No expenses recorded for this year."));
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

    const row = make("div", "", "row");
    const label = make("span");
    const dot = make("i");
    dot.style.background = color;
    label.append(dot, part.name);
    row.append(label, make("b", part.percent.toFixed(1) + "%"));
    row.title = money(part.amount);
    legend.append(row);
  }
  get("pie").style.background = "conic-gradient(" + slices.join(",") + ")";
}
