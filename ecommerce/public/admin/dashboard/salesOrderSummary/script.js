// Basic instructions are provided to guide students.
// Students are required to implement any additional code deem necessary
// for their app to work.

// Initialize the admin dashboard after the page has loaded.
// Check the login status, display the administrator's username,
// and automatically retrieve all sales orders.
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  // Redirect unauthenticated users and non-admin members.
  // Admin authorization is also enforced by the backend middleware.
  if (!token || parseInt(role) !== 1) {
    window.location.href = "/auth/login";
    return;
  }

  const username = localStorage.getItem("username") || "Admin";
  document.getElementById("navUsername").textContent = username;

  // No date filters by default
  document.getElementById("startDate").value = "";
  document.getElementById("endDate").value = "";

  //Automatically load all sales orders
  loadSummary();
});

// Convert a JavaScript Date object into YYYY-MM-DD format.
function formatDate(date) {
  return date.toISOString().split("T")[0];
}

// =============================================================
// TODO: Implement this function to load the sales order summary
// This function should:
// 1. Read the filter values from the form
// 2. Send a GET request to the API endpoint with the filters
// 3. Display the results in the table 
// 4. Update the stat cards with the summary data
// =============================================================

// Retrieve Sales Order Summary
// Collect the selected filters and sorting option, then send
// an authenticated GET request to the sales summary API.
// Display the returned sales records and summary statistics.
async function loadSummary() {
  const token = localStorage.getItem("token");

  const params = new URLSearchParams();

  // Collect all filter values from the dashboard inputs.
  const filters = {
    startDate: document.getElementById("startDate").value,
    endDate: document.getElementById("endDate").value,
    productType: document.getElementById("productCategory").value,
    sortBy: document.getElementById("sortBy").value,
    gender: document.getElementById("genderFilter").value,
    status: document.getElementById("statusFilter").value
  };

  // Include only selected filter values in the query parameters.
  // Empty values are omitted to allow unfiltered searches.
  for (const [key, value] of Object.entries(filters)) {
    if (value) {
      params.append(key, value);
    }
  }

  const msgEl = document.getElementById("message");

  msgEl.className = "message hidden";

  clearTable();

  document.getElementById("resultCount").textContent = "Loading...";

  try {
    // Send the request with the JWT token for authentication.
    const response = await fetch(
      `/api/admin/dashboard/salesOrderSummary?${params.toString()}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    // Update the table and summary cards using the API response.
    if (response.ok && data.success) {
      renderTable(data.data);
      updateStatCards(data.data);
    } else {
      showMessage(
        msgEl,
        data.message || "Failed to retrieve sales data.",
        "error"
      );

      clearTable();
    }
  } catch (error) {
    console.error(error);
    showMessage(
      msgEl,
      "Server error. Please try again.",
      "error"
    );

    clearTable();
  }
}

// =============================================================
// TODO: Implement this function to render the table
// This function should:
// 1. Accept an array of rows as a parameter
// 2. Loop through the rows and generate HTML table rows
// 3. Dispaly the rows in the table body
// =============================================================

// Render Sales Order Table
// Convert the database results into HTML table rows,
// format dates and currency values, and display order statuses.
function renderTable(rows) {
  const tbody = document.getElementById("summaryTableBody");

  const countE1 = document.getElementById("resultCount");

  tbody.replaceChildren();

  countE1.textContent = `${rows.length} records found`;

  // Display an empty state when no records match the filters.
  if (rows.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="10" class="table-placeholder">
          No records match your filter criteria.
        </td>
      </tr>
    `;

    return;
  }

  rows.forEach(row => {
    const tr = document.createElement("tr");

    // Format the order date for display using Singapore conventions.
    const orderDate = row.orderDatetime
      ? new Date(row.orderDatetime)
        .toLocaleDateString("en-SG")
      : "-";

      // Convert stored gender codes into readable labels.
    const gender = row.gender === "M"
      ? "Male"
      : row.gender === "F"
        ? "Female"
        : "-";

    
    const values = [
      row.orderId,
      orderDate,
      row.customerName,
      gender,
      row.productName,
      row.productType,
      row.quantity,
      `S$${Number(row.unitPrice).toFixed(2)}`,
      `S$${Number(row.totalAmount).toFixed(2)}`
    ];

    // Create table cells using textContent to safely display data
    // without interpreting database values as HTML.
    values.forEach(value => {
      const td = document.createElement("td");

      td.textContent = value ?? "-";

      tr.appendChild(td);
    });

    // Display order status with existing CSS
    const statusCell = document.createElement("td");

    const statusBadge = document.createElement("span");

    // Map each order status to its corresponding CSS badge style.
    const statusClass = {
      COMPLETED: "status-completed",
      PACKING: "status-packing",
      CANCELLED: "status-cancelled"
    };

    statusBadge.className = `status-badge ${statusClass[row.status] || ""}`;

    statusBadge.textContent = row.status || "-";

    statusCell.appendChild(statusBadge);

    tr.appendChild(statusCell);

    tbody.appendChild(tr);
  });
}

// =============================================================
// TODO: Implement this function to update the stat cards
// This function should:
// 1. Accept an array of rows as a parameter
// 2. Calculate the total orders, total revenue, total customers
//    and average order value 
// 3. Display the values in the stat cards
// =============================================================

// Update Summary Statistics
// Display the total orders, customers, completed revenue,
// and average completed order value calculated by PostgreSQL.
function updateStatCards(rows) {
  // Overall statistics are repeated in each database result row.
  // Use the first row to avoid counting the same totals repeatedly.
  // An empty result uses zero as the default value.
  const summary = rows[0] || {};

  document.getElementById("statTotalOrders").textContent = summary.overallOrders ?? 0;

  document.getElementById("statTotalRevenue").textContent = `S$${Number(summary.overallRevenue ?? 0).toFixed(2)}`;

  document.getElementById("statTotalCustomers").textContent = summary.overallCustomers ?? 0;

  document.getElementById("statAvgOrder").textContent = `S$${Number(summary.overallAvgOrderValue ?? 0).toFixed(2)}`;
}

// Clear previously displayed records and reset the summary cards
// before loading new results or after an unsuccessful request.
function clearTable() {
  const tbody = document.getElementById("summaryTableBody");
  const countEl = document.getElementById("resultCount");
  countEl.textContent = "No data loaded";
  tbody.innerHTML = `
    <tr>
      <td colspan="10" class="table-placeholder">
        <div class="placeholder-content">
          <div class="placeholder-icon">📊</div>
          <p>Use the filters above and click <strong>Search</strong> to load data.</p>
        </div>
      </td>
    </tr>`;

  // Reset stat cards
  ["statTotalOrders", "statTotalRevenue", "statTotalCustomers", "statAvgOrder"]
    .forEach((id) => {
      document.getElementById(id).textContent = "–";
    });
}

// Restore all search filters to their default values.
// Keep order date as the default sorting option
// and reload the complete sales order summary.
function resetFilters() {
  document.getElementById("startDate").value = "";
  document.getElementById("endDate").value = "";
  document.getElementById("productCategory").value = "";
  document.getElementById("sortBy").value = "order_date";
  document.getElementById("genderFilter").value = "";
  document.getElementById("statusFilter").value = "";

  loadSummary();
}

// =============================================================
// TODO: Implement this function to export the table as CSV
// This function should:
// 1. Read the table rows from the HTML table
// 2. Convert the rows to CSV format
// 3. Trigger a file download
// =============================================================

// Export Sales Summary to CSV
// Convert the currently displayed table data into CSV format
// while preserving the applied filters and sorting order.
function exportCSV() {
  const table = document.getElementById("summaryTable");

  const dataRows = table.querySelectorAll("tbody tr");

  // Prevent CSV export when the table contains no actual records.
  // A valid sales record contains ten columns.
  if (
    dataRows.length === 0 ||
    dataRows[0].cells.length !== 10
  ) {
    alert("No data to export. Please search first.");
    return;
  }

  const rows = table.querySelectorAll("tr");

  const csvRows = [];

  rows.forEach(row => {
    const cells = row.querySelectorAll("th, td");

    const values = Array.from(cells).map(cell => {
      let text = cell.textContent.trim();

      // Reduce the risk of CSV formula injection by preventing
      // spreadsheet applications from interpreting values as formulas.
      if (/^[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
      }

      // Escape quotation marks to preserve valid CSV formatting.
      return `"${text.replace(/"/g, '""')}"`;
    });

    csvRows.push(values.join(","));
  });

  const csvContent = csvRows.join("\r\n");

  // Create a downloadable CSV file using the browser Blob API.
  const blob = new Blob(
    [csvContent],
    { type: "text/csv;charset=utf-8" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;

  link.download = "sales_order_summary.csv";

  document.body.appendChild(link);

  link.click();
  link.remove();
  // Release the temporary object URL after triggering the download.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Display a feedback message using the appropriate CSS style.
function showMessage(el, msg, type) {
  el.textContent = msg;
  el.className = `message ${type}`;
}

// Clear locally stored authentication information
// and redirect the administrator to the login page.
function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}