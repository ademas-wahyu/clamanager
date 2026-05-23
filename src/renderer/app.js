// State
let currentSettings = {};

// DOM Elements
const tabs = document.querySelectorAll('.tab-btn');
const tabPanes = document.querySelectorAll('.tab-pane');
const btnLoad = document.getElementById('btn-load');
const btnImport = document.getElementById('btn-import');
const btnSave = document.getElementById('btn-save');
const btnAddApiKey = document.getElementById('btn-add-api-key');
const btnAddModel = document.getElementById('btn-add-model');
const statusMessage = document.getElementById('status-message');
const rawJson = document.getElementById('raw-json');

// Tab switching
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    tabPanes.forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
  });
});

// Show status message
function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.className = `status ${isError ? 'error' : 'success'}`;
  setTimeout(() => statusMessage.classList.add('hidden'), 5000);
}

// Load settings from file
async function loadSettings() {
  try {
    const result = await window.electronAPI.loadSettings();
    if (result.success) {
      currentSettings = result.data;
      populateForm(currentSettings);
      showStatus('Settings loaded successfully');
    } else {
      showStatus(`Error: ${result.error}`, true);
    }
  } catch (error) {
    showStatus(`Error: ${error.message}`, true);
  }
}

// Import settings from file
async function importSettings() {
  try {
    const result = await window.electronAPI.selectSettingsFile();
    if (result.canceled) return;

    const loadResult = await window.electronAPI.loadSettingsFromPath(result.filePaths[0]);
    if (loadResult.success) {
      currentSettings = loadResult.data;
      populateForm(currentSettings);
      showStatus('Settings imported successfully');
    } else {
      showStatus(`Error: ${loadResult.error}`, true);
    }
  } catch (error) {
    showStatus(`Error: ${error.message}`, true);
  }
}

// Save settings
async function saveSettings() {
  try {
    const settings = collectFormData();
    const result = await window.electronAPI.saveSettings(settings);
    if (result.success) {
      showStatus('Settings saved successfully');
    } else {
      showStatus(`Error: ${result.error}`, true);
    }
  } catch (error) {
    showStatus(`Error: ${error.message}`, true);
  }
}

// Populate form from settings object
function populateForm(settings) {
  const env = settings.env || {};

  // API Keys section
  document.getElementById('api-key-anthropic').value = env.ANTHROPIC_AUTH_TOKEN || '';
  document.getElementById('api-base-url').value = env.ANTHROPIC_BASE_URL || '';

  // Additional env variables
  const envContainer = document.getElementById('env-container');
  envContainer.innerHTML = '';
  Object.entries(env).forEach(([key, value]) => {
    if (!key.startsWith('ANTHROPIC_')) {
      addEnvRow(key, value);
    }
  });

  // Model Mapping (from env)
  document.getElementById('opus-model').value = env.ANTHROPIC_DEFAULT_OPUS_MODEL || '';
  document.getElementById('sonnet-model').value = env.ANTHROPIC_DEFAULT_SONNET_MODEL || '';
  document.getElementById('haiku-model').value = env.ANTHROPIC_DEFAULT_HAIKU_MODEL || '';

  // Custom models
  const customModelsList = document.getElementById('custom-models-list');
  customModelsList.innerHTML = '';
  if (settings.customModels) {
    settings.customModels.forEach(model => addCustomModel(model));
  }

  // General settings
  if (settings.theme) {
    document.getElementById('theme').value = settings.theme;
  }
  if (settings.autoUpdate !== undefined) {
    document.getElementById('auto-update').checked = settings.autoUpdate;
  }
  if (settings.verboseLogging !== undefined) {
    document.getElementById('verbose-logging').checked = settings.verboseLogging;
  }
  if (settings.maxHistory) {
    document.getElementById('max-history').value = settings.maxHistory;
  }

  // Raw JSON
  rawJson.value = JSON.stringify(settings, null, 2);
}

// Collect form data into settings object
function collectFormData() {
  const settings = {};
  const env = {};

  // Env variables - API Configuration
  const authToken = document.getElementById('api-key-anthropic').value.trim();
  const baseUrl = document.getElementById('api-base-url').value.trim();
  const opusModel = document.getElementById('opus-model').value.trim();
  const sonnetModel = document.getElementById('sonnet-model').value.trim();
  const haikuModel = document.getElementById('haiku-model').value.trim();

  if (authToken) env.ANTHROPIC_AUTH_TOKEN = authToken;
  if (baseUrl) env.ANTHROPIC_BASE_URL = baseUrl;
  if (opusModel) env.ANTHROPIC_DEFAULT_OPUS_MODEL = opusModel;
  if (sonnetModel) env.ANTHROPIC_DEFAULT_SONNET_MODEL = sonnetModel;
  if (haikuModel) env.ANTHROPIC_DEFAULT_HAIKU_MODEL = haikuModel;

  // Additional env variables
  collectEnvRows().forEach(({ key, value }) => {
    if (key) env[key] = value;
  });

  if (Object.keys(env).length > 0) {
    settings.env = env;
  }

  // Custom models
  const customModels = collectCustomModels();
  if (customModels.length > 0) settings.customModels = customModels;

  // General
  const theme = document.getElementById('theme').value;
  const autoUpdate = document.getElementById('auto-update').checked;
  const verboseLogging = document.getElementById('verbose-logging').checked;
  const maxHistory = document.getElementById('max-history').value;

  if (theme) settings.theme = theme;
  settings.autoUpdate = autoUpdate;
  settings.verboseLogging = verboseLogging;
  if (maxHistory) settings.maxHistory = parseInt(maxHistory);

  // Merge with raw JSON if in that tab
  try {
    const rawData = JSON.parse(rawJson.value);
    Object.assign(settings, rawData);
  } catch (e) {
    // Ignore invalid JSON
  }

  return settings;
}

// Add env row
function addEnvRow(key = '', value = '') {
  const container = document.getElementById('env-container');
  const row = document.createElement('div');
  row.className = 'dynamic-row';
  row.innerHTML = `
    <input type="text" placeholder="Variable name" class="env-key" value="${key}">
    <div class="password-container">
      <input type="password" placeholder="Value" class="env-value" value="${value}">
      <button class="toggle-password">Show</button>
    </div>
    <button class="btn-remove" onclick="this.parentElement.remove()">Remove</button>
  `;
  container.appendChild(row);

  const toggleBtn = row.querySelector('.toggle-password');
  const input = toggleBtn.previousElementSibling;
  toggleBtn.addEventListener('click', () => togglePassword(input, toggleBtn));
}

// Collect env rows
function collectEnvRows() {
  const rows = [];
  document.querySelectorAll('#env-container .dynamic-row').forEach(row => {
    const key = row.querySelector('.env-key').value.trim();
    const value = row.querySelector('.env-value').value.trim();
    if (key) {
      rows.push({ key, value });
    }
  });
  return rows;
}

// Add custom model (for reference/model catalog)
function addCustomModel(model = {}) {
  const container = document.getElementById('custom-models-list');
  const card = document.createElement('div');
  card.className = 'model-card';
  card.innerHTML = `
    <div class="model-card-header">
      <h4>Custom Model</h4>
      <button class="btn btn-small btn-remove" onclick="this.closest('.model-card').remove()">Remove</button>
    </div>
    <div class="form-group">
      <label>Model ID (e.g., ollama/model-name)</label>
      <input type="text" class="model-id" placeholder="e.g., ollama/kimi-k2.5" value="${model.id || ''}">
    </div>
    <div class="form-group">
      <label>Display Name</label>
      <input type="text" class="model-name" placeholder="e.g., Kimi K2.5" value="${model.name || ''}">
    </div>
  `;
  container.appendChild(card);
}

// Collect custom models
function collectCustomModels() {
  const models = [];
  document.querySelectorAll('.model-card').forEach(card => {
    const id = card.querySelector('.model-id').value.trim();
    const name = card.querySelector('.model-name').value.trim();
    if (id) {
      models.push({ id, name });
    }
  });
  return models;
}

// Toggle password visibility
function togglePassword(input, button) {
  if (input.type === 'password') {
    input.type = 'text';
    button.textContent = 'Hide';
  } else {
    input.type = 'password';
    button.textContent = 'Show';
  }
}

// Toggle password listeners
document.querySelectorAll('.toggle-password').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target) || btn.previousElementSibling;
    togglePassword(target, btn);
  });
});

// Event listeners
btnLoad.addEventListener('click', loadSettings);
btnImport.addEventListener('click', importSettings);
btnSave.addEventListener('click', saveSettings);
btnAddApiKey.addEventListener('click', () => addEnvRow());
btnAddModel.addEventListener('click', () => addCustomModel());

// Update raw JSON on tab switch to raw
document.querySelector('[data-tab="raw"]').addEventListener('click', () => {
  const settings = collectFormData();
  rawJson.value = JSON.stringify(settings, null, 2);
});

// Load on startup
loadSettings();
