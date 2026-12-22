/**
 * จัดการการบันทึกข้อมูลลง localStorage และ Export / Import JSON
 */
(function () {
  const STORAGE_KEY = 'thai_veggie_dashboard_v1';

  function createDefaultState() {
    return {
      version: 1,
      selectedProvinceId: 'bangkok',
      prepChecklist: {}, // { [vegId]: { [itemIndex]: true } }
      activeCrops: [],   // [{ id, vegId, vegName, note, color, startDate, harvestDate, harvestDays, tasks: [...] }]
      harvestedCrops: [] // [{ id, vegId, vegName, note, startDate, harvestedAt, totalDays, completedTasks, totalTasks }]
    };
  }

  function sanitizeState(raw) {
    const base = createDefaultState();
    if (!raw || typeof raw !== 'object') return base;

    if (typeof raw.selectedProvinceId === 'string') {
      base.selectedProvinceId = raw.selectedProvinceId;
    }

    if (raw.prepChecklist && typeof raw.prepChecklist === 'object') {
      base.prepChecklist = raw.prepChecklist;
    }

    if (Array.isArray(raw.activeCrops)) {
      base.activeCrops = raw.activeCrops.filter(
        (crop) =>
          crop &&
          typeof crop.id === 'string' &&
          typeof crop.vegId === 'string' &&
          typeof crop.startDate === 'string' &&
          Array.isArray(crop.tasks)
      );
    }

    if (Array.isArray(raw.harvestedCrops)) {
      base.harvestedCrops = raw.harvestedCrops.filter(
        (item) => item && typeof item.id === 'string' && typeof item.vegName === 'string'
      );
    }

    return base;
  }

  function loadState() {
    try {
      const serialized = window.localStorage.getItem(STORAGE_KEY);
      if (!serialized) return createDefaultState();
      const parsed = JSON.parse(serialized);
      return sanitizeState(parsed);
    } catch (err) {
      console.warn('ไม่สามารถอ่านข้อมูลจาก localStorage ได้:', err);
      return createDefaultState();
    }
  }

  function saveState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.error('ไม่สามารถบันทึกข้อมูลลง localStorage ได้:', err);
      return false;
    }
  }

  function clearState() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.warn('ไม่สามารถล้างข้อมูลจาก localStorage ได้:', err);
    }
    return createDefaultState();
  }

  function buildExportPayload(state) {
    return {
      app: 'thai-veggie-dashboard',
      exportedAt: new Date().toISOString(),
      data: sanitizeState(state)
    };
  }

  function parseImportPayload(jsonText) {
    const parsed = JSON.parse(jsonText);
    // รองรับทั้งไฟล์ที่ export จากแอปนี้โดยตรง และ JSON ที่มีโครงสร้าง state ตรง ๆ
    const candidate = parsed && parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
    if (!candidate || typeof candidate !== 'object') {
      throw new Error('รูปแบบไฟล์ JSON ไม่ถูกต้อง');
    }
    const looksValid =
      'activeCrops' in candidate ||
      'selectedProvinceId' in candidate ||
      'harvestedCrops' in candidate ||
      'prepChecklist' in candidate;
    if (!looksValid) {
      throw new Error('ไม่พบข้อมูลการปลูกผักในไฟล์ที่เลือก');
    }
    return sanitizeState(candidate);
  }

  window.VeggieStorage = {
    STORAGE_KEY,
    createDefaultState,
    loadState,
    saveState,
    clearState,
    buildExportPayload,
    parseImportPayload
  };
})();
