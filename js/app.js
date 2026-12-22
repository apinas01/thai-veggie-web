/**
 * ปลูกผักกินเอง — Main Application Logic
 * ทำงานแบบ Client-side 100% พร้อมบันทึก localStorage อัตโนมัติ
 */
(function () {
  const PROVINCES = window.THAI_PROVINCES || [];
  const REGIONS = window.THAI_REGIONS || [];
  const VEGETABLES = window.THAI_VEGETABLES || [];
  const THAI_MONTHS = window.THAI_MONTHS || [];
  const THAI_MONTHS_SHORT = window.THAI_MONTHS_SHORT || [];
  const Storage = window.VeggieStorage;

  // ==================== TIMEZONE-SAFE DATE HELPERS ====================
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toDateKey(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function parseDateKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function addDays(dateKey, offset) {
    const dt = parseDateKey(dateKey);
    dt.setDate(dt.getDate() + offset);
    return toDateKey(dt);
  }

  function diffDays(fromKey, toKey) {
    const a = parseDateKey(fromKey);
    const b = parseDateKey(toKey);
    const msPerDay = 1000 * 60 * 60 * 24;
    return Math.round((b - a) / msPerDay);
  }

  function getTodayKey() {
    return toDateKey(new Date());
  }

  function formatThaiDate(dateKey, shortMonth = false) {
    const dt = parseDateKey(dateKey);
    const day = dt.getDate();
    const month = shortMonth ? THAI_MONTHS_SHORT[dt.getMonth()] : THAI_MONTHS[dt.getMonth()];
    const beYear = dt.getFullYear() + 543;
    return `${day} ${month} ${beYear}`;
  }

  function formatThaiMonthYear(year, monthIndex) {
    return `${THAI_MONTHS[monthIndex]} ${year + 543}`;
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  // ==================== APP STATE ====================
  const now = new Date();
  const realCurrentMonth = now.getMonth() + 1;
  const persisted = Storage.loadState();

  const appState = {
    data: persisted,
    activeView: 'explore',
    activeFilter: 'all',
    searchQuery: '',
    previewMonth: realCurrentMonth,
    modalVegId: null,
    calYear: now.getFullYear(),
    calMonth: now.getMonth(), // 0-11
    selectedDateKey: getTodayKey(),
    confirmCallback: null
  };

  // ==================== DOM CACHE ====================
  const el = {
    currentMonthLabel: document.getElementById('currentMonthLabel'),
    provinceSelect: document.getElementById('provinceSelect'),
    monthOverrideSelect: document.getElementById('monthOverrideSelect'),
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    navTabs: document.querySelectorAll('.nav-tab, .mobile-nav-btn'),
    desktopTaskBadge: document.getElementById('desktopTaskBadge'),
    mobileTaskBadge: document.getElementById('mobileTaskBadge'),
    viewExplore: document.getElementById('view-explore'),
    viewCalendar: document.getElementById('view-calendar'),

    // Explore
    heroRegionLabel: document.getElementById('heroRegionLabel'),
    heroClimateTip: document.getElementById('heroClimateTip'),
    heroQuickFilterBtn: document.getElementById('heroQuickFilterBtn'),
    heroGoCalendarBtn: document.getElementById('heroGoCalendarBtn'),
    heroActiveCount: document.getElementById('heroActiveCount'),
    statRecommendedCount: document.getElementById('statRecommendedCount'),
    statActiveCropsCount: document.getElementById('statActiveCropsCount'),
    statTodayTasksCount: document.getElementById('statTodayTasksCount'),
    rainySeasonBanner: document.getElementById('rainySeasonBanner'),
    rainySeasonText: document.getElementById('rainySeasonText'),
    filterChips: document.querySelectorAll('.filter-chip'),
    vegSearchInput: document.getElementById('vegSearchInput'),
    resultsCountText: document.getElementById('resultsCountText'),
    vegGrid: document.getElementById('vegGrid'),
    vegEmptyState: document.getElementById('vegEmptyState'),
    resetFilterBtn: document.getElementById('resetFilterBtn'),

    // Dashboard & Calendar
    exportJsonBtn: document.getElementById('exportJsonBtn'),
    importJsonInput: document.getElementById('importJsonInput'),
    kpiActiveCrops: document.getElementById('kpiActiveCrops'),
    kpiTodayProgress: document.getElementById('kpiTodayProgress'),
    kpiOverdue: document.getElementById('kpiOverdue'),
    kpiOverallPct: document.getElementById('kpiOverallPct'),
    todayDateTag: document.getElementById('todayDateTag'),
    todayStatusPill: document.getElementById('todayStatusPill'),
    overdueTasksWrap: document.getElementById('overdueTasksWrap'),
    overdueTitleText: document.getElementById('overdueTitleText'),
    overdueTasksList: document.getElementById('overdueTasksList'),
    todayTasksList: document.getElementById('todayTasksList'),
    calendarMonthTitle: document.getElementById('calendarMonthTitle'),
    calPrevBtn: document.getElementById('calPrevBtn'),
    calTodayBtn: document.getElementById('calTodayBtn'),
    calNextBtn: document.getElementById('calNextBtn'),
    calendarGrid: document.getElementById('calendarGrid'),
    calendarLegend: document.getElementById('calendarLegend'),
    selectedDateLabel: document.getElementById('selectedDateLabel'),
    selectedDateTasks: document.getElementById('selectedDateTasks'),
    activeCropsCountPill: document.getElementById('activeCropsCountPill'),
    addMoreCropBtn: document.getElementById('addMoreCropBtn'),
    activeCropsList: document.getElementById('activeCropsList'),
    historyDetails: document.getElementById('historyDetails'),
    historySummary: document.getElementById('historySummary'),
    harvestedCropsList: document.getElementById('harvestedCropsList'),
    clearAllDataBtn: document.getElementById('clearAllDataBtn'),

    // Crop Detail Modal
    cropModalBackdrop: document.getElementById('cropModalBackdrop'),
    modalCloseBtn: document.getElementById('modalCloseBtn'),
    cropModalBody: document.getElementById('cropModalBody'),
    startDateInput: document.getElementById('startDateInput'),
    cropNoteInput: document.getElementById('cropNoteInput'),
    startGrowingBtn: document.getElementById('startGrowingBtn'),

    // Confirm Modal
    confirmBackdrop: document.getElementById('confirmBackdrop'),
    confirmTitle: document.getElementById('confirmTitle'),
    confirmMessage: document.getElementById('confirmMessage'),
    confirmCancelBtn: document.getElementById('confirmCancelBtn'),
    confirmOkBtn: document.getElementById('confirmOkBtn'),

    // Toast
    toastContainer: document.getElementById('toastContainer')
  };

  // ==================== HELPERS ====================
  function getSelectedProvince() {
    return (
      PROVINCES.find((p) => p.id === appState.data.selectedProvinceId) ||
      PROVINCES.find((p) => p.id === 'bangkok') ||
      PROVINCES[0]
    );
  }

  function getVegetableById(vegId) {
    return VEGETABLES.find((v) => v.id === vegId);
  }

  function persist() {
    const ok = Storage.saveState(appState.data);
    if (!ok) {
      showToast('ไม่สามารถบันทึกข้อมูลลงเครื่องได้ กรุณาตรวจสอบพื้นที่จัดเก็บเบราว์เซอร์', true);
    }
  }

  /**
   * ประเมินความเหมาะสมของผักเทียบกับจังหวัดและเดือนที่เลือก
   */
  function evaluateCompatibility(veg, province, monthNum) {
    const regionMatch = veg.suitableRegions.includes(province.region);
    const monthMatch = veg.suitableMonths.includes(monthNum);
    const isRainyPeak = Array.isArray(province.rainyPeakMonths) && province.rainyPeakMonths.includes(monthNum);
    const rainCaution = isRainyPeak && veg.rainSensitive;

    if (regionMatch && monthMatch && !rainCaution) {
      return {
        level: 'recommended',
        label: 'เหมาะกับจังหวัดคุณ',
        badgeClass: 'is-recommended',
        detail: `เหมาะมากสำหรับ${province.name} (${province.region}) ในเดือน${THAI_MONTHS[monthNum - 1]}`
      };
    }

    if (regionMatch && monthMatch && rainCaution) {
      return {
        level: 'possible',
        label: 'ปลูกได้ (กันฝนเพิ่ม)',
        badgeClass: 'is-possible',
        detail: `เดือน${THAI_MONTHS[monthNum - 1]} ที่${province.name}ฝนชุก ควรวางใต้ชายคาหรือหลังคาโปร่งแสง`
      };
    }

    if (regionMatch && !monthMatch) {
      return {
        level: 'possible',
        label: 'ปลูกได้ (ดูแลเพิ่ม)',
        badgeClass: 'is-possible',
        detail: `เดือน${THAI_MONTHS[monthNum - 1]} อยู่นอกช่วงเหมาะสมที่สุด แต่ยังปลูกได้หากช่วยคุมแสงและรดน้ำสม่ำเสมอ`
      };
    }

    return {
      level: 'challenging',
      label: 'ท้าทายในพื้นที่นี้',
      badgeClass: 'is-challenging',
      detail: `สภาพอากาศของภาค${province.region}${isRainyPeak ? ' ช่วงฝนชุก' : ''} อาจดูแลยากกว่าปกติ แนะนำเสริมหลังคากันฝนและดินระบายน้ำไว`
    };
  }

  function getAllScheduledTasks() {
    const tasks = [];
    for (const crop of appState.data.activeCrops) {
      for (const task of crop.tasks) {
        tasks.push({
          ...task,
          cropId: crop.id,
          vegId: crop.vegId,
          vegName: crop.vegName,
          cropNote: crop.note || '',
          color: crop.color || '#2E7D32'
        });
      }
    }
    return tasks.sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.dayOffset - b.dayOffset);
  }

  function getTodayTaskCounts() {
    const todayKey = getTodayKey();
    const todayTasks = getAllScheduledTasks().filter((t) => t.dueDate === todayKey);
    const done = todayTasks.filter((t) => t.completed).length;
    const pending = todayTasks.length - done;
    return { total: todayTasks.length, done, pending, tasks: todayTasks };
  }

  // ==================== TOAST & CONFIRM ====================
  function showToast(message, isError = false) {
    const toast = document.createElement('div');
    toast.className = `toast${isError ? ' is-error' : ''}`;
    toast.textContent = message;
    el.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3000);
  }

  function openConfirm({ title, message, okText = 'ยืนยัน', isDanger = false, onConfirm }) {
    el.confirmTitle.textContent = title;
    el.confirmMessage.textContent = message;
    el.confirmOkBtn.textContent = okText;
    el.confirmOkBtn.className = isDanger ? 'btn btn-danger-soft' : 'btn btn-primary';
    appState.confirmCallback = onConfirm;
    el.confirmBackdrop.hidden = false;
    document.body.classList.add('modal-open');
  }

  function closeConfirm() {
    el.confirmBackdrop.hidden = true;
    appState.confirmCallback = null;
    if (el.cropModalBackdrop.hidden) {
      document.body.classList.remove('modal-open');
    }
  }

  // ==================== INITIALIZE SELECTORS ====================
  function populateProvinceSelect() {
    const groups = REGIONS.map((region) => {
      const items = PROVINCES.filter((p) => p.region === region.id);
      const optionsHtml = items
        .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`)
        .join('');
      return `<optgroup label="${escapeHtml(region.label)}">${optionsHtml}</optgroup>`;
    }).join('');

    el.provinceSelect.innerHTML = groups;
    el.provinceSelect.value = getSelectedProvince().id;
  }

  function populateMonthOverrideSelect() {
    el.monthOverrideSelect.innerHTML = THAI_MONTHS.map((mName, idx) => {
      const mNum = idx + 1;
      const suffix = mNum === realCurrentMonth ? ' (เดือนนี้)' : '';
      return `<option value="${mNum}">${mName}${suffix}</option>`;
    }).join('');
    el.monthOverrideSelect.value = String(appState.previewMonth);
  }

  function renderHeaderMeta() {
    const beYear = now.getFullYear() + 543;
    el.currentMonthLabel.textContent = `${THAI_MONTHS[realCurrentMonth - 1]} ${beYear}`;

    const todayCounts = getTodayTaskCounts();
    const overduePending = getAllScheduledTasks().filter(
      (t) => t.dueDate < getTodayKey() && !t.completed
    ).length;
    const badgeCount = todayCounts.pending + overduePending;

    [el.desktopTaskBadge, el.mobileTaskBadge].forEach((badge) => {
      if (badgeCount > 0) {
        badge.textContent = String(badgeCount);
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }
    });
  }

  // ==================== VIEW SWITCHING ====================
  function switchView(viewName) {
    appState.activeView = viewName;
    el.viewExplore.classList.toggle('is-active', viewName === 'explore');
    el.viewCalendar.classList.toggle('is-active', viewName === 'calendar');

    el.navTabs.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.view === viewName);
    });

    if (viewName === 'calendar') {
      renderCalendarDashboard();
    } else {
      renderExploreView();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ==================== VIEW 1: EXPLORE ====================
  function renderExploreView() {
    const province = getSelectedProvince();
    const monthNum = appState.previewMonth;
    const monthName = THAI_MONTHS[monthNum - 1];
    const todayCounts = getTodayTaskCounts();

    const recommendedCount = VEGETABLES.filter(
      (v) => evaluateCompatibility(v, province, monthNum).level === 'recommended'
    ).length;

    el.heroRegionLabel.textContent = `จังหวัด${province.name} · ภาค${province.region} · เดือน${monthName}`;
    el.heroClimateTip.textContent = province.climateNote;
    el.statRecommendedCount.textContent = String(recommendedCount);
    el.statActiveCropsCount.textContent = String(appState.data.activeCrops.length);
    el.statTodayTasksCount.textContent = String(todayCounts.pending);
    el.heroActiveCount.textContent = String(appState.data.activeCrops.length);

    // Rainy peak alert banner
    const isRainy = Array.isArray(province.rainyPeakMonths) && province.rainyPeakMonths.includes(monthNum);
    if (isRainy) {
      el.rainySeasonBanner.hidden = false;
      el.rainySeasonText.textContent = `หมายเหตุฤดูกาล: เดือน${monthName} ในจังหวัด${province.name} มักมีฝนชุก แนะนำใช้ดินโปร่งระบายน้ำดี ยกกระถางให้พ้นน้ำขัง และวางผักที่อ่อนไหวต่อฝนไว้ใต้ชายคา`;
    } else {
      el.rainySeasonBanner.hidden = true;
    }

    // Filter chips state
    el.filterChips.forEach((chip) => {
      const active = chip.dataset.filter === appState.activeFilter;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-selected', String(active));
    });

    // Apply filters
    const query = appState.searchQuery.trim().toLowerCase();
    const filtered = VEGETABLES.filter((veg) => {
      const compat = evaluateCompatibility(veg, province, monthNum);
      if (appState.activeFilter === 'recommended' && compat.level !== 'recommended') return false;
      if (appState.activeFilter === 'fast' && veg.harvestDays >= 30) return false;
      if (appState.activeFilter === 'balcony' && !veg.balconyFriendly) return false;

      if (query) {
        const hay = `${veg.name} ${veg.scientificOrAlt} ${veg.shortDesc}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    el.resultsCountText.textContent = `แสดงผัก ${filtered.length} จาก ${VEGETABLES.length} ชนิด (อ้างอิง${province.name} · ${monthName})`;

    if (filtered.length === 0) {
      el.vegGrid.innerHTML = '';
      el.vegEmptyState.hidden = false;
      return;
    }

    el.vegEmptyState.hidden = true;

    const growingCounts = {};
    for (const crop of appState.data.activeCrops) {
      growingCounts[crop.vegId] = (growingCounts[crop.vegId] || 0) + 1;
    }

    el.vegGrid.innerHTML = filtered
      .map((veg) => {
        const compat = evaluateCompatibility(veg, province, monthNum);
        const activeCount = growingCounts[veg.id] || 0;
        const diffClass = veg.difficulty === 'ง่าย' ? 'is-easy' : 'is-medium';
        const balconyBadge = veg.balconyFriendly
          ? '<span class="meta-badge">ระเบียง/กระถาง</span>'
          : '<span class="meta-badge">กระถางใหญ่ 30 ซม.+</span>';

        return `
          <article class="veg-card" tabindex="0" role="button" data-veg-id="${escapeHtml(veg.id)}" aria-label="ดูวิธีปลูก${escapeHtml(veg.name)}">
            <div class="veg-card-media" style="background: ${escapeHtml(veg.softBg)};">
              <span class="compat-badge ${compat.badgeClass}">${escapeHtml(compat.label)}</span>
              ${activeCount > 0 ? `<span class="growing-pill">กำลังปลูก ${activeCount}</span>` : ''}
              ${veg.illustration}
            </div>
            <div class="veg-card-body">
              <div class="veg-title-row">
                <h2 class="veg-name">${escapeHtml(veg.name)}</h2>
                <span class="veg-en">${escapeHtml(veg.scientificOrAlt)}</span>
              </div>
              <p class="veg-desc">${escapeHtml(veg.shortDesc)}</p>
              <div class="badge-row">
                <span class="meta-badge ${diffClass}">${escapeHtml(veg.difficulty)}</span>
                <span class="meta-badge">
                  <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                  ${veg.harvestDays} วัน
                </span>
                <span class="meta-badge">
                  <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2"/></svg>
                  ${escapeHtml(veg.sunlight.replace(' 6-8 ชม.', '').replace(' 5-7 ชม.', '').replace(' 4-6 ชม.', '').replace(' 5-6 ชม.', ''))}
                </span>
                ${balconyBadge}
              </div>
              <div class="veg-card-footer">
                <span class="veg-season-mini">${veg.suitableMonths.length === 12 ? 'ปลูกได้ตลอดปี' : `เหมาะ ${veg.suitableMonths.length} เดือน/ปี`}</span>
                <span class="veg-cta-link">ดูวิธีปลูก &rarr;</span>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // ==================== VIEW 2: CROP DETAIL MODAL ====================
  function openCropModal(vegId) {
    const veg = getVegetableById(vegId);
    if (!veg) return;

    appState.modalVegId = vegId;
    const province = getSelectedProvince();
    const monthNum = appState.previewMonth;
    const compat = evaluateCompatibility(veg, province, monthNum);
    const regionTip = veg.regionalTips[province.region] || veg.seasonNote;
    const savedPrep = appState.data.prepChecklist[veg.id] || {};

    const monthChips = THAI_MONTHS_SHORT.map((shortName, idx) => {
      const m = idx + 1;
      const cls = ['month-chip'];
      if (veg.suitableMonths.includes(m)) cls.push('is-suitable');
      if (m === monthNum) cls.push('is-current');
      return `<div class="${cls.join(' ')}" title="${THAI_MONTHS[idx]}">${shortName}</div>`;
    }).join('');

    const prepHtml = veg.preparations
      .map((item, idx) => {
        const checked = Boolean(savedPrep[idx]);
        return `
          <label class="prep-item ${checked ? 'is-checked' : ''}">
            <input type="checkbox" class="task-checkbox" data-prep-veg="${escapeHtml(veg.id)}" data-prep-idx="${idx}" ${checked ? 'checked' : ''} />
            <span>${escapeHtml(item)}</span>
          </label>
        `;
      })
      .join('');

    const timelineHtml = veg.schedule
      .map(
        (step) => `
          <div class="timeline-step">
            <div class="timeline-step-head">
              <span class="day-pill">วันที่ ${step.dayOffset === 0 ? '1 (เริ่มปลูก)' : step.dayOffset}</span>
              <span class="timeline-step-title">${escapeHtml(step.title)}</span>
            </div>
            <p class="timeline-step-desc">${escapeHtml(step.task)}</p>
          </div>
        `
      )
      .join('');

    el.cropModalBody.innerHTML = `
      <div class="modal-hero" style="background: ${escapeHtml(veg.softBg)};">
        <div class="modal-hero-art">${veg.illustration}</div>
        <div class="modal-hero-info">
          <span class="compat-badge modal-compat-inline ${compat.badgeClass}">${escapeHtml(compat.label)}</span>
          <h2 id="modalVegName">${escapeHtml(veg.name)}</h2>
          <div class="modal-hero-en">${escapeHtml(veg.scientificOrAlt)}</div>
          <p class="modal-hero-desc">${escapeHtml(veg.shortDesc)}</p>
          <p style="margin:0;font-size:0.86rem;color:#355240;">${escapeHtml(compat.detail)}</p>
        </div>
      </div>

      <div class="modal-stats-strip">
        <div class="modal-stat-item">
          <div class="modal-stat-label">ระยะเก็บเกี่ยว</div>
          <div class="modal-stat-val">ประมาณ ${veg.harvestDays} วัน</div>
        </div>
        <div class="modal-stat-item">
          <div class="modal-stat-label">ระดับความยาก</div>
          <div class="modal-stat-val">${escapeHtml(veg.difficulty)}</div>
        </div>
        <div class="modal-stat-item">
          <div class="modal-stat-label">ความต้องการแสงแดด</div>
          <div class="modal-stat-val">${escapeHtml(veg.sunlight)}</div>
        </div>
        <div class="modal-stat-item">
          <div class="modal-stat-label">การรดน้ำ</div>
          <div class="modal-stat-val">${escapeHtml(veg.watering)}</div>
        </div>
      </div>

      <div class="modal-sections">
        <div class="modal-section">
          <h3>คำแนะนำดิน กระถาง และฤดูกาล</h3>
          <div class="guide-grid">
            <div class="guide-box">
              <strong>ขนาดกระถางที่แนะนำ</strong>
              ${escapeHtml(veg.potSize)}
            </div>
            <div class="guide-box">
              <strong>สูตรดินที่เหมาะสม</strong>
              ${escapeHtml(veg.soilAdvice)}
            </div>
          </div>
          <div class="region-tip-box">
            <strong>ทิปสำหรับภาค${escapeHtml(province.region)} (${escapeHtml(province.name)}):</strong>
            ${escapeHtml(regionTip)}
          </div>
          <div style="margin-top:12px;">
            <div style="font-size:0.84rem;color:var(--text-muted);font-family:var(--font-display);">
              ช่วงเดือนที่เหมาะกับการปลูก (กรอบเข้ม = เดือน${escapeHtml(THAI_MONTHS[monthNum - 1])})
            </div>
            <div class="month-bar">${monthChips}</div>
          </div>
        </div>

        <div class="modal-section">
          <h3>เช็กลิสต์เตรียมอุปกรณ์ก่อนปลูก (ติ๊กเก็บไว้ได้)</h3>
          <div class="prep-list">${prepHtml}</div>
        </div>

        <div class="modal-section">
          <h3>ตัวอย่างตารางดูแลตั้งแต่เริ่มปลูกจนเก็บเกี่ยว</h3>
          <div class="timeline-preview">${timelineHtml}</div>
        </div>
      </div>
    `;

    el.startDateInput.value = getTodayKey();
    el.cropNoteInput.value = '';
    el.cropModalBackdrop.hidden = false;
    document.body.classList.add('modal-open');
  }

  function closeCropModal() {
    el.cropModalBackdrop.hidden = true;
    appState.modalVegId = null;
    if (el.confirmBackdrop.hidden) {
      document.body.classList.remove('modal-open');
    }
  }

  function startGrowingSelectedCrop() {
    const veg = getVegetableById(appState.modalVegId);
    if (!veg) return;

    const startDate = el.startDateInput.value || getTodayKey();
    const note = el.cropNoteInput.value.trim();
    const cropId = generateId('crop');

    const tasks = veg.schedule.map((step, idx) => ({
      id: `${cropId}_t${idx}`,
      dayOffset: step.dayOffset,
      dueDate: addDays(startDate, step.dayOffset),
      title: step.title,
      task: step.task,
      completed: false,
      completedAt: null
    }));

    const newCrop = {
      id: cropId,
      vegId: veg.id,
      vegName: veg.name,
      note,
      color: veg.color,
      softBg: veg.softBg,
      startDate,
      harvestDays: veg.harvestDays,
      harvestDate: addDays(startDate, veg.harvestDays),
      tasks
    };

    appState.data.activeCrops.unshift(newCrop);
    persist();

    // ตั้งปฏิทินให้โฟกัสที่วันเริ่มปลูก
    const startDt = parseDateKey(startDate);
    appState.calYear = startDt.getFullYear();
    appState.calMonth = startDt.getMonth();
    appState.selectedDateKey = startDate;

    closeCropModal();
    renderHeaderMeta();
    switchView('calendar');
    showToast(`เพิ่ม "${veg.name}" ลงปฏิทินการปลูกเรียบร้อยแล้ว`);
  }

  // ==================== VIEW 3: DASHBOARD & CALENDAR ====================
  function renderTaskItemHtml(task, options = {}) {
    const { showCropTag = true, showDateLabel = false, isOverdue = false } = options;
    const vegTag = showCropTag
      ? `<span class="crop-dot-tag"><span class="crop-dot" style="background:${escapeHtml(task.color)};"></span>${escapeHtml(task.vegName)}${task.cropNote ? ` (${escapeHtml(task.cropNote)})` : ''}</span>`
      : '';
    const dateLabel = showDateLabel
      ? `<span class="task-day-label ${isOverdue ? 'is-overdue' : ''}">${isOverdue ? 'เลยกำหนด · ' : ''}${formatThaiDate(task.dueDate, true)}</span>`
      : `<span class="task-day-label">วันที่ ${task.dayOffset === 0 ? '1' : task.dayOffset}</span>`;

    return `
      <label class="task-item ${task.completed ? 'is-completed' : ''}">
        <input
          type="checkbox"
          class="task-checkbox"
          data-crop-id="${escapeHtml(task.cropId)}"
          data-task-id="${escapeHtml(task.id)}"
          ${task.completed ? 'checked' : ''}
        />
        <div class="task-content">
          <div class="task-meta-line">${vegTag}${dateLabel}</div>
          <div class="task-title">${escapeHtml(task.title)}</div>
          <p class="task-desc">${escapeHtml(task.task)}</p>
        </div>
      </label>
    `;
  }

  function renderCalendarDashboard() {
    const todayKey = getTodayKey();
    const allTasks = getAllScheduledTasks();
    const todayTasks = allTasks.filter((t) => t.dueDate === todayKey);
    const todayDone = todayTasks.filter((t) => t.completed).length;
    const overdueTasks = allTasks.filter((t) => t.dueDate < todayKey && !t.completed);
    const totalDone = allTasks.filter((t) => t.completed).length;
    const overallPct = allTasks.length > 0 ? Math.round((totalDone / allTasks.length) * 100) : 0;

    // KPIs
    el.kpiActiveCrops.textContent = String(appState.data.activeCrops.length);
    el.kpiTodayProgress.textContent = `${todayDone}/${todayTasks.length}`;
    el.kpiOverdue.textContent = String(overdueTasks.length);
    el.kpiOverallPct.textContent = `${overallPct}%`;

    // Today's Panel
    el.todayDateTag.textContent = formatThaiDate(todayKey);
    if (todayTasks.length === 0) {
      el.todayStatusPill.textContent = 'ไม่มีงานวันนี้';
      el.todayStatusPill.className = 'pill-status';
    } else if (todayDone === todayTasks.length) {
      el.todayStatusPill.textContent = 'เสร็จครบแล้ว';
      el.todayStatusPill.className = 'pill-status is-done';
    } else {
      el.todayStatusPill.textContent = `เหลือ ${todayTasks.length - todayDone} งาน`;
      el.todayStatusPill.className = 'pill-status is-pending';
    }

    if (overdueTasks.length > 0) {
      el.overdueTasksWrap.hidden = false;
      el.overdueTitleText.textContent = `งานค้างจากวันก่อน (${overdueTasks.length} รายการ)`;
      el.overdueTasksList.innerHTML = overdueTasks
        .map((t) => renderTaskItemHtml(t, { showCropTag: true, showDateLabel: true, isOverdue: true }))
        .join('');
    } else {
      el.overdueTasksWrap.hidden = true;
      el.overdueTasksList.innerHTML = '';
    }

    if (todayTasks.length === 0) {
      el.todayTasksList.innerHTML = appState.data.activeCrops.length === 0
        ? `<div class="inline-empty">
             <strong>ยังไม่มีผักในปฏิทินการปลูก</strong>
             เลือกผักไทยที่คุณชอบจากหน้า “สำรวจผัก” แล้วกด “+ เริ่มต้นปลูกต้นนี้” เพื่อสร้างตารางดูแลอัตโนมัติ
           </div>`
        : `<div class="inline-empty">
             <strong>วันนี้ไม่มีงานที่ถึงกำหนด</strong>
             รดน้ำตามปกติและคลิกเลือกวันอื่นบนปฏิทินด้านล่างเพื่อดูภารกิจล่วงหน้าได้เลย
           </div>`;
    } else {
      el.todayTasksList.innerHTML = todayTasks
        .map((t) => renderTaskItemHtml(t, { showCropTag: true, showDateLabel: false }))
        .join('');
    }

    renderMonthlyCalendar(allTasks, todayKey);
    renderSelectedDateTasks(allTasks);
    renderActiveCropsList(todayKey);
    renderHarvestedHistory();
  }

  function renderMonthlyCalendar(allTasks, todayKey) {
    const year = appState.calYear;
    const month = appState.calMonth;
    el.calendarMonthTitle.textContent = formatThaiMonthYear(year, month);

    // Group tasks by dateKey
    const tasksByDate = {};
    for (const task of allTasks) {
      if (!tasksByDate[task.dueDate]) tasksByDate[task.dueDate] = [];
      tasksByDate[task.dueDate].push(task);
    }

    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay(); // 0 = Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

    let cellsHtml = '';
    for (let i = 0; i < totalCells; i++) {
      const cellDate = new Date(year, month, 1 - startWeekday + i);
      const cellKey = toDateKey(cellDate);
      const inCurrentMonth = cellDate.getMonth() === month;
      const isToday = cellKey === todayKey;
      const isSelected = cellKey === appState.selectedDateKey;
      const dayTasks = tasksByDate[cellKey] || [];

      const classes = ['cal-cell'];
      if (!inCurrentMonth) classes.push('is-other-month');
      if (isToday) classes.push('is-today');
      if (isSelected) classes.push('is-selected');

      let indicators = '';
      if (dayTasks.length > 0) {
        const visibleTags = dayTasks.slice(0, 2).map(
          (t) => `
            <span class="cal-mini-tag ${t.completed ? 'is-done' : ''}" style="background:${escapeHtml(t.color)};" title="${escapeHtml(t.vegName)}: ${escapeHtml(t.title)}">
              ${escapeHtml(t.vegName)}
            </span>
            <span class="cal-dot-only ${t.completed ? 'is-done' : ''}" style="background:${isSelected ? '#ffffff' : escapeHtml(t.color)};"></span>
          `
        ).join('');

        const moreTags = dayTasks.slice(2).map(
          (t) => `<span class="cal-dot-only ${t.completed ? 'is-done' : ''}" style="background:${isSelected ? '#ffffff' : escapeHtml(t.color)};"></span>`
        ).join('');

        const extraCount = dayTasks.length > 2
          ? `<span class="cal-mini-tag" style="background:#4b5563;">+${dayTasks.length - 2}</span>`
          : '';

        indicators = `<div class="cal-dots-wrap">${visibleTags}${moreTags}${extraCount}</div>`;
      }

      cellsHtml += `
        <button type="button" class="${classes.join(' ')}" data-date-key="${cellKey}" aria-label="${formatThaiDate(cellKey)}${dayTasks.length ? ` มีงาน ${dayTasks.length} รายการ` : ''}">
          <span class="cal-day-num">${cellDate.getDate()}</span>
          ${indicators}
        </button>
      `;
    }

    el.calendarGrid.innerHTML = cellsHtml;

    // Legend
    const uniqueVeg = [];
    const seen = new Set();
    for (const crop of appState.data.activeCrops) {
      if (!seen.has(crop.vegId)) {
        seen.add(crop.vegId);
        uniqueVeg.push({ name: crop.vegName, color: crop.color });
      }
    }

    if (uniqueVeg.length === 0) {
      el.calendarLegend.innerHTML = '<span>สีจุดบนปฏิทินจะแสดงตามชนิดผักที่คุณกำลังปลูก</span>';
    } else {
      el.calendarLegend.innerHTML = uniqueVeg
        .map(
          (item) => `
            <span class="legend-item">
              <span class="crop-dot" style="background:${escapeHtml(item.color)};"></span>
              ${escapeHtml(item.name)}
            </span>
          `
        )
        .join('');
    }
  }

  function renderSelectedDateTasks(allTasks) {
    const selectedKey = appState.selectedDateKey;
    el.selectedDateLabel.textContent = formatThaiDate(selectedKey);
    const dayTasks = allTasks.filter((t) => t.dueDate === selectedKey);

    if (dayTasks.length === 0) {
      el.selectedDateTasks.innerHTML = `
        <div class="inline-empty">
          <strong>ไม่มีภารกิจที่กำหนดในวันนี้</strong>
          เลือกวันที่มีจุดสีบนปฏิทินเพื่อดูรายการดูแลและกดติ๊กถูก
        </div>
      `;
      return;
    }

    el.selectedDateTasks.innerHTML = dayTasks
      .map((t) => renderTaskItemHtml(t, { showCropTag: true, showDateLabel: false }))
      .join('');
  }

  function renderActiveCropsList(todayKey) {
    const crops = appState.data.activeCrops;
    el.activeCropsCountPill.textContent = `${crops.length} รายการ`;

    if (crops.length === 0) {
      el.activeCropsList.innerHTML = `
        <div class="inline-empty" style="grid-column: 1 / -1;">
          <strong>ยังไม่มีผักที่กำลังปลูกอยู่</strong>
          เริ่มต้นง่าย ๆ ด้วยผักบุ้งจีนหรือกะเพราที่หน้า “สำรวจผัก”
        </div>
      `;
      return;
    }

    el.activeCropsList.innerHTML = crops
      .map((crop) => {
        const veg = getVegetableById(crop.vegId);
        const illustration = veg ? veg.illustration : '';
        const softBg = crop.softBg || (veg ? veg.softBg : '#eef5ee');
        const rawElapsed = diffDays(crop.startDate, todayKey) + 1;
        const displayDay = Math.min(Math.max(1, rawElapsed), crop.harvestDays);
        const doneCount = crop.tasks.filter((t) => t.completed).length;
        const pct = crop.tasks.length > 0 ? Math.round((doneCount / crop.tasks.length) * 100) : 0;
        const readyToHarvest = rawElapsed >= crop.harvestDays || pct === 100;
        const dayStatusText = rawElapsed < 1
          ? `เริ่มปลูกในอีก ${Math.abs(rawElapsed - 1)} วัน`
          : `วันที่ ${displayDay} จาก ${crop.harvestDays} วัน`;

        const checklistHtml = crop.tasks
          .map((t) =>
            renderTaskItemHtml(
              { ...t, cropId: crop.id, vegName: crop.vegName, color: crop.color },
              { showCropTag: false, showDateLabel: true, isOverdue: t.dueDate < todayKey && !t.completed }
            )
          )
          .join('');

        return `
          <article class="crop-progress-card">
            <div class="crop-progress-top">
              <div class="crop-thumb" style="background:${escapeHtml(softBg)};">${illustration}</div>
              <div class="crop-progress-info">
                <h3 class="crop-progress-name">
                  <span class="crop-dot" style="background:${escapeHtml(crop.color)};"></span>
                  <span>${escapeHtml(crop.vegName)}</span>
                  ${crop.note ? `<span class="crop-note-badge">${escapeHtml(crop.note)}</span>` : ''}
                </h3>
                <div class="crop-dates-meta">
                  เริ่ม ${formatThaiDate(crop.startDate, true)} · เก็บเกี่ยว ${formatThaiDate(crop.harvestDate, true)}
                </div>
              </div>
            </div>

            <div class="progress-row">
              <div class="progress-labels">
                <span>${dayStatusText}</span>
                <strong>สำเร็จ ${pct}% (${doneCount}/${crop.tasks.length} งาน)</strong>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${pct}%;background:${escapeHtml(crop.color)};"></div>
              </div>
            </div>

            <details class="crop-expand">
              <summary>
                <span>ดูเช็กลิสต์ทั้งหมดของต้นนี้ (${doneCount}/${crop.tasks.length})</span>
                <span>&#9662;</span>
              </summary>
              <div class="task-list">${checklistHtml}</div>
            </details>

            <div class="crop-card-actions">
              <button type="button" class="btn ${readyToHarvest ? 'btn-primary' : 'btn-soft'} btn-sm" data-action="harvest" data-crop-id="${escapeHtml(crop.id)}">
                เก็บเกี่ยวแล้ว / จบการปลูก
              </button>
              <button type="button" class="btn btn-danger-soft btn-sm" data-action="delete" data-crop-id="${escapeHtml(crop.id)}">
                ลบรายการ
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderHarvestedHistory() {
    const history = appState.data.harvestedCrops || [];
    if (history.length === 0) {
      el.historyDetails.hidden = true;
      return;
    }

    el.historyDetails.hidden = false;
    el.historySummary.textContent = `ประวัติการเก็บเกี่ยวสำเร็จ (${history.length} รายการ)`;
    el.harvestedCropsList.innerHTML = history
      .map(
        (item) => `
          <div class="history-item">
            <div>
              <strong>${escapeHtml(item.vegName)}</strong>${item.note ? ` (${escapeHtml(item.note)})` : ''}
              <div style="font-size:0.8rem;color:var(--text-muted);">
                เริ่ม ${formatThaiDate(item.startDate, true)} &rarr; เก็บเกี่ยว ${formatThaiDate(item.harvestedAt, true)}
              </div>
            </div>
            <span class="date-tag">ทำเสร็จ ${item.completedTasks}/${item.totalTasks} งาน</span>
          </div>
        `
      )
      .join('');
  }

  // ==================== MUTATIONS ====================
  function toggleTaskCompletion(cropId, taskId, checked) {
    const crop = appState.data.activeCrops.find((c) => c.id === cropId);
    if (!crop) return;
    const task = crop.tasks.find((t) => t.id === taskId);
    if (!task) return;

    task.completed = checked;
    task.completedAt = checked ? new Date().toISOString() : null;
    persist();
    renderHeaderMeta();

    if (appState.activeView === 'calendar') {
      renderCalendarDashboard();
    } else {
      renderExploreView();
    }

    if (checked) {
      showToast(`ติ๊กเสร็จแล้ว: ${task.title}`);
    }
  }

  function harvestCrop(cropId) {
    const idx = appState.data.activeCrops.findIndex((c) => c.id === cropId);
    if (idx === -1) return;
    const crop = appState.data.activeCrops[idx];

    openConfirm({
      title: 'บันทึกการเก็บเกี่ยวสำเร็จ?',
      message: `ต้องการจบการปลูก "${crop.vegName}" และย้ายไปเก็บในประวัติการเก็บเกี่ยวใช่ไหมครับ?`,
      okText: 'เก็บเกี่ยวแล้ว',
      onConfirm: () => {
        appState.data.activeCrops.splice(idx, 1);
        appState.data.harvestedCrops.unshift({
          id: crop.id,
          vegId: crop.vegId,
          vegName: crop.vegName,
          note: crop.note || '',
          startDate: crop.startDate,
          harvestedAt: getTodayKey(),
          totalDays: crop.harvestDays,
          completedTasks: crop.tasks.filter((t) => t.completed).length,
          totalTasks: crop.tasks.length
        });
        persist();
        renderHeaderMeta();
        renderCalendarDashboard();
        showToast(`ยินดีด้วย! บันทึกการเก็บเกี่ยว ${crop.vegName} เรียบร้อยแล้ว`);
      }
    });
  }

  function deleteCrop(cropId) {
    const idx = appState.data.activeCrops.findIndex((c) => c.id === cropId);
    if (idx === -1) return;
    const crop = appState.data.activeCrops[idx];

    openConfirm({
      title: 'ลบรายการปลูกนี้?',
      message: `ต้องการลบ "${crop.vegName}${crop.note ? ` (${crop.note})` : ''}" และเช็กลิสต์ทั้งหมดออกใช่ไหม? การลบไม่สามารถย้อนกลับได้`,
      okText: 'ลบรายการ',
      isDanger: true,
      onConfirm: () => {
        appState.data.activeCrops.splice(idx, 1);
        persist();
        renderHeaderMeta();
        renderCalendarDashboard();
        showToast(`ลบรายการ ${crop.vegName} แล้ว`);
      }
    });
  }

  function handleExportJson() {
    const payload = Storage.buildExportPayload(appState.data);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thai-veggie-backup-${getTodayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('ดาวน์โหลดไฟล์สำรอง JSON เรียบร้อยแล้ว');
  }

  function handleImportJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = Storage.parseImportPayload(String(reader.result || ''));
        openConfirm({
          title: 'นำเข้าข้อมูลจากไฟล์ JSON',
          message: `พบรายการผักที่กำลังปลูก ${imported.activeCrops.length} ต้น และประวัติ ${imported.harvestedCrops.length} รายการ ต้องการแทนที่ข้อมูลปัจจุบันใช่ไหม?`,
          okText: 'นำเข้าข้อมูล',
          onConfirm: () => {
            appState.data = imported;
            persist();
            populateProvinceSelect();
            renderHeaderMeta();
            renderExploreView();
            renderCalendarDashboard();
            showToast('นำเข้าข้อมูลเรียบร้อยแล้ว');
          }
        });
      } catch (err) {
        showToast(err.message || 'ไฟล์ JSON ไม่ถูกต้อง', true);
      } finally {
        el.importJsonInput.value = '';
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // ==================== EVENT LISTENERS ====================
  function bindEvents() {
    el.brandHomeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      switchView('explore');
    });

    el.navTabs.forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    el.provinceSelect.addEventListener('change', (e) => {
      appState.data.selectedProvinceId = e.target.value;
      persist();
      renderExploreView();
      const prov = getSelectedProvince();
      showToast(`เปลี่ยนพื้นที่เป็นจังหวัด${prov.name} (${prov.region})`);
    });

    el.monthOverrideSelect.addEventListener('change', (e) => {
      appState.previewMonth = Number(e.target.value);
      renderExploreView();
    });

    el.heroQuickFilterBtn.addEventListener('click', () => {
      appState.activeFilter = 'recommended';
      renderExploreView();
      el.vegGrid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    el.heroGoCalendarBtn.addEventListener('click', () => switchView('calendar'));

    el.filterChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        appState.activeFilter = chip.dataset.filter;
        renderExploreView();
      });
    });

    el.vegSearchInput.addEventListener('input', (e) => {
      appState.searchQuery = e.target.value;
      renderExploreView();
    });

    el.resetFilterBtn.addEventListener('click', () => {
      appState.activeFilter = 'all';
      appState.searchQuery = '';
      el.vegSearchInput.value = '';
      renderExploreView();
    });

    // Open modal from vegetable grid
    el.vegGrid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-veg-id]');
      if (card) openCropModal(card.dataset.vegId);
    });

    el.vegGrid.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const card = e.target.closest('[data-veg-id]');
        if (card) {
          e.preventDefault();
          openCropModal(card.dataset.vegId);
        }
      }
    });

    // Crop modal interactions
    el.modalCloseBtn.addEventListener('click', closeCropModal);
    el.cropModalBackdrop.addEventListener('click', (e) => {
      if (e.target === el.cropModalBackdrop) closeCropModal();
    });

    el.cropModalBody.addEventListener('change', (e) => {
      const checkbox = e.target.closest('input[data-prep-veg]');
      if (!checkbox) return;
      const vegId = checkbox.dataset.prepVeg;
      const idx = checkbox.dataset.prepIdx;
      if (!appState.data.prepChecklist[vegId]) {
        appState.data.prepChecklist[vegId] = {};
      }
      appState.data.prepChecklist[vegId][idx] = checkbox.checked;
      checkbox.closest('.prep-item')?.classList.toggle('is-checked', checkbox.checked);
      persist();
    });

    el.startGrowingBtn.addEventListener('click', startGrowingSelectedCrop);

    // Calendar navigation
    el.calPrevBtn.addEventListener('click', () => {
      appState.calMonth -= 1;
      if (appState.calMonth < 0) {
        appState.calMonth = 11;
        appState.calYear -= 1;
      }
      renderMonthlyCalendar(getAllScheduledTasks(), getTodayKey());
    });

    el.calNextBtn.addEventListener('click', () => {
      appState.calMonth += 1;
      if (appState.calMonth > 11) {
        appState.calMonth = 0;
        appState.calYear += 1;
      }
      renderMonthlyCalendar(getAllScheduledTasks(), getTodayKey());
    });

    el.calTodayBtn.addEventListener('click', () => {
      const todayDt = new Date();
      appState.calYear = todayDt.getFullYear();
      appState.calMonth = todayDt.getMonth();
      appState.selectedDateKey = getTodayKey();
      renderCalendarDashboard();
    });

    el.calendarGrid.addEventListener('click', (e) => {
      const cell = e.target.closest('[data-date-key]');
      if (!cell) return;
      appState.selectedDateKey = cell.dataset.dateKey;
      const dt = parseDateKey(appState.selectedDateKey);
      appState.calYear = dt.getFullYear();
      appState.calMonth = dt.getMonth();
      const allTasks = getAllScheduledTasks();
      renderMonthlyCalendar(allTasks, getTodayKey());
      renderSelectedDateTasks(allTasks);
    });

    // Delegate checkbox changes inside calendar dashboard
    el.viewCalendar.addEventListener('change', (e) => {
      const checkbox = e.target.closest('input[data-crop-id][data-task-id]');
      if (!checkbox) return;
      toggleTaskCompletion(checkbox.dataset.cropId, checkbox.dataset.taskId, checkbox.checked);
    });

    // Delegate harvest / delete actions inside active crops list
    el.activeCropsList.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action][data-crop-id]');
      if (!btn) return;
      if (btn.dataset.action === 'harvest') harvestCrop(btn.dataset.cropId);
      if (btn.dataset.action === 'delete') deleteCrop(btn.dataset.cropId);
    });

    el.addMoreCropBtn.addEventListener('click', () => switchView('explore'));
    el.exportJsonBtn.addEventListener('click', handleExportJson);
    el.importJsonInput.addEventListener('change', (e) => handleImportJson(e.target.files[0]));

    el.clearAllDataBtn.addEventListener('click', () => {
      openConfirm({
        title: 'ล้างข้อมูลทั้งหมดในเบราว์เซอร์?',
        message: 'ข้อมูลผักที่กำลังปลูก เช็กลิสต์ และประวัติทั้งหมดจะถูกลบออก แนะนำกด Export JSON สำรองไว้ก่อนหากต้องการเก็บข้อมูล',
        okText: 'ล้างข้อมูลทั้งหมด',
        isDanger: true,
        onConfirm: () => {
          appState.data = Storage.clearState();
          populateProvinceSelect();
          renderHeaderMeta();
          renderCalendarDashboard();
          showToast('ล้างข้อมูลทั้งหมดเรียบร้อยแล้ว');
        }
      });
    });

    // Confirm modal buttons
    el.confirmCancelBtn.addEventListener('click', closeConfirm);
    el.confirmBackdrop.addEventListener('click', (e) => {
      if (e.target === el.confirmBackdrop) closeConfirm();
    });
    el.confirmOkBtn.addEventListener('click', () => {
      const fn = appState.confirmCallback;
      closeConfirm();
      if (typeof fn === 'function') fn();
    });

    // Escape key closes open modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!el.confirmBackdrop.hidden) closeConfirm();
        else if (!el.cropModalBackdrop.hidden) closeCropModal();
      }
    });
  }

  // ==================== BOOTSTRAP ====================
  function init() {
    populateProvinceSelect();
    populateMonthOverrideSelect();
    renderHeaderMeta();
    renderExploreView();
    bindEvents();
  }

  init();
})();
