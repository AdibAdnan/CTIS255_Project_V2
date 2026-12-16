# Pocket · CTIS 255

Extract the entire ZIP. Open index.html in Chrome or Edge. For consistent browser storage, use VS Code Live Server or run `python -m http.server 8000` from the Pocket folder and visit http://localhost:8000. No build, installation of JavaScript packages or account is needed.

Stay in the same browser profile and use the same address. Local storage belongs to that address. Opening a file directly can behave differently across browsers. Export a backup before changing browsers, moving the folder or clearing site data.

## How to read the code

Start with index.html. The four sections are already in the page. A button's data-page value matches a section ID. The scripts have defer, so they run in order after the HTML is parsed.

1. **sample.js** builds 10 entries per month for 2025 and 2026. The nested loops choose the year and month. The inner add function knows the current month and builds a complete date. September has extra textbook costs. Summer replaces scholarship income with internship pay.
2. **data.js** defines categories, validates records, reads and saves data, and calculates totals. The data object has a transactions array and a budgets object. A budget key like "2026-12" identifies one month. A transaction ID stays with a record when the list is sorted or edited.
3. **views.js** turns data into visible elements. get finds a node by ID. element makes a new node and sets textContent, so descriptions containing HTML appear as text. replaceChildren clears the old results before showing new ones.
4. **app.js** connects clicks, form submissions and calendar changes to the functions above. Start at the final render() call and follow the overview branch. Only the current section needs to be redrawn. Switching tabs calls render again.
5. **style.css** uses Grid for cards, Flexbox for controls and media queries for smaller screens. The ring is a CSS conic gradient. The report columns are pairs of elements with calculated heights.

## Follow one transaction

Select December 2026 in the original data. Income is $1,150, expenses are $995 and the balance is $155. The $1,000 spending limit leaves $5.

Add a $12.50 Food expense called Lunch. The form's submit handler stops the browser from reloading. cents converts the amount to 1250. The handler copies the array and adds a record. saveData validates it and writes a JSON string to localStorage before updating data and calling render.

transactionsFor selects dates starting with "2026-12". summarize loops over them once, adding income and expenses separately. It also adds each expense to its category. Expenses become $1,007.50 and balance becomes $142.50. The budget warning shows $7.50 over. The bar stops at 100% while the text shows actual usage.

Food now accounts for $275.50 divided by $1,007.50, or about 27.3%. showDistribution places each slice after the last one. Rounded percentages may total slightly above or below 100%.

## Practice for the demonstration

- Export the original data first. Search for Lunch in Transactions, filter by Expense and Food, and change the sort order. Filtering creates a new array, so sorting it leaves storage order alone.
- Edit Lunch to $3. The same form uses editingId and findIndex to replace one record. Reload to check persistence. Delete Lunch and confirm. filter keeps all other IDs.
- Change the monthly limit, switch months and come back. Explain why balance uses income minus expenses while remaining budget uses limit minus expenses.
- Open Reports and compare 2025 and 2026. showReport calculates 12 rows. Both bar series share the largest monthly value as their scale. Annual expenses divided by 12 include empty months. The first month wins a tie for highest expenses. A year with no expenses shows None.
- Try an invalid JSON file. Then select the original backup, cancel once and finally confirm. JSON.parse checks syntax. validData checks structure, dates, positive integer cents, categories, descriptions, budgets and unique IDs. Restoring replaces all months. Only import trusted Pocket backups.
- For a 15-minute session, practice a short tour, then leave time for code questions. Each teammate should be able to trace any of these actions independently.

## Limits and submission

Amounts use USD with at most two decimal places. The examples are fictional and load only when there is no stored dataset. The app has no cloud sync or automatic recovery after browser data is cleared. Use one tab at a time to avoid overwriting changes.

Rename the ZIP to Name_Surname.zip using the submitting student's name. The course brief calls for a three-person team and prohibits AI use during evaluation.
