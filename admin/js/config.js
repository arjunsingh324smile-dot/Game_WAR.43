const token = localStorage.getItem('gameHubToken');
const user = JSON.parse(localStorage.getItem('gameHubUser') || 'null');

if (!token || !user || user.role !== 'admin') {
  window.location.href = '/login.html';
}

const headers = {
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
};

const configContainer = document.getElementById('configContainer');
const configMessage = document.getElementById('configMessage');

const toCheckbox = (checked) => (checked ? 'checked' : '');

const renderConfig = (configs) => {
  configContainer.innerHTML = '';

  configs.forEach((cfg) => {
    const form = document.createElement('form');
    form.className = 'card';
    form.innerHTML = `
      <h2>${cfg.gameType}</h2>
      <label><input type="checkbox" name="enabled" ${toCheckbox(cfg.enabled)} /> Enabled</label>
      <label><input type="checkbox" name="localModeEnabled" ${toCheckbox(cfg.localModeEnabled)} /> Local</label>
      <label><input type="checkbox" name="aiEnabled" ${toCheckbox(cfg.aiEnabled)} /> AI</label>
      <label><input type="checkbox" name="onlineModeEnabled" ${toCheckbox(cfg.onlineModeEnabled)} /> Online</label>
      <label>Min Entry Fee <input type="number" name="minEntryFee" min="0" value="${cfg.minEntryFee}" /></label>
      <label>Max Entry Fee <input type="number" name="maxEntryFee" min="0" value="${cfg.maxEntryFee}" /></label>
      <label>Commission % <input type="number" name="defaultCommissionPercent" min="0" max="100" value="${cfg.defaultCommissionPercent}" /></label>
      <button class="btn" type="submit">Save ${cfg.gameType}</button>
    `;

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const payload = {
        enabled: form.elements.enabled.checked,
        localModeEnabled: form.elements.localModeEnabled.checked,
        aiEnabled: form.elements.aiEnabled.checked,
        onlineModeEnabled: form.elements.onlineModeEnabled.checked,
        minEntryFee: Number(form.elements.minEntryFee.value),
        maxEntryFee: Number(form.elements.maxEntryFee.value),
        defaultCommissionPercent: Number(form.elements.defaultCommissionPercent.value),
      };

      const response = await fetch(`/api/admin/game-configs/${cfg.gameType}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (!response.ok) {
        configMessage.textContent = data.message || 'Update failed';
        return;
      }

      configMessage.textContent = `Updated ${cfg.gameType} configuration`;
      await loadConfigs();
    });

    configContainer.appendChild(form);
  });
};

const loadConfigs = async () => {
  const response = await fetch('/api/admin/game-configs', { headers });
  const data = await response.json();

  if (!response.ok) {
    configContainer.textContent = data.message || 'Failed to load game configs';
    return;
  }

  renderConfig(data.configs || []);
};

loadConfigs();
