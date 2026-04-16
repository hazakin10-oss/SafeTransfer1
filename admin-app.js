// admin-app.js

// --- 1. CONNECT TO SHARED LOCALSTORAGE ---
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let userBalance = parseFloat(localStorage.getItem('userBalance')) || 0;
let pendingKYC = JSON.parse(localStorage.getItem('pendingKYC')) || [];

// Mock Active Users Database
let activeUsersList = [
  { id: 'USR-8821', name: 'Juan Dela Cruz', email: 'juan.delacruz@email.com', status: 'Active' },
  { id: 'USR-8822', name: 'Maria Clara', email: 'maria.clara@email.com', status: 'Suspended' },
  { id: 'USR-8823', name: 'TechStorePH', email: 'merchant@techstore.ph', status: 'Active' },
  { id: 'USR-8824', name: 'FreelanceHub', email: 'payments@freelancehub.ph', status: 'Active' }
];

function saveSharedState() {
  localStorage.setItem('transactions', JSON.stringify(transactions));
  localStorage.setItem('userBalance', userBalance);
  localStorage.setItem('pendingKYC', JSON.stringify(pendingKYC));
}

function formatPHP(amount) {
  return 'PHP ' + amount.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

// --- 2. ADMIN AUTHENTICATION ---
function handleAdminLogin(e) {
  e.preventDefault();
  const user = document.getElementById('admin-user').value;
  const pass = document.getElementById('admin-pass').value;
  
  if (user === 'admin@safetransfer.ph' && pass === 'admin123') {
    localStorage.setItem('isAdminLoggedIn', 'true');
    window.location.href = 'admin-dashboard.html';
  } else {
    alert("Unauthorized Access. Incorrect Admin Credentials.");
  }
}

function adminLogout() {
  localStorage.setItem('isAdminLoggedIn', 'false');
  window.location.href = 'admin-login.html';
}

// --- 3. UI TAB NAVIGATION ---
function switchAdminTab(tabName) {
  ['home', 'ledger', 'kyc', 'disputes', 'users', 'security'].forEach(tab => {
    const navItem = document.getElementById('tab-' + tab);
    if(navItem) navItem.classList.remove('active');
    
    const viewItem = document.getElementById('view-' + tab);
    if(viewItem) viewItem.classList.add('hidden');
  });
  
  const selectedNav = document.getElementById('tab-' + tabName);
  if(selectedNav) selectedNav.classList.add('active');
  
  const selectedView = document.getElementById('view-' + tabName);
  if(selectedView) selectedView.classList.remove('hidden');
}

// --- 4. RENDER DASHBOARD & LIVE KPIs ---
function renderAdminDashboard() {
  const recentBody = document.getElementById('recent-txns-list');
  const ledgerBody = document.getElementById('admin-ledger-body');
  const kycBody = document.getElementById('admin-kyc-body');
  const disputesBody = document.getElementById('admin-disputes-body');
  const usersBody = document.getElementById('admin-users-body');

  if (!ledgerBody) return; 

  // Update Top KPI Cards
  const disputedTxns = transactions.filter(t => t.status === 'Disputed');
  let totalVolume = transactions.reduce((sum, txn) => sum + txn.amount, 0);
  
  document.getElementById('kpi-volume').textContent = formatPHP(totalVolume);
  document.getElementById('kpi-pending').textContent = pendingKYC.length;
  document.getElementById('kpi-flagged').textContent = disputedTxns.length;

  // Render Recent Transactions 
  if (recentBody) {
    recentBody.innerHTML = '';
    const recentTxns = transactions.slice(0, 5); 
    
    if(recentTxns.length === 0) {
      recentBody.innerHTML = `<p style="color: var(--dash-muted);">No network activity found.</p>`;
    } else {
      recentTxns.forEach(txn => {
        let iconClass = '', actionBtn = '';
        
        if (txn.status === 'Completed' || txn.status === 'Refunded') {
          iconClass = 'icon-success'; 
          actionBtn = `<button class="btn-resolve" style="background:transparent; border:1px solid var(--dash-success); color:var(--dash-success);" onclick="switchAdminTab('ledger')">View</button>`;
        } else if (txn.status === 'Disputed') {
          iconClass = 'icon-danger'; 
          actionBtn = `<button class="btn-danger" style="margin:0;" onclick="switchAdminTab('disputes')">Resolve</button>`;
        } else {
          iconClass = 'icon-warning'; 
          actionBtn = `<button class="btn-resolve" onclick="switchAdminTab('ledger')">Review</button>`;
        }

        recentBody.innerHTML += `
          <div class="txn-item">
            <div class="txn-info">
              <div class="txn-dot ${iconClass}"></div>
              <div style="display:flex; flex-direction:column;">
                <span style="font-weight:600; color:var(--dash-text); font-size: 0.95rem;">${txn.type} &rarr; ${txn.counterparty}</span>
                <span style="font-size:0.85rem; color:var(--dash-muted); margin-top: 4px;">${txn.status.toUpperCase()} &bull; ${formatPHP(txn.amount)}</span>
              </div>
            </div>
            ${actionBtn}
          </div>
        `;
      });
    }
  }

  // Render Ledger
  ledgerBody.innerHTML = '';
  transactions.forEach(txn => {
    let statusColor = '';
    if (txn.status === 'Completed') statusColor = 'var(--dash-success)'; 
    else if (txn.status === 'Disputed') statusColor = 'var(--dash-danger)'; 
    else if (txn.status === 'Refunded') statusColor = 'var(--dash-info)'; 
    else statusColor = 'var(--dash-accent)'; 

    ledgerBody.innerHTML += `
      <tr>
        <td style="font-family: monospace; color: var(--dash-muted) !important;">#${txn.id}</td>
        <td style="color: var(--dash-muted) !important;">${txn.date}</td>
        <td style="color: var(--dash-muted) !important;">${txn.type}</td>
        <td style="font-weight: 600; color: ${statusColor} !important;">${formatPHP(txn.amount)}</td>
        <td style="color: ${statusColor} !important; font-weight: 600; font-size: 0.8rem; letter-spacing: 0.5px;">${txn.status.toUpperCase()}</td>
      </tr>
    `;
  });

  // Render KYC
  kycBody.innerHTML = '';
  if (pendingKYC.length === 0) {
    kycBody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--dash-muted) !important; padding: 3rem 1rem;">No pending verification requests at this time.</td></tr>`;
  } else {
    pendingKYC.forEach(req => {
      const imageSource = req.imageData ? req.imageData : 'https://via.placeholder.com/150x100?text=No+Image';
      kycBody.innerHTML += `
        <tr>
          <td>
            <div style="font-weight: 600; color: var(--dash-text) !important;">${req.name}</div>
            <div style="color: var(--dash-muted) !important; font-size: 0.85rem; margin-top: 4px;">${req.email}</div>
          </td>
          <td style="color: var(--dash-text) !important; font-size: 0.9rem;">${req.idType}</td>
          <td>
            <a href="#" onclick="viewDocument('${req.id}'); return false;" style="color: var(--dash-accent) !important; text-decoration: none; font-size: 0.85rem; font-weight: 500; border-bottom: 1px dashed var(--dash-accent); padding-bottom: 2px;">View Document</a>
          </td>
          <td>
            <button class="btn-resolve" style="margin-right: 8px;" onclick="approveKYC('${req.id}')">Approve</button>
            <button class="btn-danger" style="margin: 0;" onclick="rejectKYC('${req.id}')">Reject</button>
          </td>
        </tr>
      `;
    });
  }

  // Render Disputes 
  disputesBody.innerHTML = '';
  if (disputedTxns.length === 0) {
    disputesBody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--dash-muted) !important; padding: 3rem 1rem;">System Clear: No active disputes requiring arbitration.</td></tr>`;
  } else {
    disputedTxns.forEach(txn => {
      disputesBody.innerHTML += `
        <tr>
          <td style="font-family: monospace; color: var(--dash-muted) !important;">#${txn.id}</td>
          <td style="color: var(--dash-text) !important;">User <span style="color: var(--dash-muted) !important; margin: 0 5px;">vs</span> <strong style="color: var(--dash-text) !important;">${txn.counterparty}</strong></td>
          <td style="font-weight: 600; color: var(--dash-danger) !important;">${formatPHP(txn.amount)}</td>
          <td>
            <button class="btn-resolve" onclick="resolveDispute(${txn.id}, 'seller')">Release to Seller</button>
            <button class="btn-danger" style="margin-left: 8px; margin-top: 0;" onclick="resolveDispute(${txn.id}, 'buyer')">Refund Buyer</button>
          </td>
        </tr>
      `;
    });
  }

  // Render Manage Users (NEW: Links to the Modal)
  if (usersBody) {
    usersBody.innerHTML = '';
    activeUsersList.forEach(u => {
      let statColor = u.status === 'Active' ? 'var(--dash-success)' : 'var(--dash-danger)';
      usersBody.innerHTML += `
        <tr>
          <td style="font-family: monospace; color: var(--dash-muted) !important;">${u.id}</td>
          <td style="color: var(--dash-text) !important;">
            <div style="font-weight: 600;">${u.name}</div>
            <div style="color: var(--dash-muted) !important; font-size: 0.85rem; margin-top: 4px;">${u.email}</div>
          </td>
          <td style="color: ${statColor} !important; font-weight: 600; font-size: 0.8rem; letter-spacing: 0.5px;">${u.status.toUpperCase()}</td>
          <td>
            <button class="btn-outline-admin" onclick="openUserModal('${u.id}')">Edit Account</button>
          </td>
        </tr>
      `;
    });
  }
}

// --- 5. ADMIN ACTIONS ---
function approveKYC(id) {
  pendingKYC = pendingKYC.filter(req => req.id.toString() !== id.toString());
  saveSharedState();
  localStorage.setItem('kycStatus', 'Approved'); 
  alert("User ID Verified & Approved. The user's account is fully active.");
  renderAdminDashboard();
}

function rejectKYC(id) {
  pendingKYC = pendingKYC.filter(req => req.id.toString() !== id.toString());
  saveSharedState();
  localStorage.setItem('kycStatus', 'Rejected'); 
  alert("User ID Rejected. The user will be notified to re-upload.");
  renderAdminDashboard();
}

function resolveDispute(txnId, winner) {
  const txnIndex = transactions.findIndex(t => t.id === txnId);
  if (txnIndex !== -1) {
    if (winner === 'seller') {
      transactions[txnIndex].status = 'Completed';
      alert(`Dispute Resolved.\n\nFunds have been permanently released to ${transactions[txnIndex].counterparty}.`);
    } else if (winner === 'buyer') {
      transactions[txnIndex].status = 'Refunded';
      userBalance += transactions[txnIndex].amount; 
      alert(`Dispute Resolved.\n\nThe locked amount of ${formatPHP(transactions[txnIndex].amount)} has been successfully refunded back to the User's Wallet.`);
    }
    saveSharedState();
    renderAdminDashboard();
  }
}

// --- 6. MODALS (KYC & USER MANAGEMENT) ---
function viewDocument(reqId) {
  let modal = document.getElementById('kyc-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'kyc-modal';
    modal.style.cssText = 'display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.95); z-index: 9999; justify-content: center; align-items: center; flex-direction: column;';
    modal.innerHTML = `
      <h3 style="color: #fafafa; margin-bottom: 20px; font-weight: 500; font-family: 'Inter', sans-serif;">Identity Verification Document</h3>
      <img id="kyc-modal-img" src="" style="max-width: 90%; max-height: 70vh; border-radius: 4px; box-shadow: 0 10px 40px rgba(0,0,0,0.5); margin-bottom: 24px;">
      <button onclick="document.getElementById('kyc-modal').style.display='none'" style="padding: 10px 24px; font-weight: 600; background: #fafafa; color: #09090b; border: none; border-radius: 4px; cursor: pointer; transition: opacity 0.2s;">Close Document</button>
    `;
    document.body.appendChild(modal);
  }

  const req = pendingKYC.find(r => r.id.toString() === reqId.toString());
  if (req) {
    const imageSource = req.imageData ? req.imageData : 'https://via.placeholder.com/600x400?text=No+Image+Provided';
    document.getElementById('kyc-modal-img').src = imageSource;
    modal.style.display = 'flex'; 
  }
}

function openUserModal(userId) {
  const user = activeUsersList.find(u => u.id === userId);
  if (!user) return;

  // Populate data
  document.getElementById('modal-u-name').textContent = user.name;
  document.getElementById('modal-u-id').textContent = user.id;
  document.getElementById('modal-u-email').textContent = user.email;
  
  const statusEl = document.getElementById('modal-u-status');
  statusEl.textContent = user.status.toUpperCase();
  statusEl.style.color = user.status === 'Active' ? 'var(--dash-success)' : 'var(--dash-danger)';

  // Build Action Buttons
  const actionsDiv = document.getElementById('modal-user-actions');
  if (user.status === 'Active') {
    actionsDiv.innerHTML = `<button class="btn-danger" style="width: 100%;" onclick="toggleUserStatus('${user.id}', 'Suspended')">Suspend Account</button>`;
  } else {
    actionsDiv.innerHTML = `<button class="btn-resolve" style="width: 100%;" onclick="toggleUserStatus('${user.id}', 'Active')">Reactivate Account</button>`;
  }

  // Show Modal
  document.getElementById('user-modal').style.display = 'flex';
}

function toggleUserStatus(userId, newStatus) {
  const userIndex = activeUsersList.findIndex(u => u.id === userId);
  if (userIndex !== -1) {
    activeUsersList[userIndex].status = newStatus;
    alert(`Success: User account has been ${newStatus.toLowerCase()}.`);
    document.getElementById('user-modal').style.display = 'none';
    renderAdminDashboard(); // Refresh table immediately
  }
}

// Initialize on Load
document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('admin-dashboard') && localStorage.getItem('isAdminLoggedIn') !== 'true') {
    window.location.href = 'admin-login.html';
  }
  renderAdminDashboard();
});