/**
 * Attendly - Student Attendance Management
 * Frontend application logic
 * -----------------------------------------
 * Handles: navigation, demo data, local persistence,
 * AWS API integration, CRUD, charts, filters, modals, toasts.
 */

(() => {
  'use strict';

  // --------------------------------------------------
  // CONFIG & CONSTANTS
  // --------------------------------------------------
  const STORAGE_KEY = 'attendly_records_v1';
  const SETTINGS_KEY = 'attendly_settings_v1';
  const API_BASE_DEFAULT = ''; // Set in Settings or replace with your API Gateway URL

  const CLASSES = [
    'Grade 10 - A',
    'Grade 10 - B',
    'Grade 11 - A',
    'Grade 11 - B',
    'Grade 12 - A',
    'Grade 12 - B'
  ];

  // --------------------------------------------------
  // STATE
  // --------------------------------------------------
  const state = {
    records: [],
    currentPage: 'dashboard',
    editingId: null,
    settings: {
      apiBaseUrl: API_BASE_DEFAULT
    },
    filters: {
      dashboardSearch: '',
      dashboardStatus: 'all',
      attendanceSearch: '',
      attendanceStatus: 'all',
      attendanceClass: 'all',
      attendanceDate: '',
      studentDirectorySearch: '',
      globalSearch: '',
      chartRange: 'week'
    },
    pendingDeleteId: null
  };

  // --------------------------------------------------
  // DOM HELPERS
  // --------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const dom = {
    // layout
    sidebar: $('sidebar'),
    sidebarOverlay: $('sidebarOverlay'),
    mobileMenuBtn: $('mobileMenuBtn'),
    navItems: $$('.nav-item[data-page]'),
    pages: $$('.page'),
    pageTitle: $('pageTitle'),
    breadcrumbCurrent: $('breadcrumbCurrent'),
    topbarDate: $('topbarDate'),

    // topbar
    globalSearch: $('globalSearch'),
    notificationBtn: $('notificationBtn'),
    notifDot: $('notifDot'),
    profileTrigger: $('profileTrigger'),
    profileMenu: $('profileMenu'),

    // welcome
    greetingTime: $('greetingTime'),
    welcomePending: $('welcomePending'),
    welcomeDate: $('welcomeDate'),
    welcomePercent: $('welcomePercent'),
    welcomeRing: $('welcomeRing'),
    welcomeAddBtn: $('welcomeAddBtn'),
    welcomeViewBtn: $('welcomeViewBtn'),

    // stats
    statTotalStudents: $('statTotalStudents'),
    statPresentToday: $('statPresentToday'),
    statAbsentToday: $('statAbsentToday'),
    statAttendanceRate: $('statAttendanceRate'),
    statPresentBadge: $('statPresentBadge'),
    statAbsentBadge: $('statAbsentBadge'),
    statRateBadge: $('statRateBadge'),
    statPresentFoot: $('statPresentFoot'),
    statAbsentFoot: $('statAbsentFoot'),
    statRateFoot: $('statRateFoot'),

    // chart & breakdown
    chartRange: $('chartRange'),
    attendanceChart: $('attendanceChart'),
    donutPresent: $('donutPresent'),
    donutAbsent: $('donutAbsent'),
    donutPercent: $('donutPercent'),
    breakdownPresent: $('breakdownPresent'),
    breakdownAbsent: $('breakdownAbsent'),
    breakdownTotal: $('breakdownTotal'),
    breakdownPresentPct: $('breakdownPresentPct'),
    breakdownAbsentPct: $('breakdownAbsentPct'),
    breakdownViewAll: $('breakdownViewAll'),

    // dashboard table
    dashboardTableSearch: $('dashboardTableSearch'),
    dashboardStatusFilter: $('dashboardStatusFilter'),
    dashboardTableBody: $('dashboardTableBody'),
    dashboardEmpty: $('dashboardEmpty'),
    dashboardTableCount: $('dashboardTableCount'),
    dashboardViewAll: $('dashboardViewAll'),
    dashboardAddBtn: $('dashboardAddBtn'),

    // attendance page
    attendanceSearch: $('attendanceSearch'),
    attendanceStatusFilter: $('attendanceStatusFilter'),
    attendanceClassFilter: $('attendanceClassFilter'),
    attendanceDateFilter: $('attendanceDateFilter'),
    clearFiltersBtn: $('clearFiltersBtn'),
    attendanceResultsCount: $('attendanceResultsCount'),
    attendanceTableBody: $('attendanceTableBody'),
    attendanceEmpty: $('attendanceEmpty'),
    attendanceAddBtn: $('attendanceAddBtn'),
    attendanceEmptyAdd: $('attendanceEmptyAdd'),

    // add form
    addBackBtn: $('addBackBtn'),
    attendanceForm: $('attendanceForm'),
    recordId: $('recordId'),
    studentName: $('studentName'),
    studentId: $('studentId'),
    studentClass: $('studentClass'),
    attendanceDate: $('attendanceDate'),
    checkInTime: $('checkInTime'),
    notes: $('notes'),
    resetFormBtn: $('resetFormBtn'),
    submitAttendanceBtn: $('submitAttendanceBtn'),
    submitBtnText: $('submitBtnText'),
    formModePill: $('formModePill'),
    statusPresent: $('statusPresent'),
    statusAbsent: $('statusAbsent'),

    // preview
    previewAvatar: $('previewAvatar'),
    previewName: $('previewName'),
    previewId: $('previewId'),
    previewClass: $('previewClass'),
    previewDate: $('previewDate'),
    previewTime: $('previewTime'),
    previewStatus: $('previewStatus'),

    // students
    studentDirectorySearch: $('studentDirectorySearch'),
    studentsGrid: $('studentsGrid'),
    studentsEmpty: $('studentsEmpty'),

    // settings modal
    settingsModal: $('settingsModal'),
    sidebarSettingsBtn: $('sidebarSettingsBtn'),
    closeSettingsBtn: $('closeSettingsBtn'),
    saveSettingsBtn: $('saveSettingsBtn'),
    clearApiBtn: $('clearApiBtn'),
    apiBaseUrl: $('apiBaseUrl'),
    connectionLabel: $('connectionLabel'),
    connectionDot: $('connectionDot'),
    footerMode: $('footerMode'),

    // confirm modal
    confirmModal: $('confirmModal'),
    confirmTitle: $('confirmTitle'),
    confirmMessage: $('confirmMessage'),
    confirmCancelBtn: $('confirmCancelBtn'),
    confirmOkBtn: $('confirmOkBtn'),

    // profile modal
    profileModal: $('profileModal'),
    closeProfileBtn: $('closeProfileBtn'),
    profileCloseAction: $('profileCloseAction'),

    // toast
    toastContainer: $('toastContainer')
  };
  // --------------------------------------------------
  // UTILITIES
  // --------------------------------------------------
  const uid = () => 'att_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);

  const todayISO = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const formatDateLong = (iso) => {
    if (!iso) return '-';
    const d = new Date(iso + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  const formatDateMedium = (iso) => {
    if (!iso) return '-';
    const d = new Date(iso + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatDateShort = (iso) => {
    if (!iso) return '-';
    const d = new Date(iso + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return '-';
    const [h, m] = timeStr.split(':').map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const escapeHTML = (str) => {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  const getInitials = (name) => {
    if (!name) return 'ST';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const avatarClass = (name) => {
    const s = (name || 'A').toUpperCase();
    let hash = 0;
    for (let i = 0; i < s.length; i++) hash = (hash + s.charCodeAt(i)) % 6;
    return 'av-' + (hash + 1);
  };

  const emailFromName = (name) => {
    if (!name) return 'student@northview.edu';
    const slug = name.toLowerCase().trim().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).join('.');
    return (slug || 'student') + '@northview.edu';
  };

  const normalize = (s) => String(s || '').toLowerCase().trim();

  const debounce = (fn, delay = 250) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), delay);
    };
  };

  const dateOffsetISO = (daysFromToday) => {
    const d = new Date();
    d.setDate(d.getDate() + daysFromToday);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const isSameISODate = (a, b) => String(a) === String(b);

  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  const getApiBase = () => (state.settings.apiBaseUrl || '').trim().replace(/\/+$/, '');
  const isApiMode = () => getApiBase().length > 0;

  // --------------------------------------------------
  // DEMO DATA
  // --------------------------------------------------
  function buildDemoData() {
    const t = todayISO();
    const d1 = dateOffsetISO(-1);
    const d2 = dateOffsetISO(-2);
    const d3 = dateOffsetISO(-3);
    const d4 = dateOffsetISO(-4);
    const d5 = dateOffsetISO(-5);
    const d6 = dateOffsetISO(-6);

    const seed = [
      // Today
      { studentName: 'Emma Johnson', studentId: 'STU-1001', className: 'Grade 10 - A', date: t, status: 'Present', checkIn: '08:42', notes: 'On time' },
      { studentName: 'Liam Carter', studentId: 'STU-1002', className: 'Grade 10 - A', date: t, status: 'Present', checkIn: '08:45', notes: '' },
      { studentName: 'Sophia Martinez', studentId: 'STU-1003', className: 'Grade 10 - B', date: t, status: 'Absent', checkIn: '', notes: 'Medical leave' },
      { studentName: 'Noah Williams', studentId: 'STU-1004', className: 'Grade 11 - A', date: t, status: 'Present', checkIn: '08:50', notes: '' },
      { studentName: 'Olivia Brown', studentId: 'STU-1005', className: 'Grade 11 - A', date: t, status: 'Present', checkIn: '08:39', notes: '' },
      { studentName: 'James Anderson', studentId: 'STU-1006', className: 'Grade 11 - B', date: t, status: 'Absent', checkIn: '', notes: 'Family emergency' },
      { studentName: 'Ava Thompson', studentId: 'STU-1007', className: 'Grade 12 - A', date: t, status: 'Present', checkIn: '08:55', notes: '' },
      { studentName: 'Mason Lee', studentId: 'STU-1008', className: 'Grade 12 - B', date: t, status: 'Present', checkIn: '08:41', notes: '' },
      { studentName: 'Isabella Garcia', studentId: 'STU-1009', className: 'Grade 10 - B', date: t, status: 'Present', checkIn: '08:48', notes: '' },
      { studentName: 'Ethan Davis', studentId: 'STU-1010', className: 'Grade 12 - A', date: t, status: 'Absent', checkIn: '', notes: 'No notice' },

      // Yesterday
      { studentName: 'Emma Johnson', studentId: 'STU-1001', className: 'Grade 10 - A', date: d1, status: 'Present', checkIn: '08:40', notes: '' },
      { studentName: 'Liam Carter', studentId: 'STU-1002', className: 'Grade 10 - A', date: d1, status: 'Absent', checkIn: '', notes: 'Sick' },
      { studentName: 'Sophia Martinez', studentId: 'STU-1003', className: 'Grade 10 - B', date: d1, status: 'Present', checkIn: '08:52', notes: '' },
      { studentName: 'Noah Williams', studentId: 'STU-1004', className: 'Grade 11 - A', date: d1, status: 'Present', checkIn: '08:44', notes: '' },
      { studentName: 'Olivia Brown', studentId: 'STU-1005', className: 'Grade 11 - A', date: d1, status: 'Present', checkIn: '08:47', notes: '' },
      { studentName: 'James Anderson', studentId: 'STU-1006', className: 'Grade 11 - B', date: d1, status: 'Present', checkIn: '08:58', notes: 'Arrived late' },
      { studentName: 'Ava Thompson', studentId: 'STU-1007', className: 'Grade 12 - A', date: d1, status: 'Present', checkIn: '08:43', notes: '' },
      { studentName: 'Mason Lee', studentId: 'STU-1008', className: 'Grade 12 - B', date: d1, status: 'Absent', checkIn: '', notes: 'Travel' },

      // -2 days
      { studentName: 'Emma Johnson', studentId: 'STU-1001', className: 'Grade 10 - A', date: d2, status: 'Present', checkIn: '08:41', notes: '' },
      { studentName: 'Liam Carter', studentId: 'STU-1002', className: 'Grade 10 - A', date: d2, status: 'Present', checkIn: '08:46', notes: '' },
      { studentName: 'Sophia Martinez', studentId: 'STU-1003', className: 'Grade 10 - B', date: d2, status: 'Present', checkIn: '08:49', notes: '' },
      { studentName: 'Noah Williams', studentId: 'STU-1004', className: 'Grade 11 - A', date: d2, status: 'Absent', checkIn: '', notes: 'Appointment' },
      { studentName: 'Olivia Brown', studentId: 'STU-1005', className: 'Grade 11 - A', date: d2, status: 'Present', checkIn: '08:38', notes: '' },
      { studentName: 'James Anderson', studentId: 'STU-1006', className: 'Grade 11 - B', date: d2, status: 'Present', checkIn: '08:50', notes: '' },
      { studentName: 'Ava Thompson', studentId: 'STU-1007', className: 'Grade 12 - A', date: d2, status: 'Present', checkIn: '08:44', notes: '' },
      { studentName: 'Ethan Davis', studentId: 'STU-1010', className: 'Grade 12 - A', date: d2, status: 'Present', checkIn: '08:57', notes: '' },

      // -3 days
      { studentName: 'Emma Johnson', studentId: 'STU-1001', className: 'Grade 10 - A', date: d3, status: 'Present', checkIn: '08:43', notes: '' },
      { studentName: 'Liam Carter', studentId: 'STU-1002', className: 'Grade 10 - A', date: d3, status: 'Present', checkIn: '08:45', notes: '' },
      { studentName: 'Sophia Martinez', studentId: 'STU-1003', className: 'Grade 10 - B', date: d3, status: 'Present', checkIn: '08:51', notes: '' },
      { studentName: 'Noah Williams', studentId: 'STU-1004', className: 'Grade 11 - A', date: d3, status: 'Present', checkIn: '08:40', notes: '' },
      { studentName: 'Olivia Brown', studentId: 'STU-1005', className: 'Grade 11 - A', date: d3, status: 'Absent', checkIn: '', notes: 'Sick' },
      { studentName: 'Mason Lee', studentId: 'STU-1008', className: 'Grade 12 - B', date: d3, status: 'Present', checkIn: '08:42', notes: '' },
      { studentName: 'Isabella Garcia', studentId: 'STU-1009', className: 'Grade 10 - B', date: d3, status: 'Present', checkIn: '08:47', notes: '' },

      // -4 days
      { studentName: 'Emma Johnson', studentId: 'STU-1001', className: 'Grade 10 - A', date: d4, status: 'Absent', checkIn: '', notes: 'Family event' },
      { studentName: 'Liam Carter', studentId: 'STU-1002', className: 'Grade 10 - A', date: d4, status: 'Present', checkIn: '08:44', notes: '' },
      { studentName: 'Sophia Martinez', studentId: 'STU-1003', className: 'Grade 10 - B', date: d4, status: 'Present', checkIn: '08:50', notes: '' },
      { studentName: 'James Anderson', studentId: 'STU-1006', className: 'Grade 11 - B', date: d4, status: 'Present', checkIn: '08:53', notes: '' },
      { studentName: 'Ava Thompson', studentId: 'STU-1007', className: 'Grade 12 - A', date: d4, status: 'Present', checkIn: '08:39', notes: '' },
      { studentName: 'Ethan Davis', studentId: 'STU-1010', className: 'Grade 12 - A', date: d4, status: 'Present', checkIn: '08:56', notes: '' },

      // -5 days
      { studentName: 'Noah Williams', studentId: 'STU-1004', className: 'Grade 11 - A', date: d5, status: 'Present', checkIn: '08:46', notes: '' },
      { studentName: 'Olivia Brown', studentId: 'STU-1005', className: 'Grade 11 - A', date: d5, status: 'Present', checkIn: '08:41', notes: '' },
      { studentName: 'Mason Lee', studentId: 'STU-1008', className: 'Grade 12 - B', date: d5, status: 'Present', checkIn: '08:45', notes: '' },
      { studentName: 'Isabella Garcia', studentId: 'STU-1009', className: 'Grade 10 - B', date: d5, status: 'Absent', checkIn: '', notes: 'Unwell' },
      { studentName: 'James Anderson', studentId: 'STU-1006', className: 'Grade 11 - B', date: d5, status: 'Present', checkIn: '08:52', notes: '' },

      // -6 days
      { studentName: 'Emma Johnson', studentId: 'STU-1001', className: 'Grade 10 - A', date: d6, status: 'Present', checkIn: '08:40', notes: '' },
      { studentName: 'Sophia Martinez', studentId: 'STU-1003', className: 'Grade 10 - B', date: d6, status: 'Present', checkIn: '08:48', notes: '' },
      { studentName: 'Liam Carter', studentId: 'STU-1002', className: 'Grade 10 - A', date: d6, status: 'Present', checkIn: '08:44', notes: '' },
      { studentName: 'Ava Thompson', studentId: 'STU-1007', className: 'Grade 12 - A', date: d6, status: 'Absent', checkIn: '', notes: 'No notice' },
      { studentName: 'Noah Williams', studentId: 'STU-1004', className: 'Grade 11 - A', date: d6, status: 'Present', checkIn: '08:49', notes: '' }
    ];

    return seed.map((r, i) => ({
      id: 'demo_' + (i + 1) + '_' + r.studentId.replace(/[^a-zA-Z0-9]/g, ''),
      ...r,
      createdAt: new Date(new Date(r.date + 'T' + (r.checkIn || '09:00') + ':00').getTime() - i * 60000).toISOString()
    }));
  }
  // --------------------------------------------------
  // STORAGE
  // --------------------------------------------------
  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        state.settings = { ...state.settings, ...parsed };
      }
    } catch (_) {
      // ignore corrupt settings
    }
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  }

  function loadLocalRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state.records = buildDemoData();
        persistLocalRecords();
        return;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.records = parsed;
      } else {
        state.records = buildDemoData();
        persistLocalRecords();
      }
    } catch (_) {
      state.records = buildDemoData();
      persistLocalRecords();
    }
  }

  function persistLocalRecords() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
  }

  // --------------------------------------------------
  // API (AWS API Gateway -> Lambda -> DynamoDB)
  // --------------------------------------------------
  async function apiRequest(path, options = {}) {
    const base = getApiBase();
    if (!base) throw new Error('API base URL is not configured.');
    const url = base + path;
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });

    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }

    if (!res.ok) {
      const message = (data && (data.message || data.error)) || `Request failed (${res.status})`;
      const err = new Error(message);
      err.status = res.status;
      err.data = data;
      throw err;
    }

    // Handle Lambda proxy integration responses {statusCode, body}
    if (data && typeof data === 'object' && 'body' in data && 'statusCode' in data) {
      try { return typeof data.body === 'string' ? JSON.parse(data.body) : data.body; }
      catch { return data.body; }
    }
    return data;
  }

  async function fetchRecordsFromApi() {
    const data = await apiRequest('/attendance', { method: 'GET' });
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.items)) return data.items;
    if (data && Array.isArray(data.records)) return data.records;
    return [];
  }

  async function createRecordApi(record) {
    return apiRequest('/attendance', { method: 'POST', body: JSON.stringify(record) });
  }

  async function updateRecordApi(record) {
    // Supports both PUT /attendance/{id} and PUT /attendance with body.id
    const id = encodeURIComponent(record.id);
    try {
      return await apiRequest(`/attendance/${id}`, { method: 'PUT', body: JSON.stringify(record) });
    } catch (err) {
      // fallback for APIs that expect PUT /attendance
      if (err.status === 404 || err.status === 403) {
        return apiRequest('/attendance', { method: 'PUT', body: JSON.stringify(record) });
      }
      throw err;
    }
  }

  async function deleteRecordApi(id) {
    const enc = encodeURIComponent(id);
    try {
      return await apiRequest(`/attendance/${enc}`, { method: 'DELETE' });
    } catch (err) {
      if (err.status === 404 || err.status === 403) {
        return apiRequest(`/attendance?id=${enc}`, { method: 'DELETE' });
      }
      throw err;
    }
  }

  async function loadRecords() {
    if (isApiMode()) {
      try {
        const records = await fetchRecordsFromApi();
        state.records = Array.isArray(records) ? records.map(normalizeRecord) : [];
        syncConnectionUI(true);
        return true;
      } catch (err) {
        console.error('API load failed:', err);
        state.records = [];
        syncConnectionUI(false, err.message);
        showToast('error', 'Could not load from AWS', 'Cloud records are unavailable. Check your API URL, Lambda, and CORS settings. Local records are not shown in Cloud Mode.');
        return false;
      }
    }
    syncConnectionUI(false);
    loadLocalRecords();
    return true;
  }
  // --------------------------------------------------
  // RECORDS (CRUD + helpers)
  // --------------------------------------------------
  function normalizeRecord(r) {
    return {
      id: r.id || uid(),
      studentName: (r.studentName || '').trim(),
      studentId: (r.studentId || '').trim(),
      className: r.className || r.class || '',
      date: r.date || todayISO(),
      status: r.status === 'Absent' ? 'Absent' : 'Present',
      checkIn: r.checkIn || r.time || '',
      notes: r.notes || '',
      createdAt: r.createdAt || new Date().toISOString(),
      updatedAt: r.updatedAt || r.createdAt || new Date().toISOString()
    };
  }

  function upsertLocalRecord(record) {
    const normalized = normalizeRecord(record);
    const idx = state.records.findIndex(r => r.id === normalized.id);
    if (idx >= 0) {
      state.records[idx] = { ...state.records[idx], ...normalized, updatedAt: new Date().toISOString() };
    } else {
      state.records.unshift(normalized);
    }
    persistLocalRecords();
    return normalized;
  }

  function deleteLocalRecord(id) {
    state.records = state.records.filter(r => r.id !== id);
    persistLocalRecords();
  }

  function getRecordById(id) {
    return state.records.find(r => r.id === id) || null;
  }

  function sortRecords(records) {
    return [...records].sort((a, b) => {
      const da = (a.date || '') + 'T' + (a.checkIn || '00:00');
      const db = (b.date || '') + 'T' + (b.checkIn || '00:00');
      if (da < db) return 1;
      if (da > db) return -1;
      const ca = a.createdAt || '';
      const cb = b.createdAt || '';
      return ca < cb ? 1 : ca > cb ? -1 : 0;
    });
  }

  function getUniqueClasses() {
    const set = new Set(CLASSES);
    state.records.forEach(r => { if (r.className) set.add(r.className); });
    return Array.from(set);
  }

  function getStudentKey(r) {
    return (r.studentId || r.studentName || '').toLowerCase().trim();
  }

  function getStudentDirectory() {
    const map = new Map();
    for (const r of state.records) {
      const key = getStudentKey(r);
      if (!key) continue;
      if (!map.has(key)) {
        map.set(key, {
          studentName: r.studentName,
          studentId: r.studentId,
          className: r.className,
          present: 0,
          absent: 0,
          total: 0,
          lastDate: r.date || ''
        });
      }
      const entry = map.get(key);
      entry.total += 1;
      if (r.status === 'Present') entry.present += 1;
      else entry.absent += 1;
      // prefer most recent non-empty details
      if (!entry.studentName && r.studentName) entry.studentName = r.studentName;
      if (!entry.studentId && r.studentId) entry.studentId = r.studentId;
      if (r.date && (!entry.lastDate || r.date > entry.lastDate)) {
        entry.lastDate = r.date;
        entry.className = r.className || entry.className;
      }
    }
    return Array.from(map.values()).map(s => ({
      ...s,
      rate: s.total ? Math.round((s.present / s.total) * 100) : 0
    })).sort((a, b) => a.studentName.localeCompare(b.studentName));
  }
  // --------------------------------------------------
  // METRICS
  // --------------------------------------------------
  function getMetrics() {
    const t = todayISO();
    const todays = state.records.filter(r => isSameISODate(r.date, t));
    const present = todays.filter(r => r.status === 'Present').length;
    const absent = todays.filter(r => r.status === 'Absent').length;
    const totalMarked = todays.length;
    const totalStudents = new Set(state.records.map(getStudentKey).filter(Boolean)).size;
    const rate = totalMarked ? Math.round((present / totalMarked) * 100) : 0;

    // yesterday comparison
    const y = dateOffsetISO(-1);
    const yRecs = state.records.filter(r => isSameISODate(r.date, y));
    const yPresent = yRecs.filter(r => r.status === 'Present').length;
    const yAbsent = yRecs.filter(r => r.status === 'Absent').length;
    const yRate = yRecs.length ? Math.round((yPresent / yRecs.length) * 100) : 0;

    return {
      totalStudents,
      present,
      absent,
      totalMarked,
      rate,
      yPresent,
      yAbsent,
      yRate,
      presentDelta: present - yPresent,
      absentDelta: absent - yAbsent,
      rateDelta: rate - yRate
    };
  }

  function computeWeeklySeries(range) {
    const days = range === 'month' ? 30 : 7;
    const labels = [];
    const present = [];
    const absent = [];
    for (let i = days - 1; i >= 0; i--) {
      const iso = dateOffsetISO(-i);
      const recs = state.records.filter(r => isSameISODate(r.date, iso));
      const p = recs.filter(r => r.status === 'Present').length;
      const a = recs.filter(r => r.status === 'Absent').length;
      labels.push(formatDateShort(iso));
      present.push(p);
      absent.push(a);
    }
    return { labels, present, absent };
  }

  // --------------------------------------------------
  // RENDERING
  // --------------------------------------------------
  function renderAll() {
    renderTopbar();
    renderWelcome();
    renderStats();
    renderChart();
    renderBreakdown();
    renderDashboardTable();
    renderAttendanceTable();
    renderClassFilterOptions();
    renderStudentsDirectory();
  }

  function renderTopbar() {
    const now = new Date();
    dom.topbarDate.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
    dom.welcomeDate.textContent = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    dom.greetingTime.textContent = getGreeting();
  }

  function renderWelcome() {
    const m = getMetrics();
    dom.welcomePending.textContent = String(getUniqueClasses().length);
    dom.welcomePercent.textContent = m.rate + '%';
    setRing(dom.welcomeRing, m.rate, 52);
  }

  function setRing(circle, percent, radius) {
    if (!circle) return;
    const c = 2 * Math.PI * radius;
    const offset = c - (clamp(percent, 0, 100) / 100) * c;
    circle.style.strokeDasharray = c.toFixed(2);
    circle.style.strokeDashoffset = c.toFixed(2);
    // force reflow for initial animation then set
    requestAnimationFrame(() => { circle.style.strokeDashoffset = offset.toFixed(2); });
  }

  function renderStats() {
    const m = getMetrics();
    dom.statTotalStudents.textContent = String(m.totalStudents);
    dom.statPresentToday.textContent = String(m.present);
    dom.statAbsentToday.textContent = String(m.absent);
    dom.statAttendanceRate.textContent = m.rate + '%';

    dom.statPresentBadge.textContent = 'Today';
    dom.statAbsentBadge.textContent = 'Today';
    dom.statRateBadge.textContent = m.totalMarked ? 'Live' : 'No data';

    dom.statPresentFoot.innerHTML = m.totalMarked
      ? `<span class="stat-foot-positive">${m.present} of ${m.totalMarked} marked present</span>`
      : `<span class="stat-foot-muted">No attendance marked today</span>`;

    dom.statAbsentFoot.innerHTML = m.totalMarked
      ? `<span class="stat-foot-negative">${m.absent} of ${m.totalMarked} marked absent</span>`
      : `<span class="stat-foot-muted">No attendance marked today</span>`;

    if (m.totalMarked === 0) {
      dom.statRateFoot.textContent = 'Add records to see your rate';
    } else {
      const delta = m.rateDelta;
      const sign = delta > 0 ? '+' : '';
      const cls = delta >= 0 ? 'stat-foot-positive' : 'stat-foot-negative';
      dom.statRateFoot.innerHTML = `<span class="${cls}">${sign}${delta}% vs yesterday</span>`;
    }
  }

  function renderBreakdown() {
    const m = getMetrics();
    const presentPct = m.totalMarked ? Math.round((m.present / m.totalMarked) * 100) : 0;
    const absentPct = m.totalMarked ? 100 - presentPct : 0;

    dom.donutPercent.textContent = m.rate + '%';
    dom.breakdownPresent.textContent = `${m.present} student${m.present === 1 ? '' : 's'}`;
    dom.breakdownAbsent.textContent = `${m.absent} student${m.absent === 1 ? '' : 's'}`;
    dom.breakdownTotal.textContent = `${m.totalMarked} student${m.totalMarked === 1 ? '' : 's'}`;
    dom.breakdownPresentPct.textContent = presentPct + '%';
    dom.breakdownAbsentPct.textContent = absentPct + '%';

    setDonut(m.present, m.absent);
  }

  function setDonut(present, absent) {
    const total = present + absent;
    const r = 82;
    const c = 2 * Math.PI * r;
    const pPct = total ? present / total : 0;
    const aPct = total ? absent / total : 0;
    const pLen = c * pPct;
    const aLen = c * aPct;

    dom.donutPresent.style.strokeDasharray = `${pLen} ${c}`;
    dom.donutPresent.style.strokeDashoffset = '0';

    // absent segment starts after present
    dom.donutAbsent.style.strokeDasharray = `${aLen} ${c}`;
    dom.donutAbsent.style.strokeDashoffset = (-pLen).toFixed(2);
  }
  // --------------------------------------------------
  // CHART (Canvas, no dependencies)
  // --------------------------------------------------
  function renderChart() {
    const canvas = dom.attendanceChart;
    if (!canvas) return;
    const parent = canvas.parentElement;
    const width = parent.clientWidth;
    const height = parent.clientHeight;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const { labels, present, absent } = computeWeeklySeries(state.filters.chartRange);
    const maxVal = Math.max(1, ...present, ...absent);
    // nice max
    const niceMax = Math.max(5, Math.ceil(maxVal / 5) * 5);

    const padding = { top: 20, right: 20, bottom: 34, left: 40 };
    const innerW = width - padding.left - padding.right;
    const innerH = height - padding.top - padding.bottom;

    // grid
    const gridLines = 5;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#9CA3AF';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= gridLines; i++) {
      const v = (niceMax / gridLines) * i;
      const y = padding.top + innerH - (v / niceMax) * innerH;
      ctx.beginPath();
      ctx.moveTo(padding.left, y + 0.5);
      ctx.lineTo(width - padding.right, y + 0.5);
      ctx.stroke();
      ctx.fillText(String(Math.round(v)), padding.left - 10, y);
    }

    // bars
    const n = labels.length;
    const groupW = innerW / n;
    const barW = Math.min(26, groupW * 0.22);
    const gap = Math.min(10, barW * 0.35);
    const totalBarsW = barW * 2 + gap;
    const radius = Math.min(7, barW / 2);

    const drawRoundedTopRect = (x, y, w, h, r) => {
      const rr = Math.min(r, w / 2, h);
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + rr);
      ctx.quadraticCurveTo(x, y, x + rr, y);
      ctx.lineTo(x + w - rr, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
    };

    for (let i = 0; i < n; i++) {
      const cx = padding.left + groupW * i + groupW / 2;
      const xStart = cx - totalBarsW / 2;

      const pVal = present[i];
      const aVal = absent[i];
      const pH = (pVal / niceMax) * innerH;
      const aH = (aVal / niceMax) * innerH;
      const pY = padding.top + innerH - pH;
      const aY = padding.top + innerH - aH;

      // Present bar
      ctx.fillStyle = '#8B5CF6';
      if (pH > 0) drawRoundedTopRect(xStart, pY, barW, pH, radius);
      else { ctx.fillStyle = '#3B2F63'; drawRoundedTopRect(xStart, padding.top + innerH - 2, barW, 2, 1); }

      // Absent bar
      ctx.fillStyle = '#F87171';
      const aX = xStart + barW + gap;
      if (aH > 0) drawRoundedTopRect(aX, aY, barW, aH, radius);
      else { ctx.fillStyle = '#4A2B35'; drawRoundedTopRect(aX, padding.top + innerH - 2, barW, 2, 1); }

      // label
      ctx.fillStyle = '#9CA3AF';
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const label = labels[i];
      ctx.fillText(label, cx, padding.top + innerH + 10);
    }

    ctx.restore();
  }

  // Redraw chart on resize
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (state.currentPage === 'dashboard') renderChart();
    }, 120);
  });
  // --------------------------------------------------
  // TABLE RENDERING
  // --------------------------------------------------
  function getFilteredDashboardRecords() {
    const q = normalize(state.filters.dashboardSearch);
    const status = state.filters.dashboardStatus;
    return sortRecords(state.records).filter(r => {
      const matchesQ = !q || [r.studentName, r.studentId, r.className, r.status, r.notes]
        .some(v => normalize(v).includes(q));
      const matchesStatus = status === 'all' || r.status === status;
      return matchesQ && matchesStatus;
    });
  }

  function getFilteredAttendanceRecords() {
    const q = normalize(state.filters.attendanceSearch);
    const status = state.filters.attendanceStatus;
    const cls = state.filters.attendanceClass;
    const date = state.filters.attendanceDate;
    return sortRecords(state.records).filter(r => {
      const matchesQ = !q || [r.studentName, r.studentId, r.className, r.status, r.notes, r.date]
        .some(v => normalize(v).includes(q));
      const matchesStatus = status === 'all' || r.status === status;
      const matchesClass = cls === 'all' || r.className === cls;
      const matchesDate = !date || r.date === date;
      return matchesQ && matchesStatus && matchesClass && matchesDate;
    });
  }

  function statusBadgeHTML(status) {
    const cls = status === 'Present' ? 'badge-present' : 'badge-absent';
    return `<span class="status-badge ${cls}">${escapeHTML(status)}</span>`;
  }

  function studentCellHTML(r) {
    const initials = getInitials(r.studentName);
    const av = avatarClass(r.studentName);
    const email = emailFromName(r.studentName);
    return `
      <div class="student-cell">
        <div class="student-avatar ${av}"><span>${escapeHTML(initials)}</span></div>
        <div>
          <span class="student-name">${escapeHTML(r.studentName)}</span>
          <span class="student-email">${escapeHTML(email)}</span>
        </div>
      </div>
    `;
  }

  function recordRowHTML(r, { showNotes = false } = {}) {
    const notesCell = showNotes ? `<td class="notes-cell" title="${escapeHTML(r.notes || '')}">${escapeHTML(r.notes || '-')}</td>` : '';
    return `
      <tr data-id="${escapeHTML(r.id)}">
        <td>${studentCellHTML(r)}</td>
        <td><span class="id-pill">${escapeHTML(r.studentId)}</span></td>
        <td><span class="class-pill">${escapeHTML(r.className || '-')}</span></td>
        <td class="date-cell">${escapeHTML(formatDateMedium(r.date))}</td>
        <td>${statusBadgeHTML(r.status)}</td>
        <td class="time-cell">${escapeHTML(formatTime(r.checkIn))}</td>
        ${notesCell}
        <td class="td-actions">
          <div class="table-actions">
            <button class="action-btn edit-btn" data-action="edit" data-id="${escapeHTML(r.id)}" aria-label="Edit record" title="Edit">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 113 3L7 19l-4 1 1-4 12.5-12.5z"/></svg>
            </button>
            <button class="action-btn delete delete-btn" data-action="delete" data-id="${escapeHTML(r.id)}" aria-label="Delete record" title="Delete">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2"/><path d="M10 11v6M14 11v6"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }

  function renderDashboardTable() {
    const filtered = getFilteredDashboardRecords();
    const rows = filtered.slice(0, 8);
    dom.dashboardTableBody.innerHTML = rows.map(r => recordRowHTML(r, { showNotes: false })).join('');
    dom.dashboardEmpty.classList.toggle('show', rows.length === 0);
    dom.dashboardTableCount.textContent = `Showing ${rows.length} of ${filtered.length} record${filtered.length === 1 ? '' : 's'}`;
  }

  function renderAttendanceTable() {
    const filtered = getFilteredAttendanceRecords();
    dom.attendanceTableBody.innerHTML = filtered.map(r => recordRowHTML(r, { showNotes: true })).join('');
    dom.attendanceEmpty.classList.toggle('show', filtered.length === 0);
    const total = state.records.length;
    dom.attendanceResultsCount.textContent = `${filtered.length} of ${total} result${total === 1 ? '' : 's'}`;
  }

  function renderClassFilterOptions() {
    const classes = getUniqueClasses();
    const current = state.filters.attendanceClass;
    const options = ['<option value="all">All Classes</option>']
      .concat(classes.map(c => `<option value="${escapeHTML(c)}"${c === current ? ' selected' : ''}>${escapeHTML(c)}</option>`));
    dom.attendanceClassFilter.innerHTML = options.join('');
  }

  function renderStudentsDirectory() {
    const q = normalize(state.filters.studentDirectorySearch);
    const students = getStudentDirectory().filter(s => {
      if (!q) return true;
      return [s.studentName, s.studentId, s.className].some(v => normalize(v).includes(q));
    });

    dom.studentsGrid.innerHTML = students.map(s => {
      const initials = getInitials(s.studentName);
      const av = avatarClass(s.studentName);
      const rateClass = s.rate >= 85 ? 'good' : s.rate >= 70 ? 'warn' : 'bad';
      return `
        <article class="student-card">
          <div class="student-card-top">
            <div class="student-card-avatar student-avatar ${av}"><span>${escapeHTML(initials)}</span></div>
            <span class="student-card-rate ${rateClass}">${s.rate}% rate</span>
          </div>
          <p class="student-card-name" title="${escapeHTML(s.studentName)}">${escapeHTML(s.studentName)}</p>
          <p class="student-card-id">${escapeHTML(s.studentId || 'No ID')}</p>
          <p class="student-card-class">${escapeHTML(s.className || 'Unassigned')}</p>
          <div class="student-card-stats">
            <div class="mini-stat">
              <span class="mini-stat-value">${s.present}</span>
              <span class="mini-stat-label">Present</span>
            </div>
            <div class="mini-stat">
              <span class="mini-stat-value">${s.absent}</span>
              <span class="mini-stat-label">Absent</span>
            </div>
            <div class="mini-stat">
              <span class="mini-stat-value">${s.total}</span>
              <span class="mini-stat-label">Total</span>
            </div>
          </div>
          <div class="attendance-bar" aria-label="Attendance rate ${s.rate}%">
            <div class="attendance-bar-fill" style="width:${s.rate}%"></div>
          </div>
          <div class="student-card-footer">
            <span>Last: ${escapeHTML(formatDateMedium(s.lastDate))}</span>
            <span>${s.rate >= 85 ? 'Excellent' : s.rate >= 70 ? 'Needs attention' : 'At risk'}</span>
          </div>
        </article>
      `;
    }).join('');

    dom.studentsEmpty.classList.toggle('show', students.length === 0);
  }
  // --------------------------------------------------
  // NAVIGATION
  // --------------------------------------------------
  const pageMeta = {
    dashboard: { title: 'Dashboard', breadcrumb: 'Dashboard' },
    attendance: { title: 'Attendance', breadcrumb: 'Attendance' },
    add: { title: 'Add Attendance', breadcrumb: 'Add Attendance' },
    students: { title: 'Students', breadcrumb: 'Students' }
  };

  function navigate(page, options = {}) {
    const target = pageMeta[page] ? page : 'dashboard';
    state.currentPage = target;

    dom.pages.forEach(p => p.classList.toggle('active', p.id === `page-${target}`));
    dom.navItems.forEach(btn => btn.classList.toggle('active', btn.dataset.page === target));

    dom.pageTitle.textContent = pageMeta[target].title;
    dom.breadcrumbCurrent.textContent = pageMeta[target].breadcrumb;

    closeSidebar();
    closeProfileMenu();

    if (target === 'dashboard') renderChart();

    if (options.scrollTop !== false) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function openSidebar() {
    dom.sidebar.classList.add('open');
    dom.sidebarOverlay.classList.add('show');
  }
  function closeSidebar() {
    dom.sidebar.classList.remove('open');
    dom.sidebarOverlay.classList.remove('show');
  }
  function toggleSidebar() {
    if (dom.sidebar.classList.contains('open')) closeSidebar(); else openSidebar();
  }

  // --------------------------------------------------
  // FORM
  // --------------------------------------------------
  function setFormMode(editing) {
    dom.formModePill.textContent = editing ? 'Editing record' : 'New record';
    dom.submitBtnText.textContent = editing ? 'Update Attendance' : 'Save Attendance';
  }

  function resetForm() {
    dom.attendanceForm.reset();
    dom.recordId.value = '';
    state.editingId = null;
    clearFormErrors();
    setFormMode(false);
    // default date to today
    dom.attendanceDate.value = todayISO();
    updatePreview();
  }

  function clearFormErrors() {
    $$('.field-error', dom.attendanceForm).forEach(el => { el.textContent = ''; });
    $$('.input', dom.attendanceForm).forEach(el => el.classList.remove('has-error'));
  }

  function showFieldError(fieldId, message) {
    const err = $('err-' + fieldId);
    const input = $(fieldId);
    if (err) err.textContent = message;
    if (input) input.classList.add('has-error');
  }

  function getFormStatus() {
    const checked = dom.attendanceForm.querySelector('input[name="status"]:checked');
    return checked ? checked.value : '';
  }

  function collectFormData() {
    return {
      id: dom.recordId.value.trim() || uid(),
      studentName: dom.studentName.value.trim(),
      studentId: dom.studentId.value.trim().toUpperCase(),
      className: dom.studentClass.value,
      date: dom.attendanceDate.value,
      status: getFormStatus(),
      checkIn: dom.checkInTime.value,
      notes: dom.notes.value.trim(),
      createdAt: state.editingId ? (getRecordById(state.editingId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  function validateForm(data) {
    clearFormErrors();
    let ok = true;
    if (!data.studentName) { showFieldError('studentName', 'Student name is required.'); ok = false; }
    else if (data.studentName.length < 2) { showFieldError('studentName', 'Please enter a full name.'); ok = false; }

    if (!data.studentId) { showFieldError('studentId', 'Student ID is required.'); ok = false; }
    else if (data.studentId.length < 3) { showFieldError('studentId', 'Student ID looks too short.'); ok = false; }

    if (!data.className) { showFieldError('studentClass', 'Please select a class.'); ok = false; }
    if (!data.date) { showFieldError('attendanceDate', 'Please select a date.'); ok = false; }
    if (!data.status) {
      const err = $('err-status');
      if (err) err.textContent = 'Please select Present or Absent.';
      ok = false;
    } else {
      const err = $('err-status');
      if (err) err.textContent = '';
    }
    return ok;
  }

  function populateForm(record) {
    dom.recordId.value = record.id;
    dom.studentName.value = record.studentName || '';
    dom.studentId.value = record.studentId || '';
    dom.studentClass.value = record.className || '';
    dom.attendanceDate.value = record.date || todayISO();
    dom.checkInTime.value = record.checkIn || '';
    dom.notes.value = record.notes || '';
    dom.statusPresent.checked = record.status === 'Present';
    dom.statusAbsent.checked = record.status === 'Absent';
    state.editingId = record.id;
    setFormMode(true);
    updatePreview();
  }

  function updatePreview() {
    const name = dom.studentName.value.trim() || 'Student Name';
    const sid = dom.studentId.value.trim() || 'STU-0000';
    const cls = dom.studentClass.value || '-';
    const date = dom.attendanceDate.value ? formatDateMedium(dom.attendanceDate.value) : '-';
    const time = dom.checkInTime.value ? formatTime(dom.checkInTime.value) : '-';
    const status = getFormStatus();

    dom.previewAvatar.innerHTML = `<span>${escapeHTML(getInitials(name))}</span>`;
    dom.previewName.textContent = name;
    dom.previewId.textContent = sid;
    dom.previewClass.textContent = cls;
    dom.previewDate.textContent = date;
    dom.previewTime.textContent = time;

    if (status === 'Present') {
      dom.previewStatus.innerHTML = '<span class="status-badge badge-present">Present</span>';
    } else if (status === 'Absent') {
      dom.previewStatus.innerHTML = '<span class="status-badge badge-absent">Absent</span>';
    } else {
      dom.previewStatus.innerHTML = '<span class="status-badge badge-pending">Not set</span>';
    }
  }
  async function handleFormSubmit(e) {
    e.preventDefault();
    const data = collectFormData();
    if (!validateForm(data)) {
      showToast('error', 'Please check the form', 'Some required fields are missing or invalid.');
      return;
    }

    const isEdit = Boolean(state.editingId);
    setSubmitLoading(true);

    try {
      if (isApiMode()) {
        if (isEdit) {
          await updateRecordApi(data);
        } else {
          await createRecordApi(data);
        }
        const refreshed = await loadRecords();
        if (!refreshed) {
          renderAll();
          showToast('error', 'Saved to AWS, but refresh failed', 'The record was saved in DynamoDB, but cloud records could not be refreshed. Local records are not shown in Cloud Mode.');
          return;
        }
        renderAll();
      } else {
        upsertLocalRecord(data);
        renderAll();
      }

      showToast('success', isEdit ? 'Attendance updated' : 'Attendance saved', `${data.studentName} was marked ${data.status.toLowerCase()} for ${formatDateMedium(data.date)}.`);

      resetForm();
      navigate('attendance');
    } catch (err) {
      console.error('Save failed:', err);
      if (isApiMode()) {
        showToast('error', 'Could not save to AWS', (err.message || 'The AWS API request failed.') + ' Local records were not changed.');
      } else {
        showToast('error', 'Could not save record', err.message || 'The record could not be saved locally.');
      }
    } finally {
      setSubmitLoading(false);
    }
  }

  function setSubmitLoading(loading) {
    dom.submitAttendanceBtn.disabled = loading;
    dom.submitBtnText.textContent = loading ? 'Saving...' : (state.editingId ? 'Update Attendance' : 'Save Attendance');
  }

  function startEditRecord(id) {
    const record = getRecordById(id);
    if (!record) {
      showToast('error', 'Record not found', 'This attendance record could not be found.');
      return;
    }
    populateForm(record);
    navigate('add');
  }

  // --------------------------------------------------
  // DELETE
  // --------------------------------------------------
  function requestDeleteRecord(id) {
    const record = getRecordById(id);
    if (!record) return;
    state.pendingDeleteId = id;
    dom.confirmTitle.textContent = 'Delete attendance record';
    dom.confirmMessage.textContent = `Delete the record for ${record.studentName} (${formatDateMedium(record.date)})? This action cannot be undone.`;
    openModal(dom.confirmModal);
  }

  async function confirmDelete() {
    const id = state.pendingDeleteId;
    if (!id) return closeModal(dom.confirmModal);
    const record = getRecordById(id);
    closeModal(dom.confirmModal);
    state.pendingDeleteId = null;

    try {
      if (isApiMode()) {
        await deleteRecordApi(id);
        const refreshed = await loadRecords();
        renderAll();
        if (!refreshed) {
          showToast('error', 'Deleted from AWS, but refresh failed', 'The record was deleted in DynamoDB, but cloud records could not be refreshed. Local records are not shown in Cloud Mode.');
          return;
        }
      } else {
        deleteLocalRecord(id);
        renderAll();
      }
      showToast('success', 'Record deleted', record ? `${record.studentName}'s record was removed.` : 'The record was removed.');
    } catch (err) {
      console.error('Delete failed:', err);
      if (isApiMode()) {
        showToast('error', 'Could not delete from AWS', (err.message || 'The AWS API request failed.') + ' Local records were not changed.');
      } else {
        showToast('error', 'Could not delete record', err.message || 'The record could not be deleted locally.');
      }
    }
  }
  // --------------------------------------------------
  // MODALS
  // --------------------------------------------------
  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
  }
  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove('show');
    // only unlock if no other modals open
    if (!$('.modal-overlay.show')) document.body.style.overflow = '';
  }

  function openSettings() {
    dom.apiBaseUrl.value = state.settings.apiBaseUrl || '';
    openModal(dom.settingsModal);
  }

  async function saveSettingsFromModal() {
    const url = dom.apiBaseUrl.value.trim().replace(/\/+$/, '');
    state.settings.apiBaseUrl = url;
    saveSettings();
    closeModal(dom.settingsModal);
    state.records = [];
    syncConnectionUI(false);
    renderAll();
    if (url) {
      showToast('info', 'Cloud Mode enabled', 'Loading attendance records from AWS...');
    } else {
      showToast('info', 'Local Mode enabled', 'Showing locally stored attendance records.');
    }
    await loadRecords();
    renderAll();
  }

  async function clearApiSettings() {
    state.settings.apiBaseUrl = '';
    saveSettings();
    dom.apiBaseUrl.value = '';
    closeModal(dom.settingsModal);
    state.records = [];
    syncConnectionUI(false);
    loadLocalRecords();
    renderAll();
    showToast('info', 'Local Mode enabled', 'Showing locally stored attendance records. Cloud records are hidden.');
  }

  function syncConnectionUI(connected) {
    if (connected) {
      dom.connectionLabel.textContent = 'Cloud Connected';
      dom.connectionDot.classList.add('online');
      dom.footerMode.textContent = 'Live AWS data';
      dom.footerMode.classList.add('live');
    } else {
      dom.connectionLabel.textContent = 'Cloud Disconnected';
      dom.connectionDot.classList.remove('online');
      dom.footerMode.textContent = isApiMode() ? 'Cloud unavailable' : 'Local data mode';
      dom.footerMode.classList.remove('live');
    }
  }

  // --------------------------------------------------
  // PROFILE MENU
  // --------------------------------------------------
  function toggleProfileMenu() {
    dom.profileMenu.classList.toggle('open');
  }
  function closeProfileMenu() {
    dom.profileMenu.classList.remove('open');
  }

  function handleProfileAction(action) {
    closeProfileMenu();
    switch (action) {
      case 'profile':
        openModal(dom.profileModal);
        break;
      case 'settings':
        openSettings();
        break;
      case 'signout':
        // Demo sign-out: just notify
        showToast('info', 'Signed out (demo)', 'Authentication is not configured in this demo. Connect your auth provider to enable sign-in.');
        break;
      default:
        break;
    }
  }

  // --------------------------------------------------
  // TOASTS
  // --------------------------------------------------
  function showToast(type, title, message) {
    const icons = {
      success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 11l2 2 4-5"/><circle cx="12" cy="12" r="9"/></svg>',
      error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/></svg>',
      info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>'
    };
    const el = document.createElement('div');
    el.className = `toast ${type || 'info'}`;
    el.innerHTML = `
      <div class="toast-icon">${icons[type] || icons.info}</div>
      <div class="toast-content">
        <p class="toast-title">${escapeHTML(title)}</p>
        <p class="toast-msg">${escapeHTML(message || '')}</p>
      </div>
      <button class="toast-close" aria-label="Dismiss notification">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 6L6 18M6 6l12 12"/></svg>
      </button>
      <div class="toast-bar"></div>
    `;
    const close = () => { if (el.parentNode) el.remove(); };
    el.querySelector('.toast-close').addEventListener('click', close);
    dom.toastContainer.appendChild(el);
    setTimeout(close, 3800);
  }
  // --------------------------------------------------
  // EVENT BINDINGS
  // --------------------------------------------------
  function bindEvents() {
    // Sidebar / nav
    dom.mobileMenuBtn.addEventListener('click', toggleSidebar);
    dom.sidebarOverlay.addEventListener('click', closeSidebar);
    dom.navItems.forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.dataset.page;
        if (page === 'add') {
          // fresh form when opening Add via nav (unless already editing)
          if (!state.editingId) resetForm();
        }
        navigate(page);
      });
    });

    // Topbar
    dom.notificationBtn.addEventListener('click', handleNotifications);
    dom.profileTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleProfileMenu();
    });
    document.addEventListener('click', (e) => {
      if (!dom.profileMenu.contains(e.target) && !dom.profileTrigger.contains(e.target)) {
        closeProfileMenu();
      }
    });
    dom.profileMenu.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-profile-action]');
      if (!btn) return;
      handleProfileAction(btn.dataset.profileAction);
    });

    // Global search
    dom.globalSearch.addEventListener('input', (e) => {
      const q = e.target.value;
      state.filters.globalSearch = q;
      // Apply to attendance page search and navigate there for convenience when typing
      state.filters.attendanceSearch = q;
      dom.attendanceSearch.value = q;
      if (state.currentPage !== 'attendance' && q.trim().length > 0) {
        navigate('attendance', { scrollTop: false });
      }
      renderAttendanceTable();
      renderDashboardTable();
    });

    // Keyboard shortcut "/"
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !isFormElement(document.activeElement)) {
        e.preventDefault();
        dom.globalSearch.focus();
      }
      if (e.key === 'Escape') {
        closeProfileMenu();
        closeSidebar();
        closeModal(dom.settingsModal);
        closeModal(dom.confirmModal);
        closeModal(dom.profileModal);
      }
    });

    // Welcome actions
    dom.welcomeAddBtn.addEventListener('click', () => { resetForm(); navigate('add'); });
    dom.welcomeViewBtn.addEventListener('click', () => navigate('attendance'));
    dom.breakdownViewAll.addEventListener('click', () => navigate('attendance'));

    // Dashboard table controls
    dom.dashboardTableSearch.addEventListener('input', debounce((e) => {
      state.filters.dashboardSearch = e.target.value;
      renderDashboardTable();
    }, 200));
    dom.dashboardStatusFilter.addEventListener('change', (e) => {
      state.filters.dashboardStatus = e.target.value;
      renderDashboardTable();
    });
    dom.dashboardViewAll.addEventListener('click', () => navigate('attendance'));
    dom.dashboardAddBtn.addEventListener('click', () => { resetForm(); navigate('add'); });

    // Attendance page controls
    dom.attendanceSearch.addEventListener('input', debounce((e) => {
      state.filters.attendanceSearch = e.target.value;
      dom.globalSearch.value = e.target.value;
      renderAttendanceTable();
    }, 200));
    dom.attendanceStatusFilter.addEventListener('change', (e) => {
      state.filters.attendanceStatus = e.target.value;
      renderAttendanceTable();
    });
    dom.attendanceClassFilter.addEventListener('change', (e) => {
      state.filters.attendanceClass = e.target.value;
      renderAttendanceTable();
    });
    dom.attendanceDateFilter.addEventListener('change', (e) => {
      state.filters.attendanceDate = e.target.value;
      renderAttendanceTable();
    });
    dom.clearFiltersBtn.addEventListener('click', clearAttendanceFilters);
    dom.attendanceAddBtn.addEventListener('click', () => { resetForm(); navigate('add'); });
    dom.attendanceEmptyAdd.addEventListener('click', () => { resetForm(); navigate('add'); });

    // Table action delegation
    dom.dashboardTableBody.addEventListener('click', handleTableAction);
    dom.attendanceTableBody.addEventListener('click', handleTableAction);

    // Add form
    dom.addBackBtn.addEventListener('click', () => navigate('attendance'));
    dom.attendanceForm.addEventListener('submit', handleFormSubmit);
    dom.resetFormBtn.addEventListener('click', () => {
      resetForm();
      showToast('info', 'Form reset', 'All fields have been cleared.');
    });

    // Live preview updates
    ['input', 'change'].forEach(evt => {
      dom.attendanceForm.addEventListener(evt, (e) => {
        if (e.target && (e.target.matches('input, select, textarea'))) {
          updatePreview();
          // clear field error on change
          const id = e.target.id;
          if (id) {
            const err = $('err-' + id);
            if (err) err.textContent = '';
            e.target.classList.remove('has-error');
          }
          if (e.target.name === 'status') {
            const err = $('err-status');
            if (err) err.textContent = '';
          }
        }
      });
    });

    // Students directory search
    dom.studentDirectorySearch.addEventListener('input', debounce((e) => {
      state.filters.studentDirectorySearch = e.target.value;
      renderStudentsDirectory();
    }, 200));

    // Chart range
    dom.chartRange.addEventListener('change', (e) => {
      state.filters.chartRange = e.target.value;
      renderChart();
    });

    // Settings
    dom.sidebarSettingsBtn.addEventListener('click', openSettings);
    dom.closeSettingsBtn.addEventListener('click', () => closeModal(dom.settingsModal));
    dom.saveSettingsBtn.addEventListener('click', saveSettingsFromModal);
    dom.clearApiBtn.addEventListener('click', clearApiSettings);
    dom.settingsModal.addEventListener('click', (e) => {
      if (e.target === dom.settingsModal) closeModal(dom.settingsModal);
    });

    // Confirm modal
    dom.confirmCancelBtn.addEventListener('click', () => { state.pendingDeleteId = null; closeModal(dom.confirmModal); });
    dom.confirmOkBtn.addEventListener('click', confirmDelete);
    dom.confirmModal.addEventListener('click', (e) => {
      if (e.target === dom.confirmModal) { state.pendingDeleteId = null; closeModal(dom.confirmModal); }
    });

    // Profile modal
    dom.closeProfileBtn.addEventListener('click', () => closeModal(dom.profileModal));
    dom.profileCloseAction.addEventListener('click', () => closeModal(dom.profileModal));
    dom.profileModal.addEventListener('click', (e) => {
      if (e.target === dom.profileModal) closeModal(dom.profileModal);
    });
  }

  function isFormElement(el) {
    if (!el) return false;
    const tag = el.tagName ? el.tagName.toLowerCase() : '';
    return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
  }

  function handleTableAction(e) {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const action = btn.dataset.action;
    if (action === 'edit') startEditRecord(id);
    if (action === 'delete') requestDeleteRecord(id);
  }

  function clearAttendanceFilters() {
    state.filters.attendanceSearch = '';
    state.filters.attendanceStatus = 'all';
    state.filters.attendanceClass = 'all';
    state.filters.attendanceDate = '';
    dom.attendanceSearch.value = '';
    dom.globalSearch.value = '';
    dom.attendanceStatusFilter.value = 'all';
    dom.attendanceClassFilter.value = 'all';
    dom.attendanceDateFilter.value = '';
    renderAttendanceTable();
    showToast('info', 'Filters cleared', 'Showing all attendance records.');
  }

  function handleNotifications() {
    dom.notifDot.classList.add('hidden');
    const m = getMetrics();
    if (m.totalMarked === 0) {
      showToast('info', 'No attendance yet', "You haven't marked any attendance for today. Add a record to get started.");
      return;
    }
    if (m.absent > 0) {
      showToast('info', "Today's summary", `${m.present} present and ${m.absent} absent out of ${m.totalMarked} students marked today.`);
    } else {
      showToast('success', 'All present today', `Great news! All ${m.present} students marked today are present.`);
    }
  }
  // --------------------------------------------------
  // INIT
  // --------------------------------------------------
  async function init() {
    loadSettings();
    bindEvents();
    resetForm();
    renderTopbar();

    if (isApiMode()) {
      state.records = [];
      syncConnectionUI(false);
      renderAll();
      try {
        const records = await fetchRecordsFromApi();
        state.records = Array.isArray(records) ? records.map(normalizeRecord) : [];
        syncConnectionUI(true);
        renderAll();
      } catch (err) {
        console.error('Initial API load failed:', err);
        state.records = [];
        syncConnectionUI(false, err.message);
        renderAll();
        showToast('error', 'AWS connection failed', 'Cloud records are unavailable. Check your API URL and CORS settings. Local records are not shown in Cloud Mode.');
      }
    } else {
      loadLocalRecords();
      syncConnectionUI(false);
      renderAll();
    }

    // Default to dashboard
    navigate('dashboard', { scrollTop: false });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();


