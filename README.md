# Pocket · Student Budget Manager

Pocket is a CTIS 255 project built with HTML, CSS and plain JavaScript. The local edit and delete icons come from [Lucide](https://lucide.dev/) and use the app’s colors. See [the license](images/lucide-LICENSE.txt).

## Open the project

Open `index.html` in Chrome or Edge, keeping all the files together. For consistent browser storage, you can use VS Code Live Server or run `python -m http.server 8000` in the project folder and open http://localhost:8000.

The first screen is **December 2026**. It starts with no transactions and no spending limit. You can add your own data there. Every month from January 2024 through November 2026 contains fictional student transactions and a budget. Choose September 2025 for an example of overspending.

Pocket saves your changes in the current browser under `pocket.student.v2`. Opening a different address or browser gives you separate storage. This version leaves the earlier project's saved records alone. Use **Import & Export** to transfer backups between copies of this version. Export a clean backup before rehearsing so you can restore the starting data afterwards.

The About section in `index.html` uses three placeholder names and example responsibilities. Update them to reflect the actual team.

## How to read the code

Start with the four script tags in `index.html`. The `defer` attribute tells the browser to wait until it has read the HTML before running these scripts in order.

| File | What to look for |
| --- | --- |
| `js/sample.js` | Each row is one month. The loop turns those rows into individual transactions once, on first use. |
| `js/data.js` | The categories, validation rules, storage functions and calculations live here. |
| `js/views.js` | These functions put values on the page and build table rows, progress bars and charts. |
| `js/app.js` | Start with the last line, `render()`. Then follow the click and form handlers to see when the screen changes. |
| `style.css` | Flexbox arranges the cards and aligns controls, and media queries change the arrangement on smaller screens. |

### Follow one expense from the form to the screen

1. Set December's limit to $500. Add $600 of Family Support as income, then $120 for Pharmacy under Health.
2. In `js/app.js`, `form.addEventListener("submit", ...)` registers a function that runs when you submit the form. The function calls `event.preventDefault()` to stop the usual page reload. It reads the form and converts $120 into 12000 cents. Integer cents let us add values like $0.10 and $0.20 exactly.
3. The new item goes into a copy of the transactions array. When editing, the code finds the original item by ID. A row number could point to the wrong transaction after sorting or filtering.
4. `save()` validates the proposed data, turns it into a JSON string and writes it to localStorage. The app updates its working data only after that write succeeds.
5. `render()` asks `transactionsFor("2026-12")` for dates beginning with that month. `calculateTotals()` adds income and expenses separately and keeps a running expense total for each category.
6. `showSummary()` displays **$480** because $600 − $120 = $480. `showBudget()` displays **$380 left** because $500 − $120 = $380. The bar fills to 24%. Health accounts for 100% of expenses so far.

### Rehearse the demo

Continue from the example above. Enter these December expenses in order.

| Description | Category | Amount |
| --- | --- | ---: |
| Course Material and Printing | Education | $30 |
| Groceries | Food | $200 |
| Student Transit Pass | Transportation | $50 |
| Personal Care | Health | $150 |

- **Overview** should show $550 spent, 110% used and $50 over budget. The progress bar stops at 100% while the label shows the actual percentage.
- **Transaction history** lets you filter Health, sort by amount and search for Pharmacy. Edit an amount, change it back, then delete Personal Care. Clear the filters to see all five remaining transactions. Reload to verify persistence.
- **Overview** should now show a $200 balance and $100 left in the budget. Food represents half the $400 in expenses.
- **Reports** should show 2026 income of $12,205, expenses of $9,535 and a $2,670 net balance. Average expenses are $794.58 across all 12 months. September has the highest expenses at $1,167. Hover over a month or use Tab to inspect its totals. Expand the table below the charts for exact figures.
- **Import & Export** lets you restore the clean backup. Parsing confirms that the file contains JSON. Validation checks the dates, amount ranges, unique IDs, category choices and budget keys. Only confirming the replacement saves the imported data.

### How the charts work

The monthly bar chart divides every value by the largest income or expense in the year. This keeps both series on one scale. If all values are zero, the bars stay hidden.

The pie chart divides each category amount by total annual expenses. Each slice starts where the last slice ended. CSS draws the slices with a conic gradient. A year without expenses displays an empty message instead of dividing by zero.
