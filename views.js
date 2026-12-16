// Small DOM helpers. User descriptions are always inserted as plain text.
function get(id) {
  return document.getElementById(id);
}

function element(tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function money(cents) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const colors = ["#4d57dc", "#13a794", "#ff9652", "#9873da",
                "#ed6584", "#e4ba37", "#4085bd", "#69758c"];

function summaryCard(title, amount, symbol, style) {
  const card = element("article", "", style);
  card.append(element("span", symbol, "icon"), element("div", title),
              element("strong", money(amount)));
  return card;
}

function showSummary(totals) {
  get("summary").replaceChildren(
    summaryCard("Net balance", totals.balance, "=", "balance"),
    summaryCard("Total income", totals.income, "+", "income"),
    summaryCard("Total expenses", totals.expenses, "−", "expense")
  );
}

function showBudget(spent) {
  const limit = data.budgets[get("month").value];
  const over = Boolean(limit) && spent > limit;
  const status = get("status");
  status.textContent = !limit ? "No limit" : over ? "Over budget" : "On track";
  status.className = over ? "warning" : "";
  get("spent").replaceChildren(element("strong", money(spent)), limit ? " of " + money(limit) : " spent");
  const percent = limit ? spent / limit * 100 : 0;
  get("usage").value = Math.min(100, percent);
  get("usage").className = over ? "over" : "";
  get("remaining").textContent = limit
    ? percent.toFixed(1) + "% used · " + money(Math.abs(limit - spent)) + (over ? " over limit" : " left")
    : "Set a spending limit for this month.";
  get("limit").value = limit ? (limit / 100).toFixed(2) : "";
  get("remove").hidden = !limit;
}

function showDistribution(target, totals) {
  target.replaceChildren();
  if (!totals.expenses) {
    target.append(element("p", "No expenses in this period."));
    return;
  }
  const ring = element("div", "", "ring");
  const list = element("div", "", "legend");
  const entries = Object.entries(totals.byCategory);
  entries.sort((a, b) => b[1] - a[1]);

  // Each slice begins where the previous slice ended.
  let start = 0;
  const slices = [];
  for (const [name, amount] of entries) {
    const share = amount / totals.expenses * 100;
    const color = colors[categories.Expense.indexOf(name)];
    slices.push(color + " " + start + "% " + (start + share) + "%");
    start += share;

    const row = element("div", "", "line");
    const dot = element("i");
    dot.style.background = color;
    row.append(dot, element("span", name), element("small", share.toFixed(1) + "%"),
               element("strong", money(amount)));
    list.append(row);
  }
  ring.style.background = "conic-gradient(" + slices.join(",") + ")";
  ring.append(element("strong", money(totals.expenses)));
  target.append(ring, list);
}

function showTransactions(target, items, editable) {
  target.replaceChildren();
  if (!items.length) target.append(element("p", "No matching transactions."));
  for (const item of items) {
    const row = element("div", "", "transaction");
    const income = item.type === "Income";
    const details = element("div");
    details.append(element("strong", item.description), element("small", item.category));
    const date = months[Number(item.date.slice(5, 7)) - 1] + " " + item.date.slice(8);
    row.append(element("span", income ? "+" : "−", income ? "icon positive" : "icon negative"),
               details, element("small", date),
               element("strong", (income ? "+" : "−") + money(item.amount), income ? "positive" : "negative"));
    if (editable) {
      const edit = element("button", "Edit");
      const remove = element("button", "Delete", "negative");
      edit.onclick = () => openEditor(item);
      remove.onclick = () => deleteItem(item);
      const actions = element("div");
      actions.append(edit, remove);
      row.append(actions);
    }
    target.append(row);
  }
}

function newest(a, b) {
  return b.date.localeCompare(a.date) || b.id - a.id;
}

function showHistory() {
  const items = transactionsFor(get("month").value);
  const search = get("search").value.trim().toLowerCase();
  const type = get("kind").value;
  const category = get("group").value;
  const matches = items.filter(item =>
    (!type || item.type === type) && (!category || item.category === category)
    && item.description.toLowerCase().includes(search)
  );
  const orders = [newest, (a, b) => newest(b, a),
                  (a, b) => b.amount - a.amount, (a, b) => a.amount - b.amount];
  matches.sort(orders[get("sort").selectedIndex]);
  get("count").textContent = matches.length + " of " + items.length + " transactions";
  showTransactions(get("results"), matches, true);
}

function showReport(year, annual) {
  const rows = months.map((name, index) => {
    const month = year + "-" + String(index + 1).padStart(2, "0");
    return { name, ...summarize(transactionsFor(month)) };
  });
  let peak = rows[0];
  let scale = 1; // Avoid division by zero in an empty year.
  for (const row of rows) {
    if (row.expenses > peak.expenses) peak = row;
    scale = Math.max(scale, row.income, row.expenses);
  }
  get("stats").textContent = "Monthly average expenses: " + money(annual.expenses / 12)
    + " · Highest spending: " + (peak.expenses ? peak.name + " (" + money(peak.expenses) + ")" : "None");
  get("chart").replaceChildren();
  const table = element("table");
  const header = table.insertRow();
  for (const label of ["Month", "Income", "Expenses", "Balance"]) header.append(element("th", label));
  for (const row of rows) {
    const column = element("div", "", "column");
    const income = element("i");
    const expenses = element("i", "", "orange");
    income.style.height = row.income / scale * 85 + "%";
    expenses.style.height = row.expenses / scale * 85 + "%";
    column.append(income, expenses, element("small", row.name));
    get("chart").append(column);

    const line = table.insertRow();
    line.insertCell().textContent = row.name;
    for (const amount of [row.income, row.expenses, row.balance]) {
      line.insertCell().textContent = money(amount);
    }
  }
  get("totals").replaceChildren(table);
  showDistribution(get("annual"), annual);
}
