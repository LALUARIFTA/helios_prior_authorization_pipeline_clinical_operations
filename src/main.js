import '@fontsource-variable/inter';
import './styles/main.css';
import Chart from 'chart.js/auto';
import {
  createIcons, AlertCircle, AlertTriangle, ArrowUpDown, ArrowUpRight, BarChart3, Bell,
  BriefcaseMedical, Building2, Check, CheckCircle2, ChevronDown, ChevronUp,
  ChevronsUpDown, ClipboardCheck, Download, Eye, FileSearch, FileText, Hourglass,
  Info, Kanban, LayoutDashboard, Menu, Pencil, Plus, RotateCcw, Search, SearchX,
  Send, Settings, ShieldAlert, SlidersHorizontal, Trash2, X,
} from 'lucide';
import CLINICAL_IMG_SRC from './assets/clinical-workstation.webp';
import { getDefaultData } from './data/demo.js';
import { dueDateRange, formatDueDate, localDateKey } from './data/dates.js';

const icons = {
  AlertCircle, AlertTriangle, ArrowUpDown, ArrowUpRight, BarChart3, Bell,
  BriefcaseMedical, Building2, Check, CheckCircle2, ChevronDown, ChevronUp,
  ChevronsUpDown, ClipboardCheck, Download, Eye, FileSearch, FileText, Hourglass,
  Info, Kanban, LayoutDashboard, Menu, Pencil, Plus, RotateCcw, Search, SearchX,
  Send, Settings, ShieldAlert, SlidersHorizontal, Trash2, X,
};

const STORAGE_KEY = 'helios_auth_pipeline_v1';
const charts = {};

function destroyAllCharts() {
  for (const id of Object.keys(charts)) {
    charts[id].destroy();
    delete charts[id];
  }
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCurrency(val) {
  var n = Number(val) || 0;
  if (n >= 1000000) return '$' + (n / 1000000).toFixed(2) + 'M';
  if (n >= 1000) return '$' + n.toLocaleString('en-US');
  return '$' + n;
}

// Baseline offsets so KPIs start at the exact 128 active cases & $1.24M shown in screenshot and react live to CRUD
const BASELINE_EXTRA_CASES = 113; // 15 visible cards + 113 background queue = 128
const BASELINE_EXTRA_VALUE = 1138500; // visible sum ~101,500 + 1,138,500 = $1.24M

// Defensive localStorage loader
function loadState() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultData();
    var parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.cases) || !Array.isArray(parsed.payers) || !Array.isArray(parsed.documents) || !Array.isArray(parsed.denials)) {
      return getDefaultData();
    }
    return parsed;
  } catch (e) {
    return getDefaultData();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
  } catch (e) {}
}

const DEFAULT_FILTERS = {
  payer: 'All', procedure: 'All', provider: 'All', status: 'All',
  odds: 'Any', priority: 'Any', due: 'All dates', sort: 'dueDate',
};

const state = {
  data: loadState(),
  activeNav: 'pipeline', // dashboard | pipeline | cases | payers | documents | denials | analytics
  pipelineView: 'board', // board | list | calendar
  selectedCardId: 'AUTH-849201',
  globalSearch: '',
  compactMode: false,
  highlightUrgent: true,
  dashboardRange: '30d',
  analyticsRange: 'q3',
  crossFilterStage: 'all',
  filters: { ...DEFAULT_FILTERS },
  tableState: {
    search: '',
    filterA: 'All',
    sortKey: 'dueDate',
    sortDir: 'asc',
    page: 1,
    pageSize: 6,
    selectedIds: []
  }
};

const STAGES = [
  { key: 'needs_review', label: 'Needs review', bg: 'bg-indigo-100', text: 'text-indigo-600', icon: 'file-search' },
  { key: 'ready_to_submit', label: 'Ready to submit', bg: 'bg-lime-100', text: 'text-lime-700', icon: 'clipboard-check' },
  { key: 'submitted', label: 'Submitted', bg: 'bg-emerald-100', text: 'text-emerald-600', icon: 'send' },
  { key: 'pending', label: 'Pending', bg: 'bg-amber-100', text: 'text-amber-600', icon: 'hourglass' },
  { key: 'additional_info', label: 'Additional info', bg: 'bg-orange-100', text: 'text-orange-600', icon: 'alert-circle' }
];

// Custom crisp inline SVG Payer Marks (1:1 visual richness with screenshot)
function renderPayerBadge(payerName) {
  var name = String(payerName || '');
  if (name === 'UnitedHealthcare') {
    return '<div class="inline-flex items-center gap-1.5 text-[#1E3A8A]"><svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none"><path d="M4 5v8a8 8 0 0 0 16 0V5" stroke="#1D4ED8" stroke-width="2.5" stroke-linecap="round"/><path d="M8 5v7a4 4 0 0 0 8 0V5" stroke="#3B82F6" stroke-width="2" stroke-linecap="round"/></svg><span class="text-[11px] font-bold leading-none tracking-tight">United<span class="font-medium text-slate-600">Healthcare</span></span></div>';
  }
  if (name === 'Aetna') {
    return '<div class="inline-flex items-center gap-1 text-[#7E22CE]"><svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="#9333EA"><path d="M12 21s-7-4.35-9.33-8.28C.63 9.33 2.5 5 6.5 5c2.1 0 3.7 1.1 5.5 3 1.8-1.9 3.4-3 5.5-3 4 0 5.87 4.33 3.83 7.72C19 16.65 12 21 12 21z"/></svg><span class="text-[14px] font-bold tracking-tight lowercase leading-none">aetna</span></div>';
  }
  if (name === 'Humana') {
    return '<span class="text-[13px] font-extrabold tracking-tight text-[#4D7C0F] leading-none">Humana</span>';
  }
  if (name === 'BlueCross BlueShield') {
    return '<div class="inline-flex items-center gap-1 text-[#0284C7]"><svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="#0284C7"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z"/></svg><span class="text-[10.5px] font-bold leading-tight">BlueCross <span class="font-medium text-sky-700">BlueShield</span></span></div>';
  }
  if (name === 'Cigna') {
    return '<div class="inline-flex items-center gap-1 text-[#0369A1]"><svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="3" fill="#10B981"/><path d="M6 19c1.5-4 10.5-4 12 0" stroke="#0284C7" stroke-width="2.4" stroke-linecap="round"/></svg><span class="text-[13px] font-bold tracking-tight leading-none">Cigna</span></div>';
  }
  if (name === 'Anthem') {
    return '<div class="inline-flex items-center gap-1 text-[#1D4ED8]"><span class="text-[12px] font-bold tracking-tight leading-none">Anthem</span><svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="#2563EB"><path d="M12 2L4 5v6c0 5.25 3.4 10.15 8 11.5 4.6-1.35 8-6.25 8-11.5V5l-8-3z"/></svg></div>';
  }
  if (name === 'Kaiser Permanente') {
    return '<div class="inline-flex items-center gap-1 text-[#0369A1]"><svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="#0284C7"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6L12 2z"/></svg><span class="text-[10px] font-bold tracking-wider uppercase leading-none">KAISER PERMANENTE</span></div>';
  }
  return '<span class="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">' + escapeHtml(name) + '</span>';
}

function getOddsMeta(odds) {
  var n = Number(odds) || 0;
  if (n >= 75) return { label: 'High', barColor: '#22C55E', textClass: 'text-slate-600' };
  if (n >= 60) return { label: 'Medium', barColor: '#F59E0B', textClass: 'text-slate-600' };
  return { label: 'Low', barColor: '#F97316', textClass: 'text-slate-600' };
}

function renderOddsMeter(odds) {
  var meta = getOddsMeta(odds);
  var filled = Math.max(1, Math.min(10, Math.round((Number(odds) || 0) / 10)));
  var bars = '';
  for (var i = 0; i < 10; i++) {
    var color = i < filled ? meta.barColor : '#E2E8F0';
    bars += '<span class="odds-bar" style="background-color:' + color + '"></span>';
  }
  return '<div class="flex items-center justify-between gap-2 my-2.5">' +
    '<div class="flex items-center gap-2.5">' +
      '<span class="text-[22px] font-semibold tracking-tight text-slate-900 leading-none">' + escapeHtml(odds) + '%</span>' +
      '<div class="odds-meter" aria-label="Approval odds ' + escapeHtml(odds) + ' percent">' + bars + '</div>' +
    '</div>' +
    '<span class="text-[11px] font-medium ' + meta.textClass + '">' + meta.label + '</span>' +
  '</div>';
}

function renderNoteDot(color) {
  var map = {
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-400',
    rose: 'bg-rose-500',
    violet: 'bg-indigo-500'
  };
  return map[color] || 'bg-amber-400';
}

function showToast(message, type) {
  var container = document.getElementById('toast-container');
  if (!container) return;
  var colors = type === 'error'
    ? 'bg-rose-600 text-white'
    : type === 'warning'
      ? 'bg-amber-500 text-white'
      : 'bg-slate-900 text-white';
  var icon = type === 'error' ? 'alert-circle' : type === 'warning' ? 'info' : 'check-circle-2';
  var el = document.createElement('div');
  el.className = 'pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-xl text-xs font-medium ' + colors + ' animate-enter';
  el.innerHTML = '<i data-lucide="' + icon + '" class="w-4 h-4 shrink-0"></i><span>' + escapeHtml(message) + '</span>';
  container.appendChild(el);
  createIcons({ icons });
  setTimeout(function () {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = 'all 0.2s ease';
    setTimeout(function () { el.remove(); }, 220);
  }, 2800);
}

function animateCountUp(el, targetValue, formatter) {
  if (!el) return;
  var start = 0;
  var duration = 420;
  var startTime = performance.now();
  function step(now) {
    var progress = Math.min(1, (now - startTime) / duration);
    var eased = 1 - Math.pow(1 - progress, 3);
    var current = start + (targetValue - start) * eased;
    el.textContent = formatter ? formatter(current) : Math.round(current).toLocaleString('en-US');
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function updateHeaderSummary() {
  var activeCases = state.data.cases.filter(function (c) { return c.stage !== 'approved' && c.stage !== 'denied'; });
  var totalActive = BASELINE_EXTRA_CASES + activeCases.length;
  var totalVal = BASELINE_EXTRA_VALUE + activeCases.reduce(function (acc, c) { return acc + (Number(c.value) || 0); }, 0);

  var titleMap = {
    dashboard: { title: 'Executive Dashboard', sub: 'Real-time prior authorization telemetry across all payers', cta: 'New Authorization' },
    pipeline: { title: 'Authorization Pipeline', sub: null, cta: 'New Authorization' },
    cases: { title: 'All Authorization Cases', sub: state.data.cases.length + ' total tracked authorizations • Click any row for clinical packet', cta: 'New Authorization' },
    payers: { title: 'Payer Directory & SLA', sub: state.data.payers.length + ' connected health plans • Live portal turnaround tracking', cta: 'Add Payer' },
    documents: { title: 'Clinical Documents', sub: state.data.documents.length + ' clinical packets & supporting attachments', cta: 'Add Document' },
    denials: { title: 'Denials & Appeals', sub: state.data.denials.length + ' denial cases under review & peer-to-peer tracking', cta: 'Log Appeal' },
    analytics: { title: 'Performance Analytics', sub: 'Approval odds calibration, turnaround velocity & service value', cta: 'New Authorization' }
  };

  var cfg = titleMap[state.activeNav] || titleMap.pipeline;
  var titleEl = document.getElementById('page-title');
  var subEl = document.getElementById('page-subtitle');
  var ctaLabel = document.getElementById('primary-cta-label');
  var switcher = document.getElementById('pipeline-view-switcher');
  var crumb = document.getElementById('page-breadcrumb');
  var crumbCurr = document.getElementById('breadcrumb-current');

  if (titleEl) titleEl.textContent = cfg.title;
  if (ctaLabel) ctaLabel.textContent = cfg.cta;
  if (switcher) switcher.classList.toggle('hidden', state.activeNav !== 'pipeline');
  if (crumb && crumbCurr) {
    crumb.classList.toggle('hidden', state.activeNav === 'pipeline');
    crumbCurr.textContent = cfg.title;
  }

  if (subEl) {
    if (state.activeNav === 'pipeline') {
      subEl.innerHTML = '<span id="header-active-count" class="font-medium text-slate-700">' + totalActive + '</span> active cases <span class="text-slate-300">•</span> <span id="header-total-value" class="font-medium text-slate-700">' + formatCurrency(totalVal) + '</span> in requested services';
    } else {
      subEl.textContent = cfg.sub;
    }
  }
}

function getFilteredPipelineCases() {
  var f = state.filters;
  var q = state.globalSearch.trim().toLowerCase();
  const range = dueDateRange(f.due);
  return state.data.cases.filter(function (c) {
    if (range && (c.dueDate < range[0] || c.dueDate > range[1])) return false;
    if (q) {
      var hay = (c.procedure + ' ' + c.patient + ' ' + c.provider + ' ' + c.payer + ' ' + c.id + ' ' + c.note).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    if (f.payer !== 'All' && c.payer !== f.payer) return false;
    if (f.procedure !== 'All' && c.category !== f.procedure) return false;
    if (f.provider !== 'All' && c.provider !== f.provider) return false;
    if (f.status === 'Active' && (c.stage === 'approved' || c.stage === 'denied')) return false;
    if (f.status === 'Approved' && c.stage !== 'approved') return false;
    if (f.status === 'Denied' && c.stage !== 'denied') return false;
    if (f.odds === 'High' && c.odds < 75) return false;
    if (f.odds === 'Medium' && (c.odds < 60 || c.odds >= 75)) return false;
    if (f.odds === 'Low' && c.odds >= 60) return false;
    if (f.priority !== 'Any' && c.priority !== f.priority) return false;
    return true;
  }).sort(function (a, b) {
    if (f.sort === 'odds') return b.odds - a.odds;
    if (f.sort === 'value') return (b.value || 0) - (a.value || 0);
    if (f.sort === 'patient') return a.patient.localeCompare(b.patient);
    return String(a.dueDate).localeCompare(String(b.dueDate));
  });
}

// ==========================================
// 1. PIPELINE VIEW (BOARD / LIST / CALENDAR)
// ==========================================
function renderPipelineView(root) {
  var f = state.filters;
  var payersList = ['All'].concat(Array.from(new Set(state.data.cases.map(function (c) { return c.payer; }))));
  var providersList = ['All'].concat(Array.from(new Set(state.data.cases.map(function (c) { return c.provider; }))));

  function makeSelectPill(id, label, value, options) {
    var optsHtml = options.map(function (o) {
      var val = typeof o === 'string' ? o : o.value;
      var txt = typeof o === 'string' ? o : o.label;
      return '<option value="' + escapeHtml(val) + '"' + (value === val ? ' selected' : '') + '>' + escapeHtml(txt) + '</option>';
    }).join('');
    return '<div class="relative inline-flex items-center bg-[#F4F6FA] hover:bg-indigo-50/70 border border-slate-200/80 rounded-full px-2.5 py-1 transition">' +
      '<span class="text-[12px] text-slate-400 mr-1 pointer-events-none">' + label + '</span>' +
      '<select id="' + id + '" class="filter-select bg-transparent text-[12px] font-semibold text-slate-800 pr-4 focus:outline-none">' + optsHtml + '</select>' +
      '<i data-lucide="chevron-down" class="w-3.5 h-3.5 text-slate-400 absolute right-2.5 pointer-events-none"></i>' +
    '</div>';
  }

  var filterBarHtml = '<div class="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">' +
    '<div class="flex flex-wrap items-center gap-1.5">' +
      makeSelectPill('flt-payer', 'Payer', f.payer, payersList) +
      makeSelectPill('flt-procedure', 'Procedure', f.procedure, ['All', 'Imaging', 'Surgery', 'Therapy', 'Infusion']) +
      makeSelectPill('flt-provider', 'Provider', f.provider, providersList) +
      makeSelectPill('flt-status', 'Status', f.status, ['All', 'Active', 'Approved', 'Denied']) +
      makeSelectPill('flt-odds', 'Approval odds', f.odds, ['Any', 'High', 'Medium', 'Low']) +
      makeSelectPill('flt-priority', 'Priority', f.priority, ['Any', 'Urgent', 'High', 'Normal']) +
      makeSelectPill('flt-due', 'Due date', f.due, ['All dates', 'This week', 'Next 14 days']) +
    '</div>' +
    '<div class="flex items-center gap-2">' +
      '<div class="relative inline-flex items-center bg-[#F4F6FA] hover:bg-indigo-50/70 border border-slate-200/80 rounded-full px-2.5 py-1 transition">' +
        '<i data-lucide="arrow-up-down" class="w-3.5 h-3.5 text-slate-500 mr-1.5 pointer-events-none"></i>' +
        '<span class="text-[12px] text-slate-500 mr-1 pointer-events-none">Sort:</span>' +
        '<select id="flt-sort" class="filter-select bg-transparent text-[12px] font-semibold text-slate-800 pr-3 focus:outline-none">' +
          '<option value="dueDate"' + (f.sort === 'dueDate' ? ' selected' : '') + '>Due date</option>' +
          '<option value="odds"' + (f.sort === 'odds' ? ' selected' : '') + '>Approval odds</option>' +
          '<option value="value"' + (f.sort === 'value' ? ' selected' : '') + '>Service value</option>' +
          '<option value="patient"' + (f.sort === 'patient' ? ' selected' : '') + '>Patient name</option>' +
        '</select>' +
      '</div>' +
      '<button id="flt-reset-btn" type="button" data-tooltip="Reset filters" aria-label="Reset filters" class="w-8 h-8 rounded-full bg-[#F4F6FA] hover:bg-indigo-50 border border-slate-200/80 flex items-center justify-center text-slate-600 hover:text-indigo-600 transition">' +
        '<i data-lucide="sliders-horizontal" class="w-3.5 h-3.5"></i>' +
      '</button>' +
    '</div>' +
  '</div>';

  var filtered = getFilteredPipelineCases();
  var bodyHtml = '';

  if (state.pipelineView === 'board') {
    bodyHtml = renderKanbanBoardHtml(filtered);
  } else if (state.pipelineView === 'list') {
    bodyHtml = '<div class="mt-4">' + renderCasesTableHtml(filtered, 'pipeline_list') + '</div>';
  } else {
    bodyHtml = renderPipelineCalendarHtml(filtered);
  }

  root.innerHTML = filterBarHtml + bodyHtml;
  bindPipelineFilterEvents();
  if (state.pipelineView === 'list') {
    bindTableEvents('cases', filtered);
  }
}

function renderKanbanBoardHtml(filtered) {
  var padCls = state.compactMode ? 'p-2.5' : 'p-3.5';
  var stageCounts = { needs_review: 11, ready_to_submit: 6, submitted: 19, pending: 45, additional_info: 15 };
  var colsHtml = '';

  STAGES.forEach(function (st, idx) {
    var stageCards = filtered.filter(function (c) { return c.stage === st.key; });
    var displayCount = (state.globalSearch || state.filters.payer !== 'All' || state.filters.procedure !== 'All' || state.filters.provider !== 'All' || state.filters.odds !== 'Any' || state.filters.priority !== 'Any')
      ? stageCards.length
      : (stageCounts[st.key] + stageCards.length);

    var cardsHtml = stageCards.length === 0
      ? '<div class="rounded-2xl border border-dashed border-slate-300/80 bg-white/60 p-5 text-center"><p class="text-xs font-medium text-slate-400">No matching cases</p></div>'
      : stageCards.map(function (c) {
          var isSelected = c.id === state.selectedCardId;
          var urgentRing = (state.highlightUrgent && c.priority === 'Urgent' && !isSelected) ? ' border-amber-300/90' : ' border-slate-200/80';
          return '<article data-card-id="' + escapeHtml(c.id) + '" class="kanban-card bg-white rounded-2xl ' + padCls + ' border' + urgentRing + (isSelected ? ' is-selected' : '') + ' shadow-card cursor-pointer">' +
            '<div class="flex items-start justify-between gap-2 mb-2.5">' +
              '<div class="min-w-0">' +
                '<h3 class="text-[13px] font-semibold text-slate-900 leading-snug truncate">' + escapeHtml(c.procedure) + '</h3>' +
                '<p class="text-[11px] text-slate-500 truncate mt-0.5">' + escapeHtml(c.patient) + ' · ' + escapeHtml(c.provider) + '</p>' +
              '</div>' +
              '<button type="button" data-open-case="' + escapeHtml(c.id) + '" data-tooltip="Open detail" aria-label="Open case detail" class="w-6 h-6 rounded-full bg-slate-100 hover:bg-indigo-100 text-slate-500 hover:text-indigo-700 flex items-center justify-center shrink-0 transition">' +
                '<i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i>' +
              '</button>' +
            '</div>' +
            '<div class="mb-1">' + renderPayerBadge(c.payer) + '</div>' +
            renderOddsMeter(c.odds) +
            '<div class="flex items-center gap-1.5 text-[11px] text-slate-500 mb-3">' +
              '<span class="w-1.5 h-1.5 rounded-full shrink-0 ' + renderNoteDot(c.noteColor) + '"></span>' +
              '<span class="truncate">' + escapeHtml(c.note) + '</span>' +
            '</div>' +
            '<div class="grid grid-cols-2 divide-x divide-slate-200/70 rounded-xl bg-[#F8FAFC] border border-slate-100 py-1.5 px-2.5">' +
              '<div class="pr-2">' +
                '<p class="text-[10px] text-slate-400 leading-tight">Missing</p>' +
                '<p class="text-[11.5px] font-semibold text-slate-800 mt-0.5">' + escapeHtml(c.missing) + '</p>' +
              '</div>' +
              '<div class="pl-2.5">' +
                '<p class="text-[10px] text-slate-400 leading-tight">Due</p>' +
                '<p class="text-[11.5px] font-semibold text-slate-800 mt-0.5">' + escapeHtml(c.dueLabel) + '</p>' +
              '</div>' +
            '</div>' +
          '</article>';
        }).join('');

    colsHtml += '<div class="flex flex-col min-w-0 animate-enter stagger-' + (idx + 1) + '">' +
      '<div class="flex items-center mb-3 px-0.5">' +
        '<div class="w-7 h-7 rounded-full ' + st.bg + ' ' + st.text + ' flex items-center justify-center shrink-0">' +
          '<i data-lucide="' + st.icon + '" class="w-3.5 h-3.5"></i>' +
        '</div>' +
        '<div class="ml-2 min-w-0">' +
          '<p class="text-[12.5px] font-semibold text-slate-900 leading-tight truncate">' + st.label + '</p>' +
          '<p class="text-[11px] text-slate-400 leading-tight">' + displayCount + ' cases</p>' +
        '</div>' +
        '<div class="stage-connector"></div>' +
      '</div>' +
      '<div class="bg-[#F4F6FA] rounded-2xl p-2 flex flex-col gap-2.5 flex-1 max-h-[640px] overflow-y-auto custom-scroll">' +
        cardsHtml +
      '</div>' +
    '</div>';
  });

  // 6th Column: Decided (Approved + Denied)
  var approvedCards = filtered.filter(function (c) { return c.stage === 'approved'; });
  var deniedCards = filtered.filter(function (c) { return c.stage === 'denied'; });
  var isUnfiltered = !(state.globalSearch || state.filters.payer !== 'All' || state.filters.procedure !== 'All' || state.filters.provider !== 'All' || state.filters.odds !== 'Any' || state.filters.priority !== 'Any');
  var approvedCount = isUnfiltered ? (8 + approvedCards.length) : approvedCards.length;
  var deniedCount = deniedCards.length;
  var decidedTotal = approvedCount + deniedCount;

  var approvedHtml = approvedCards.map(function (c) {
    return '<div data-open-case="' + escapeHtml(c.id) + '" class="kanban-card bg-white rounded-xl p-3 border border-slate-200/80 shadow-card cursor-pointer">' +
      '<p class="text-[12.5px] font-semibold text-slate-900 leading-snug">' + escapeHtml(c.procedure) + '</p>' +
      '<p class="text-[11px] text-slate-500 mt-0.5">' + escapeHtml(c.patient) + ' · ' + escapeHtml(c.payer) + '</p>' +
      '<p class="text-[10.5px] font-mono text-slate-400 mt-1">' + escapeHtml(c.id) + '</p>' +
    '</div>';
  }).join('') || '<p class="text-[11px] text-slate-400 px-1 py-2">No approved matches</p>';

  var deniedHtml = deniedCards.map(function (c) {
    return '<div data-open-case="' + escapeHtml(c.id) + '" class="kanban-card bg-white rounded-xl p-3 border border-slate-200/80 shadow-card cursor-pointer">' +
      '<p class="text-[12.5px] font-semibold text-slate-900 leading-snug">' + escapeHtml(c.procedure) + '</p>' +
      '<p class="text-[11px] text-slate-500 mt-0.5">' + escapeHtml(c.patient) + ' · ' + escapeHtml(c.payer) + '</p>' +
      '<p class="text-[11px] text-rose-600/90 mt-1 font-medium">' + escapeHtml(c.denialReason || c.note) + '</p>' +
    '</div>';
  }).join('') || '<p class="text-[11px] text-slate-400 px-1 py-2">No denied matches</p>';

  colsHtml += '<div class="flex flex-col min-w-0 animate-enter stagger-6">' +
    '<div class="flex items-center mb-3 px-0.5">' +
      '<div class="flex items-center -space-x-1.5 shrink-0">' +
        '<span class="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center ring-2 ring-white"><i data-lucide="check" class="w-3.5 h-3.5"></i></span>' +
        '<span class="w-7 h-7 rounded-full bg-rose-500 text-white flex items-center justify-center ring-2 ring-white"><i data-lucide="x" class="w-3.5 h-3.5"></i></span>' +
      '</div>' +
      '<div class="ml-2 min-w-0">' +
        '<p class="text-[12.5px] font-semibold text-slate-900 leading-tight">Decided</p>' +
        '<p class="text-[11px] text-slate-400 leading-tight">' + decidedTotal + ' today</p>' +
      '</div>' +
    '</div>' +
    '<div class="bg-[#F4F6FA] rounded-2xl p-2.5 flex flex-col gap-2 flex-1 max-h-[640px] overflow-y-auto custom-scroll">' +
      '<div class="flex items-center justify-between px-0.5 mb-0.5">' +
        '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[11px] font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-white"></span> Approved</span>' +
        '<span class="text-xs font-semibold text-slate-700">' + approvedCount + '</span>' +
      '</div>' +
      '<div class="flex flex-col gap-2">' + approvedHtml + '</div>' +
      '<div class="flex items-center justify-between px-0.5 mt-2.5 mb-0.5">' +
        '<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-white"></span> Denied</span>' +
        '<span class="text-xs font-semibold text-slate-700">' + deniedCount + '</span>' +
      '</div>' +
      '<div class="flex flex-col gap-2">' + deniedHtml + '</div>' +
    '</div>' +
  '</div>';

  return '<div class="mt-4 overflow-x-auto custom-scroll pb-2">' +
    '<div class="min-w-[1140px] grid grid-cols-6 gap-2.5">' + colsHtml + '</div>' +
  '</div>';
}

function renderPipelineCalendarHtml(filtered) {
  const byDate = new Map();
  for (const record of filtered) {
    if (!byDate.has(record.dueDate)) byDate.set(record.dueDate, []);
    byDate.get(record.dueDate).push(record);
  }
  var cells = [...byDate.keys()].sort().map(function (date) {
    const dayCases = byDate.get(date);
    var items = dayCases.map(function (c) {
      var badgeCls = c.stage === 'approved' ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
        : c.stage === 'denied' ? 'bg-rose-50 border-rose-200 text-rose-800'
        : 'bg-indigo-50/70 border-indigo-200/80 text-indigo-900';
      return '<button type="button" data-open-case="' + escapeHtml(c.id) + '" class="w-full text-left p-2 rounded-xl border ' + badgeCls + ' hover:shadow-sm transition mb-1.5">' +
        '<p class="text-[11.5px] font-semibold truncate">' + escapeHtml(c.procedure) + '</p>' +
        '<p class="text-[10.5px] opacity-80 truncate">' + escapeHtml(c.patient) + ' · ' + escapeHtml(c.odds) + '%</p>' +
      '</button>';
    }).join('');
    return '<div class="bg-[#F8FAFC] rounded-2xl border border-slate-200/75 p-3 min-h-[168px] flex flex-col">' +
      '<div class="flex items-center justify-between mb-2">' +
        '<span class="text-xs font-semibold text-slate-700">' + formatDueDate(date, 'calendar') + '</span>' +
        '<span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white text-slate-500 border border-slate-200">' + dayCases.length + '</span>' +
      '</div>' +
      '<div class="flex-1">' + items + '</div>' +
    '</div>';
  }).join('');

  return '<div class="mt-4">' +
    '<div class="flex items-center justify-between mb-3">' +
      '<h3 class="text-sm font-semibold text-slate-800">Authorization Due Schedule</h3>' +
      '<span class="text-xs text-slate-500">Click any scheduled card to view or edit</span>' +
    '</div>' +
    (cells ? '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">' + cells + '</div>'
      : '<p class="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">No cases match these filters.</p>') +
  '</div>';
}

function bindPipelineFilterEvents() {
  var map = [
    ['flt-payer', 'payer'],
    ['flt-procedure', 'procedure'],
    ['flt-provider', 'provider'],
    ['flt-status', 'status'],
    ['flt-odds', 'odds'],
    ['flt-priority', 'priority'],
    ['flt-due', 'due'],
    ['flt-sort', 'sort']
  ];
  map.forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (el) {
      el.addEventListener('change', function () {
        state.filters[pair[1]] = el.value;
        renderApp();
      });
    }
  });
  var resetBtn = document.getElementById('flt-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      state.filters = { ...DEFAULT_FILTERS };
      state.globalSearch = '';
      var gs = document.getElementById('global-search-input');
      if (gs) gs.value = '';
      showToast('All pipeline filters reset');
      renderApp();
    });
  }

  // Card click selection & detail drawer
  document.querySelectorAll('[data-card-id]').forEach(function (card) {
    card.addEventListener('click', function (e) {
      if (e.target.closest('[data-open-case]')) return;
      state.selectedCardId = card.getAttribute('data-card-id');
      document.querySelectorAll('[data-card-id]').forEach(function (c) { c.classList.remove('is-selected'); });
      card.classList.add('is-selected');
    });
  });

  document.querySelectorAll('[data-open-case]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      openCaseDetailDrawer(btn.getAttribute('data-open-case'));
    });
  });
}

// ==========================================
// 2. EXECUTIVE DASHBOARD VIEW (KPIs + CHARTS + TABLE)
// ==========================================
function renderDashboardView(root) {
  var active = state.data.cases.filter(function (c) { return c.stage !== 'approved' && c.stage !== 'denied'; });
  var approved = state.data.cases.filter(function (c) { return c.stage === 'approved'; });
  var avgOdds = active.length ? Math.round(active.reduce(function (s, c) { return s + Number(c.odds || 0); }, 0) / active.length) : 0;
  var totalVal = BASELINE_EXTRA_VALUE + active.reduce(function (s, c) { return s + Number(c.value || 0); }, 0);
  var approvalRate = state.data.cases.length ? Math.round(((approved.length + 8) / (approved.length + 8 + state.data.cases.filter(function (c) { return c.stage === 'denied'; }).length)) * 100) : 86;

  var tableData = state.data.cases.filter(function (c) {
    if (state.crossFilterStage !== 'all' && c.stage !== state.crossFilterStage) return false;
    return true;
  });

  root.innerHTML = '' +
    '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">' +
      '<div class="bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200/75">' +
        '<div class="flex items-center justify-between"><span class="text-xs font-medium text-slate-500">Active Authorizations</span><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700">+12%</span></div>' +
        '<p id="kpi-active" class="text-2xl font-bold text-slate-900 mt-1.5">' + (BASELINE_EXTRA_CASES + active.length) + '</p>' +
        '<div class="relative h-12 mt-2"><canvas id="spark-active"></canvas></div>' +
      '</div>' +
      '<div class="bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200/75">' +
        '<div class="flex items-center justify-between"><span class="text-xs font-medium text-slate-500">Requested Services</span><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">+8.4%</span></div>' +
        '<p id="kpi-value" class="text-2xl font-bold text-slate-900 mt-1.5">' + formatCurrency(totalVal) + '</p>' +
        '<div class="relative h-12 mt-2"><canvas id="spark-value"></canvas></div>' +
      '</div>' +
      '<div class="bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200/75">' +
        '<div class="flex items-center justify-between"><span class="text-xs font-medium text-slate-500">Mean Approval Odds</span><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">Live ML</span></div>' +
        '<p id="kpi-odds" class="text-2xl font-bold text-slate-900 mt-1.5">' + avgOdds + '%</p>' +
        '<div class="relative h-12 mt-2"><canvas id="spark-odds"></canvas></div>' +
      '</div>' +
      '<div class="bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200/75">' +
        '<div class="flex items-center justify-between"><span class="text-xs font-medium text-slate-500">Decision Approval Rate</span><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">SLA Met</span></div>' +
        '<p id="kpi-rate" class="text-2xl font-bold text-slate-900 mt-1.5">' + approvalRate + '%</p>' +
        '<div class="relative h-12 mt-2"><canvas id="spark-rate"></canvas></div>' +
      '</div>' +
    '</div>' +

    '<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-6">' +
      '<div class="lg:col-span-7 bg-white rounded-2xl p-4 border border-slate-200/80 shadow-card">' +
        '<div class="flex flex-wrap items-center justify-between gap-2 mb-3">' +
          '<div><h3 class="text-sm font-semibold text-slate-900">Authorization Throughput & Approvals</h3><p class="text-xs text-slate-500">Click legend items to toggle series</p></div>' +
          '<div class="inline-flex bg-slate-100 rounded-full p-0.5">' +
            '<button type="button" data-drange="7d" class="drange-btn px-3 py-1 rounded-full text-xs font-medium ' + (state.dashboardRange === '7d' ? 'bg-indigo-600 text-white' : 'text-slate-600') + '">7D</button>' +
            '<button type="button" data-drange="30d" class="drange-btn px-3 py-1 rounded-full text-xs font-medium ' + (state.dashboardRange === '30d' ? 'bg-indigo-600 text-white' : 'text-slate-600') + '">30D</button>' +
            '<button type="button" data-drange="1y" class="drange-btn px-3 py-1 rounded-full text-xs font-medium ' + (state.dashboardRange === '1y' ? 'bg-indigo-600 text-white' : 'text-slate-600') + '">1Y</button>' +
          '</div>' +
        '</div>' +
        '<div class="relative h-64"><canvas id="chart-dash-trend"></canvas></div>' +
      '</div>' +
      '<div class="lg:col-span-5 bg-white rounded-2xl p-4 border border-slate-200/80 shadow-card">' +
        '<div class="flex items-center justify-between mb-3">' +
          '<div><h3 class="text-sm font-semibold text-slate-900">Cases by Pipeline Stage</h3><p class="text-xs text-slate-500">Click any bar to cross-filter table below</p></div>' +
          (state.crossFilterStage !== 'all' ? '<button id="clear-cross-filter" type="button" class="text-xs font-medium text-indigo-600 hover:underline">Clear filter</button>' : '') +
        '</div>' +
        '<div class="relative h-64"><canvas id="chart-dash-stage"></canvas></div>' +
      '</div>' +
    '</div>' +

    '<div>' +
      '<div class="flex items-center justify-between mb-3">' +
        '<h3 class="text-sm font-semibold text-slate-900">Priority Authorizations Queue ' + (state.crossFilterStage !== 'all' ? '<span class="ml-1.5 px-2 py-0.5 rounded-full text-[11px] bg-indigo-50 text-indigo-700">Filtered: ' + escapeHtml(state.crossFilterStage.replace('_', ' ')) + '</span>' : '') + '</h3>' +
      '</div>' +
      renderCasesTableHtml(tableData, 'dashboard_cases') +
    '</div>';

  animateCountUp(document.getElementById('kpi-active'), BASELINE_EXTRA_CASES + active.length);
  animateCountUp(document.getElementById('kpi-odds'), avgOdds, function (v) { return Math.round(v) + '%'; });
  animateCountUp(document.getElementById('kpi-rate'), approvalRate, function (v) { return Math.round(v) + '%'; });

  document.querySelectorAll('.drange-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.dashboardRange = btn.getAttribute('data-drange');
      renderApp();
    });
  });
  var clrCross = document.getElementById('clear-cross-filter');
  if (clrCross) {
    clrCross.addEventListener('click', function () {
      state.crossFilterStage = 'all';
      renderApp();
    });
  }

  bindTableEvents('cases', tableData);
  initDashboardCharts();
}

function initDashboardCharts() {
  destroyAllCharts();

  function makeSpark(id, data, color) {
    var ctx = document.getElementById(id);
    if (!ctx) return;
    charts[id] = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.map(function (_, i) { return i + 1; }),
        datasets: [{ data: data, borderColor: color, borderWidth: 2, tension: 0.4, pointRadius: 0, fill: true, backgroundColor: color + '1A' }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: { x: { display: false }, y: { display: false } }
      }
    });
  }

  makeSpark('spark-active', [102, 108, 114, 111, 120, 124, 128], '#4F46E5');
  makeSpark('spark-value', [0.95, 1.02, 1.08, 1.12, 1.18, 1.21, 1.24], '#10B981');
  makeSpark('spark-odds', [68, 70, 69, 71, 72, 73, 74], '#F59E0B');
  makeSpark('spark-rate', [81, 82, 84, 83, 85, 86, 86], '#0EA5E9');

  var rangeSets = {
    '7d': { labels: ['Sep 16', 'Sep 17', 'Sep 18', 'Sep 19', 'Sep 20', 'Sep 21', 'Sep 22'], sub: [18, 22, 19, 25, 21, 28, 31], app: [14, 18, 16, 21, 18, 24, 27] },
    '30d': { labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'], sub: [94, 112, 108, 128], app: [79, 95, 91, 110] },
    '1y': { labels: ['Q1', 'Q2', 'Q3', 'Q4 Est'], sub: [380, 425, 468, 510], app: [315, 362, 404, 442] }
  };
  var ds = rangeSets[state.dashboardRange] || rangeSets['30d'];

  var trendCtx = document.getElementById('chart-dash-trend');
  if (trendCtx) {
    var grad = trendCtx.getContext('2d').createLinearGradient(0, 0, 0, 240);
    grad.addColorStop(0, 'rgba(79, 70, 229, 0.22)');
    grad.addColorStop(1, 'rgba(79, 70, 229, 0.0)');
    charts.dashTrend = new Chart(trendCtx, {
      type: 'line',
      data: {
        labels: ds.labels,
        datasets: [
          { label: 'Submitted Cases', data: ds.sub, borderColor: '#4F46E5', backgroundColor: grad, fill: true, tension: 0.35, borderWidth: 2.5, pointRadius: 4, pointHoverRadius: 6, pointBackgroundColor: '#FFFFFF', pointBorderColor: '#4F46E5', pointBorderWidth: 2 },
          { label: 'Approved Cases', data: ds.app, borderColor: '#10B981', backgroundColor: 'transparent', tension: 0.35, borderWidth: 2.5, pointRadius: 4, pointHoverRadius: 6, pointBackgroundColor: '#FFFFFF', pointBorderColor: '#10B981', pointBorderWidth: 2 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top', align: 'end', labels: { usePointStyle: true, boxWidth: 8, font: { size: 11, family: 'Inter' } } },
          tooltip: { backgroundColor: '#0F172A', padding: 10, cornerRadius: 10, titleFont: { size: 12 }, bodyFont: { size: 11 } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 11 }, color: '#64748B' } },
          y: { grid: { color: '#F1F5F9', borderDash: [4, 4] }, ticks: { font: { size: 11 }, color: '#64748B' } }
        }
      }
    });
  }

  var stageCtx = document.getElementById('chart-dash-stage');
  if (stageCtx) {
    var keys = ['needs_review', 'ready_to_submit', 'submitted', 'pending', 'additional_info', 'approved', 'denied'];
    var labels = ['Review', 'Ready', 'Submit', 'Pending', 'Add Info', 'Approved', 'Denied'];
    var counts = keys.map(function (k) {
      return state.data.cases.filter(function (c) { return c.stage === k; }).length;
    });
    var barColors = ['#6366F1', '#84CC16', '#10B981', '#F59E0B', '#F97316', '#22C55E', '#EF4444'];
    charts.dashStage = new Chart(stageCtx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{ label: 'Cases', data: counts, backgroundColor: barColors, borderRadius: 8, barPercentage: 0.62 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick: function (_, elements) {
          if (elements && elements.length > 0) {
            var idx = elements[0].index;
            state.crossFilterStage = state.crossFilterStage === keys[idx] ? 'all' : keys[idx];
            renderApp();
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: { backgroundColor: '#0F172A', padding: 10, cornerRadius: 10 }
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10.5 }, color: '#64748B' } },
          y: { beginAtZero: true, grid: { color: '#F1F5F9' }, ticks: { stepSize: 1, font: { size: 11 }, color: '#64748B' } }
        }
      }
    });
  }
}

// ==========================================
// 3. CASES MASTER TABLE VIEW
// ==========================================
function renderCasesView(root) {
  root.innerHTML = renderCasesTableHtml(state.data.cases, 'master_cases');
  bindTableEvents('cases', state.data.cases);
}

function getStageBadge(stage) {
  var map = {
    needs_review: { label: 'Needs review', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
    ready_to_submit: { label: 'Ready to submit', cls: 'bg-lime-50 text-lime-700 border-lime-200' },
    submitted: { label: 'Submitted', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    pending: { label: 'Pending', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
    additional_info: { label: 'Additional info', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
    approved: { label: 'Approved', cls: 'bg-emerald-500 text-white border-emerald-500' },
    denied: { label: 'Denied', cls: 'bg-rose-500 text-white border-rose-500' }
  };
  var s = map[stage] || map.needs_review;
  return '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ' + s.cls + '">' + s.label + '</span>';
}

function renderCasesTableHtml(sourceRows, tableId) {
  var ts = state.tableState;
  var q = (ts.search || state.globalSearch || '').trim().toLowerCase();
  var rows = sourceRows.filter(function (c) {
    if (q) {
      var hay = (c.id + ' ' + c.procedure + ' ' + c.patient + ' ' + c.provider + ' ' + c.payer + ' ' + c.note).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    if (ts.filterA !== 'All' && c.stage !== ts.filterA) return false;
    return true;
  });

  rows.sort(function (a, b) {
    var k = ts.sortKey;
    var va = a[k] !== undefined ? a[k] : '';
    var vb = b[k] !== undefined ? b[k] : '';
    var cmp = (typeof va === 'number' && typeof vb === 'number') ? (va - vb) : String(va).localeCompare(String(vb));
    return ts.sortDir === 'asc' ? cmp : -cmp;
  });

  var total = rows.length;
  var totalPages = Math.max(1, Math.ceil(total / ts.pageSize));
  if (ts.page > totalPages) ts.page = totalPages;
  var startIdx = (ts.page - 1) * ts.pageSize;
  var pageRows = rows.slice(startIdx, startIdx + ts.pageSize);
  var allPageSelected = pageRows.length > 0 && pageRows.every(function (r) { return ts.selectedIds.indexOf(r.id) !== -1; });

  var bulkBar = ts.selectedIds.length > 0
    ? '<div class="mb-3 px-4 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-2 animate-enter">' +
        '<span class="text-xs font-semibold text-indigo-900">' + ts.selectedIds.length + ' selected</span>' +
        '<div class="flex items-center gap-2">' +
          '<button id="bulk-approve-btn" type="button" class="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium transition">Mark Approved</button>' +
          '<button id="bulk-delete-btn" type="button" class="px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium transition">Delete Selected</button>' +
        '</div>' +
      '</div>'
    : '';

  var sortIcon = function (key) {
    if (ts.sortKey !== key) return '<i data-lucide="chevrons-up-down" class="w-3 h-3 text-slate-300 inline ml-1"></i>';
    return ts.sortDir === 'asc'
      ? '<i data-lucide="chevron-up" class="w-3.5 h-3.5 text-indigo-600 inline ml-1"></i>'
      : '<i data-lucide="chevron-down" class="w-3.5 h-3.5 text-indigo-600 inline ml-1"></i>';
  };

  var tbody = pageRows.length === 0
    ? '<tr><td colspan="9" class="py-12 text-center"><div class="inline-flex flex-col items-center"><div class="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3"><i data-lucide="search-x" class="w-5 h-5"></i></div><p class="text-sm font-semibold text-slate-800">No matching cases found</p><p class="text-xs text-slate-500 mt-1">Try adjusting your search query or stage filter.</p><button id="tbl-reset-filter" type="button" class="mt-3 px-4 py-1.5 rounded-full bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700">Reset Filter</button></div></td></tr>'
    : pageRows.map(function (c) {
        var checked = ts.selectedIds.indexOf(c.id) !== -1;
        return '<tr class="border-b border-slate-100 hover:bg-indigo-50/40 transition">' +
          '<td class="py-3 px-3"><input type="checkbox" class="tbl-row-check rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" data-id="' + escapeHtml(c.id) + '"' + (checked ? ' checked' : '') + ' /></td>' +
          '<td class="py-3 px-3"><button type="button" data-open-case="' + escapeHtml(c.id) + '" class="text-left group"><p class="text-xs font-semibold text-slate-900 group-hover:text-indigo-600">' + escapeHtml(c.procedure) + '</p><p class="text-[11px] font-mono text-slate-400">' + escapeHtml(c.id) + '</p></button></td>' +
          '<td class="py-3 px-3"><p class="text-xs font-medium text-slate-800">' + escapeHtml(c.patient) + '</p><p class="text-[11px] text-slate-400">' + escapeHtml(c.provider) + '</p></td>' +
          '<td class="py-3 px-3">' + renderPayerBadge(c.payer) + '</td>' +
          '<td class="py-3 px-3"><button type="button" data-cycle-stage="' + escapeHtml(c.id) + '" data-tooltip="Click to advance stage">' + getStageBadge(c.stage) + '</button></td>' +
          '<td class="py-3 px-3"><span class="text-xs font-bold text-slate-900">' + escapeHtml(c.odds) + '%</span></td>' +
          '<td class="py-3 px-3 text-xs font-semibold text-slate-700">' + formatCurrency(c.value) + '</td>' +
          '<td class="py-3 px-3 text-xs text-slate-600">' + escapeHtml(c.dueLabel) + '</td>' +
          '<td class="py-3 px-3 text-right whitespace-nowrap">' +
            '<button type="button" data-open-case="' + escapeHtml(c.id) + '" data-tooltip="Details" class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-indigo-600"><i data-lucide="eye" class="w-3.5 h-3.5"></i></button>' +
            '<button type="button" data-edit-case="' + escapeHtml(c.id) + '" data-tooltip="Edit" class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-indigo-600"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>' +
            '<button type="button" data-del-case="' + escapeHtml(c.id) + '" data-tooltip="Delete" class="p-1.5 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>' +
          '</td>' +
        '</tr>';
      }).join('');

  return '<div id="' + tableId + '">' +
    '<div class="flex flex-wrap items-center justify-between gap-2.5 mb-3">' +
      '<div class="flex flex-wrap items-center gap-2">' +
        '<div class="relative">' +
          '<i data-lucide="search" class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"></i>' +
          '<input id="tbl-search" type="text" value="' + escapeHtml(ts.search) + '" placeholder="Filter table..." class="pl-8 pr-3 py-1.5 rounded-full bg-[#F4F6FA] border border-slate-200/80 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400/30 w-52" />' +
        '</div>' +
        '<select id="tbl-filter-a" class="px-3 py-1.5 rounded-full bg-[#F4F6FA] border border-slate-200/80 text-xs font-medium text-slate-700 focus:outline-none">' +
          '<option value="All"' + (ts.filterA === 'All' ? ' selected' : '') + '>All Stages</option>' +
          '<option value="needs_review"' + (ts.filterA === 'needs_review' ? ' selected' : '') + '>Needs review</option>' +
          '<option value="ready_to_submit"' + (ts.filterA === 'ready_to_submit' ? ' selected' : '') + '>Ready to submit</option>' +
          '<option value="submitted"' + (ts.filterA === 'submitted' ? ' selected' : '') + '>Submitted</option>' +
          '<option value="pending"' + (ts.filterA === 'pending' ? ' selected' : '') + '>Pending</option>' +
          '<option value="additional_info"' + (ts.filterA === 'additional_info' ? ' selected' : '') + '>Additional info</option>' +
          '<option value="approved"' + (ts.filterA === 'approved' ? ' selected' : '') + '>Approved</option>' +
          '<option value="denied"' + (ts.filterA === 'denied' ? ' selected' : '') + '>Denied</option>' +
        '</select>' +
      '</div>' +
      '<div class="flex items-center gap-2 text-xs text-slate-500">' +
        '<span>Rows:</span>' +
        '<select id="tbl-pagesize" class="px-2 py-1 rounded-lg bg-[#F4F6FA] border border-slate-200 text-xs font-semibold text-slate-700">' +
          '<option value="5"' + (ts.pageSize === 5 ? ' selected' : '') + '>5</option>' +
          '<option value="6"' + (ts.pageSize === 6 ? ' selected' : '') + '>6</option>' +
          '<option value="10"' + (ts.pageSize === 10 ? ' selected' : '') + '>10</option>' +
          '<option value="20"' + (ts.pageSize === 20 ? ' selected' : '') + '>20</option>' +
        '</select>' +
      '</div>' +
    '</div>' +
    bulkBar +
    '<div class="overflow-x-auto custom-scroll rounded-2xl border border-slate-200/80">' +
      '<table class="w-full text-left border-collapse min-w-[820px]">' +
        '<thead class="bg-[#F8FAFC] border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">' +
          '<tr>' +
            '<th class="py-3 px-3 w-10"><input id="tbl-select-all" type="checkbox" class="rounded border-slate-300 text-indigo-600"' + (allPageSelected ? ' checked' : '') + ' /></th>' +
            '<th class="py-3 px-3 cursor-pointer hover:text-indigo-600" data-sort="procedure">Procedure' + sortIcon('procedure') + '</th>' +
            '<th class="py-3 px-3 cursor-pointer hover:text-indigo-600" data-sort="patient">Patient / Provider' + sortIcon('patient') + '</th>' +
            '<th class="py-3 px-3 cursor-pointer hover:text-indigo-600" data-sort="payer">Payer' + sortIcon('payer') + '</th>' +
            '<th class="py-3 px-3 cursor-pointer hover:text-indigo-600" data-sort="stage">Stage' + sortIcon('stage') + '</th>' +
            '<th class="py-3 px-3 cursor-pointer hover:text-indigo-600" data-sort="odds">Odds' + sortIcon('odds') + '</th>' +
            '<th class="py-3 px-3 cursor-pointer hover:text-indigo-600" data-sort="value">Value' + sortIcon('value') + '</th>' +
            '<th class="py-3 px-3 cursor-pointer hover:text-indigo-600" data-sort="dueDate">Due' + sortIcon('dueDate') + '</th>' +
            '<th class="py-3 px-3 text-right">Actions</th>' +
          '</tr>' +
        '</thead>' +
        '<tbody class="bg-white divide-y divide-slate-100">' + tbody + '</tbody>' +
      '</table>' +
    '</div>' +
    '<div class="flex flex-wrap items-center justify-between gap-2 mt-3 text-xs text-slate-500">' +
      '<span>Showing ' + (total === 0 ? 0 : startIdx + 1) + '–' + Math.min(startIdx + ts.pageSize, total) + ' of ' + total + ' records</span>' +
      '<div class="flex items-center gap-1.5">' +
        '<button id="tbl-prev" type="button" ' + (ts.page <= 1 ? 'disabled' : '') + ' class="px-3 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-medium text-slate-700">Previous</button>' +
        '<span class="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-semibold">' + ts.page + ' / ' + totalPages + '</span>' +
        '<button id="tbl-next" type="button" ' + (ts.page >= totalPages ? 'disabled' : '') + ' class="px-3 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-medium text-slate-700">Next</button>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function bindTableEvents(entityType, currentRows) {
  var ts = state.tableState;
  var sInput = document.getElementById('tbl-search');
  if (sInput) {
    sInput.addEventListener('input', function () {
      ts.search = sInput.value;
      ts.page = 1;
      renderApp();
      var ref = document.getElementById('tbl-search');
      if (ref) { ref.focus(); ref.setSelectionRange(ref.value.length, ref.value.length); }
    });
  }
  var fSel = document.getElementById('tbl-filter-a');
  if (fSel) {
    fSel.addEventListener('change', function () { ts.filterA = fSel.value; ts.page = 1; renderApp(); });
  }
  var pSize = document.getElementById('tbl-pagesize');
  if (pSize) {
    pSize.addEventListener('change', function () { ts.pageSize = Number(pSize.value) || 6; ts.page = 1; renderApp(); });
  }
  var prevBtn = document.getElementById('tbl-prev');
  if (prevBtn) prevBtn.addEventListener('click', function () { if (ts.page > 1) { ts.page--; renderApp(); } });
  var nextBtn = document.getElementById('tbl-next');
  if (nextBtn) nextBtn.addEventListener('click', function () { ts.page++; renderApp(); });

  var resetFlt = document.getElementById('tbl-reset-filter');
  if (resetFlt) {
    resetFlt.addEventListener('click', function () {
      ts.search = ''; ts.filterA = 'All'; ts.page = 1; state.globalSearch = '';
      var gs = document.getElementById('global-search-input'); if (gs) gs.value = '';
      renderApp();
    });
  }

  document.querySelectorAll('[data-sort]').forEach(function (th) {
    th.addEventListener('click', function () {
      var k = th.getAttribute('data-sort');
      if (ts.sortKey === k) ts.sortDir = ts.sortDir === 'asc' ? 'desc' : 'asc';
      else { ts.sortKey = k; ts.sortDir = 'asc'; }
      renderApp();
    });
  });

  var selectAll = document.getElementById('tbl-select-all');
  if (selectAll) {
    selectAll.addEventListener('change', function () {
      var checks = Array.from(document.querySelectorAll('.tbl-row-check')).map(function (el) { return el.getAttribute('data-id'); });
      if (selectAll.checked) {
        checks.forEach(function (id) { if (ts.selectedIds.indexOf(id) === -1) ts.selectedIds.push(id); });
      } else {
        ts.selectedIds = ts.selectedIds.filter(function (id) { return checks.indexOf(id) === -1; });
      }
      renderApp();
    });
  }

  document.querySelectorAll('.tbl-row-check').forEach(function (chk) {
    chk.addEventListener('change', function () {
      var id = chk.getAttribute('data-id');
      if (chk.checked) { if (ts.selectedIds.indexOf(id) === -1) ts.selectedIds.push(id); }
      else { ts.selectedIds = ts.selectedIds.filter(function (x) { return x !== id; }); }
      renderApp();
    });
  });

  var bulkApprove = document.getElementById('bulk-approve-btn');
  if (bulkApprove) {
    bulkApprove.addEventListener('click', function () {
      state.data.cases.forEach(function (c) {
        if (ts.selectedIds.indexOf(c.id) !== -1) {
          c.stage = 'approved';
          c.note = 'Bulk approved';
          c.noteColor = 'emerald';
        }
      });
      var count = ts.selectedIds.length;
      ts.selectedIds = [];
      saveState();
      showToast(count + ' cases marked Approved');
      renderApp();
    });
  }

  var bulkDel = document.getElementById('bulk-delete-btn');
  if (bulkDel) {
    bulkDel.addEventListener('click', function () {
      var count = ts.selectedIds.length;
      openConfirmModal('Delete ' + count + ' selected records?', 'Selected items will be permanently removed and charts will recalculate.', function () {
        if (entityType === 'cases') {
          state.data.cases = state.data.cases.filter(function (c) { return ts.selectedIds.indexOf(c.id) === -1; });
        } else if (entityType === 'payers') {
          state.data.payers = state.data.payers.filter(function (p) { return ts.selectedIds.indexOf(p.id) === -1; });
        } else if (entityType === 'documents') {
          state.data.documents = state.data.documents.filter(function (d) { return ts.selectedIds.indexOf(d.id) === -1; });
        } else if (entityType === 'denials') {
          state.data.denials = state.data.denials.filter(function (d) { return ts.selectedIds.indexOf(d.id) === -1; });
        }
        ts.selectedIds = [];
        saveState();
        showToast(count + ' records deleted');
        renderApp();
      });
    });
  }

  document.querySelectorAll('[data-open-case]').forEach(function (btn) {
    btn.addEventListener('click', function () { openCaseDetailDrawer(btn.getAttribute('data-open-case')); });
  });
  document.querySelectorAll('[data-edit-case]').forEach(function (btn) {
    btn.addEventListener('click', function () { openCaseModal(btn.getAttribute('data-edit-case')); });
  });
  document.querySelectorAll('[data-del-case]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-del-case');
      openConfirmModal('Delete Authorization ' + id + '?', 'This removes the case from the pipeline and recalculates KPIs.', function () {
        state.data.cases = state.data.cases.filter(function (c) { return c.id !== id; });
        saveState();
        showToast('Authorization ' + id + ' deleted');
        renderApp();
      });
    });
  });
  document.querySelectorAll('[data-cycle-stage]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-cycle-stage');
      var order = ['needs_review', 'ready_to_submit', 'submitted', 'pending', 'additional_info', 'approved', 'denied'];
      var item = state.data.cases.find(function (c) { return c.id === id; });
      if (!item) return;
      var next = order[(order.indexOf(item.stage) + 1) % order.length];
      item.stage = next;
      saveState();
      showToast(item.procedure + ' moved to ' + next.replace('_', ' '));
      renderApp();
    });
  });
}

// ==========================================
// 4. PAYERS DIRECTORY VIEW (CHART + CRUD TABLE)
// ==========================================
function renderPayersView(root) {
  var ts = state.tableState;
  var q = (ts.search || state.globalSearch || '').trim().toLowerCase();
  var rows = state.data.payers.filter(function (p) {
    return !q || (p.name + ' ' + p.portal + ' ' + p.status).toLowerCase().indexOf(q) !== -1;
  });

  var rowsHtml = rows.map(function (p) {
    var checked = ts.selectedIds.indexOf(p.id) !== -1;
    var stCls = p.status === 'Connected' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200';
    return '<tr class="border-b border-slate-100 hover:bg-indigo-50/40 transition">' +
      '<td class="py-3 px-3"><input type="checkbox" class="tbl-row-check rounded border-slate-300 text-indigo-600" data-id="' + escapeHtml(p.id) + '"' + (checked ? ' checked' : '') + ' /></td>' +
      '<td class="py-3 px-3">' + renderPayerBadge(p.name) + '</td>' +
      '<td class="py-3 px-3 text-xs text-slate-600">' + escapeHtml(p.portal) + '</td>' +
      '<td class="py-3 px-3 text-xs font-semibold text-slate-800">' + escapeHtml(p.avgDays) + ' days</td>' +
      '<td class="py-3 px-3"><div class="flex items-center gap-2"><div class="w-20 h-1.5 rounded-full bg-slate-100 overflow-hidden"><div class="h-full bg-indigo-600 rounded-full" style="width:' + Math.min(100, p.approvalRate) + '%"></div></div><span class="text-xs font-semibold text-slate-800">' + escapeHtml(p.approvalRate) + '%</span></div></td>' +
      '<td class="py-3 px-3 text-xs font-semibold text-slate-700">' + escapeHtml(p.activeCases) + '</td>' +
      '<td class="py-3 px-3"><span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ' + stCls + '">' + escapeHtml(p.status) + '</span></td>' +
      '<td class="py-3 px-3 text-right whitespace-nowrap">' +
        '<button type="button" data-edit-payer="' + escapeHtml(p.id) + '" class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-indigo-600"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>' +
        '<button type="button" data-del-payer="' + escapeHtml(p.id) + '" class="p-1.5 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>' +
      '</td>' +
    '</tr>';
  }).join('') || '<tr><td colspan="8" class="py-10 text-center text-xs text-slate-400">No payers match your filter.</td></tr>';

  root.innerHTML = '' +
    '<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">' +
      '<div class="lg:col-span-8 bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200/80">' +
        '<h3 class="text-sm font-semibold text-slate-900 mb-1">Payer Approval Rate (%)</h3>' +
        '<p class="text-xs text-slate-500 mb-3">Automatically updates when payers are added or edited</p>' +
        '<div class="relative h-56"><canvas id="chart-payers-bar"></canvas></div>' +
      '</div>' +
      '<div class="lg:col-span-4 bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200/80 flex flex-col justify-between">' +
        '<div>' +
          '<h3 class="text-sm font-semibold text-slate-900">EDI Gateway Health</h3>' +
          '<p class="text-xs text-slate-500 mt-1">Real-time connection telemetry across clearinghouses</p>' +
        '</div>' +
        '<div class="space-y-3 my-4">' +
          '<div class="p-3 bg-white rounded-xl border border-slate-200/70 flex items-center justify-between"><span class="text-xs font-medium text-slate-700">Connected Plans</span><span class="text-sm font-bold text-emerald-600">' + state.data.payers.filter(function (p) { return p.status === 'Connected'; }).length + ' / ' + state.data.payers.length + '</span></div>' +
          '<div class="p-3 bg-white rounded-xl border border-slate-200/70 flex items-center justify-between"><span class="text-xs font-medium text-slate-700">Avg SLA Turnaround</span><span class="text-sm font-bold text-indigo-600">' + (state.data.payers.length ? (state.data.payers.reduce(function (s, p) { return s + Number(p.avgDays || 0); }, 0) / state.data.payers.length).toFixed(1) : '0') + ' days</span></div>' +
        '</div>' +
        '<button id="inline-add-payer" type="button" class="w-full py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition">+ Connect New Payer</button>' +
      '</div>' +
    '</div>' +
    (ts.selectedIds.length > 0 ? '<div class="mb-3 px-4 py-2 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between"><span class="text-xs font-semibold text-indigo-900">' + ts.selectedIds.length + ' selected</span><button id="bulk-delete-btn" type="button" class="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-medium">Delete Selected</button></div>' : '') +
    '<div class="mb-3 flex items-center justify-between gap-2">' +
      '<input id="tbl-search" type="text" value="' + escapeHtml(ts.search) + '" placeholder="Search payers or portal..." class="px-3.5 py-1.5 rounded-full bg-[#F4F6FA] border border-slate-200 text-xs w-60 focus:outline-none focus:ring-2 focus:ring-indigo-400/30" />' +
    '</div>' +
    '<div class="overflow-x-auto custom-scroll rounded-2xl border border-slate-200/80">' +
      '<table class="w-full text-left border-collapse min-w-[760px]">' +
        '<thead class="bg-[#F8FAFC] border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">' +
          '<tr><th class="py-3 px-3 w-10"><input id="tbl-select-all" type="checkbox" class="rounded border-slate-300 text-indigo-600" /></th><th class="py-3 px-3">Payer</th><th class="py-3 px-3">Portal / EDI</th><th class="py-3 px-3">Avg SLA</th><th class="py-3 px-3">Approval Rate</th><th class="py-3 px-3">Active Cases</th><th class="py-3 px-3">Status</th><th class="py-3 px-3 text-right">Actions</th></tr>' +
        '</thead>' +
        '<tbody class="bg-white">' + rowsHtml + '</tbody>' +
      '</table>' +
    '</div>';

  bindTableEvents('payers', rows);
  var addP = document.getElementById('inline-add-payer');
  if (addP) addP.addEventListener('click', function () { openPayerModal(null); });
  document.querySelectorAll('[data-edit-payer]').forEach(function (b) {
    b.addEventListener('click', function () { openPayerModal(b.getAttribute('data-edit-payer')); });
  });
  document.querySelectorAll('[data-del-payer]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-del-payer');
      openConfirmModal('Remove Payer?', 'This removes the payer from the directory and refreshes charts.', function () {
        state.data.payers = state.data.payers.filter(function (p) { return p.id !== id; });
        saveState();
        showToast('Payer removed');
        renderApp();
      });
    });
  });

  destroyAllCharts();
  var ctx = document.getElementById('chart-payers-bar');
  if (ctx) {
    charts.payersBar = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: state.data.payers.map(function (p) { return p.name; }),
        datasets: [{ label: 'Approval Rate (%)', data: state.data.payers.map(function (p) { return p.approvalRate; }), backgroundColor: '#4F46E5', borderRadius: 8, barPercentage: 0.55 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false }, tooltip: { backgroundColor: '#0F172A', padding: 10, cornerRadius: 8 } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10.5 }, color: '#64748B' } },
          y: { min: 50, max: 100, grid: { color: '#E2E8F0' }, ticks: { font: { size: 11 }, color: '#64748B' } }
        }
      }
    });
  }
}

// ==========================================
// 5. DOCUMENTS VIEW (REAL IMAGE PREVIEW + CHART + CRUD)
// ==========================================
function renderDocumentsView(root) {
  var ts = state.tableState;
  var q = (ts.search || state.globalSearch || '').trim().toLowerCase();
  var rows = state.data.documents.filter(function (d) {
    return !q || (d.title + ' ' + d.patient + ' ' + d.caseId + ' ' + d.status).toLowerCase().indexOf(q) !== -1;
  });

  var rowsHtml = rows.map(function (d) {
    var checked = ts.selectedIds.indexOf(d.id) !== -1;
    var stCls = d.status === 'Verified' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : d.status === 'Missing' ? 'bg-rose-50 text-rose-700 border-rose-200'
      : 'bg-amber-50 text-amber-700 border-amber-200';
    return '<tr class="border-b border-slate-100 hover:bg-indigo-50/40 transition">' +
      '<td class="py-3 px-3"><input type="checkbox" class="tbl-row-check rounded border-slate-300 text-indigo-600" data-id="' + escapeHtml(d.id) + '"' + (checked ? ' checked' : '') + ' /></td>' +
      '<td class="py-3 px-3"><div class="flex items-center gap-2.5"><img src="' + CLINICAL_IMG_SRC + '" alt="" class="w-11 h-8 rounded-lg object-cover border border-slate-200 shrink-0" /><div><p class="text-xs font-semibold text-slate-900">' + escapeHtml(d.title) + '</p><p class="text-[11px] font-mono text-slate-400">' + escapeHtml(d.id) + ' · ' + escapeHtml(d.caseId) + '</p></div></div></td>' +
      '<td class="py-3 px-3 text-xs text-slate-700 font-medium">' + escapeHtml(d.patient) + '</td>' +
      '<td class="py-3 px-3 text-xs text-slate-500">' + escapeHtml(d.type) + '</td>' +
      '<td class="py-3 px-3"><button type="button" data-toggle-doc="' + escapeHtml(d.id) + '" class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ' + stCls + '">' + escapeHtml(d.status) + '</button></td>' +
      '<td class="py-3 px-3 text-xs text-slate-500">' + escapeHtml(d.updated) + '</td>' +
      '<td class="py-3 px-3 text-right whitespace-nowrap">' +
        '<button type="button" data-edit-doc="' + escapeHtml(d.id) + '" class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-indigo-600"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>' +
        '<button type="button" data-del-doc="' + escapeHtml(d.id) + '" class="p-1.5 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>' +
      '</td>' +
    '</tr>';
  }).join('') || '<tr><td colspan="7" class="py-10 text-center text-xs text-slate-400">No documents found.</td></tr>';

  root.innerHTML = '' +
    '<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">' +
      '<div class="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200/80 relative bg-slate-900 min-h-[190px]">' +
        '<img src="' + CLINICAL_IMG_SRC + '" alt="Clinical radiology workstation" onerror="this.style.display=\'none\';" class="w-full h-full object-cover opacity-85" />' +
        '<div class="absolute inset-0 bg-gradient-to-t from-slate-900/85 via-slate-900/30 to-transparent p-5 flex flex-col justify-end">' +
          '<span class="inline-flex w-fit px-2.5 py-0.5 rounded-full bg-indigo-500/90 text-white text-[10px] font-semibold uppercase tracking-wider mb-1.5">AI Packet Scanner</span>' +
          '<h3 class="text-base font-semibold text-white">Clinical Documentation Readiness</h3>' +
          '<p class="text-xs text-slate-200 mt-0.5">Verify radiology orders, lab panels, and physician sign-offs before submission.</p>' +
        '</div>' +
      '</div>' +
      '<div class="lg:col-span-7 bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200/80">' +
        '<h3 class="text-sm font-semibold text-slate-900 mb-2">Packet Verification Breakdown</h3>' +
        '<div class="relative h-44"><canvas id="chart-docs-donut"></canvas></div>' +
      '</div>' +
    '</div>' +
    (ts.selectedIds.length > 0 ? '<div class="mb-3 px-4 py-2 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between"><span class="text-xs font-semibold text-indigo-900">' + ts.selectedIds.length + ' selected</span><button id="bulk-delete-btn" type="button" class="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-medium">Delete Selected</button></div>' : '') +
    '<div class="mb-3 flex items-center justify-between gap-2">' +
      '<input id="tbl-search" type="text" value="' + escapeHtml(ts.search) + '" placeholder="Search clinical documents..." class="px-3.5 py-1.5 rounded-full bg-[#F4F6FA] border border-slate-200 text-xs w-60 focus:outline-none focus:ring-2 focus:ring-indigo-400/30" />' +
      '<span class="text-xs text-slate-400">Tip: Click status badge to toggle Verified / Missing</span>' +
    '</div>' +
    '<div class="overflow-x-auto custom-scroll rounded-2xl border border-slate-200/80">' +
      '<table class="w-full text-left border-collapse min-w-[760px]">' +
        '<thead class="bg-[#F8FAFC] border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">' +
          '<tr><th class="py-3 px-3 w-10"><input id="tbl-select-all" type="checkbox" class="rounded border-slate-300 text-indigo-600" /></th><th class="py-3 px-3">Document & Case</th><th class="py-3 px-3">Patient</th><th class="py-3 px-3">Type</th><th class="py-3 px-3">Status</th><th class="py-3 px-3">Updated</th><th class="py-3 px-3 text-right">Actions</th></tr>' +
        '</thead>' +
        '<tbody class="bg-white">' + rowsHtml + '</tbody>' +
      '</table>' +
    '</div>';

  bindTableEvents('documents', rows);
  document.querySelectorAll('[data-toggle-doc]').forEach(function (b) {
    b.addEventListener('click', function () {
      var doc = state.data.documents.find(function (x) { return x.id === b.getAttribute('data-toggle-doc'); });
      if (!doc) return;
      var cycle = ['Verified', 'Pending', 'Missing'];
      doc.status = cycle[(cycle.indexOf(doc.status) + 1) % cycle.length];
      saveState();
      showToast('Document marked ' + doc.status);
      renderApp();
    });
  });
  document.querySelectorAll('[data-edit-doc]').forEach(function (b) {
    b.addEventListener('click', function () { openDocModal(b.getAttribute('data-edit-doc')); });
  });
  document.querySelectorAll('[data-del-doc]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-del-doc');
      openConfirmModal('Delete Document?', 'This clinical attachment record will be removed.', function () {
        state.data.documents = state.data.documents.filter(function (d) { return d.id !== id; });
        saveState();
        showToast('Document deleted');
        renderApp();
      });
    });
  });

  destroyAllCharts();
  var ctx = document.getElementById('chart-docs-donut');
  if (ctx) {
    var vCount = state.data.documents.filter(function (d) { return d.status === 'Verified'; }).length;
    var pCount = state.data.documents.filter(function (d) { return d.status === 'Pending'; }).length;
    var mCount = state.data.documents.filter(function (d) { return d.status === 'Missing'; }).length;
    charts.docsDonut = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Verified Packets', 'Pending Sign-Off', 'Missing Docs'],
        datasets: [{ label: 'Documents', data: [vCount, pCount, mCount], backgroundColor: ['#10B981', '#F59E0B', '#EF4444'], borderRadius: 8, barPercentage: 0.5 }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, ticks: { stepSize: 1, font: { size: 11 } }, grid: { color: '#E2E8F0' } },
          y: { grid: { display: false }, ticks: { font: { size: 11 } } }
        }
      }
    });
  }
}

// ==========================================
// 6. DENIALS & APPEALS VIEW (CHART + CRUD)
// ==========================================
function renderDenialsView(root) {
  var ts = state.tableState;
  var q = (ts.search || state.globalSearch || '').trim().toLowerCase();
  var rows = state.data.denials.filter(function (d) {
    return !q || (d.procedure + ' ' + d.patient + ' ' + d.payer + ' ' + d.reason + ' ' + d.appealStatus).toLowerCase().indexOf(q) !== -1;
  });

  var rowsHtml = rows.map(function (d) {
    var checked = ts.selectedIds.indexOf(d.id) !== -1;
    var stCls = d.appealStatus === 'Overturned' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : d.appealStatus === 'Peer-to-Peer' ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
      : d.appealStatus === 'Submitted' ? 'bg-sky-50 text-sky-700 border-sky-200'
      : 'bg-amber-50 text-amber-700 border-amber-200';
    return '<tr class="border-b border-slate-100 hover:bg-indigo-50/40 transition">' +
      '<td class="py-3 px-3"><input type="checkbox" class="tbl-row-check rounded border-slate-300 text-indigo-600" data-id="' + escapeHtml(d.id) + '"' + (checked ? ' checked' : '') + ' /></td>' +
      '<td class="py-3 px-3"><p class="text-xs font-semibold text-slate-900">' + escapeHtml(d.procedure) + '</p><p class="text-[11px] font-mono text-slate-400">' + escapeHtml(d.caseId) + '</p></td>' +
      '<td class="py-3 px-3 text-xs font-medium text-slate-800">' + escapeHtml(d.patient) + '</td>' +
      '<td class="py-3 px-3">' + renderPayerBadge(d.payer) + '</td>' +
      '<td class="py-3 px-3 text-xs text-rose-600 font-medium">' + escapeHtml(d.reason) + '</td>' +
      '<td class="py-3 px-3"><span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ' + stCls + '">' + escapeHtml(d.appealStatus) + '</span></td>' +
      '<td class="py-3 px-3 text-xs font-semibold text-slate-700">' + formatCurrency(d.value) + '</td>' +
      '<td class="py-3 px-3 text-xs text-slate-500">' + escapeHtml(d.deadline) + '</td>' +
      '<td class="py-3 px-3 text-right whitespace-nowrap">' +
        '<button type="button" data-edit-denial="' + escapeHtml(d.id) + '" class="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-indigo-600"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>' +
        '<button type="button" data-del-denial="' + escapeHtml(d.id) + '" class="p-1.5 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>' +
      '</td>' +
    '</tr>';
  }).join('') || '<tr><td colspan="9" class="py-10 text-center text-xs text-slate-400">No denial appeals found.</td></tr>';

  var atRiskVal = state.data.denials.filter(function (d) { return d.appealStatus !== 'Overturned'; }).reduce(function (s, d) { return s + Number(d.value || 0); }, 0);
  var recoveredVal = state.data.denials.filter(function (d) { return d.appealStatus === 'Overturned'; }).reduce(function (s, d) { return s + Number(d.value || 0); }, 0);

  root.innerHTML = '' +
    '<div class="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-5">' +
      '<div class="lg:col-span-5 bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200/80">' +
        '<h3 class="text-sm font-semibold text-slate-900 mb-2">Denial Root Causes</h3>' +
        '<div class="relative h-52"><canvas id="chart-denials-pie"></canvas></div>' +
      '</div>' +
      '<div class="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">' +
        '<div class="bg-rose-50/60 rounded-2xl p-5 border border-rose-200/70 flex flex-col justify-between">' +
          '<span class="text-xs font-semibold text-rose-700">Revenue At Risk</span>' +
          '<p class="text-3xl font-bold text-rose-900 my-2">' + formatCurrency(atRiskVal) + '</p>' +
          '<span class="text-xs text-rose-600">Active appeals pending payer decision</span>' +
        '</div>' +
        '<div class="bg-emerald-50/60 rounded-2xl p-5 border border-emerald-200/70 flex flex-col justify-between">' +
          '<span class="text-xs font-semibold text-emerald-700">Overturned & Recovered</span>' +
          '<p class="text-3xl font-bold text-emerald-900 my-2">' + formatCurrency(recoveredVal) + '</p>' +
          '<span class="text-xs text-emerald-600">Successful clinical peer-to-peer reversals</span>' +
        '</div>' +
      '</div>' +
    '</div>' +
    (ts.selectedIds.length > 0 ? '<div class="mb-3 px-4 py-2 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between"><span class="text-xs font-semibold text-indigo-900">' + ts.selectedIds.length + ' selected</span><button id="bulk-delete-btn" type="button" class="px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-medium">Delete Selected</button></div>' : '') +
    '<div class="mb-3"><input id="tbl-search" type="text" value="' + escapeHtml(ts.search) + '" placeholder="Search denials & appeals..." class="px-3.5 py-1.5 rounded-full bg-[#F4F6FA] border border-slate-200 text-xs w-60 focus:outline-none focus:ring-2 focus:ring-indigo-400/30" /></div>' +
    '<div class="overflow-x-auto custom-scroll rounded-2xl border border-slate-200/80">' +
      '<table class="w-full text-left border-collapse min-w-[800px]">' +
        '<thead class="bg-[#F8FAFC] border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">' +
          '<tr><th class="py-3 px-3 w-10"><input id="tbl-select-all" type="checkbox" class="rounded border-slate-300 text-indigo-600" /></th><th class="py-3 px-3">Procedure</th><th class="py-3 px-3">Patient</th><th class="py-3 px-3">Payer</th><th class="py-3 px-3">Denial Reason</th><th class="py-3 px-3">Appeal Status</th><th class="py-3 px-3">Value</th><th class="py-3 px-3">Deadline</th><th class="py-3 px-3 text-right">Actions</th></tr>' +
        '</thead>' +
        '<tbody class="bg-white">' + rowsHtml + '</tbody>' +
      '</table>' +
    '</div>';

  bindTableEvents('denials', rows);
  document.querySelectorAll('[data-edit-denial]').forEach(function (b) {
    b.addEventListener('click', function () { openDenialModal(b.getAttribute('data-edit-denial')); });
  });
  document.querySelectorAll('[data-del-denial]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-del-denial');
      openConfirmModal('Delete Denial Appeal?', 'This appeal record will be removed.', function () {
        state.data.denials = state.data.denials.filter(function (d) { return d.id !== id; });
        saveState();
        showToast('Appeal record deleted');
        renderApp();
      });
    });
  });

  destroyAllCharts();
  var ctx = document.getElementById('chart-denials-pie');
  if (ctx) {
    var reasonCounts = {};
    state.data.denials.forEach(function (d) { reasonCounts[d.reason] = (reasonCounts[d.reason] || 0) + 1; });
    charts.denialsPie = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: Object.keys(reasonCounts),
        datasets: [{ data: Object.values(reasonCounts), backgroundColor: ['#EF4444', '#F59E0B', '#6366F1', '#0EA5E9'], borderWidth: 0 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: { legend: { position: 'right', labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 } } } }
      }
    });
  }
}

// ==========================================
// 7. ANALYTICS VIEW (MULTI-CHART SUITE)
// ==========================================
function renderAnalyticsView(root) {
  root.innerHTML = '' +
    '<div class="flex flex-wrap items-center justify-between gap-2 mb-5 pb-4 border-b border-slate-100">' +
      '<div><h3 class="text-sm font-semibold text-slate-900">Clinical Operations Intelligence</h3><p class="text-xs text-slate-500">Interactive financial & turnaround benchmarks</p></div>' +
      '<div class="inline-flex bg-slate-100 rounded-full p-0.5">' +
        '<button type="button" data-arange="30d" class="arange-btn px-3.5 py-1.5 rounded-full text-xs font-medium ' + (state.analyticsRange === '30d' ? 'bg-indigo-600 text-white' : 'text-slate-600') + '">Last 30 Days</button>' +
        '<button type="button" data-arange="q3" class="arange-btn px-3.5 py-1.5 rounded-full text-xs font-medium ' + (state.analyticsRange === 'q3' ? 'bg-indigo-600 text-white' : 'text-slate-600') + '">Q3 2026</button>' +
        '<button type="button" data-arange="ytd" class="arange-btn px-3.5 py-1.5 rounded-full text-xs font-medium ' + (state.analyticsRange === 'ytd' ? 'bg-indigo-600 text-white' : 'text-slate-600') + '">YTD 2026</button>' +
      '</div>' +
    '</div>' +
    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">' +
      '<div class="bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200/80">' +
        '<h4 class="text-xs font-semibold text-slate-800 mb-3">Requested vs Approved Value ($K)</h4>' +
        '<div class="relative h-64"><canvas id="chart-an-value"></canvas></div>' +
      '</div>' +
      '<div class="bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200/80">' +
        '<h4 class="text-xs font-semibold text-slate-800 mb-3">Average Turnaround Time by Stage (Hours)</h4>' +
        '<div class="relative h-64"><canvas id="chart-an-tat"></canvas></div>' +
      '</div>' +
    '</div>' +
    '<div class="bg-[#F8FAFC] rounded-2xl p-4 border border-slate-200/80">' +
      '<h4 class="text-xs font-semibold text-slate-800 mb-3">Provider Submission Volume & Mean Approval Odds</h4>' +
      '<div class="relative h-60"><canvas id="chart-an-provider"></canvas></div>' +
    '</div>';

  document.querySelectorAll('.arange-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      state.analyticsRange = b.getAttribute('data-arange');
      renderApp();
    });
  });

  destroyAllCharts();
  var mult = state.analyticsRange === 'ytd' ? 3 : state.analyticsRange === 'q3' ? 1.6 : 1;

  var valCtx = document.getElementById('chart-an-value');
  if (valCtx) {
    charts.anVal = new Chart(valCtx, {
      type: 'bar',
      data: {
        labels: ['Imaging', 'Surgery', 'Therapy', 'Infusion'],
        datasets: [
          { label: 'Approved ($K)', data: [240 * mult, 410 * mult, 115 * mult, 190 * mult].map(Math.round), backgroundColor: '#4F46E5', borderRadius: 6 },
          { label: 'Pending ($K)', data: [65 * mult, 145 * mult, 42 * mult, 58 * mult].map(Math.round), backgroundColor: '#F59E0B', borderRadius: 6 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'top', labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 } } } },
        scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, grid: { color: '#E2E8F0' } } }
      }
    });
  }

  var tatCtx = document.getElementById('chart-an-tat');
  if (tatCtx) {
    charts.anTat = new Chart(tatCtx, {
      type: 'bar',
      data: {
        labels: ['Needs Review', 'Ready to Submit', 'Submitted', 'Payer Pending', 'Additional Info'],
        datasets: [{ label: 'Avg Hours', data: [6.2, 3.4, 14.8, 38.5, 22.1], backgroundColor: ['#6366F1', '#84CC16', '#10B981', '#F59E0B', '#F97316'], borderRadius: 6 }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { grid: { color: '#E2E8F0' } }, y: { grid: { display: false } } }
      }
    });
  }

  var provCtx = document.getElementById('chart-an-provider');
  if (provCtx) {
    var provNames = ['Dr. Wilson', 'Dr. Haddad', 'Dr. Chen', 'Dr. Patel'];
    var provCounts = provNames.map(function (n) { return state.data.cases.filter(function (c) { return c.provider === n; }).length; });
    var provOdds = provNames.map(function (n) {
      var list = state.data.cases.filter(function (c) { return c.provider === n; });
      return list.length ? Math.round(list.reduce(function (s, c) { return s + Number(c.odds || 0); }, 0) / list.length) : 0;
    });
    charts.anProv = new Chart(provCtx, {
      type: 'bar',
      data: {
        labels: provNames,
        datasets: [
          { label: 'Cases in Queue', data: provCounts, backgroundColor: '#6366F1', borderRadius: 8, yAxisID: 'y' },
          { label: 'Avg Odds (%)', data: provOdds, type: 'line', borderColor: '#10B981', backgroundColor: '#10B981', borderWidth: 2.5, tension: 0.3, yAxisID: 'y1' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { beginAtZero: true, position: 'left', grid: { color: '#E2E8F0' } },
          y1: { min: 0, max: 100, position: 'right', grid: { display: false } }
        }
      }
    });
  }
}

// ==========================================
// SLIDE-OVER CASE DETAIL DRAWER
// ==========================================
function openCaseDetailDrawer(caseId) {
  var c = state.data.cases.find(function (x) { return x.id === caseId; });
  if (!c) return;
  state.selectedCardId = c.id;
  document.getElementById('drawer-kicker').textContent = c.id + ' · CPT ' + (c.cpt || '72148');
  document.getElementById('drawer-title').textContent = c.procedure;

  var body = document.getElementById('drawer-body');
  body.innerHTML = '' +
    '<div class="flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200/80">' +
      '<div><p class="text-xs text-slate-500">Current Stage</p><div class="mt-1">' + getStageBadge(c.stage) + '</div></div>' +
      '<div class="text-right"><p class="text-xs text-slate-500">Requested Service</p><p class="text-lg font-bold text-slate-900 mt-0.5">' + formatCurrency(c.value) + '</p></div>' +
    '</div>' +
    '<div class="p-4 rounded-2xl border border-slate-200/80">' +
      '<p class="text-xs font-semibold text-slate-700 mb-1">Payer & Predicted Approval Odds</p>' +
      '<div class="mb-2">' + renderPayerBadge(c.payer) + '</div>' +
      renderOddsMeter(c.odds) +
    '</div>' +
    '<div class="grid grid-cols-2 gap-3">' +
      '<div class="p-3.5 rounded-xl bg-slate-50 border border-slate-100"><p class="text-[11px] text-slate-400">Patient</p><p class="text-xs font-semibold text-slate-900 mt-0.5">' + escapeHtml(c.patient) + '</p></div>' +
      '<div class="p-3.5 rounded-xl bg-slate-50 border border-slate-100"><p class="text-[11px] text-slate-400">Ordering Provider</p><p class="text-xs font-semibold text-slate-900 mt-0.5">' + escapeHtml(c.provider) + '</p></div>' +
      '<div class="p-3.5 rounded-xl bg-slate-50 border border-slate-100"><p class="text-[11px] text-slate-400">Missing Docs</p><p class="text-xs font-semibold text-slate-900 mt-0.5">' + escapeHtml(c.missing) + '</p></div>' +
      '<div class="p-3.5 rounded-xl bg-slate-50 border border-slate-100"><p class="text-[11px] text-slate-400">Due Date</p><p class="text-xs font-semibold text-slate-900 mt-0.5">' + escapeHtml(c.dueLabel) + ', 2026</p></div>' +
    '</div>' +
    '<div class="p-4 rounded-2xl border border-slate-200/80">' +
      '<label for="drawer-stage-select" class="block text-xs font-semibold text-slate-700 mb-2">Move Pipeline Stage</label>' +
      '<select id="drawer-stage-select" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400">' +
        '<option value="needs_review"' + (c.stage === 'needs_review' ? ' selected' : '') + '>Needs review</option>' +
        '<option value="ready_to_submit"' + (c.stage === 'ready_to_submit' ? ' selected' : '') + '>Ready to submit</option>' +
        '<option value="submitted"' + (c.stage === 'submitted' ? ' selected' : '') + '>Submitted</option>' +
        '<option value="pending"' + (c.stage === 'pending' ? ' selected' : '') + '>Pending</option>' +
        '<option value="additional_info"' + (c.stage === 'additional_info' ? ' selected' : '') + '>Additional info</option>' +
        '<option value="approved"' + (c.stage === 'approved' ? ' selected' : '') + '>Approved</option>' +
        '<option value="denied"' + (c.stage === 'denied' ? ' selected' : '') + '>Denied</option>' +
      '</select>' +
    '</div>' +
    '<div class="rounded-2xl overflow-hidden border border-slate-200/80">' +
      '<img src="' + CLINICAL_IMG_SRC + '" alt="Clinical packet preview" onerror="this.style.display=\'none\';" class="w-full h-36 object-cover" />' +
      '<div class="p-3 bg-slate-50 flex items-center justify-between">' +
        '<span class="text-xs font-medium text-slate-700">Clinical Packet & Imaging Preview</span>' +
        '<span class="text-[11px] font-semibold text-indigo-600">' + escapeHtml(c.note) + '</span>' +
      '</div>' +
    '</div>';

  var footer = document.getElementById('drawer-footer');
  footer.innerHTML = '' +
    '<button id="drawer-del-btn" type="button" class="px-4 py-2 rounded-full text-xs font-medium text-rose-600 hover:bg-rose-50 transition">Delete Case</button>' +
    '<button id="drawer-edit-btn" type="button" class="px-5 py-2 rounded-full text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition">Edit Case</button>';

  document.getElementById('drawer-stage-select').addEventListener('change', function (e) {
    c.stage = e.target.value;
    saveState();
    showToast('Stage updated to ' + c.stage.replace('_', ' '));
    renderApp();
    openCaseDetailDrawer(c.id);
  });
  document.getElementById('drawer-edit-btn').addEventListener('click', function () {
    closeDetailDrawer();
    openCaseModal(c.id);
  });
  document.getElementById('drawer-del-btn').addEventListener('click', function () {
    closeDetailDrawer();
    openConfirmModal('Delete Authorization ' + c.id + '?', 'This removes the case from the pipeline immediately.', function () {
      state.data.cases = state.data.cases.filter(function (x) { return x.id !== c.id; });
      saveState();
      showToast('Case deleted');
      renderApp();
    });
  });

  document.getElementById('detail-drawer-overlay').classList.remove('hidden');
  createIcons({ icons });
}

function closeDetailDrawer() {
  document.getElementById('detail-drawer-overlay').classList.add('hidden');
}

// ==========================================
// CRUD MODALS (CASES, PAYERS, DOCUMENTS, DENIALS)
// ==========================================
var currentModalSubmitHandler = null;

function openCrudModal(title, fieldsHtml, onSubmit) {
  document.getElementById('crud-modal-title').textContent = title;
  document.getElementById('crud-modal-form').innerHTML = fieldsHtml;
  currentModalSubmitHandler = onSubmit;
  document.getElementById('crud-modal-overlay').classList.remove('hidden');
  createIcons({ icons });
}

function closeCrudModal() {
  document.getElementById('crud-modal-overlay').classList.add('hidden');
  currentModalSubmitHandler = null;
}

function openCaseModal(editId) {
  var existing = editId ? state.data.cases.find(function (c) { return c.id === editId; }) : null;
  var html = '' +
    '<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">' +
      '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Procedure Name *</label><input id="f-proc" type="text" value="' + escapeHtml(existing ? existing.procedure : '') + '" placeholder="e.g., MRI · Cervical Spine" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400" /><p id="err-proc" class="hidden text-[11px] text-rose-600 mt-1">Procedure name is required.</p></div>' +
      '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Patient Full Name *</label><input id="f-patient" type="text" value="' + escapeHtml(existing ? existing.patient : '') + '" placeholder="e.g., Elena Vance" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400" /><p id="err-patient" class="hidden text-[11px] text-rose-600 mt-1">Patient name is required.</p></div>' +
      '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Ordering Provider</label><select id="f-provider" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white">' +
        ['Dr. Wilson', 'Dr. Haddad', 'Dr. Chen', 'Dr. Patel'].map(function (p) { return '<option' + (existing && existing.provider === p ? ' selected' : '') + '>' + p + '</option>'; }).join('') +
      '</select></div>' +
      '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Payer</label><select id="f-payer" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white">' +
        ['UnitedHealthcare', 'Aetna', 'Humana', 'BlueCross BlueShield', 'Cigna', 'Anthem', 'Kaiser Permanente'].map(function (p) { return '<option' + (existing && existing.payer === p ? ' selected' : '') + '>' + p + '</option>'; }).join('') +
      '</select></div>' +
      '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Pipeline Stage</label><select id="f-stage" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white">' +
        [['needs_review','Needs review'],['ready_to_submit','Ready to submit'],['submitted','Submitted'],['pending','Pending'],['additional_info','Additional info'],['approved','Approved'],['denied','Denied']].map(function (s) { return '<option value="' + s[0] + '"' + (existing && existing.stage === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') +
      '</select></div>' +
      '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Category</label><select id="f-cat" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white">' +
        ['Imaging', 'Surgery', 'Therapy', 'Infusion'].map(function (c) { return '<option' + (existing && existing.category === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') +
      '</select></div>' +
      '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Approval Odds (0-100%)</label><input id="f-odds" type="number" min="0" max="100" value="' + (existing ? existing.odds : 80) + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>' +
      '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Service Value ($)</label><input id="f-val" type="number" min="100" value="' + (existing ? existing.value : 4500) + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>' +
      '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Missing Docs</label><input id="f-missing" type="text" value="' + escapeHtml(existing ? existing.missing : 'None') + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>' +
      '<div><label for="f-due" class="block text-xs font-semibold text-slate-700 mb-1">Due Date *</label><input id="f-due" type="date" required value="' + escapeHtml(existing ? existing.dueDate : localDateKey(new Date())) + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /><p id="err-due" class="hidden text-[11px] text-rose-600 mt-1">Choose a due date.</p></div>' +
    '</div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Status Note</label><input id="f-note" type="text" value="' + escapeHtml(existing ? existing.note : 'Packet under review') + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>';

  openCrudModal(existing ? 'Edit Authorization · ' + existing.id : 'New Prior Authorization', html, function () {
    var proc = document.getElementById('f-proc').value.trim();
    var patient = document.getElementById('f-patient').value.trim();
    document.getElementById('err-proc').classList.toggle('hidden', !!proc);
    document.getElementById('err-patient').classList.toggle('hidden', !!patient);
    const dueDate = document.getElementById('f-due').value;
    document.getElementById('err-due').classList.toggle('hidden', !!dueDate);
    if (!proc || !patient || !dueDate) return;

    var odds = Math.max(0, Math.min(100, Number(document.getElementById('f-odds').value) || 0));
    var payload = {
      procedure: proc,
      patient: patient,
      provider: document.getElementById('f-provider').value,
      payer: document.getElementById('f-payer').value,
      stage: document.getElementById('f-stage').value,
      category: document.getElementById('f-cat').value,
      odds: odds,
      value: Math.max(0, Number(document.getElementById('f-val').value) || 0),
      missing: document.getElementById('f-missing').value.trim() || 'None',
      dueLabel: formatDueDate(dueDate),
      dueDate,
      note: document.getElementById('f-note').value.trim() || 'Updated',
      noteColor: odds >= 75 ? 'emerald' : odds >= 60 ? 'amber' : 'rose',
      priority: odds < 60 ? 'Urgent' : 'High',
      cpt: existing ? existing.cpt : '72148',
      denialReason: document.getElementById('f-stage').value === 'denied' ? 'Pending appeal review' : ''
    };

    if (existing) {
      Object.assign(existing, payload);
      showToast('Authorization ' + existing.id + ' updated');
    } else {
      payload.id = 'AUTH-' + Math.floor(849300 + Math.random() * 600);
      state.data.cases.unshift(payload);
      state.selectedCardId = payload.id;
      showToast('Created ' + payload.id);
    }
    saveState();
    closeCrudModal();
    renderApp();
  });
}

function openPayerModal(editId) {
  var existing = editId ? state.data.payers.find(function (p) { return p.id === editId; }) : null;
  var html = '<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Payer Name *</label><input id="fp-name" type="text" value="' + escapeHtml(existing ? existing.name : '') + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /><p id="err-pname" class="hidden text-[11px] text-rose-600 mt-1">Required.</p></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Portal / Clearinghouse</label><input id="fp-portal" type="text" value="' + escapeHtml(existing ? existing.portal : 'Availity EDI') + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Avg Turnaround (Days)</label><input id="fp-days" type="number" step="0.1" value="' + (existing ? existing.avgDays : 2.5) + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Approval Rate (%)</label><input id="fp-rate" type="number" min="0" max="100" value="' + (existing ? existing.approvalRate : 85) + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Active Cases</label><input id="fp-active" type="number" value="' + (existing ? existing.activeCases : 12) + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Status</label><select id="fp-status" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"><option' + (existing && existing.status === 'Connected' ? ' selected' : '') + '>Connected</option><option' + (existing && existing.status === 'Maintenance' ? ' selected' : '') + '>Maintenance</option></select></div>' +
  '</div>';
  openCrudModal(existing ? 'Edit Payer' : 'Add Health Plan Payer', html, function () {
    var name = document.getElementById('fp-name').value.trim();
    document.getElementById('err-pname').classList.toggle('hidden', !!name);
    if (!name) return;
    var obj = {
      name: name,
      portal: document.getElementById('fp-portal').value.trim() || 'Availity EDI',
      avgDays: Number(document.getElementById('fp-days').value) || 2.5,
      approvalRate: Math.max(0, Math.min(100, Number(document.getElementById('fp-rate').value) || 85)),
      activeCases: Math.max(0, Number(document.getElementById('fp-active').value) || 0),
      status: document.getElementById('fp-status').value
    };
    if (existing) Object.assign(existing, obj);
    else { obj.id = 'PAY-' + Math.floor(10 + Math.random() * 89); state.data.payers.unshift(obj); }
    saveState();
    closeCrudModal();
    showToast(existing ? 'Payer updated' : 'Payer added');
    renderApp();
  });
}

function openDocModal(editId) {
  var existing = editId ? state.data.documents.find(function (d) { return d.id === editId; }) : null;
  var html = '<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">' +
    '<div class="sm:col-span-2"><label class="block text-xs font-semibold text-slate-700 mb-1">Document Title *</label><input id="fd-title" type="text" value="' + escapeHtml(existing ? existing.title : '') + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /><p id="err-dtitle" class="hidden text-[11px] text-rose-600 mt-1">Required.</p></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Patient Name *</label><input id="fd-patient" type="text" value="' + escapeHtml(existing ? existing.patient : '') + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Case ID</label><input id="fd-case" type="text" value="' + escapeHtml(existing ? existing.caseId : 'AUTH-849201') + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Document Type</label><input id="fd-type" type="text" value="' + escapeHtml(existing ? existing.type : 'Clinical Notes') + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Status</label><select id="fd-status" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"><option' + (existing && existing.status === 'Verified' ? ' selected' : '') + '>Verified</option><option' + (existing && existing.status === 'Pending' ? ' selected' : '') + '>Pending</option><option' + (existing && existing.status === 'Missing' ? ' selected' : '') + '>Missing</option></select></div>' +
  '</div>';
  openCrudModal(existing ? 'Edit Clinical Document' : 'Add Clinical Document', html, function () {
    var title = document.getElementById('fd-title').value.trim();
    document.getElementById('err-dtitle').classList.toggle('hidden', !!title);
    if (!title) return;
    var obj = {
      title: title,
      patient: document.getElementById('fd-patient').value.trim() || 'James Carter',
      caseId: document.getElementById('fd-case').value.trim() || 'AUTH-849201',
      type: document.getElementById('fd-type').value.trim() || 'Clinical Notes',
      status: document.getElementById('fd-status').value,
      updated: formatDueDate(localDateKey(new Date()), 'full')
    };
    if (existing) Object.assign(existing, obj);
    else { obj.id = 'DOC-' + Math.floor(310 + Math.random() * 600); state.data.documents.unshift(obj); }
    saveState();
    closeCrudModal();
    showToast(existing ? 'Document updated' : 'Document added');
    renderApp();
  });
}

function openDenialModal(editId) {
  var existing = editId ? state.data.denials.find(function (d) { return d.id === editId; }) : null;
  var html = '<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Procedure *</label><input id="fden-proc" type="text" value="' + escapeHtml(existing ? existing.procedure : '') + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /><p id="err-denp" class="hidden text-[11px] text-rose-600 mt-1">Required.</p></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Patient *</label><input id="fden-pat" type="text" value="' + escapeHtml(existing ? existing.patient : '') + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Payer</label><select id="fden-payer" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white">' + ['Humana', 'UnitedHealthcare', 'Cigna', 'Anthem', 'Aetna'].map(function (p) { return '<option' + (existing && existing.payer === p ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Denial Reason</label><input id="fden-reason" type="text" value="' + escapeHtml(existing ? existing.reason : 'Insufficient documentation') + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Appeal Status</label><select id="fden-status" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white">' + ['Drafting', 'Peer-to-Peer', 'Submitted', 'Overturned'].map(function (s) { return '<option' + (existing && existing.appealStatus === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
    '<div><label class="block text-xs font-semibold text-slate-700 mb-1">Claim Value ($)</label><input id="fden-val" type="number" value="' + (existing ? existing.value : 3200) + '" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs" /></div>' +
  '</div>';
  openCrudModal(existing ? 'Update Appeal' : 'Log Denial Appeal', html, function () {
    var proc = document.getElementById('fden-proc').value.trim();
    document.getElementById('err-denp').classList.toggle('hidden', !!proc);
    if (!proc) return;
    var obj = {
      caseId: existing ? existing.caseId : 'AUTH-' + Math.floor(849400 + Math.random() * 400),
      procedure: proc,
      patient: document.getElementById('fden-pat').value.trim() || 'Patient',
      payer: document.getElementById('fden-payer').value,
      reason: document.getElementById('fden-reason').value.trim() || 'Insufficient documentation',
      appealStatus: document.getElementById('fden-status').value,
      deadline: 'Oct 12, 2026',
      value: Number(document.getElementById('fden-val').value) || 0
    };
    if (existing) Object.assign(existing, obj);
    else { obj.id = 'DEN-' + Math.floor(510 + Math.random() * 400); state.data.denials.unshift(obj); }
    saveState();
    closeCrudModal();
    showToast(existing ? 'Appeal updated' : 'Appeal logged');
    renderApp();
  });
}

// Confirm Modal helper
var pendingConfirmCallback = null;
function openConfirmModal(title, message, onConfirm) {
  document.getElementById('confirm-modal-title').textContent = title;
  document.getElementById('confirm-modal-message').textContent = message;
  pendingConfirmCallback = onConfirm;
  document.getElementById('confirm-modal-overlay').classList.remove('hidden');
}
function closeConfirmModal() {
  document.getElementById('confirm-modal-overlay').classList.add('hidden');
  pendingConfirmCallback = null;
}

// Notifications Renderer
function renderNotifications() {
  var unread = state.data.notifications.filter(function (n) { return n.unread; }).length;
  var badge = document.getElementById('notif-badge');
  var pill = document.getElementById('notif-unread-pill');
  if (badge) badge.classList.toggle('hidden', unread === 0);
  if (pill) pill.textContent = unread + ' new';

  var list = document.getElementById('notif-list');
  if (!list) return;
  list.innerHTML = state.data.notifications.map(function (n) {
    var dot = n.unread ? '<span class="w-2 h-2 rounded-full bg-indigo-600 shrink-0 mt-1.5"></span>' : '<span class="w-2 h-2 rounded-full bg-slate-200 shrink-0 mt-1.5"></span>';
    return '<button type="button" data-notif-id="' + escapeHtml(n.id) + '" class="w-full text-left px-4 py-3 hover:bg-slate-50 transition flex items-start gap-3 ' + (n.unread ? 'bg-indigo-50/30' : '') + '">' +
      dot +
      '<div class="min-w-0 flex-1"><div class="flex items-center justify-between gap-2"><p class="text-xs font-semibold text-slate-900 truncate">' + escapeHtml(n.title) + '</p><span class="text-[10px] text-slate-400 shrink-0">' + escapeHtml(n.time) + '</span></div><p class="text-[11px] text-slate-500 mt-0.5 leading-snug">' + escapeHtml(n.desc) + '</p></div>' +
    '</button>';
  }).join('');

  list.querySelectorAll('[data-notif-id]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = state.data.notifications.find(function (x) { return x.id === btn.getAttribute('data-notif-id'); });
      if (item && item.unread) {
        item.unread = false;
        saveState();
        renderNotifications();
      }
    });
  });
}

function syncNavUI() {
  document.querySelectorAll('.nav-pill').forEach(function (btn) {
    var active = btn.getAttribute('data-nav') === state.activeNav;
    btn.className = 'nav-pill px-4 py-1.5 rounded-full text-[13px] font-medium transition-all ' + (active ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900');
  });
  document.querySelectorAll('.mobile-nav-item').forEach(function (btn) {
    var active = btn.getAttribute('data-nav') === state.activeNav;
    btn.className = 'mobile-nav-item w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 ' + (active ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100');
  });
  document.querySelectorAll('.pview-btn').forEach(function (btn) {
    var active = btn.getAttribute('data-pview') === state.pipelineView;
    btn.className = 'pview-btn px-4 py-1.5 rounded-full text-[13px] font-medium transition-all ' + (active ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900');
  });
}

function renderApp() {
  destroyAllCharts();
  syncNavUI();
  updateHeaderSummary();
  renderNotifications();

  var root = document.getElementById('view-root');
  if (!root) return;

  if (state.activeNav === 'pipeline') renderPipelineView(root);
  else if (state.activeNav === 'dashboard') renderDashboardView(root);
  else if (state.activeNav === 'cases') renderCasesView(root);
  else if (state.activeNav === 'payers') renderPayersView(root);
  else if (state.activeNav === 'documents') renderDocumentsView(root);
  else if (state.activeNav === 'denials') renderDenialsView(root);
  else if (state.activeNav === 'analytics') renderAnalyticsView(root);

  createIcons({ icons });
}

// ==========================================
// GLOBAL EVENT LISTENERS & KEYBOARD (ESC)
// ==========================================
function initEventListeners() {
  document.querySelectorAll('[data-nav]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.activeNav = btn.getAttribute('data-nav');
      state.tableState.selectedIds = [];
      state.tableState.page = 1;
      document.getElementById('mobile-drawer-overlay').classList.add('hidden');
      renderApp();
    });
  });

  document.querySelectorAll('[data-pview]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.pipelineView = btn.getAttribute('data-pview');
      state.tableState.selectedIds = [];
      renderApp();
    });
  });

  document.getElementById('brand-logo-btn').addEventListener('click', function () {
    state.activeNav = 'pipeline';
    state.pipelineView = 'board';
    renderApp();
  });

  document.getElementById('primary-cta-btn').addEventListener('click', function () {
    if (state.activeNav === 'payers') openPayerModal(null);
    else if (state.activeNav === 'documents') openDocModal(null);
    else if (state.activeNav === 'denials') openDenialModal(null);
    else openCaseModal(null);
  });

  // Global search with instant dropdown + live view filter
  var gSearch = document.getElementById('global-search-input');
  var gClear = document.getElementById('global-search-clear');
  var gDrop = document.getElementById('global-search-dropdown');

  function handleGlobalSearch(val) {
    state.globalSearch = val;
    if (gClear) gClear.classList.toggle('hidden', !val);
    if (val.trim().length > 0 && gDrop) {
      var q = val.trim().toLowerCase();
      var matches = state.data.cases.filter(function (c) {
        return (c.procedure + ' ' + c.patient + ' ' + c.payer + ' ' + c.id).toLowerCase().indexOf(q) !== -1;
      }).slice(0, 5);
      gDrop.innerHTML = matches.length === 0
        ? '<div class="px-4 py-3 text-xs text-slate-400">No matching cases</div>'
        : '<div class="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Quick Results</div>' +
          matches.map(function (c) {
            return '<button type="button" data-quick-case="' + escapeHtml(c.id) + '" class="w-full text-left px-3.5 py-2 hover:bg-indigo-50/70 flex items-center justify-between gap-2">' +
              '<div class="min-w-0"><p class="text-xs font-semibold text-slate-900 truncate">' + escapeHtml(c.procedure) + '</p><p class="text-[11px] text-slate-500 truncate">' + escapeHtml(c.patient) + ' · ' + escapeHtml(c.payer) + '</p></div>' +
              '<span class="text-xs font-bold text-indigo-600 shrink-0">' + c.odds + '%</span>' +
            '</button>';
          }).join('');
      gDrop.classList.remove('hidden');
      gDrop.querySelectorAll('[data-quick-case]').forEach(function (b) {
        b.addEventListener('click', function () {
          gDrop.classList.add('hidden');
          openCaseDetailDrawer(b.getAttribute('data-quick-case'));
        });
      });
    } else if (gDrop) {
      gDrop.classList.add('hidden');
    }
    renderApp();
  }

  if (gSearch) {
    gSearch.addEventListener('input', function () { handleGlobalSearch(gSearch.value); });
  }
  if (gClear) {
    gClear.addEventListener('click', function () {
      if (gSearch) gSearch.value = '';
      handleGlobalSearch('');
    });
  }
  var mSearch = document.getElementById('mobile-search-input');
  if (mSearch) {
    mSearch.addEventListener('input', function () { state.globalSearch = mSearch.value; renderApp(); });
  }

  // Dropdown toggles
  var notifBtn = document.getElementById('notif-btn');
  var notifDrop = document.getElementById('notif-dropdown');
  var profBtn = document.getElementById('profile-btn');
  var profDrop = document.getElementById('profile-dropdown');

  notifBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    profDrop.classList.add('hidden');
    notifDrop.classList.toggle('hidden');
  });
  profBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    notifDrop.classList.add('hidden');
    profDrop.classList.toggle('hidden');
  });
  document.getElementById('mark-all-read-btn').addEventListener('click', function () {
    state.data.notifications.forEach(function (n) { n.unread = false; });
    saveState();
    renderNotifications();
    showToast('All notifications marked read');
  });

  // Settings & Profile actions
  function openSettings() {
    profDrop.classList.add('hidden');
    document.getElementById('setting-compact-toggle').checked = state.compactMode;
    document.getElementById('setting-urgent-toggle').checked = state.highlightUrgent;
    document.getElementById('settings-modal-overlay').classList.remove('hidden');
  }
  document.getElementById('settings-btn').addEventListener('click', openSettings);
  document.getElementById('profile-settings-action').addEventListener('click', openSettings);
  document.getElementById('settings-close-btn').addEventListener('click', function () {
    document.getElementById('settings-modal-overlay').classList.add('hidden');
  });
  document.getElementById('setting-compact-toggle').addEventListener('change', function (e) {
    state.compactMode = e.target.checked;
    renderApp();
  });
  document.getElementById('setting-urgent-toggle').addEventListener('change', function (e) {
    state.highlightUrgent = e.target.checked;
    renderApp();
  });

  function triggerResetDefault() {
    profDrop.classList.add('hidden');
    document.getElementById('settings-modal-overlay').classList.add('hidden');
    openConfirmModal('Reset Demo Data?', 'This restores all original Helios cases, payers, documents, and appeals.', function () {
      state.data = getDefaultData();
      state.selectedCardId = 'AUTH-849201';
      state.crossFilterStage = 'all';
      state.tableState.selectedIds = [];
      saveState();
      showToast('Default dataset restored');
      renderApp();
    });
  }
  document.getElementById('profile-reset-action').addEventListener('click', triggerResetDefault);
  document.getElementById('settings-reset-btn').addEventListener('click', triggerResetDefault);

  document.getElementById('profile-export-action').addEventListener('click', function () {
    profDrop.classList.add('hidden');
    try {
      var blob = new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'helios-pipeline-export.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Pipeline JSON exported');
    } catch (e) {
      showToast('Export ready in memory', 'warning');
    }
  });

  // Mobile drawer
  document.getElementById('mobile-menu-btn').addEventListener('click', function () {
    document.getElementById('mobile-drawer-overlay').classList.remove('hidden');
  });
  document.getElementById('mobile-drawer-close').addEventListener('click', function () {
    document.getElementById('mobile-drawer-overlay').classList.add('hidden');
  });

  // Modal & Drawer close buttons + backdrop clicks
  document.getElementById('drawer-close-btn').addEventListener('click', closeDetailDrawer);
  document.getElementById('crud-modal-close').addEventListener('click', closeCrudModal);
  document.getElementById('crud-modal-cancel').addEventListener('click', closeCrudModal);
  document.getElementById('crud-modal-submit').addEventListener('click', function () {
    if (typeof currentModalSubmitHandler === 'function') currentModalSubmitHandler();
  });
  document.getElementById('confirm-cancel-btn').addEventListener('click', closeConfirmModal);
  document.getElementById('confirm-ok-btn').addEventListener('click', function () {
    var cb = pendingConfirmCallback;
    closeConfirmModal();
    if (typeof cb === 'function') cb();
  });

  ['detail-drawer-overlay', 'crud-modal-overlay', 'confirm-modal-overlay', 'settings-modal-overlay', 'mobile-drawer-overlay'].forEach(function (id) {
    var overlay = document.getElementById(id);
    if (overlay) {
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) overlay.classList.add('hidden');
      });
    }
  });

  // Click outside dropdowns
  document.addEventListener('click', function (e) {
    if (!notifDrop.contains(e.target) && !notifBtn.contains(e.target)) notifDrop.classList.add('hidden');
    if (!profDrop.contains(e.target) && !profBtn.contains(e.target)) profDrop.classList.add('hidden');
    if (gDrop && !gDrop.contains(e.target) && gSearch && !gSearch.contains(e.target)) gDrop.classList.add('hidden');
  });

  // Escape key closes all modals, drawers, dropdowns
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeDetailDrawer();
      closeCrudModal();
      closeConfirmModal();
      document.getElementById('settings-modal-overlay').classList.add('hidden');
      document.getElementById('mobile-drawer-overlay').classList.add('hidden');
      notifDrop.classList.add('hidden');
      profDrop.classList.add('hidden');
      if (gDrop) gDrop.classList.add('hidden');
    }
  });
}

initEventListeners();
renderApp();
