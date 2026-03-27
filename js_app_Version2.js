const TARGET = 418; // Daily target in KWD
const API_BASE = 'https://your-backend-api.com'; // Replace with your backend

let allSalesData = [];
let allPiecesData = [];
let currentDeleteId = null;
let currentDeleteType = null;

// INITIALIZATION
document.addEventListener('DOMContentLoaded', () => {
  loadFromLocalStorage();
  initializeEventListeners();
  setDefaultDates();
  renderDashboard();
});

function initializeEventListeners() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const section = item.getAttribute('data-section');
      switchSection(section);
    });
  });

  document.getElementById('menuToggle').addEventListener('click', toggleSidebar);
  document.getElementById('overlay').addEventListener('click', closeSidebar);
  document.getElementById('salesForm').addEventListener('submit', submitSalesForm);
  document.getElementById('piecesForm').addEventListener('submit', submitPiecesForm);
}

function setDefaultDates() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('salesDate').valueAsDate = new Date();
  document.getElementById('piecesDate').valueAsDate = new Date();
  [  'dashMonth', 'salesFilterMonth', 'piecesFilterMonth', 'reportMonth'].forEach(id => {
    document.getElementById(id).value = today.slice(0, 7);
  });
}

// NAVIGATION
function switchSection(sectionName) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.getElementById(`section-${sectionName}`).classList.add('active');

  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
    if (item.getAttribute('data-section') === sectionName) item.classList.add('active');
  });

  closeSidebar();

  if (sectionName === 'dashboard') renderDashboard();
  else if (sectionName === 'daily-sales') filterAndRenderSales();
  else if (sectionName === 'sold-pieces') filterAndRenderPieces();
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('overlay').classList.toggle('active');
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('overlay').classList.remove('active');
}

// SALES FORM
function liveCalc() {
  const goldProfit = parseFloat(document.getElementById('salesGold').value) || 0;
  const diamondProfit = parseFloat(document.getElementById('salesDiamond').value) || 0;
  const goldSales = parseFloat(document.getElementById('salesGoldSales').value) || 0;
  const diamondSales = parseFloat(document.getElementById('salesDiamondSales').value) || 0;

  const goldPct = (goldProfit / TARGET) * 100;
  const diamondPct = (diamondProfit / TARGET) * 100;
  const totalProfit = goldProfit + diamondProfit;
  const totalPct = goldPct + diamondPct;

  document.getElementById('previewGoldSales').textContent = goldSales.toFixed(3);
  document.getElementById('previewGoldPct').textContent = goldPct.toFixed(2) + '%';
  document.getElementById('previewDiamondSales').textContent = diamondSales.toFixed(3);
  document.getElementById('previewDiamondPct').textContent = diamondPct.toFixed(2) + '%';
  document.getElementById('previewTotalProfit').textContent = totalProfit.toFixed(3);
  document.getElementById('previewTotalPct').textContent = totalPct.toFixed(2) + '%';
}

function submitSalesForm(event) {
  event.preventDefault();

  const id = document.getElementById('salesEditId').value || generateUUID();
  const date = document.getElementById('salesDate').value;
  const goldSales = parseFloat(document.getElementById('salesGoldSales').value);
  const goldProfit = parseFloat(document.getElementById('salesGold').value);
  const diamondSales = parseFloat(document.getElementById('salesDiamondSales').value);
  const diamondProfit = parseFloat(document.getElementById('salesDiamond').value);
  const notes = document.getElementById('salesNotes').value;

  const goldPct = (goldProfit / TARGET) * 100;
  const diamondPct = (diamondProfit / TARGET) * 100;
  const totalProfit = goldProfit + diamondProfit;
  const totalPct = goldPct + diamondPct;

  const sale = { id, date, gold_sales: goldSales, gold_profit: goldProfit, diamond_sales: diamondSales, diamond_profit: diamondProfit, gold_pct: goldPct, diamond_pct: diamondPct, total_profit: totalProfit, total_pct: totalPct, notes };

  const existingIndex = allSalesData.findIndex(s => s.id === id);
  if (existingIndex !== -1) {
    allSalesData[existingIndex] = sale;
    showToast('Sale updated successfully!', 'success');
  } else {
    allSalesData.push(sale);
    showToast('Sale saved successfully!', 'success');
  }

  saveToLocalStorage();
  resetSalesForm();
  filterAndRenderSales();
  renderDashboard();
}

function resetSalesForm() {
  document.getElementById('salesForm').reset();
  document.getElementById('salesEditId').value = '';
  document.getElementById('salesFormTitle').innerHTML = '<i class="fas fa-plus-circle"></i> New Entry';
  document.getElementById('salesSubmitBtn').innerHTML = '<i class="fas fa-save"></i> Save Entry';
  setDefaultDates();
  liveCalc();
}

// PIECES FORM
function submitPiecesForm(event) {
  event.preventDefault();

  const id = document.getElementById('piecesEditId').value || generateUUID();
  const date = document.getElementById('piecesDate').value;
  const itemName = document.getElementById('piecesItem').value;
  const quantity = parseInt(document.getElementById('piecesQty').value);
  const notes = document.getElementById('piecesNotes').value;

  const piece = { id, date, item_name: itemName, quantity, notes };

  const existingIndex = allPiecesData.findIndex(p => p.id === id);
  if (existingIndex !== -1) {
    allPiecesData[existingIndex] = piece;
    showToast('Piece updated successfully!', 'success');
  } else {
    allPiecesData.push(piece);
    showToast('Piece saved successfully!', 'success');
  }

  saveToLocalStorage();
  resetPiecesForm();
  filterAndRenderPieces();
  renderDashboard();
}

function resetPiecesForm() {
  document.getElementById('piecesForm').reset();
  document.getElementById('piecesEditId').value = '';
  document.getElementById('piecesFormTitle').innerHTML = '<i class="fas fa-plus-circle"></i> Add Piece';
  document.getElementById('piecesSubmitBtn').innerHTML = '<i class="fas fa-save"></i> Save Piece';
  setDefaultDates();
}

// FILTER & RENDER
function filterAndRenderSales() {
  const filterMonth = document.getElementById('salesFilterMonth').value;
  const searchText = document.getElementById('salesFilterSearch').value.toLowerCase();

  let filtered = allSalesData.filter(sale => {
    const saleMonth = sale.date.slice(0, 7);
    const matchMonth = !filterMonth || saleMonth === filterMonth;
    const matchSearch = !searchText || sale.notes.toLowerCase().includes(searchText);
    return matchMonth && matchSearch;
  });

  renderSalesTable(filtered);
}

function filterAndRenderPieces() {
  const filterMonth = document.getElementById('piecesFilterMonth').value;
  const searchText = document.getElementById('piecesFilterSearch').value.toLowerCase();

  let filtered = allPiecesData.filter(piece => {
    const pieceMonth = piece.date.slice(0, 7);
    const matchMonth = !filterMonth || pieceMonth === filterMonth;
    const matchSearch = !searchText || (piece.item_name + piece.notes).toLowerCase().includes(searchText);
    return matchMonth && matchSearch;
  });

  renderPiecesTable(filtered);
}

function renderSalesTable(data, page = 1) {
  const pageSize = 10;
  const start = (page - 1) * pageSize;
  const paginated = data.slice(start, start + pageSize);

  const tbody = document.getElementById('salesTbody');
  tbody.innerHTML = '';

  if (paginated.length === 0) {
    tbody.innerHTML = '<tr><td colspan="11" class="empty-cell"><i class="fas fa-gem"></i> No records found</td></tr>';
    document.getElementById('salesPagination').innerHTML = '';
    return;
  }

  paginated.forEach(sale => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${sale.date}</td>
      <td class="num">${sale.gold_sales.toFixed(3)}</td>
      <td class="num">${sale.gold_profit.toFixed(3)}</td>
      <td class="num">${sale.diamond_sales.toFixed(3)}</td>
      <td class="num">${sale.diamond_profit.toFixed(3)}</td>
      <td class="num">${sale.total_profit.toFixed(3)}</td>
      <td class="pct">${sale.gold_pct.toFixed(2)}%</td>
      <td class="pct">${sale.diamond_pct.toFixed(2)}%</td>
      <td class="pct">${sale.total_pct.toFixed(2)}%</td>
      <td class="notes">${escapeHTML(sale.notes)}</td>
      <td class="action-btns">
        <button class="btn-icon edit" onclick="editSale('${sale.id}')"><i class="fas fa-edit"></i></button>
        <button class="btn-icon del" onclick="openDeleteModal('${sale.id}', 'sales')"><i class="fas fa-trash-alt"></i></button>
      </td>
    `;
    tbody.appendChild(row);
  });

  renderPagination(data.length, page, pageSize, (p) => renderSalesTable(data, p), 'salesPagination');
}

function renderPiecesTable(data, page = 1) {
  const pageSize = 10;
  const start = (page - 1) * pageSize;
  const paginated = data.slice(start, start + pageSize);

  const tbody = document.getElementById('piecesTbody');
  tbody.innerHTML = '';

  if (paginated.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-cell"><i class="fas fa-ring"></i> No records found</td></tr>';
    document.getElementById('piecesPagination').innerHTML = '';
    return;
  }

  paginated.forEach(piece => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${piece.date}</td>
      <td>${escapeHTML(piece.item_name)}</td>
      <td class="num">${piece.quantity}</td>
      <td class="notes">${escapeHTML(piece.notes)}</td>
      <td class="action-btns">
        <button class="btn-icon edit" onclick="editPiece('${piece.id}')"><i class="fas fa-edit"></i></button>
        <button class="btn-icon del" onclick="openDeleteModal('${piece.id}', 'pieces')"><i class="fas fa-trash-alt"></i></button>
      </td>
    `;
    tbody.appendChild(row);
  });

  renderPagination(data.length, page, pageSize, (p) => renderPiecesTable(data, p), 'piecesPagination');
}

function editSale(id) {
  const sale = allSalesData.find(s => s.id === id);
  if (!sale) return;

  document.getElementById('salesDate').value = sale.date;
  document.getElementById('salesGoldSales').value = sale.gold_sales;
  document.getElementById('salesGold').value = sale.gold_profit;
  document.getElementById('salesDiamondSales').value = sale.diamond_sales;
  document.getElementById('salesDiamond').value = sale.diamond_profit;
  document.getElementById('salesNotes').value = sale.notes;
  document.getElementById('salesEditId').value = id;
  document.getElementById('salesFormTitle').innerHTML = '<i class="fas fa-edit"></i> Edit Entry';
  document.getElementById('salesSubmitBtn').innerHTML = '<i class="fas fa-save"></i> Update Entry';

  liveCalc();
  switchSection('daily-sales');
  document.querySelector('.form-card').scrollIntoView({ behavior: 'smooth' });
}

function editPiece(id) {
  const piece = allPiecesData.find(p => p.id === id);
  if (!piece) return;

  document.getElementById('piecesDate').value = piece.date;
  document.getElementById('piecesItem').value = piece.item_name;
  document.getElementById('piecesQty').value = piece.quantity;
  document.getElementById('piecesNotes').value = piece.notes;
  document.getElementById('piecesEditId').value = id;
  document.getElementById('piecesFormTitle').innerHTML = '<i class="fas fa-edit"></i> Edit Piece';
  document.getElementById('piecesSubmitBtn').innerHTML = '<i class="fas fa-save"></i> Update Piece';

  switchSection('sold-pieces');
  document.querySelector('.form-card').scrollIntoView({ behavior: 'smooth' });
}

function openDeleteModal(id, type) {
  currentDeleteId = id;
  currentDeleteType = type;
  document.getElementById('deleteModal').classList.add('open');
}

function closeDeleteModal() {
  document.getElementById('deleteModal').classList.remove('open');
}

function confirmDelete() {
  document.getElementById('confirmDeleteBtn').onclick = () => {
    if (currentDeleteType === 'sales') {
      allSalesData = allSalesData.filter(s => s.id !== currentDeleteId);
      filterAndRenderSales();
    } else {
      allPiecesData = allPiecesData.filter(p => p.id !== currentDeleteId);
      filterAndRenderPieces();
    }
    saveToLocalStorage();
    showToast('Record deleted successfully!', 'success');
    closeDeleteModal();
    renderDashboard();
  };
}

confirmDelete();

// DASHBOARD
function renderDashboard() {
  const dashMonth = document.getElementById('dashMonth').value;
  const dashSearch = document.getElementById('dashSearch').value.toLowerCase();

  let filtered = allSalesData;
  if (dashMonth) filtered = filtered.filter(s => s.date.slice(0, 7) === dashMonth);
  if (dashSearch) filtered = filtered.filter(s => s.notes.toLowerCase().includes(dashSearch));

  const totalGoldProfit = filtered.reduce((sum, s) => sum + s.gold_profit, 0);
  const totalDiamondProfit = filtered.reduce((sum, s) => sum + s.diamond_profit, 0);
  const totalProfit = totalGoldProfit + totalDiamondProfit;
  const avgDailyPct = filtered.length > 0 ? filtered.reduce((sum, s) => sum + s.total_pct, 0) / filtered.length : 0;
  const totalPieces = allPiecesData.length;
  const daysRecorded = filtered.length;

  document.getElementById('kpiGold').textContent = totalGoldProfit.toFixed(3) + ' KWD';
  document.getElementById('kpiDiamond').textContent = totalDiamondProfit.toFixed(3) + ' KWD';
  document.getElementById('kpiTotal').textContent = totalProfit.toFixed(3) + ' KWD';
  document.getElementById('kpiPct').textContent = avgDailyPct.toFixed(2) + '%';
  document.getElementById('kpiPieces').textContent = totalPieces;
  document.getElementById('kpiDays').textContent = daysRecorded;

  renderDashboardTable(filtered);
}

function renderDashboardTable(data, page = 1) {
  const pageSize = 10;
  const start = (page - 1) * pageSize;
  const paginated = data.slice(start, start + pageSize);

  const tbody = document.getElementById('dashSalesTbody');
  tbody.innerHTML = '';

  if (paginated.length === 0) {
    tbody.innerHTML = '<tr><td colspan="10" class="empty-cell"><i class="fas fa-gem"></i> No records found</td></tr>';
    document.getElementById('dashPagination').innerHTML = '';
    return;
  }

  paginated.forEach(sale => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${sale.date}</td>
      <td class="num">${sale.gold_sales.toFixed(3)}</td>
      <td class="num">${sale.gold_profit.toFixed(3)}</td>
      <td class="num">${sale.diamond_sales.toFixed(3)}</td>
      <td class="num">${sale.diamond_profit.toFixed(3)}</td>
      <td class="num">${sale.total_profit.toFixed(3)}</td>
      <td class="pct">${sale.gold_pct.toFixed(2)}%</td>
      <td class="pct">${sale.diamond_pct.toFixed(2)}%</td>
      <td class="pct">${sale.total_pct.toFixed(2)}%</td>
      <td class="notes">${escapeHTML(sale.notes)}</td>
    `;
    tbody.appendChild(row);
  });

  renderPagination(data.length, page, pageSize, (p) => renderDashboardTable(data, p), 'dashPagination');
}

function applyDashboardFilter() {
  renderDashboard();
}

function clearDashboardFilter() {
  document.getElementById('dashMonth').value = '';
  document.getElementById('dashSearch').value = '';
  renderDashboard();
}

// REPORT
function generateReport() {
  const month = document.getElementById('reportMonth').value;
  if (!month) {
    showToast('Please select a month', 'error');
    return;
  }

  const monthData = allSalesData.filter(s => s.date.slice(0, 7) === month).sort((a, b) => new Date(a.date) - new Date(b.date));
  const piecesData = allPiecesData.filter(p => p.date.slice(0, 7) === month);

  if (monthData.length === 0) {
    showToast('No sales data for selected month', 'info');
    return;
  }

  const totalGoldProfit = monthData.reduce((sum, s) => sum + s.gold_profit, 0);
  const totalDiamondProfit = monthData.reduce((sum, s) => sum + s.diamond_profit, 0);
  const totalProfit = totalGoldProfit + totalDiamondProfit;
  const avgGoldPct = monthData.reduce((sum, s) => sum + s.gold_pct, 0) / monthData.length;
  const avgDiamondPct = monthData.reduce((sum, s) => sum + s.diamond_pct, 0) / monthData.length;

  let dailyContributions = monthData.map(s => ({
    ...s,
    contribution_pct: (s.total_profit / totalProfit) * 100
  }));

  const contributionSum = dailyContributions.reduce((sum, d) => sum + d.contribution_pct, 0);
  const difference = 100 - contributionSum;
  if (dailyContributions.length > 0) {
    dailyContributions[dailyContributions.length - 1].contribution_pct += difference;
    dailyContributions[dailyContributions.length - 1].adjusted = true;
  }

  const monthName = new Date(month + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const reportDate = new Date().toLocaleDateString('en-US');

  let html = `
    <div class="report-header">
      <div class="report-brand-name">Jawhara Jewellery</div>
      <div class="report-branch">Gate Mall Branch</div>
      <div class="report-title">Monthly Profit Report</div>
      <div class="report-meta">Period: ${monthName} · Generated: ${reportDate}</div>
    </div>

    <div class="report-section">
      <h4 class="report-section-title">Daily Sales Breakdown</h4>
      <table class="report-table">
        <thead>
          <tr>
            <th>Date</th><th>Gold %</th><th>Diamond %</th><th>Total %</th><th>Contribution %</th>
          </tr>
        </thead>
        <tbody>
  `;

  dailyContributions.forEach(d => {
    const adjusted = d.adjusted ? ' adjusted' : '';
    html += `
      <tr>
        <td>${d.date}</td>
        <td>${d.gold_pct.toFixed(2)}%</td>
        <td>${d.diamond_pct.toFixed(2)}%</td>
        <td>${d.total_pct.toFixed(2)}%</td>
        <td class="${adjusted}">${d.contribution_pct.toFixed(2)}%${d.adjusted ? '<span class="adj-star">*</span>' : ''}</td>
      </tr>
    `;
  });

  html += `
        </tbody>
        <tr class="report-totals-row">
          <td><strong>Total</strong></td>
          <td>${(monthData.reduce((s, d) => s + d.gold_pct, 0)).toFixed(2)}%</td>
          <td>${(monthData.reduce((s, d) => s + d.diamond_pct, 0)).toFixed(2)}%</td>
          <td>${(monthData.reduce((s, d) => s + d.total_pct, 0)).toFixed(2)}%</td>
          <td>100.00%</td>
        </tr>
      </table>
    </div>

    <div class="report-section">
      <h4 class="report-section-title">Monthly Summary</h4>
      <div class="report-summary">
        <div class="summary-grid">
          <div class="summary-item">
            <div class="summary-label">Total Gold Profit</div>
            <div class="summary-value">${totalGoldProfit.toFixed(3)} KWD</div>
          </div>
          <div class="summary-item">
            <div class="summary-label">Total Diamond Profit</div>
            <div class="summary-value">${totalDiamondProfit.toFixed(3)} KWD</div>
          </div>
          <div class="summary-item">
            <div class="summary-label">Total Profit</div>
            <div class="summary-value total">${totalProfit.toFixed(3)} KWD</div>
          </div>
          <div class="summary-item">
            <div class="summary-label">Avg Gold %</div>
            <div class="summary-value">${avgGoldPct.toFixed(2)}%</div>
          </div>
          <div class="summary-item">
            <div class="summary-label">Avg Diamond %</div>
            <div class="summary-value">${avgDiamondPct.toFixed(2)}%</div>
          </div>
        </div>
      </div>
    </div>
  `;

  if (piecesData.length > 0) {
    html += `
      <div class="report-section">
        <h4 class="report-section-title">Sold Pieces</h4>
        <table class="report-table">
          <thead>
            <tr><th>Date</th><th>Item Name</th><th>Quantity</th><th>Notes</th></tr>
          </thead>
          <tbody>
    `;

    piecesData.forEach(p => {
      html += `
        <tr>
          <td>${p.date}</td>
          <td>${escapeHTML(p.item_name)}</td>
          <td>${p.quantity}</td>
          <td>${escapeHTML(p.notes)}</td>
        </tr>
      `;
    });

    html += `
          </tbody>
        </table>
      </div>
    `;
  }

  html += `<div class="report-note">* Last day contribution adjusted proportionally to ensure total = 100%</div>`;

  document.getElementById('reportOutput').innerHTML = html;
  document.getElementById('reportOutput').classList.remove('hidden');
  showToast('Report generated successfully!', 'success');
}

function printReport() {
  if (document.getElementById('reportOutput').classList.contains('hidden')) {
    showToast('Please generate a report first', 'error');
    return;
  }
  window.print();
}

// PAGINATION
function renderPagination(totalItems, currentPage, pageSize, callback, containerId) {
  const totalPages = Math.ceil(totalItems / pageSize);
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  if (totalPages <= 1) return;

  if (currentPage > 1) {
    const prevBtn = document.createElement('button');
    prevBtn.className = 'page-btn';
    prevBtn.innerHTML = '<i class="fas fa-chevron-left"></i>';
    prevBtn.onclick = () => callback(currentPage - 1);
    container.appendChild(prevBtn);
  }

  for (let i = Math.max(1, currentPage - 2); i <= Math.min(totalPages, currentPage + 2); i++) {
    const btn = document.createElement('button');
    btn.className = 'page-btn' + (i === currentPage ? ' active' : '');
    btn.textContent = i;
    btn.onclick = () => callback(i);
    container.appendChild(btn);
  }

  if (currentPage < totalPages) {
    const nextBtn = document.createElement('button');
    nextBtn.className = 'page-btn';
    nextBtn.innerHTML = '<i class="fas fa-chevron-right"></i>';
    nextBtn.onclick = () => callback(currentPage + 1);
    container.appendChild(nextBtn);
  }
}

// STORAGE
function saveToLocalStorage() {
  localStorage.setItem('jawharaSalesData', JSON.stringify(allSalesData));
  localStorage.setItem('jawhariPiecesData', JSON.stringify(allPiecesData));
}

function loadFromLocalStorage() {
  const sales = localStorage.getItem('jawharaSalesData');
  const pieces = localStorage.getItem('jawhariPiecesData');
  if (sales) allSalesData = JSON.parse(sales);
  if (pieces) allPiecesData = JSON.parse(pieces);
}

// UTILITIES
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function escapeHTML(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return text.replace(/[&<>"']/g, m => map[m]);
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons = {
    success: 'fas fa-check-circle',
    error: 'fas fa-exclamation-circle',
    info: 'fas fa-info-circle'
  };

  toast.innerHTML = `
    <i class="toast-icon ${icons[type]}"></i>
    <span class="toast-msg">${escapeHTML(message)}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 350);
  }, 3000);
}