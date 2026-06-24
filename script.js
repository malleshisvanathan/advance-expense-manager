const contentArea = document.getElementById('content');
const navItems = document.querySelectorAll('.sidebar li');

let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let budgets = JSON.parse(localStorage.getItem('budgets')) || [];
let currency = localStorage.getItem('currency') || '₹';
let recentPayees = JSON.parse(localStorage.getItem('recentPayees')) || [];

const views = {
  dashboard: `
    <h1>💼 Dashboard</h1>
    <div class="dash-cards">
      <div class="card card-green"><h3>Total Income</h3><p id="dashboard-income">0</p></div>
      <div class="card card-red"><h3>Total Expense</h3><p id="dashboard-expense">0</p></div>
      <div class="card card-blue"><h3>Balance</h3><p id="dashboard-balance">0</p></div>
    </div>
    <canvas id="financeChart" style="margin-top: 40px; max-width: 100%;"></canvas>
  `,
  transactions: `
    <h1>📑 Transactions</h1>
    <form id="transaction-form">
      <input type="text" id="desc" placeholder="Description" required />
      <input type="number" id="amount" placeholder="Amount (+/-)" required />
      <select id="method">
        <option value="UPI">UPI</option>
        <option value="Cash">Cash</option>
        <option value="Card">Card</option>
        <option value="Other">Other</option>
      </select>
      <button type="submit">Add Transaction</button>
    </form>
    <ul id="transaction-list" class="tx-list"></ul>
  `,
  budget: `
    <h1>🎯 Budgets</h1>
    <form id="budget-form">
      <input type="text" id="budget-name" placeholder="Category (e.g. Rent)" required />
      <input type="number" id="budget-goal" placeholder="Goal Amount" required />
      <input type="number" id="budget-spent" placeholder="Already Spent" required />
      <button type="submit">Add Budget</button>
    </form>
    <ul id="budget-list" class="budget-list"></ul>
  `,
  pay: `
    <div class="pay-container">
      <h1>💸 Send Money</h1>
      <form id="pay-form" class="pay-form">
        <input type="text" id="payee" placeholder="Pay to (UPI ID)" required />
        <input type="number" id="pay-amount" placeholder="Amount (₹)" required />
        <input type="text" id="pay-purpose" placeholder="Purpose / Note" required />
        <select id="pay-method">
          <option value="UPI">UPI</option>
          <option value="Cash">Cash</option>
          <option value="Card">Card</option>
        </select>
        <button type="submit">Send Money</button>
        <a id="upi-link" target="_blank" style="display:none;">➡ Pay in Google Pay</a>
      </form>
      <div id="payment-status" style="margin-top: 20px;"></div>
    </div>
    <div>
      <h2>🧑‍🤝‍🧑 Recent Payees</h2>
      <div id="recent-payees"></div>
    </div>
  `,
  settings: `
    <h1>⚙ Settings</h1>
    <label for="currency-select"><strong>Default Currency:</strong></label>
    <select id="currency-select">
      <option value="₹">INR (₹)</option>
      <option value="$">USD ($)</option>
      <option value="€">EUR (€)</option>
      <option value="£">GBP (£)</option>
      <option value="¥">YEN (¥)</option>
    </select><br /><br />
    <button id="toggle-mode">Toggle Dark Mode</button>
    <button onclick="resetData()">Reset All Data</button>
  `
};

// Load initial view
loadView('dashboard');

// SPA Navigation
navItems.forEach(item => {
  item.addEventListener('click', () => {
    document.querySelector('.active')?.classList.remove('active');
    item.classList.add('active');
    loadView(item.dataset.view);
  });
});

function loadView(viewName) {
  contentArea.classList.remove('show');
  setTimeout(() => {
    contentArea.innerHTML = views[viewName];
    contentArea.classList.add('show');

    if (viewName === 'transactions') setupTransactions();
    if (viewName === 'dashboard') updateDashboard();
    if (viewName === 'budget') setupBudgets();
    if (viewName === 'pay') setupPay();
    if (viewName === 'settings') setupSettings();
  }, 200);
}

// 🔁 Utilities
function saveData(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// 🧾 Transactions
function setupTransactions() {
  const form = document.getElementById('transaction-form');
  const list = document.getElementById('transaction-list');

  form.addEventListener('submit', e => {
    e.preventDefault();
    const desc = document.getElementById('desc').value.trim();
    const amount = parseFloat(document.getElementById('amount').value);
    const method = document.getElementById('method').value;
    if (!desc || isNaN(amount)) return alert('Invalid transaction input.');

    transactions.push({
      id: Date.now(),
      desc,
      amount,
      method
    });
    saveData('transactions', transactions);
    form.reset();
    renderTransactions();
  });

  renderTransactions();

  function renderTransactions() {
    list.innerHTML = '';
    transactions.forEach(tx => {
      const li = document.createElement('li');
      li.className = tx.amount > 0 ? 'plus' : 'minus';
      li.innerHTML = `
        ${tx.desc} (${tx.method})
        <span>${tx.amount > 0 ? '+' : '-'}${currency}${Math.abs(tx.amount)}</span>
        <button onclick="deleteTransaction(${tx.id})">x</button>
      `;
      list.appendChild(li);
    });
  }

  window.deleteTransaction = id => {
    transactions = transactions.filter(t => t.id !== id);
    saveData('transactions', transactions);
    renderTransactions();
  };
}

// 📊 Dashboard
function updateDashboard() {
  const incomeEl = document.getElementById('dashboard-income');
  const expenseEl = document.getElementById('dashboard-expense');
  const balanceEl = document.getElementById('dashboard-balance');

  const income = transactions.filter(tx => tx.amount > 0).reduce((acc, tx) => acc + tx.amount, 0);
  const expense = transactions.filter(tx => tx.amount < 0).reduce((acc, tx) => acc + tx.amount, 0);

  incomeEl.textContent = `${currency}${income.toFixed(2)}`;
  expenseEl.textContent = `${currency}${Math.abs(expense).toFixed(2)}`;
  balanceEl.textContent = `${currency}${(income + expense).toFixed(2)}`;

  const ctx = document.getElementById('financeChart');
  if (ctx) {
    if (window.financeChartInstance) window.financeChartInstance.destroy();
    window.financeChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Income', 'Expenses'],
        datasets: [{
          data: [income, Math.abs(expense)],
          backgroundColor: ['#2ecc71', '#e74c3c']
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } }
      }
    });
  }
}

// 🎯 Budget Goal Tracker
function setupBudgets() {
  const form = document.getElementById('budget-form');
  const list = document.getElementById('budget-list');

  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('budget-name').value.trim();
    const goal = parseFloat(document.getElementById('budget-goal').value);
    const spent = parseFloat(document.getElementById('budget-spent').value);
    if (!name || isNaN(goal) || isNaN(spent)) return alert('Invalid budget input');

    budgets.push({ id: Date.now(), name, goal, spent });
    saveData('budgets', budgets);
    form.reset();
    renderBudgets();
  });

  function renderBudgets() {
    list.innerHTML = '';
    budgets.forEach(b => {
      const percent = Math.min(100, Math.round((b.spent / b.goal) * 100));
      list.innerHTML += `
        <li>
          <strong>${b.name}</strong> - ${currency}${b.spent}/${currency}${b.goal} (${percent}%)
          <div class="progress-bar"><div style="width:${percent}%;"></div></div>
        </li>
      `;
    });
  }

  renderBudgets();
}

// 💸 Pay Feature
function setupPay() {
  const form = document.getElementById('pay-form');
  const link = document.getElementById('upi-link');
  const status = document.getElementById('payment-status');
  const recentHolder = document.getElementById('recent-payees');

  form.addEventListener('submit', e => {
    e.preventDefault();
    const payee = document.getElementById('payee').value.trim();
    const amount = parseFloat(document.getElementById('pay-amount').value);
    const purpose = document.getElementById('pay-purpose').value.trim();
    const method = document.getElementById('pay-method').value;

    if (!payee || isNaN(amount) || !purpose) return alert('Fill all payment details');

    // Add to transactions instantly
    transactions.push({
      id: Date.now(),
      desc: `Paid to ${payee} - ${purpose}`,
      amount: -amount,
      method
    });
    saveData('transactions', transactions);

    if (!recentPayees.includes(payee)) recentPayees.unshift(payee);
    if (recentPayees.length > 5) recentPayees.pop();
    saveData('recentPayees', recentPayees);

    // Show UPI link if valid
    if (payee.includes('@')) {
      link.href = `upi://pay?pa=${payee}&pn=${encodeURIComponent(payee)}&am=${amount}&cu=INR&tn=${encodeURIComponent(purpose)}`;
      link.style.display = 'block';
    } else {
      link.style.display = 'none';
    }

    status.innerHTML = `<p style="color:limegreen;">✅ Payment of ${currency}${amount} to ${payee} for "${purpose}" logged.</p>`;
    form.reset();
    updateDashboard();
    renderRecent();
  });

  window.payTo = name => {
    document.getElementById('payee').value = name;
    document.getElementById('pay-amount').focus();
  };

  function renderRecent() {
    recentHolder.innerHTML = '';
    recentPayees.forEach(p => {
      recentHolder.innerHTML += `<button onclick="payTo('${p}')">${p}</button>`;
    });
  }

  renderRecent();
}

// ⚙️ Settings
function setupSettings() {
  document.getElementById('toggle-mode')?.addEventListener('click', () => {
    document.body.classList.toggle('dark');
  });

  const select = document.getElementById('currency-select');
  select.value = currency;
  select.addEventListener('change', () => {
    currency = select.value;
    localStorage.setItem('currency', currency);
    alert(`Currency changed to ${currency}`);
  });
}

function resetData() {
  if (confirm('You are about to delete all data!')) {
    localStorage.clear();
    location.reload();
  }
}