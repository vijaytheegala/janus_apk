
// --- State ---
const state = {
    currentTab: 'app_config',
    data: {
        app_config: {},
        coupons: [],
        players: [],
        communities: [],
        events: []
    }
};

const ACCESS_CODE = "1483";

// --- Auth ---
function checkAccess() {
    const code = document.getElementById('access-code').value;
    if (code === ACCESS_CODE) {
        document.getElementById('access-gate').style.display = 'none';
        document.getElementById('dashboard-ui').style.display = 'block';
        loadAllData();
    } else {
        const err = document.getElementById('error-msg');
        err.style.opacity = '1';
        setTimeout(() => err.style.opacity = '0', 2000);
    }
}

// --- Data Loading ---
async function loadAllData() {
    const files = ['app_config', 'coupons', 'players', 'communities', 'events'];

    for (const file of files) {
        try {
            const res = await fetch(`data/${file}.json`);
            if (res.ok) {
                state.data[file] = await res.json();
            } else {
                console.error(`Failed to load ${file}.json`);
            }
        } catch (e) {
            console.error(e);
        }
    }
    renderTab();
}

// --- Navigation ---
function switchTab(tab) {
    state.currentTab = tab;

    // Update Sidebar
    document.querySelectorAll('.sidebar-item').forEach(el => {
        el.classList.remove('active');
        if (el.getAttribute('onclick').includes(tab)) el.classList.add('active');
    });

    // Update Header
    document.getElementById('page-title').innerText = formatTitle(tab);

    renderTab();
}

function formatTitle(str) {
    return str.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

// --- Rendering ---
function renderTab() {
    const container = document.getElementById('content-area');
    const data = state.data[state.currentTab];

    container.innerHTML = '';

    if (state.currentTab === 'app_config') {
        renderConfigForm(container, data);
    } else {
        renderTable(container, data);
    }
}

function renderConfigForm(container, data) {
    let html = '<div class="card" style="max-width: 600px;">';

    for (const [key, value] of Object.entries(data)) {
        html += `
            <label>${formatTitle(key)}</label>
            <input type="text" value="${value}" onchange="updateConfig('${key}', this.value)">
        `;
    }
    html += '</div>';
    container.innerHTML = html;
}

function updateConfig(key, val) {
    // Attempt basic type conversion
    if (val === 'true') val = true;
    if (val === 'false') val = false;
    if (!isNaN(val) && val !== '') val = Number(val);

    state.data.app_config[key] = val;
}

function renderTable(container, data) {
    if (!Array.isArray(data)) return;

    // Add Button
    container.innerHTML = `<button class="btn-primary" style="margin-bottom: 20px;" onclick="openAddModal()">+ Add New Item</button>`;

    if (data.length === 0) {
        container.innerHTML += '<p>No items found.</p>';
        return;
    }

    const keys = Object.keys(data[0]).slice(0, 4); // Show first 4 cols

    let table = '<table><thead><tr>';
    keys.forEach(k => table += `<th>${formatTitle(k)}</th>`);
    table += '<th>Actions</th></tr></thead><tbody>';

    data.forEach((item, index) => {
        table += '<tr>';
        keys.forEach(k => table += `<td>${item[k]}</td>`);
        table += `
            <td class="actions">
                <button class="btn-small" onclick="openEditModal(${index})">Edit</button>
                <button class="btn-small btn-danger" onclick="deleteItem(${index})">Delete</button>
            </td>
        </tr>`;
    });
    table += '</tbody></table>';

    container.innerHTML += table;
}

// --- CRUD ---
let editingIndex = -1;

function openAddModal() {
    editingIndex = -1;
    showModal({});
}

function openEditModal(index) {
    editingIndex = index;
    showModal(state.data[state.currentTab][index]);
}

function deleteItem(index) {
    if (confirm("Are you sure?")) {
        state.data[state.currentTab].splice(index, 1);
        renderTab();
    }
}

function showModal(item) {
    const modal = document.getElementById('edit-modal');
    const form = document.getElementById('modal-form');
    document.getElementById('modal-title').innerText = editingIndex === -1 ? "Add New" : "Edit Item";

    // Determine Schema based on current tab logic (simplified for V1: use fields from first item or empty)
    // A better way is to define schemas. For this V1, let's infer from existing data or generic fields.

    let schema = {};
    if (state.currentTab === 'coupons') schema = { id: 'c' + Date.now(), name: '', description: '', coupon: '', category: '' };
    if (state.currentTab === 'players') schema = { id: 'p' + Date.now(), name: '', community: '', link: '', featured: false };
    if (state.currentTab === 'communities') schema = { id: 'comm' + Date.now(), name: '', members: 0, active: true };
    if (state.currentTab === 'events') schema = { id: 'e' + Date.now(), title: '', description: '', date: '', active: true };

    // Merge if editing
    const data = editingIndex === -1 ? schema : item;

    let html = '';
    for (const [key, value] of Object.entries(data)) {
        if (key === 'id') continue; // Don't edit ID
        html += `<label>${formatTitle(key)}</label>`;
        if (typeof value === 'boolean') {
            html += `<select id="field-${key}">
                 <option value="true" ${value ? 'selected' : ''}>True</option>
                 <option value="false" ${!value ? 'selected' : ''}>False</option>
             </select>`;
        } else {
            html += `<input type="text" id="field-${key}" value="${value}">`;
        }
    }

    form.innerHTML = html;
    modal.style.display = 'flex';
}

function saveModal() {
    const inputs = document.querySelectorAll('#modal-form input, #modal-form select');
    const newItem = editingIndex === -1 ? { id: Date.now().toString() } : state.data[state.currentTab][editingIndex];

    inputs.forEach(input => {
        const key = input.id.replace('field-', '');
        let val = input.value;
        if (val === 'true') val = true;
        if (val === 'false') val = false;
        newItem[key] = val;
    });

    if (editingIndex === -1) {
        state.data[state.currentTab].push(newItem);
    } else {
        // Updated by ref, but re-assignment safe
    }

    closeModal();
    renderTab();
}

function closeModal() {
    document.getElementById('edit-modal').style.display = 'none';
}

// --- Export ---
function downloadJSON() {
    const dataStr = JSON.stringify(state.data[state.currentTab], null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.currentTab}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    alert(`Downloaded ${state.currentTab}.json.\nPlease replace the file in your repository to go live.`);
}
