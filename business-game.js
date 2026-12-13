const DEPARTMENTS = [
  { id: 'executive', name: 'Executive Office', short: 'Executive', x: -6, z: 7, color: '#bca16e', link: 'dashboard.html', tool: 'Executive overview', description: 'Business overview, priorities and owner decisions.' },
  { id: 'finance', name: 'Finance', short: 'Finance', x: -18, z: 7, color: '#789783', link: 'metrics.html', tool: 'Business metrics', description: 'Finance foundations are ready; transaction records are not connected yet.' },
  { id: 'marketing', name: 'Marketing', short: 'Marketing', x: 6, z: 7, color: '#bd826d', link: 'marketing.html', tool: 'Marketing workspace', description: 'Campaign planning and marketing activity.' },
  { id: 'sales', name: 'Sales', short: 'Sales', x: 18, z: 7, color: '#718bb3', link: 'customers.html', tool: 'Customer pipeline', description: 'Customers, leads and follow-up preparation.' },
  { id: 'customer-relations', name: 'Customer Relations', short: 'Customers', x: -18, z: -5, color: '#7e9da1', link: 'customers.html', tool: 'Customer records', description: 'Customer records and follow-up drafts.' },
  { id: 'operations', name: 'Operations', short: 'Operations', x: -6, z: -5, color: '#a89b74', link: 'tasks.html', tool: 'Operational tasks', description: 'Tasks, approvals and workflow templates.' },
  { id: 'human-resources', name: 'Human Resources', short: 'People', x: 6, z: -5, color: '#aa829c', link: 'tasks.html', tool: 'People operations', description: 'The employee records module has not been connected yet.' },
  { id: 'inventory', name: 'Inventory', short: 'Inventory', x: 18, z: -5, color: '#849b75', link: 'products.html', tool: 'Product inventory', description: 'Product catalog, quantities and stock alerts.' },
  { id: 'analytics', name: 'Analytics', short: 'Analytics', x: -18, z: -17, color: '#7995a7', link: 'metrics.html', tool: 'Business metrics', description: 'Available metrics based on saved business records.' },
  { id: 'it', name: 'IT & Technology', short: 'IT', x: -6, z: -17, color: '#7d86a7', link: 'connections.html', tool: 'Connected services', description: 'Integration connections and service access.' }
];

const EMPLOYEES = [
  { id: 'marina-cole', first: 'Marina', last: 'Cole', title: 'Finance Analyst', department: 'finance', personality: 'Measured, detail-oriented and clear about uncertainty.', duties: ['Review financial records', 'Spot changes in business metrics', 'Prepare a concise owner briefing'], color: '#315e55', accent: '#d6b67d', hair: '#3b302b', style: 'curly', glasses: true, x: -19.8, z: 7.65, work: 'At her workstation' },
  { id: 'diego-reyes', first: 'Diego', last: 'Reyes', title: 'Sales Coordinator', department: 'sales', personality: 'Warm, organized and focused on useful next steps.', duties: ['Keep customer records organized', 'Prepare follow-up drafts for review', 'Summarize lead activity'], color: '#344b68', accent: '#bc815f', hair: '#272b2c', style: 'side', glasses: false, x: 16.2, z: 7.65, work: 'At his workstation' },
  { id: 'lena-brooks', first: 'Lena', last: 'Brooks', title: 'Marketing Planner', department: 'marketing', personality: 'Curious, practical and attentive to audience fit.', duties: ['Organize campaign ideas', 'Plan content topics', 'Review available marketing activity'], color: '#784b42', accent: '#d5b17a', hair: '#382720', style: 'bob', glasses: false, x: 4.2, z: 7.65, work: 'At her workstation', partner: 'owen-price', chat: 'Good morning!' },
  { id: 'sophie-lin', first: 'Sophie', last: 'Lin', title: 'Finance Associate', department: 'finance', color: '#526d65', accent: '#d6b67d', hair: '#242b2b', style: 'bob', glasses: false, x: -15.8, z: 7.65, work: 'At her workstation', partner: 'marina-cole', chat: 'Ready for the day?' },
  { id: 'owen-price', first: 'Owen', last: 'Price', title: 'Campaign Coordinator', department: 'marketing', color: '#53645d', accent: '#d5b17a', hair: '#40312a', style: 'curly', glasses: false, x: 8.2, z: 7.65, work: 'At his workstation', partner: 'lena-brooks', chat: 'Let’s compare notes.' },
  { id: 'priya-shah', first: 'Priya', last: 'Shah', title: 'Sales Associate', department: 'sales', color: '#465774', accent: '#bc815f', hair: '#26282d', style: 'side', glasses: true, x: 20.2, z: 7.65, work: 'At her workstation', partner: 'diego-reyes', chat: 'How did that go?' }
];

const BUSINESS_LINKS = {
  executive: [['dashboard.html', 'Executive overview', 'Daily brief and business attention'], ['approvals.html', 'Owner decisions', 'Review actions waiting for you'], ['metrics.html', 'Business metrics', 'See recorded operating measures']],
  finance: [['metrics.html', 'Business metrics', 'Financial records are not connected']],
  marketing: [['marketing.html', 'Marketing workspace', 'Campaign planning and activity'], ['metrics.html', 'Performance', 'Available recorded metrics']],
  sales: [['customers.html', 'Customers and leads', 'Open your customer records'], ['metrics.html', 'Sales metrics', 'Review available business metrics']],
  'customer-relations': [['customers.html', 'Customer records', 'Manage customers and follow-ups'], ['approvals.html', 'Draft review', 'Review prepared follow-up drafts']],
  operations: [['tasks.html', 'Task list', 'Manage operational tasks'], ['workflows.html', 'Workflow templates', 'Review configured workflow templates'], ['approvals.html', 'Approvals', 'Review pending owner decisions']],
  'human-resources': [['tasks.html', 'People operations tasks', 'Employee records are not connected']],
  inventory: [['products.html', 'Product inventory', 'Manage product catalog and stock']],
  analytics: [['metrics.html', 'Business metrics', 'Explore available recorded metrics']],
  it: [['connections.html', 'Connections', 'Review provider connections'], ['mcp.html', 'MCP access', 'Manage authorized MCP access']]
};

const esc = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

export async function mountBusinessGame({ business, user, listTasks, createTask, askAssistant }) {
  const target = document.querySelector('#app-content');
  if (!target) return;
  target.innerHTML = `
    <section class="business-game" aria-label="Elio headquarters command center">
      <aside class="game-sidebar" aria-label="Business command sidebar">
      <header class="sidebar-heading"><a href="dashboard.html" class="game-brand"><span class="game-brand-mark" aria-hidden="true">e</span><span><strong>ELIO CONTROL ROOM</strong><small>${esc(business.name)}</small></span></a><button type="button" class="sidebar-exit" data-exit aria-label="Exit headquarters">×</button></header>
        <div class="team-presence"><span class="presence-dot" aria-hidden="true"></span><div><strong>Team at their workstations</strong><small data-presence-message>Idle small talk · waiting for your direction</small></div></div>
        <section class="sidebar-section instruction-section"><h2>What should Elio handle?</h2><p>Type a request for Elio. Start with <code>task:</code> to add a real item to Operations.</p><form class="command-form" data-command-form><label for="instruction-context">Conversation context</label><select id="instruction-context" name="context"><option value="company">Whole company · Elio assistant</option><optgroup label="Department context">${DEPARTMENTS.map(department => `<option value="department:${department.id}">${esc(department.name)}</option>`).join('')}</optgroup><optgroup label="Character profiles · shared assistant">${EMPLOYEES.map(employee => `<option value="employee:${employee.id}">${esc(employee.first)} ${esc(employee.last)} · ${esc(employee.title)}</option>`).join('')}</optgroup></select><label class="visually-hidden" for="elio-command">Instruction for Elio</label><textarea id="elio-command" name="instruction" rows="4" maxlength="1200" placeholder="Ask Elio to summarize priorities… or type: task: Prepare next week’s launch checklist" required></textarea><button type="submit" class="command-submit">Send instruction <span aria-hidden="true">→</span></button><div class="game-response" data-command-response hidden role="status" aria-live="polite"></div></form><small class="sidebar-hint">Context helps Elio focus its answer. All requests use the same assistant; generated characters do not receive assignments.</small></section>
        <section class="sidebar-section conversation-section"><div class="sidebar-section-heading"><h2>Conversation</h2><small>This visit</small></div><div class="conversation-history" data-conversation-history><p class="sidebar-empty" data-conversation-empty>Your instructions and Elio’s replies will appear here.</p></div></section>
        <section class="sidebar-section"><div class="sidebar-section-heading"><h2>Business at a glance</h2><button type="button" class="refresh-button" data-refresh aria-label="Refresh business details">Refresh</button></div><dl class="business-facts"><div><dt>Workspace</dt><dd>${esc(business.name)}</dd></div><div><dt>Team previews</dt><dd>${EMPLOYEES.length} at desks</dd></div><div><dt>Open tasks</dt><dd data-open-task-count>Loading</dd></div></dl></section>
        <section class="sidebar-section department-section"><h2>Choose a department</h2><nav class="game-dept-nav" aria-label="Headquarters departments"></nav><div class="selected-department" data-department-details aria-live="polite"><h3 data-department-name>Headquarters overview</h3><p data-department-description>Select a department to view its available business tools.</p><div class="department-tools" data-department-tools></div></div></section>
        <section class="sidebar-section task-section"><h2>Current work</h2><div class="sidebar-task-list" data-sidebar-tasks><p class="sidebar-empty">Loading tasks from your workspace…</p></div></section>
        <section class="sidebar-section team-section"><h2>People in the office</h2><p class="sidebar-hint">The generated characters are visual previews. Their idle conversation is decorative and they do not perform assignments.</p><div class="team-roster" data-team-roster></div></section>
      </aside>
      <div class="game-scene">
        <canvas class="game-canvas" aria-label="Overview of the 3D headquarters. Select departments in the sidebar to focus the view."></canvas>
        <div class="game-vignette" aria-hidden="true"></div>
        <header class="game-topbar"><div class="scene-status"><span>ELIO · HEADQUARTERS</span><strong data-scene-department>All departments</strong></div><div class="game-tools"><button type="button" class="game-quality" data-quality aria-label="Change graphics quality">Graphics: High</button></div></header>
        <p class="game-simulation-note">Your team is shown at their desks. Idle conversation is visual ambience, not business activity.</p>
        <p class="scene-error" data-scene-error hidden></p>
      </div>
    </section>`;

  const root = target.querySelector('.business-game');
  const canvas = root.querySelector('.game-canvas');
  const sceneViewport = root.querySelector('.game-scene');
  const mobile = matchMedia('(max-width: 700px)').matches;
  const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let THREE;
  let renderer;
  let scene;
  let camera;
  let cameraYaw = Math.PI;
  let cameraPitch = 0.68;
  let cameraDistance = mobile ? 57 : 51;
  let isHighQuality = !mobile;
  let currentDepartment = null;
  let frameId = 0;
  let previousTime = 0;
  let gameClosed = false;
  let viewTarget = null;
  let isInstructionActive = false;
  const conversationHistory = [];

  const employeeMeshes = [];
  const departmentButtons = root.querySelector('.game-dept-nav');
  departmentButtons.innerHTML = `<button type="button" data-travel="all">All departments</button>${DEPARTMENTS.map(department => `<button type="button" data-travel="${department.id}">${esc(department.short)}</button>`).join('')}`;
  root.querySelector('[data-exit]').addEventListener('click', () => { window.location.href = 'dashboard.html'; });
  root.querySelector('[data-quality]').addEventListener('click', () => {
    isHighQuality = !isHighQuality;
    applyQuality();
    root.querySelector('[data-quality]').textContent = `Graphics: ${isHighQuality ? 'High' : 'Low'}`;
  });
  departmentButtons.addEventListener('click', event => {
    const button = event.target.closest('[data-travel]');
    if (!button) return;
    travelToDepartment(button.dataset.travel);
  });
  root.addEventListener('click', event => {
    if (event.target.closest('[data-refresh]')) refreshSidebar();
    const employeeButton = event.target.closest('[data-agent-select]');
    if (employeeButton) {
      const employee = EMPLOYEES.find(person => person.id === employeeButton.dataset.agentSelect);
      if (employee) {
        travelToDepartment(employee.department);
        root.querySelector('#instruction-context').value = `employee:${employee.id}`;
        commandInput.focus();
      }
    }
    const button = event.target.closest('[data-business-link]');
    if (button) window.location.href = button.dataset.businessLink;
  });
  root.addEventListener('submit', event => {
    if (event.target.matches('[data-command-form]')) handleCommandSubmit(event);
  });
  const commandInput = root.querySelector('#elio-command');
  commandInput.addEventListener('focus', () => setInstructionMode(true));
  commandInput.addEventListener('input', () => setInstructionMode(commandInput.value.trim().length > 0));
  commandInput.addEventListener('blur', () => setInstructionMode(false));
  renderTeamRoster();

  try {
    THREE = await import('./node_modules/three/build/three.module.js');
    createRenderer();
    createHeadquarters();
    resizeRenderer();
    updateCamera();
    renderer.render(scene, camera);
    window.addEventListener('resize', resizeRenderer);
    document.addEventListener('visibilitychange', handleVisibility);
    showLocation(DEPARTMENTS.find(department => department.id === new URLSearchParams(window.location.search).get('department')) || null);
    startRendering();
    refreshSidebar();
  } catch (error) {
    console.error('Elio headquarters could not initialize the 3D renderer.', error);
    const sceneError = root.querySelector('[data-scene-error]');
    sceneError.hidden = false;
    sceneError.textContent = 'The 3D view did not load. Your command sidebar and business tools are still available.';
  }

  function createRenderer() {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.shadowMap.enabled = isHighQuality;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    scene = new THREE.Scene();
    scene.background = new THREE.Color('#b7c7c5');
    scene.fog = new THREE.Fog('#b7c7c5', 48, 112);
    camera = new THREE.PerspectiveCamera(48, 1, 0.1, 160);
  }

  function createHeadquarters() {
    const hemi = new THREE.HemisphereLight('#f0eee1', '#475958', 2.15);
    scene.add(hemi);
    const sunlight = new THREE.DirectionalLight('#ffe4bb', 3.2);
    sunlight.position.set(-18, 31, 18);
    sunlight.castShadow = isHighQuality;
    sunlight.shadow.mapSize.set(1024, 1024);
    sunlight.shadow.camera.left = -32;
    sunlight.shadow.camera.right = 32;
    sunlight.shadow.camera.top = 37;
    sunlight.shadow.camera.bottom = -37;
    sunlight.shadow.bias = -0.00035;
    scene.add(sunlight);
    const fill = new THREE.DirectionalLight('#9ebccc', 1.25);
    fill.position.set(22, 16, -16);
    scene.add(fill);

    const floor = box(0, -0.19, 0, 48, 0.35, 52, '#aeb9b4', { roughness: 0.78 });
    floor.receiveShadow = true;
    const lobby = box(0, 0.005, 19, 47, 0.04, 11.5, '#d8d4c8', { roughness: 0.58 });
    lobby.receiveShadow = true;
    addGrid();
    buildRooms();
    buildPartitions();
    buildEntrance();
    buildLobbyFurniture();
    buildEmployeeCharacters();
    viewTarget = new THREE.Vector3(0, 0, 0);
    addTreeCluster();
    showLocation(null);
  }

  function box(x, y, z, width, height, depth, color, options = {}) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const material = new THREE.MeshStandardMaterial({ color, roughness: options.roughness ?? 0.68, metalness: options.metalness ?? 0.02, transparent: options.opacity != null, opacity: options.opacity ?? 1, side: options.side ?? THREE.FrontSide });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = options.shadow !== false;
    mesh.receiveShadow = options.shadow !== false;
    scene.add(mesh);
    return mesh;
  }

  function cylinder(x, y, z, topRadius, bottomRadius, height, color, segments = 12) {
    const object = new THREE.Mesh(new THREE.CylinderGeometry(topRadius, bottomRadius, height, segments), new THREE.MeshStandardMaterial({ color, roughness: 0.74 }));
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    scene.add(object);
    return object;
  }

  function sphere(parent, x, y, z, rx, ry, rz, color, materialOptions = {}) {
    const material = new THREE.MeshStandardMaterial({ color, roughness: materialOptions.roughness ?? 0.82, metalness: materialOptions.metalness ?? 0 });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), material);
    mesh.scale.set(rx, ry, rz);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addGrid() {
    const grid = new THREE.GridHelper(48, 48, '#6d8582', '#c2cbc6');
    grid.position.y = 0.012;
    grid.material.transparent = true;
    grid.material.opacity = 0.14;
    scene.add(grid);
  }

  function buildRooms() {
    for (const department of DEPARTMENTS) {
      const floor = box(department.x, 0.018, department.z, 11.72, 0.055, 11.72, department.id === 'executive' ? '#ddd7c6' : '#c8d0cb', { roughness: 0.64, shadow: false });
      floor.receiveShadow = true;
      box(department.x, 0.055, department.z - 5.65, 11.2, 0.018, 0.1, department.color, { shadow: false });
      addDepartmentSign(department);
      addRoomLighting(department);
      addFurniture(department);
    }
    buildWindows();
  }

  function addDepartmentSign(department) {
    const canvasElement = document.createElement('canvas');
    canvasElement.width = 512;
    canvasElement.height = 160;
    const context = canvasElement.getContext('2d');
    context.fillStyle = 'rgba(22,37,43,.94)';
    context.beginPath();
    context.roundRect(5, 5, 502, 150, 25);
    context.fill();
    context.fillStyle = department.color;
    context.fillRect(25, 26, 7, 108);
    context.fillStyle = '#ffffff';
    context.font = '700 39px Arial';
    context.fillText(department.name.toUpperCase(), 55, 72, 420);
    context.fillStyle = '#c4cfca';
    context.font = '22px Arial';
    context.fillText('ELIO BUSINESS DEPARTMENT', 55, 112);
    const texture = new THREE.CanvasTexture(canvasElement);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
    sign.position.set(department.x, 3.3, department.z - 5.15);
    sign.scale.set(5.1, 1.6, 1);
    scene.add(sign);
  }

  function addRoomLighting(department) {
    const light = new THREE.PointLight(department.color, 13, 15, 2);
    light.position.set(department.x, 5.1, department.z);
    scene.add(light);
    box(department.x, 5.65, department.z, 4.4, 0.12, 1.15, '#eee9d8', { roughness: 0.24, metalness: 0.14, shadow: false });
  }

  function buildPartitions() {
    const wall = '#d1d2ca';
    const trim = '#74827e';
    const wallHeight = 3.05;
    const dividerZ = 12.45;
    // The lobby opens into the office through four wide doorways.
    addWallWithDoorsAcrossX(dividerZ, [-18, -6, 6, 18], wall, wallHeight, -24, 24, trim);
    // Office divisions have broad door openings centered on each bay.
    for (let column = 1; column < 4; column += 1) {
      const x = -24 + column * 12;
      addWallWithDoorsAlongZ(x, [-17, -5, 7], wall, wallHeight, -23, 13, trim);
    }
    for (const z of [1, -11]) {
      addWallWithDoorsAcrossX(z, [-18, -6, 6, 18], wall, wallHeight, -24, 24, trim);
    }
    // Glazed exterior frames keep the building perimeter legible without boxing in the view.
    addWallSegment(-24, -1, 0.35, 50, 4.2, '#7e9790');
    addWallSegment(24, -1, 0.35, 50, 4.2, '#7e9790');
    addWallSegment(0, -25, 48, 0.35, 4.2, '#7e9790');
    addWallSegment(-24, 25, 0.35, 3.6, 4.2, '#7e9790');
    addWallSegment(24, 25, 0.35, 3.6, 4.2, '#7e9790');
  }

  function addWallWithDoorsAcrossX(z, doorCenters, color, height, start, end, trim) {
    let segmentStart = start;
    for (const center of doorCenters) {
      const segmentEnd = center - 1.65;
      addWallSegment((segmentStart + segmentEnd) / 2, z, segmentEnd - segmentStart, 0.28, height, color);
      box(center, height - 0.12, z, 0.15, 0.22, 0.42, trim, { shadow: true });
      segmentStart = center + 1.65;
    }
    addWallSegment((segmentStart + end) / 2, z, end - segmentStart, 0.28, height, color);
  }

  function addWallWithDoorsAlongZ(x, doorCenters, color, height, start, end, trim) {
    let segmentStart = start;
    for (const center of doorCenters) {
      const segmentEnd = center - 1.65;
      addWallSegment(x, (segmentStart + segmentEnd) / 2, 0.28, segmentEnd - segmentStart, height, color);
      box(x, height - 0.12, center, 0.42, 0.22, 0.15, trim, { shadow: true });
      segmentStart = center + 1.65;
    }
    addWallSegment(x, (segmentStart + end) / 2, 0.28, end - segmentStart, height, color);
  }

  function addWallSegment(x, z, width, depth, height, color) {
    const lower = box(x, height / 2, z, width, height, depth, color, { roughness: 0.85, collision: true });
    const cap = box(x, height + 0.08, z, width + 0.08, 0.12, depth + 0.08, '#899791', { roughness: 0.45 });
    return { lower, cap };
  }

  function buildWindows() {
    const glassMaterial = new THREE.MeshPhysicalMaterial({ color: '#a4c8ca', roughness: 0.12, metalness: 0.08, transparent: true, opacity: 0.3, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      for (const z of [-19, -13, -7, -1, 5, 19]) {
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.6), glassMaterial);
        pane.position.set(side * 23.77, 2.55, z);
        pane.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(pane);
        box(side * 23.78, 1.2, z - 2.45, 0.22, 0.1, 0.18, '#798c88', { shadow: false });
        box(side * 23.78, 3.85, z - 2.45, 0.22, 0.1, 0.18, '#798c88', { shadow: false });
      }
    }
  }

  function buildEntrance() {
    box(0, 0.12, 24.2, 8.5, 0.22, 0.16, '#c5a874', { roughness: 0.3 });
    box(-4.2, 2, 24.15, 0.16, 4, 0.2, '#485b59', { roughness: 0.28, metalness: 0.15 });
    box(4.2, 2, 24.15, 0.16, 4, 0.2, '#485b59', { roughness: 0.28, metalness: 0.15 });
    addTree(-19.4, 19.7, 0.9);
    addTree(19.4, 19.7, 0.9);
  }

  function buildLobbyFurniture() {
    box(-12.1, 0.57, 18.7, 5.1, 1.06, 1.15, '#394e4d', { roughness: 0.47, collision: true });
    box(-12.1, 1.16, 18.67, 5.22, 0.12, 1.22, '#d4b67c', { roughness: 0.3, collision: true });
    box(-12.1, 0.29, 18.7, 4.65, 0.12, 0.92, '#243c40', { roughness: 0.5 });
    addReceptionDisplay(-12.1, 18.08);
    addSofa(9, 18.5, '#546a66');
    addSofa(14.4, 18.5, '#61746d');
    addPlant(-7.2, 21.7, 0.94);
    addPlant(3.2, 21.1, 0.9);
    addPlant(20.5, 21.1, 0.9);
    addDeskGroup(0, 18.1, '#bdad91', true);
    addWallLabel(0, 3.0, 23.3, 'ELIO  /  YOUR BUSINESS HEADQUARTERS', '#d8b77b');
  }

  function addWallLabel(x, y, z, text, accent) {
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 1024;
    labelCanvas.height = 170;
    const ctx = labelCanvas.getContext('2d');
    ctx.fillStyle = '#23383c';
    ctx.fillRect(0, 0, labelCanvas.width, labelCanvas.height);
    ctx.fillStyle = accent;
    ctx.fillRect(28, 26, 10, 118);
    ctx.fillStyle = '#f4efe2';
    ctx.font = '700 46px Arial';
    ctx.fillText(text, 70, 102, 900);
    const texture = new THREE.CanvasTexture(labelCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.3), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55 }));
    sign.position.set(x, y, z);
    scene.add(sign);
  }

  function addReceptionDisplay(x, z) {
    const screenMaterial = new THREE.MeshStandardMaterial({ color: '#143439', emissive: '#6bb5ad', emissiveIntensity: 0.7, roughness: 0.3 });
    const screen = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.07), screenMaterial);
    screen.position.set(x, 1.65, z);
    screen.rotation.x = -0.16;
    scene.add(screen);
    box(x + 0.94, 1.24, z + 0.22, 0.08, 0.08, 0.65, '#4b5650', { shadow: false });
    addPlant(x - 1.92, 1.34, 0.52);
  }

  function addFurniture(department) {
    const { x, z, id, color } = department;
    if (id === 'executive') {
      addDeskGroup(x, z + 0.1, '#805f42', true);
      addSofa(x + 2.4, z - 2.25, '#596d69');
      addPlant(x - 4.25, z + 3.2, 0.7);
      addCabinet(x - 4.1, z - 3.7, '#6b6556');
      return;
    }
    addDeskGroup(x - 1.8, z - 0.5, '#826b53', false);
    addDeskGroup(x + 2.2, z - 0.5, '#91785f', false);
    addMeetingTable(x, z + 3.15, color);
    addCabinet(x - 4.4, z - 3.6, '#6c7067');
    addPlant(x + 4.1, z + 3.3, 0.64);
  }

  function addDeskGroup(x, z, wood, executive) {
    const deskWidth = executive ? 3.05 : 2.35;
    box(x, 0.91, z, deskWidth, 0.16, 1.22, wood, { roughness: 0.47, collision: true });
    for (const legX of [-deskWidth / 2 + 0.14, deskWidth / 2 - 0.14]) {
      box(x + legX, 0.45, z - 0.42, 0.1, 0.85, 0.1, '#4f5b57', { roughness: 0.4, collision: true });
      box(x + legX, 0.45, z + 0.42, 0.1, 0.85, 0.1, '#4f5b57', { roughness: 0.4, collision: true });
    }
    const monitor = box(x, 1.55, z - 0.3, 1.03, 0.68, 0.09, '#243438', { roughness: 0.35 });
    monitor.rotation.x = -0.06;
    box(x, 1.55, z - 0.245, 0.87, 0.51, 0.015, executive ? '#264a4b' : '#284b52', { roughness: 0.25, shadow: false });
    box(x, 1.2, z - 0.28, 0.16, 0.05, 0.18, '#4e5a58', { shadow: false });
    box(x + 0.72, 1.015, z + 0.06, 0.36, 0.025, 0.18, '#d6d2c3', { shadow: false });
    addOfficeChair(x, z + 1.15, '#455a59');
  }

  function addOfficeChair(x, z, color) {
    cylinder(x, 0.45, z, 0.09, 0.09, 0.75, '#333d3d', 10);
    cylinder(x, 0.22, z, 0.52, 0.52, 0.1, '#333d3d', 10);
    box(x, 0.85, z + 0.16, 0.77, 0.14, 0.66, color, { collision: true });
    box(x, 1.2, z + 0.43, 0.77, 0.75, 0.13, color, { collision: true });
  }

  function addMeetingTable(x, z, color) {
    cylinder(x, 0.78, z, 1.4, 1.4, 0.13, '#74654e', 24);
    cylinder(x, 0.4, z, 0.1, 0.18, 0.72, '#545b55', 12);
    box(x, 0.96, z, 0.65, 0.04, 0.12, color, { shadow: false });
    for (const offset of [[-1.95, 0], [1.95, 0], [0, -1.9]]) addOfficeChair(x + offset[0], z + offset[1], '#566761');
  }

  function addCabinet(x, z, color) {
    box(x, 0.92, z, 1.22, 1.8, 0.65, color, { roughness: 0.75, collision: true });
    for (const y of [0.52, 0.95, 1.38]) {
      box(x, y, z + 0.34, 1.05, 0.035, 0.035, '#bdad8b', { roughness: 0.35 });
      box(x + 0.4, y + 0.14, z + 0.39, 0.08, 0.08, 0.05, '#b3a178', { roughness: 0.3 });
    }
  }

  function addSofa(x, z, color) {
    box(x, 0.39, z, 3.25, 0.64, 1.16, color, { collision: true });
    box(x, 0.93, z - 0.43, 3.35, 0.88, 0.29, '#40544f', { collision: true });
    for (const side of [-1, 1]) box(x + side * 1.62, 0.7, z, 0.24, 0.76, 1.15, color, { collision: true });
    for (const seat of [-0.85, 0, 0.85]) box(x + seat, 0.75, z + 0.05, 0.76, 0.08, 0.88, '#809087', { roughness: 0.9 });
  }

  function addPlant(x, z, scale) {
    cylinder(x, 0.47 * scale, z, 0.44 * scale, 0.34 * scale, 0.88 * scale, '#8b6546', 14);
    cylinder(x, 0.92 * scale, z, 0.34 * scale, 0.34 * scale, 0.09 * scale, '#c08f64', 14);
    for (let index = 0; index < 8; index += 1) {
      const angle = index / 8 * Math.PI * 2;
      const leaf = sphere(scene, x + Math.cos(angle) * 0.32 * scale, 1.4 * scale + Math.sin(index * 4) * 0.15, z + Math.sin(angle) * 0.32 * scale, 0.2 * scale, 0.62 * scale, 0.16 * scale, index % 2 ? '#557962' : '#6f8b66');
      leaf.rotation.z = -Math.cos(angle) * 0.52;
      leaf.rotation.x = Math.sin(angle) * 0.46;
    }
    cylinder(x, 1.07 * scale, z, 0.055 * scale, 0.055 * scale, 1.0 * scale, '#54735c', 8);
  }

  function addTree(x, z, scale) {
    cylinder(x, 0.8 * scale, z, 0.15 * scale, 0.22 * scale, 1.6 * scale, '#80664e', 10);
    sphere(scene, x, 2.1 * scale, z, 0.9 * scale, 1.05 * scale, 0.9 * scale, '#69866f');
    sphere(scene, x - 0.52 * scale, 1.78 * scale, z + 0.08 * scale, 0.58 * scale, 0.75 * scale, 0.56 * scale, '#819776');
    sphere(scene, x + 0.52 * scale, 1.85 * scale, z - 0.08 * scale, 0.56 * scale, 0.72 * scale, 0.54 * scale, '#547c68');
  }

  function makeHumanoid(employee, isPlayer = false) {
    const group = new THREE.Group();
    const isSeated = !isPlayer;
    group.position.set(employee.x || 0, isSeated ? -0.28 : 0, employee.z || 0);
    group.rotation.y = isPlayer ? Math.PI : -Math.PI;
    scene.add(group);
    const outfit = new THREE.MeshStandardMaterial({ color: employee.color || '#283d4f', roughness: 0.78 });
    const accent = new THREE.MeshStandardMaterial({ color: employee.accent || '#c6a366', roughness: 0.7 });
    const skin = new THREE.MeshStandardMaterial({ color: employee.skin || '#b98263', roughness: 0.9 });
    const hair = new THREE.MeshStandardMaterial({ color: employee.hair || '#342c29', roughness: 0.95 });
    const shoes = new THREE.MeshStandardMaterial({ color: '#303638', roughness: 0.88 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.58, 5, 10), outfit);
    torso.position.y = 1.28;
    torso.castShadow = true;
    group.add(torso);
    const collar = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.26, 4), accent);
    collar.position.set(0, 1.15, 0.355);
    collar.rotation.z = Math.PI;
    group.add(collar);
    cylinderOnGroup(group, 0, 1.79, 0, 0.13, 0.13, 0.25, skin);
    sphere(group, 0, 2.16, 0.02, 0.31, 0.37, 0.3, employee.skin || '#b98263');
    sphere(group, 0, 2.4, -0.02, 0.32, employee.style === 'bob' ? 0.2 : 0.15, 0.31, employee.hair || '#342c29');
    if (employee.style === 'curly') {
      for (const [dx, dy, dz] of [[-0.2, 2.38, 0], [0.2, 2.38, 0], [-0.28, 2.2, 0], [0.28, 2.2, 0], [0, 2.48, 0]]) sphere(group, dx, dy, dz, 0.12, 0.13, 0.12, employee.hair || '#342c29');
    } else if (employee.style === 'side') {
      sphere(group, -0.2, 2.36, 0.11, 0.16, 0.08, 0.18, employee.hair || '#342c29');
    } else {
      sphere(group, 0, 2.16, -0.22, 0.32, 0.34, 0.14, employee.hair || '#342c29');
    }
    const eye = new THREE.MeshStandardMaterial({ color: '#292c2a', roughness: 0.8 });
    for (const eyeX of [-0.1, 0.1]) sphere(group, eyeX, 2.2, 0.292, 0.032, 0.028, 0.018, '#292c2a');
    sphere(group, 0, 2.06, 0.3, 0.06, 0.022, 0.018, '#724d41');
    if (employee.glasses) {
      for (const eyeX of [-0.1, 0.1]) {
        const frame = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.012, 6, 14), new THREE.MeshStandardMaterial({ color: '#393f3c', metalness: 0.25, roughness: 0.3 }));
        frame.position.set(eyeX, 2.2, 0.32);
        group.add(frame);
      }
    }

    const armPivots = [];
    const legPivots = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.39, 1.54, 0.02);
      group.add(pivot);
      cylinderOnGroup(pivot, 0, -0.26, 0, 0.13, 0.115, 0.55, outfit, [0, 0, side * -0.1]);
      sphere(pivot, 0, -0.58, 0.035, 0.105, 0.13, 0.105, employee.skin || '#b98263');
      armPivots.push(pivot);
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.16, 0.88, 0);
      if (isSeated) legPivot.rotation.x = 1.05;
      group.add(legPivot);
      cylinderOnGroup(legPivot, 0, -0.34, 0, 0.14, 0.12, 0.72, outfit, [0, 0, side * 0.04]);
      boxOnGroup(legPivot, 0, -0.75, 0.1, 0.24, 0.22, 0.42, shoes);
      legPivots.push(legPivot);
    }
    const nameCanvas = document.createElement('canvas');
    nameCanvas.width = 512;
    nameCanvas.height = 92;
    const ctx = nameCanvas.getContext('2d');
    ctx.fillStyle = 'rgba(21,35,41,.88)';
    ctx.beginPath();
    ctx.roundRect(8, 8, 496, 76, 22);
    ctx.fill();
    ctx.fillStyle = employee.accent || '#d6bf94';
    ctx.font = '700 34px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(isPlayer ? 'CEO' : `${employee.first.toUpperCase()} ${employee.last.toUpperCase()}`, 256, 57, 450);
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(nameCanvas), transparent: true, depthWrite: false }));
    label.position.y = isPlayer ? 2.88 : 3.04;
    label.scale.set(isPlayer ? 1.48 : 2.15, 0.42, 1);
    group.add(label);
    return { group, armPivots, legPivots, label, employee, torso, isPlayer };
  }

  function cylinderOnGroup(parent, x, y, z, topRadius, bottomRadius, height, material, rotation = [0, 0, 0]) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(topRadius, bottomRadius, height, 12), material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function boxOnGroup(parent, x, y, z, width, height, depth, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function buildEmployeeCharacters() {
    for (const employee of EMPLOYEES) {
      const department = DEPARTMENTS.find(item => item.id === employee.department);
      const character = makeHumanoid(employee);
      const activity = new THREE.PointLight(department.color, 2.1, 2.8, 2);
      activity.position.set(employee.x, 1.15, employee.z - 0.4);
      scene.add(activity);
      const marker = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshStandardMaterial({ color: department.color, emissive: department.color, emissiveIntensity: 0.35, roughness: 0.35 }));
      marker.position.set(employee.x + 0.72, 1.08, employee.z - 0.25);
      scene.add(marker);
      const bubble = createConversationBubble(employee.chat || 'Hello there.');
      bubble.position.set(employee.x, 3.12, employee.z);
      scene.add(bubble);
      employeeMeshes.push({ ...character, activity, marker, bubble, phase: Math.random() * 8, employee });
    }
  }

  function createConversationBubble(message) {
    const bubbleCanvas = document.createElement('canvas');
    bubbleCanvas.width = 512;
    bubbleCanvas.height = 150;
    const context = bubbleCanvas.getContext('2d');
    context.fillStyle = 'rgba(248,246,235,.96)';
    context.beginPath();
    context.roundRect(12, 12, 488, 120, 34);
    context.fill();
    context.fillStyle = '#263b39';
    context.font = '600 34px Arial';
    context.textAlign = 'center';
    context.fillText(message, 256, 84, 440);
    const texture = new THREE.CanvasTexture(bubbleCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
    sprite.scale.set(2.1, 0.62, 1);
    sprite.visible = false;
    return sprite;
  }

  function addTreeCluster() {
    for (const [x, z] of [[-22, 30], [-12, 30], [11, 30], [22, 30], [-23, -29], [23, -29]]) addTree(x, z, 1.05);
  }

  function applyQuality() {
    if (!renderer || !scene) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isHighQuality ? (mobile ? 1.25 : 1.6) : 1));
    renderer.shadowMap.enabled = isHighQuality;
    renderer.shadowMap.needsUpdate = true;
    scene.traverse(object => {
      if (object.isDirectionalLight) object.castShadow = isHighQuality;
    });
  }

  function resizeRenderer() {
    if (!renderer || !camera) return;
    const width = sceneViewport.clientWidth;
    const height = sceneViewport.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function startRendering() {
    if (!renderer || frameId || gameClosed) return;
    previousTime = performance.now();
    frameId = requestAnimationFrame(renderFrame);
  }

  function renderFrame(now) {
    frameId = 0;
    if (gameClosed || document.hidden) return;
    const delta = Math.min((now - previousTime) / 1000, 0.05);
    previousTime = now;
    updateEmployeeAnimations(now / 1000, delta);
    updateCamera();
    renderer.render(scene, camera);
    frameId = requestAnimationFrame(renderFrame);
  }

  function updateEmployeeAnimations(time, delta) {
    for (const employee of employeeMeshes) {
      const chatCycle = (time + employee.phase) % 12;
      const isChatting = !isInstructionActive && (prefersReducedMotion ? employee.phase < 4 : chatCycle > 3 && chatCycle < 7);
      const partner = EMPLOYEES.find(person => person.id === employee.employee.partner);
      const conversationAngle = partner ? Math.atan2(partner.x - employee.employee.x, partner.z - employee.employee.z) : -Math.PI;
      const targetAngle = isChatting ? conversationAngle : -Math.PI;
      if (prefersReducedMotion) employee.group.rotation.y = targetAngle;
      else employee.group.rotation.y = THREE.MathUtils.damp(employee.group.rotation.y, targetAngle, 2.2, delta);
      const gesture = prefersReducedMotion ? 0 : isChatting ? Math.sin(time * 5 + employee.phase) * 0.12 : Math.sin(time * 1.2 + employee.phase) * 0.015;
      employee.armPivots[0].rotation.x = 0.72 + gesture;
      employee.armPivots[1].rotation.x = 0.72 - gesture;
      employee.torso.position.y = 1.28 + (isChatting ? Math.sin(time * 2 + employee.phase) * 0.012 : 0);
      employee.bubble.visible = isChatting && (prefersReducedMotion || chatCycle > 4.4 && chatCycle < 6.4);
      if (!prefersReducedMotion) employee.activity.intensity = 1.8 + Math.sin(time * 1.5 + employee.phase) * 0.18;
    }
    for (const employee of employeeMeshes) employee.label.quaternion.copy(camera.quaternion);
    for (const employee of employeeMeshes) employee.bubble.quaternion.copy(camera.quaternion);
  }

  function updateCamera() {
    if (!camera || !viewTarget) return;
    const lookAt = new THREE.Vector3(viewTarget.x, 1.35, viewTarget.z);
    const horizontal = Math.cos(cameraPitch) * cameraDistance;
    const desired = new THREE.Vector3(
      viewTarget.x + Math.sin(cameraYaw) * horizontal,
      viewTarget.y + 2.3 + Math.sin(cameraPitch) * cameraDistance,
      viewTarget.z - Math.cos(cameraYaw) * horizontal
    );
    camera.position.copy(desired);
    camera.lookAt(lookAt);
  }

  function showLocation(department) {
    currentDepartment = department;
    root.querySelector('[data-department-name]').textContent = department?.name || 'Headquarters overview';
    root.querySelector('[data-department-description]').textContent = department?.description || 'Select a department to view its available business tools.';
    root.querySelector('[data-scene-department]').textContent = department?.name || 'All departments';
    root.querySelector('[data-department-tools]').innerHTML = (BUSINESS_LINKS[department?.id] || []).map(([href, label, note]) => `<button type="button" class="sidebar-tool-link" data-business-link="${href}">${esc(label)}<small>${esc(note)}</small></button>`).join('');
    root.querySelector('#instruction-context').value = department ? `department:${department.id}` : 'company';
    if (department) viewTarget?.set(department.x, 0, department.z);
    else viewTarget?.set(0, 0, 0);
    cameraDistance = department ? (mobile ? 23 : 19) : (mobile ? 57 : 51);
    departmentButtons.querySelectorAll('[data-travel]').forEach(button => {
      if (button.dataset.travel === (department?.id || 'all')) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  }

  function handleVisibility() {
    if (document.hidden) {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
    } else startRendering();
  }

  function travelToDepartment(departmentId) {
    const department = departmentId === 'all' ? null : DEPARTMENTS.find(item => item.id === departmentId);
    if (departmentId !== 'all' && !department) return;
    showLocation(department);
    startRendering();
  }

  function setInstructionMode(active) {
    isInstructionActive = active;
    root.classList.toggle('is-listening', active);
    root.querySelector('[data-presence-message]').textContent = active
      ? 'Elio is reading your instruction'
      : 'Idle small talk · waiting for your direction';
  }

  function renderTeamRoster() {
    root.querySelector('[data-team-roster]').innerHTML = EMPLOYEES.map(employee => `<button type="button" class="team-roster-person" data-agent-select="${employee.id}" aria-label="Use ${esc(employee.first)} ${esc(employee.last)} as conversation context"><span class="team-avatar" aria-hidden="true">${esc(employee.first.slice(0, 1))}${esc(employee.last.slice(0, 1))}</span><span><strong>${esc(employee.first)} ${esc(employee.last)}</strong><small>${esc(employee.title)} · At desk</small></span></button>`).join('');
  }

  async function refreshSidebar() {
    await loadTaskList();
  }

  async function loadTaskList() {
    const list = root.querySelector('[data-sidebar-tasks]');
    const count = root.querySelector('[data-open-task-count]');
    list.innerHTML = '<p class="sidebar-empty">Loading tasks from your workspace…</p>';
    try {
      const tasks = await listTasks(business.id);
      const openTasks = tasks.filter(task => !['completed', 'done', 'cancelled'].includes(String(task.status || '').toLowerCase()));
      count.textContent = String(openTasks.length);
      list.innerHTML = openTasks.length ? openTasks.slice(0, 5).map(task => `<article class="sidebar-task"><strong>${esc(task.title)}</strong><small>${esc(task.status)} · ${esc(task.priority)} priority${task.due_date ? ` · due ${esc(task.due_date)}` : ''}</small></article>`).join('') : '<p class="sidebar-empty">No open tasks. Type <code>task:</code> above to add one.</p>';
    } catch {
      count.textContent = 'Unavailable';
      list.innerHTML = '<p class="sidebar-empty is-error">Tasks could not be loaded. Refresh or check your connection.</p>';
    }
  }

  async function handleCommandSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const instruction = form.elements.instruction.value.trim();
    const response = form.querySelector('[data-command-response]');
    const button = form.querySelector('button[type="submit"]');
    if (!instruction) return;
    button.disabled = true;
    response.hidden = false;
    response.classList.remove('game-error');
    response.textContent = 'Elio is reviewing your instruction…';
    setInstructionMode(true);
    try {
      const taskMatch = instruction.match(/^task:\s*(.+)$/is);
      if (taskMatch) {
        const taskTitle = taskMatch[1].trim().slice(0, 160);
        if (!taskTitle) throw new Error('Add a task title after “task:”.');
        conversationHistory.push({ speaker: 'You · Operations', message: instruction });
        await createTask({ business_id: business.id, title: taskTitle, description: '', priority: 'Medium', due_date: null, created_by: user.id, source: 'User' });
        response.textContent = 'Task saved to the real Operations queue. No employee was assigned.';
        conversationHistory.push({ speaker: 'Elio', message: response.textContent });
        renderConversationHistory();
        form.reset();
        await loadTaskList();
        return;
      }
      const contextValue = form.elements.context.value;
      const [contextType, contextId] = contextValue.split(':');
      const contextEmployee = contextType === 'employee' ? EMPLOYEES.find(employee => employee.id === contextId) : null;
      const contextDepartment = contextType === 'department'
        ? DEPARTMENTS.find(department => department.id === contextId)?.name
        : contextEmployee
          ? `${contextEmployee.first} ${contextEmployee.last}, ${contextEmployee.title} in ${DEPARTMENTS.find(department => department.id === contextEmployee.department)?.name}`
          : 'the whole business';
      conversationHistory.push({ speaker: `You · ${contextDepartment}`, message: instruction });
      const result = await askAssistant({ question: `The owner typed this instruction in the headquarters command sidebar: “${instruction}”. Conversation context: ${contextDepartment}. Respond with useful guidance grounded in available business information. Do not say you executed the request or assigned employee work.` });
      response.textContent = `${result.answer}${result.sources?.length ? `\n\nSources: ${result.sources.join(', ')}` : ''}`;
      conversationHistory.push({ speaker: 'Elio', message: response.textContent });
      renderConversationHistory();
      form.reset();
    } catch (error) {
      response.classList.add('game-error');
      response.textContent = error?.message || 'Elio could not process this request. Check your connection and try again.';
      conversationHistory.push({ speaker: 'Elio', message: response.textContent, isError: true });
      renderConversationHistory();
    } finally {
      button.disabled = false;
      setInstructionMode(false);
    }
  }

  function renderConversationHistory() {
    const history = root.querySelector('[data-conversation-history]');
    history.innerHTML = '';
    for (const entry of conversationHistory) {
      const message = document.createElement('article');
      message.className = `conversation-message${entry.isError ? ' is-error' : ''}`;
      const speaker = document.createElement('strong');
      speaker.textContent = entry.speaker;
      const content = document.createElement('p');
      content.textContent = entry.message;
      message.append(speaker, content);
      history.append(message);
    }
    history.scrollTop = history.scrollHeight;
  }

  function handleVisibilityCleanup() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
    window.removeEventListener('resize', resizeRenderer);
    document.removeEventListener('visibilitychange', handleVisibility);
    renderer?.dispose();
    gameClosed = true;
  }

  const cleanupObserver = new MutationObserver(() => {
    if (!root.isConnected) {
      handleVisibilityCleanup();
      cleanupObserver.disconnect();
    }
  });
  cleanupObserver.observe(target, { childList: true, subtree: true });

}
