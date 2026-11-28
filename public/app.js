/* =============================================================
   TokenX Frontend — app.js
   Pure Vanilla JavaScript, no frameworks
   Communicates with the TokenX REST API at /api/*
   ============================================================= */

const API = ''; // same origin — Express serves both API and frontend

// ---- App State ----
let currentUser = null;   // logged-in user object { id, name, email, role, token }
let currentPage = 'home';
let selectedServiceId = null;
let selectedServiceName = '';
let selectedServiceDesc = '';
let selectedPriority = 'NORMAL';
let allMyTokens = [];     // cached tokens list

// ============================================================
//  UTILITY FUNCTIONS
// ============================================================

/** Make an API call with auto auth headers */
async function apiCall(method, path, body = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (currentUser && currentUser.token) {
    headers['Authorization'] = 'Bearer ' + currentUser.token;
  }
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(API + path, opts);
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

/** Show a toast notification */
function showToast(message, type = 'info') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span class="toast-msg">${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'toastOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

/** Format a timestamp to a readable date/time */
function formatDateTime(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

/** Get time-of-day greeting */
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

/** Get appropriate emoji for a service */
function getServiceEmoji(name) {
  const n = name.toLowerCase();
  if (n.includes('deposit'))      return '💰';
  if (n.includes('withdrawal'))   return '💵';
  if (n.includes('account'))      return '🏦';
  if (n.includes('document'))     return '📄';
  if (n.includes('loan'))         return '💳';
  if (n.includes('insurance'))    return '🛡️';
  return '🏛️';
}

/** Show/hide a modal */
function openModal(id) {
  document.getElementById(id).classList.add('open');
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.remove('open');
  });
});

// ============================================================
//  AUTH — Login / Register
// ============================================================

function switchAuthTab(tab) {
  const isLogin = tab === 'login';
  document.getElementById('tab-login').classList.toggle('active', isLogin);
  document.getElementById('tab-register').classList.toggle('active', !isLogin);
  document.getElementById('login-form').style.display    = isLogin ? '' : 'none';
  document.getElementById('register-form').style.display = isLogin ? 'none' : '';
  clearAuthError();
}

function showAuthError(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg;
  el.classList.add('show');
}
function clearAuthError() {
  document.getElementById('auth-error').classList.remove('show');
}

function selectRole(role) {
  document.getElementById('role-customer-lbl').classList.toggle('selected', role === 'customer');
  document.getElementById('role-staff-lbl').classList.toggle('selected', role === 'staff');
}

async function handleLogin(e) {
  e.preventDefault();
  clearAuthError();
  const btn = document.getElementById('login-btn');
  btn.disabled = true;
  btn.textContent = 'Logging in...';

  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  try {
    const res = await apiCall('POST', '/api/auth/login', { email, password });
    if (res.ok) {
      currentUser = { ...res.data.data.user, token: res.data.data.token };
      localStorage.setItem('tokenx_user', JSON.stringify(currentUser));
      initApp();
    } else {
      showAuthError(res.data.message || 'Invalid email or password.');
    }
  } catch (err) {
    showAuthError('Cannot connect to server. Make sure the backend is running.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Login to TokenX';
  }
}

async function handleRegister(e) {
  e.preventDefault();
  clearAuthError();
  const btn = document.getElementById('register-btn');
  btn.disabled = true;
  btn.textContent = 'Creating account...';

  const name     = document.getElementById('reg-name').value.trim();
  const email    = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  const role     = document.querySelector('input[name="role"]:checked').value;

  try {
    const res = await apiCall('POST', '/api/auth/register', { name, email, password, role });
    if (res.ok) {
      showToast('Account created! Please log in.', 'success');
      // pre-fill login
      document.getElementById('login-email').value = email;
      switchAuthTab('login');
    } else {
      const msg = res.data.errors ? res.data.errors[0].msg : res.data.message;
      showAuthError(msg || 'Registration failed.');
    }
  } catch (err) {
    showAuthError('Cannot connect to server. Make sure the backend is running.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Create Account';
  }
}

function handleLogout() {
  currentUser = null;
  allMyTokens = [];
  localStorage.removeItem('tokenx_user');
  document.getElementById('app-screen').classList.remove('visible');
  document.getElementById('auth-screen').style.display = 'flex';
  showToast('Logged out successfully.', 'info');
}

// ============================================================
//  INIT APP (after login)
// ============================================================

function initApp() {
  if (!currentUser) return;

  // Hide auth, show app
  document.getElementById('auth-screen').style.display = 'none';
  document.getElementById('app-screen').classList.add('visible');

  // Update sidebar user info
  document.getElementById('sidebar-user-name').textContent = currentUser.name;
  document.getElementById('sidebar-user-role').textContent = currentUser.role;
  document.getElementById('user-avatar-text').textContent  = currentUser.name.charAt(0).toUpperCase();
  document.getElementById('topbar-user-name').textContent  = currentUser.name.split(' ')[0];
  document.getElementById('home-greeting').textContent     = getGreeting() + ', ' + currentUser.name.split(' ')[0] + '! 👋';

  // Navigate to home and load data
  navigate('home');
  loadHomePage();
}

// ============================================================
//  NAVIGATION
// ============================================================

function navigate(page) {
  currentPage = page;
  // Update nav items
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  const navEl = document.getElementById('nav-' + page);
  if (navEl) navEl.classList.add('active');

  // Update topbar title
  const titles = { home: '🏠 Home', services: '🏛️ Services', 'my-tokens': '🎟️ My Tokens', 'queue-status': '📊 Queue Status' };
  document.getElementById('topbar-title').textContent = titles[page] || '';

  // Show correct page section
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');

  // Load data for the page
  if (page === 'services')      loadServices();
  if (page === 'my-tokens')     loadMyTokens();
  if (page === 'queue-status')  loadQueueStatus();

  closeSidebar();
}

// ============================================================
//  HOME PAGE
// ============================================================

async function loadHomePage() {
  await loadMyTokens(true); // silent load
  renderHomePage();
}

function renderHomePage() {
  const total     = allMyTokens.length;
  const waiting   = allMyTokens.filter(t => t.status === 'WAITING').length;
  const serving   = allMyTokens.filter(t => t.status === 'SERVING').length;
  const completed = allMyTokens.filter(t => t.status === 'COMPLETED').length;

  document.getElementById('stat-my-tokens').textContent = total;
  document.getElementById('stat-waiting').textContent   = waiting;
  document.getElementById('stat-serving').textContent   = serving;
  document.getElementById('stat-completed').textContent = completed;

  // Update badge
  const badge = document.getElementById('tokens-badge');
  if (waiting > 0) {
    badge.style.display = '';
    badge.textContent = waiting;
  } else {
    badge.style.display = 'none';
  }

  // Active token = most recent WAITING or SERVING token
  const activeToken = allMyTokens.find(t => t.status === 'WAITING' || t.status === 'SERVING');
  const area = document.getElementById('active-token-area');

  if (activeToken) {
    area.innerHTML = `
      <div class="token-ticket">
        <div class="token-number-display">${activeToken.token_number}</div>
        <div class="token-divider"></div>
        <div class="token-details">
          <div class="token-service-name">${activeToken.service}</div>
          <span class="badge badge-${activeToken.status.toLowerCase()}">${activeToken.status}</span>
          <div class="token-meta">
            <div class="token-meta-item">
              <div class="meta-label">Priority</div>
              <div class="meta-value">${activeToken.priority === 'HIGH' ? '🔴 HIGH' : '🟢 NORMAL'}</div>
            </div>
            <div class="token-meta-item">
              <div class="meta-label">Generated At</div>
              <div class="meta-value" style="font-size:14px;">${formatDateTime(activeToken.created_at)}</div>
            </div>
          </div>
          <div class="token-ticket-actions">
            ${activeToken.status === 'WAITING' ? `
              <button class="btn-sm btn-info" onclick="showWaitingTime(${activeToken.id}, '${activeToken.token_number}', '${activeToken.service}')">⏱ Wait Time</button>
              <button class="btn-sm btn-danger" onclick="cancelToken(${activeToken.id})">✕ Cancel</button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  } else {
    area.innerHTML = `
      <div class="card">
        <div class="no-active-token">
          <div class="empty-icon">🎫</div>
          <p>No active token right now.</p>
          <button class="btn-primary" style="width:auto;padding:12px 28px;" onclick="navigate('services')">Get a Token Now</button>
        </div>
      </div>
    `;
  }
}

// ============================================================
//  SERVICES PAGE
// ============================================================

async function loadServices() {
  const container = document.getElementById('services-container');
  container.innerHTML = '<div class="loading-overlay"><div class="spinner"></div><span style="margin-top:8px;">Loading services...</span></div>';

  try {
    const res = await apiCall('GET', '/api/services');
    if (!res.ok) { container.innerHTML = '<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Failed to load services</h3></div>'; return; }

    const services = res.data.data;
    if (!services || services.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon">🏛️</div><h3>No services available</h3></div>';
      return;
    }

    container.innerHTML = '<div class="services-grid">' +
      services.map(svc => `
        <div class="service-card" onclick="openGetTokenModal(${svc.id}, '${escapeHtml(svc.name)}', '${escapeHtml(svc.description || '')}')">
          <span class="service-emoji">${getServiceEmoji(svc.name)}</span>
          <div class="service-name">${svc.name}</div>
          <div class="service-desc">${svc.description || 'Available service at this branch.'}</div>
          <div class="service-footer">
            <span class="service-time">⏱ ~${svc.average_service_time} min avg</span>
            <button class="btn-get-token">Get Token</button>
          </div>
        </div>
      `).join('') + '</div>';
  } catch (err) {
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Cannot connect to server</h3><p>Make sure the backend is running on port 3000.</p></div>';
  }
}

function escapeHtml(str) {
  return String(str).replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// ============================================================
//  GET TOKEN MODAL
// ============================================================

function openGetTokenModal(serviceId, serviceName, serviceDesc) {
  selectedServiceId   = serviceId;
  selectedServiceName = serviceName;
  selectedServiceDesc = serviceDesc;
  selectedPriority    = 'NORMAL';

  document.getElementById('modal-title').textContent   = 'Get a Token';
  document.getElementById('modal-svc-name').textContent = serviceName;
  document.getElementById('modal-svc-desc').textContent = serviceDesc || '';
  document.getElementById('prio-normal-lbl').classList.add('selected');
  document.getElementById('prio-high-lbl').classList.remove('selected');
  document.getElementById('prio-normal').checked = true;
  document.getElementById('token-modal-error').classList.remove('show');

  const btn = document.getElementById('confirm-token-btn');
  btn.disabled = false;
  btn.textContent = '🎫 Generate My Token';

  openModal('get-token-modal');
}

function selectPriority(p) {
  selectedPriority = p;
  document.getElementById('prio-normal-lbl').classList.toggle('selected', p === 'NORMAL');
  document.getElementById('prio-high-lbl').classList.toggle('selected', p === 'HIGH');
}

async function confirmGetToken() {
  const btn = document.getElementById('confirm-token-btn');
  btn.disabled = true;
  btn.textContent = 'Generating...';
  document.getElementById('token-modal-error').classList.remove('show');

  try {
    const res = await apiCall('POST', '/api/tokens', {
      service_id: selectedServiceId,
      priority: selectedPriority
    });

    if (res.ok) {
      closeModal('get-token-modal');
      const tokenData = res.data.data;

      // Show success modal
      document.getElementById('success-token-num').textContent = tokenData.tokenNumber;
      document.getElementById('success-svc-name').textContent  = tokenData.service;
      openModal('success-modal');

      // Fetch wait time for the success modal
      const wtRes = await apiCall('GET', '/api/tokens/' + tokenData.tokenId + '/waiting-time');
      if (wtRes.ok) {
        const wt = wtRes.data.data;
        document.getElementById('success-wait-mins').textContent = wt.estimatedWaitingTime + ' min';
        document.getElementById('success-ahead').textContent     = wt.peopleAhead;
      }

      // Reload tokens cache
      await loadMyTokens(true);
      renderHomePage();
      showToast('Token ' + tokenData.tokenNumber + ' generated!', 'success');
    } else {
      const errEl = document.getElementById('token-modal-error');
      errEl.textContent = res.data.message || 'Failed to generate token.';
      errEl.classList.add('show');
    }
  } catch (err) {
    const errEl = document.getElementById('token-modal-error');
    errEl.textContent = 'Server error. Please try again.';
    errEl.classList.add('show');
  } finally {
    btn.disabled = false;
    btn.textContent = '🎫 Generate My Token';
  }
}

// ============================================================
//  MY TOKENS PAGE
// ============================================================

async function loadMyTokens(silent = false) {
  const container = document.getElementById('my-tokens-container');
  if (!silent) {
    container.innerHTML = '<div class="loading-overlay"><div class="spinner"></div><span style="margin-top:8px;">Loading your tokens...</span></div>';
  }

  try {
    const res = await apiCall('GET', '/api/tokens/my');
    if (!res.ok) { if (!silent) showToast('Failed to load tokens.', 'error'); return; }

    allMyTokens = res.data.data || [];

    if (!silent) {
      renderMyTokensList(container);
    }
  } catch (err) {
    if (!silent) container.innerHTML = '<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Cannot connect to server</h3></div>';
  }
}

function renderMyTokensList(container) {
  if (!container) container = document.getElementById('my-tokens-container');

  if (allMyTokens.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🎟️</div>
        <h3>No tokens yet</h3>
        <p>You haven't generated any tokens. Go to Services to get started.</p>
        <button class="btn-primary" style="width:auto;padding:12px 28px;" onclick="navigate('services')">Browse Services</button>
      </div>
    `;
    return;
  }

  container.innerHTML = '<div class="tokens-list">' +
    allMyTokens.map(t => `
      <div class="token-item" id="titem-${t.id}">
        <div class="token-num">${t.token_number}</div>
        <div class="token-info">
          <div class="token-svc">${t.service}</div>
          <div class="token-time">Generated: ${formatDateTime(t.created_at)}</div>
        </div>
        <div class="token-item-actions">
          <span class="badge badge-${t.status.toLowerCase()}">${t.status}</span>
          ${t.status === 'WAITING' ? `
            <button class="btn-sm btn-info" onclick="showWaitingTime(${t.id}, '${t.token_number}', '${t.service}')">⏱</button>
            <button class="btn-sm btn-danger" onclick="cancelToken(${t.id})">✕ Cancel</button>
          ` : ''}
        </div>
      </div>
    `).join('') + '</div>';
}

// ============================================================
//  CANCEL TOKEN
// ============================================================

async function cancelToken(tokenId) {
  if (!confirm('Are you sure you want to cancel this token?')) return;

  try {
    const res = await apiCall('POST', '/api/tokens/' + tokenId + '/cancel');
    if (res.ok) {
      showToast('Token cancelled.', 'info');
      await loadMyTokens(true);
      renderHomePage();
      // update the list if we're on my-tokens page
      if (currentPage === 'my-tokens') renderMyTokensList();
    } else {
      showToast(res.data.message || 'Cannot cancel token.', 'error');
    }
  } catch (err) {
    showToast('Server error.', 'error');
  }
}

// ============================================================
//  WAITING TIME MODAL
// ============================================================

async function showWaitingTime(tokenId, tokenNum, service) {
  document.getElementById('wm-token-num').textContent = tokenNum;
  document.getElementById('wm-svc').textContent       = service;
  document.getElementById('wm-mins').textContent  = '...';
  document.getElementById('wm-ahead').textContent = '...';
  document.getElementById('wm-avg').textContent   = '...';
  openModal('wait-modal');

  try {
    const res = await apiCall('GET', '/api/tokens/' + tokenId + '/waiting-time');
    if (res.ok) {
      const d = res.data.data;
      document.getElementById('wm-mins').textContent  = d.estimatedWaitingTime + ' min';
      document.getElementById('wm-ahead').textContent = d.peopleAhead;
      document.getElementById('wm-avg').textContent   = d.averageServiceTime + ' min';
    } else {
      document.getElementById('wm-mins').textContent = 'Unavailable';
    }
  } catch (err) {
    document.getElementById('wm-mins').textContent = 'Error';
  }
}

// ============================================================
//  QUEUE STATUS PAGE
// ============================================================

async function loadQueueStatus() {
  const container = document.getElementById('queue-list-container');
  container.innerHTML = '<div class="loading-overlay"><div class="spinner"></div></div>';
  document.getElementById('qs-waiting').textContent = '—';
  document.getElementById('qs-now').textContent = '—';
  document.getElementById('qs-services').textContent = '—';

  try {
    // Get services count
    const svcRes = await apiCall('GET', '/api/services');
    const svcCount = svcRes.ok ? (svcRes.data.data || []).length : '—';
    document.getElementById('qs-services').textContent = svcCount;

    // Get all my tokens to show context
    const tkRes = await apiCall('GET', '/api/tokens/my');
    if (tkRes.ok) {
      const tokens = tkRes.data.data || [];
      const waiting = tokens.filter(t => t.status === 'WAITING').length;
      const serving = tokens.find(t => t.status === 'SERVING');
      document.getElementById('qs-waiting').textContent = waiting;
      document.getElementById('qs-now').textContent = serving ? serving.token_number : '—';
    }

    // Show token list with all statuses
    const myTokens = (tkRes.ok ? tkRes.data.data : null) || [];

    if (myTokens.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📊</div>
          <h3>No queue data</h3>
          <p>Generate a token first to see your queue position.</p>
          <button class="btn-primary" style="width:auto;padding:12px 28px;" onclick="navigate('services')">Get a Token</button>
        </div>
      `;
      return;
    }

    // Show all tokens grouped by status
    const waitingTokens = myTokens.filter(t => t.status === 'WAITING');
    const servingTokens = myTokens.filter(t => t.status === 'SERVING');

    let html = '';

    if (servingTokens.length > 0) {
      html += '<div style="margin-bottom:20px;"><div class="page-header" style="margin-bottom:12px;"><h2 style="font-size:15px;color:var(--blue);">🔵 Currently Being Served</h2></div>';
      html += '<div class="tokens-list">' + servingTokens.map(t => `
        <div class="token-item" style="border-color:rgba(59,130,246,0.3);">
          <div class="token-num">${t.token_number}</div>
          <div class="token-info">
            <div class="token-svc">${t.service}</div>
            <div class="token-time">Called at: ${formatDateTime(t.called_at)}</div>
          </div>
          <span class="badge badge-serving">SERVING</span>
        </div>
      `).join('') + '</div></div>';
    }

    if (waitingTokens.length > 0) {
      html += '<div><div class="page-header" style="margin-bottom:12px;"><h2 style="font-size:15px;color:var(--amber);">⏳ Your Waiting Tokens</h2></div>';
      html += '<div class="tokens-list">' + waitingTokens.map(t => `
        <div class="token-item">
          <div class="token-num">${t.token_number}</div>
          <div class="token-info">
            <div class="token-svc">${t.service}</div>
            <div class="token-time">Since ${formatDateTime(t.created_at)}</div>
          </div>
          <div class="token-item-actions">
            <span class="badge badge-waiting">WAITING</span>
            <button class="btn-sm btn-info" onclick="showWaitingTime(${t.id}, '${t.token_number}', '${t.service}')">⏱ Wait</button>
          </div>
        </div>
      `).join('') + '</div></div>';
    }

    container.innerHTML = html;

  } catch (err) {
    container.innerHTML = '<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Cannot connect to server</h3></div>';
  }
}

// ============================================================
//  SIDEBAR MOBILE TOGGLE
// ============================================================

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('sidebar-overlay').classList.toggle('open');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('open');
}

// ============================================================
//  AUTO-REFRESH active tokens every 30 seconds
// ============================================================

setInterval(async () => {
  if (!currentUser) return;
  await loadMyTokens(true);
  if (currentPage === 'home') renderHomePage();
}, 30000);

// ============================================================
//  INIT ON PAGE LOAD
// ============================================================

(function init() {
  // Check if user is already logged in (from localStorage)
  const saved = localStorage.getItem('tokenx_user');
  if (saved) {
    try {
      currentUser = JSON.parse(saved);
      initApp();
    } catch (e) {
      localStorage.removeItem('tokenx_user');
    }
  }
})();
