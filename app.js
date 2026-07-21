/* ===================================================================
   📚 주한이 공부 관리 앱 - 메인 애플리케이션 로직
   =================================================================== */

// ─── State ───
const State = {
  currentPage: 'dashboard',
  selectedDate: new Date(),
  dailyRecords: {},   // { "2026-07-21": { math: { problems: 5, review: 1, ... }, notes: "..." } }
  monthlyGoals: {},   // editable copy of DEFAULT_MONTHLY_GOALS
  badges: [],         // [{ id, earnedAt }]
  settings: {}
};

const firebaseConfig = {
  apiKey: "AIzaSyAokg1VoaQBG-3r0R73TQo8gKBGZmxxwUM",
  authDomain: "juhan-study.firebaseapp.com",
  projectId: "juhan-study",
  storageBucket: "juhan-study.firebasestorage.app",
  messagingSenderId: "557049955326",
  appId: "1:557049955326:web:70d73bd422f2cd58ebb6af",
  measurementId: "G-88SWB254HZ"
};

// Initialize Firebase
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const db = firebase.firestore();
const DOC_REF = db.collection('app_data').doc('juhan_records');

let isInitialLoad = true;

// ─── Init ───
function init() {
  // 실시간 동기화 (onSnapshot)
  DOC_REF.onSnapshot((doc) => {
    if (doc.exists) {
      const data = doc.data();
      State.dailyRecords = data.dailyRecords || {};
      State.monthlyGoals = data.monthlyGoals || {};
      State.badges = data.badges || [];
    }

    // 목표 데이터가 없으면 기본값으로 초기화
    for (const month in DEFAULT_MONTHLY_GOALS) {
      if (!State.monthlyGoals[month]) {
        State.monthlyGoals[month] = JSON.parse(JSON.stringify(DEFAULT_MONTHLY_GOALS[month]));
      }
    }

    // 처음 로드될 때만 대시보드로 이동하고 뱃지 체크
    if (isInitialLoad) {
      navigate('dashboard');
      checkAndAwardBadges();
      isInitialLoad = false;
    } else {
      // 다른 기기에서 업데이트 된 경우 현재 페이지 새로고침
      renderPage(State.currentPage);
    }
  });
}

function saveState() {
  DOC_REF.set({
    dailyRecords: State.dailyRecords,
    monthlyGoals: State.monthlyGoals,
    badges: State.badges
  }, { merge: true }).catch(e => console.error("Error saving document: ", e));
}

// ─── Navigation ───
function navigate(page) {
  State.currentPage = page;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const target = document.getElementById('page-' + page);
  if (target) target.classList.add('active');
  const navItems = document.querySelectorAll('.nav-item');
  const pages = ['dashboard', 'daily', 'progress', 'textbooks', 'exam', 'stats', 'badges'];
  const idx = pages.indexOf(page);
  if (idx >= 0 && navItems[idx]) navItems[idx].classList.add('active');
  document.getElementById('saveFab').style.display = page === 'daily' ? 'block' : 'none';
  renderPage(page);
}

function renderPage(page) {
  const renderers = {
    dashboard: renderDashboard,
    daily: renderDailyInput,
    progress: renderProgress,
    textbooks: renderTextbooks,
    exam: renderExam,
    stats: renderStats,
    badges: renderBadges
  };
  if (renderers[page]) renderers[page]();
}

// ─── Utility ───
function dateStr(d) {
  const dd = d instanceof Date ? d : new Date(d);
  return dd.getFullYear() + '-' + String(dd.getMonth()+1).padStart(2,'0') + '-' + String(dd.getDate()).padStart(2,'0');
}

function monthStr(d) {
  const dd = d instanceof Date ? d : new Date(d);
  return dd.getFullYear() + '-' + String(dd.getMonth()+1).padStart(2,'0');
}

function formatDate(d) {
  const dd = d instanceof Date ? d : new Date(d);
  const days = ['일','월','화','수','목','금','토'];
  return `${dd.getFullYear()}년 ${dd.getMonth()+1}월 ${dd.getDate()}일 (${days[dd.getDay()]})`;
}

function formatShortDate(d) {
  const dd = d instanceof Date ? d : new Date(d);
  return `${dd.getMonth()+1}/${dd.getDate()}`;
}

function isToday(d) { return dateStr(d) === dateStr(new Date()); }

function getSubjectColor(subjectId) {
  const s = SUBJECTS.find(s => s.id === subjectId);
  return s ? s.color : '#888';
}

function showToast(message, icon = '✅') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>${icon}</span> ${message}`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ─── Daily Record Helpers ───
function getDailyRecord(date) {
  return State.dailyRecords[dateStr(date)] || {};
}

function getDailyCompletion(date) {
  const record = getDailyRecord(date);
  if (!record || Object.keys(record).length === 0) return 0;
  let totalItems = 0, completedItems = 0;
  for (const subj of SUBJECTS) {
    const items = DAILY_ITEMS_TEMPLATE[subj.id];
    const subjData = record[subj.id] || {};
    for (const item of items) {
      totalItems++;
      const val = subjData[item.key] || 0;
      if (val > 0) completedItems++;
    }
  }
  return totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
}

function getSubjectDailyCompletion(date, subjectId) {
  const record = getDailyRecord(date);
  const subjData = record[subjectId] || {};
  const items = DAILY_ITEMS_TEMPLATE[subjectId];
  let total = 0, done = 0;
  for (const item of items) {
    total++;
    const val = subjData[item.key] || 0;
    if (val > 0) done++;
  }
  return total > 0 ? Math.round((done / total) * 100) : 0;
}

function getMonthlyProgress(month, subjectId) {
  const goals = State.monthlyGoals[month];
  if (!goals || !goals[subjectId]) return { percent: 0, detail: {} };
  const targets = goals[subjectId].targets;
  // Sum all daily records for this month and subject
  const totals = {};
  for (const key in targets) totals[key] = 0;
  for (const dateKey in State.dailyRecords) {
    if (dateKey.startsWith(month)) {
      const subjData = State.dailyRecords[dateKey][subjectId] || {};
      for (const key in targets) {
        totals[key] += (subjData[key] || 0);
      }
    }
  }
  let totalPercent = 0, count = 0;
  for (const key in targets) {
    if (targets[key] > 0) {
      totalPercent += Math.min(100, (totals[key] / targets[key]) * 100);
      count++;
    }
  }
  return {
    percent: count > 0 ? Math.round(totalPercent / count) : 0,
    totals,
    targets
  };
}

function getStreak() {
  let streak = 0;
  const today = new Date();
  const d = new Date(today);
  // Check today first
  if (getDailyCompletion(d) > 0) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  while (true) {
    if (getDailyCompletion(d) > 0) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else break;
  }
  return streak;
}

function getTotalRecordDays() {
  return Object.keys(State.dailyRecords).filter(k => {
    const r = State.dailyRecords[k];
    return Object.keys(r).some(s => {
      if (s === 'notes') return false;
      const data = r[s];
      return data && Object.values(data).some(v => v > 0);
    });
  }).length;
}

// ─── 1. Dashboard ───
function renderDashboard() {
  const el = document.getElementById('page-dashboard');
  const today = new Date();
  const todayCompletion = getDailyCompletion(today);
  const streak = getStreak();
  const totalDays = getTotalRecordDays();
  const month = monthStr(today);

  // Overall monthly progress
  let monthlyAvg = 0;
  let subjectCount = 0;
  for (const subj of SUBJECTS) {
    const p = getMonthlyProgress(month, subj.id);
    monthlyAvg += p.percent;
    subjectCount++;
  }
  monthlyAvg = subjectCount > 0 ? Math.round(monthlyAvg / subjectCount) : 0;

  let html = '';

  // Greeting
  html += `<div style="margin-bottom:20px;">
    <h1 style="font-size:1.3rem;font-weight:800;margin-bottom:4px;">
      안녕, ${STUDENT.name}! 👋
    </h1>
    <p style="font-size:0.82rem;color:var(--text-secondary);">${formatDate(today)}</p>
  </div>`;

  // Streak
  if (streak > 0) {
    html += `<div class="streak-display" style="margin-bottom:16px;">🔥 ${streak}일 연속 학습 중!</div>`;
  }

  // Summary Cards
  html += `<div class="summary-grid">
    <div class="summary-card">
      <div class="summary-icon">📝</div>
      <div class="summary-value">${todayCompletion}%</div>
      <div class="summary-label">오늘 달성률</div>
    </div>
    <div class="summary-card">
      <div class="summary-icon">🔥</div>
      <div class="summary-value">${streak}일</div>
      <div class="summary-label">연속 학습</div>
    </div>
    <div class="summary-card">
      <div class="summary-icon">📈</div>
      <div class="summary-value">${monthlyAvg}%</div>
      <div class="summary-label">${today.getMonth()+1}월 진행률</div>
    </div>
    <div class="summary-card">
      <div class="summary-icon">📚</div>
      <div class="summary-value">${totalDays}</div>
      <div class="summary-label">총 학습일</div>
    </div>
  </div>`;

  // Today's subjects
  html += `<div class="section-title">📋 오늘의 과목별 현황</div>`;
  for (const subj of SUBJECTS) {
    const comp = getSubjectDailyCompletion(today, subj.id);
    const colorStyle = `color:${subj.color}`;
    html += `<div class="subject-item" onclick="navigate('daily')">
      <div class="subject-dot" style="background:${subj.color}"></div>
      <div class="subject-info">
        <div class="subject-name">${subj.emoji} ${subj.name}</div>
        <div class="subject-detail">${getSubjectSummary(today, subj.id)}</div>
      </div>
      <div class="subject-progress">
        <div class="subject-percent" style="${colorStyle}">${comp}%</div>
        <div class="progress-bar" style="margin-top:4px;">
          <div class="progress-fill" style="width:${comp}%;background:${subj.gradient}"></div>
        </div>
      </div>
    </div>`;
  }

  // Mini Calendar
  html += `<div style="margin-top:24px;" class="section-title">📅 이번 달 학습 달력</div>`;
  html += renderMiniCalendar(today);

  // Upcoming events
  const upcoming = getUpcomingEvents(today, 5);
  html += `<div style="margin-top:20px; display:flex; justify-content:space-between; align-items:center;">
    <div class="section-title" style="margin:0;">📌 다가오는 일정</div>
    <button class="btn btn-primary btn-sm" onclick="showAddEventModal()">+ 일정 추가</button>
  </div>`;
  
  if (upcoming.length > 0) {
    html += `<div class="card" style="margin-top:12px;">`;
    for (const ev of upcoming) {
      const dday = Math.ceil((new Date(ev.date) - today) / (1000*60*60*24));
      const isCustom = ev.id && ev.id.startsWith('custom_');
      
      html += `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border-color);">
        <span style="font-size:0.72rem;padding:3px 8px;border-radius:var(--radius-full);background:rgba(167,139,250,0.12);color:var(--text-accent);font-weight:600;white-space:nowrap;">D${dday <= 0 ? '-Day' : '-'+dday}</span>
        <span style="font-size:0.82rem;flex:1;">${ev.label}</span>
        <span style="font-size:0.7rem;color:var(--text-tertiary);">${ev.date.slice(5)}</span>
        ${isCustom ? `<button class="header-btn" style="color:var(--color-danger);font-size:0.8rem;padding:2px 6px;" onclick="deleteCustomEvent('${ev.id}')">✕</button>` : ''}
      </div>`;
    }
    html += `</div>`;
  } else {
    html += `<div class="card" style="margin-top:12px; text-align:center; color:var(--text-tertiary); padding:20px;">다가오는 일정이 없습니다.</div>`;
  }

  // Earned badges preview
  if (State.badges.length > 0) {
    html += `<div style="margin-top:20px;" class="section-title">🏆 최근 획득 뱃지</div>`;
    html += `<div style="display:flex;gap:8px;flex-wrap:wrap;">`;
    const recent = State.badges.slice(-4).reverse();
    for (const b of recent) {
      const def = BADGE_DEFINITIONS.find(d => d.id === b.id);
      if (def) {
        html += `<div style="display:flex;align-items:center;gap:6px;padding:6px 12px;background:var(--bg-glass);border:1px solid var(--border-color);border-radius:var(--radius-full);font-size:0.75rem;">
          <span>${def.icon}</span> ${def.name}
        </div>`;
      }
    }
    html += `</div>`;
  }

  el.innerHTML = html;
}

function getSubjectSummary(date, subjectId) {
  const record = getDailyRecord(date);
  const subjData = record[subjectId] || {};
  const items = DAILY_ITEMS_TEMPLATE[subjectId];
  const parts = [];
  for (const item of items) {
    const val = subjData[item.key] || 0;
    if (val > 0) parts.push(`${item.label} ${val}${item.unit}`);
  }
  return parts.length > 0 ? parts.join(' · ') : '아직 기록 없음';
}

function getUpcomingEvents(from, count) {
  const fromDate = new Date(from);
  fromDate.setHours(0,0,0,0);
  const allEvents = [...CALENDAR_EVENTS, ...(State.customEvents || [])];
  return allEvents
    .filter(e => new Date(e.date) >= fromDate)
    .sort((a,b) => new Date(a.date) - new Date(b.date))
    .slice(0, count);
}

function renderMiniCalendar(refDate) {
  const year = refDate.getFullYear();
  const month = refDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  let html = '<div class="card"><div class="mini-calendar">';
  const dayNames = ['일','월','화','수','목','금','토'];
  for (const d of dayNames) {
    html += `<div class="cal-header">${d}</div>`;
  }

  // Empty cells before first day
  for (let i = 0; i < firstDay; i++) {
    html += '<div class="cal-day other-month"></div>';
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const cellDate = new Date(year, month, d);
    const ds = dateStr(cellDate);
    const isT = isToday(cellDate);
    const hasRecord = getDailyCompletion(cellDate) > 0;
    const hasEvent = CALENDAR_EVENTS.some(e => e.date === ds);
    let cls = 'cal-day';
    if (isT) cls += ' today';
    if (hasRecord) cls += ' has-record';
    if (hasEvent) cls += ' has-event';
    html += `<div class="${cls}" onclick="goToDate('${ds}')">${d}</div>`;
  }

  html += '</div></div>';
  return html;
}

function goToDate(ds) {
  State.selectedDate = new Date(ds);
  navigate('daily');
}

// ─── 2. Daily Input ───
function renderDailyInput() {
  const el = document.getElementById('page-daily');
  const d = State.selectedDate;
  const record = getDailyRecord(d);

  let html = '';

  // Date nav
  html += `<div class="date-nav">
    <button class="date-nav-btn" onclick="changeDate(-1)">◀</button>
    <div class="date-display">${formatDate(d)}</div>
    <button class="date-nav-btn" onclick="changeDate(1)">▶</button>
    ${!isToday(d) ? `<button class="today-btn" onclick="goToToday()">오늘</button>` : ''}
  </div>`;

  // Overall completion
  const comp = getDailyCompletion(d);
  html += `<div style="text-align:center;margin-bottom:20px;">
    <div style="font-size:2.2rem;font-weight:900;background:linear-gradient(135deg,#A78BFA,#6C9FFF);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;">${comp}%</div>
    <div style="font-size:0.8rem;color:var(--text-tertiary);">오늘 달성률</div>
    <div class="progress-bar" style="max-width:300px;margin:8px auto 0;">
      <div class="progress-fill" style="width:${comp}%;background:linear-gradient(90deg,#A78BFA,#6C9FFF);"></div>
    </div>
  </div>`;

  // Subject accordions
  for (const subj of SUBJECTS) {
    const subjData = record[subj.id] || {};
    const subjComp = getSubjectDailyCompletion(d, subj.id);
    const items = DAILY_ITEMS_TEMPLATE[subj.id];
    const isOpen = subjComp < 100;

    let badgeColor, badgeBg;
    if (subjComp === 100) { badgeColor = 'var(--color-success)'; badgeBg = 'rgba(74,222,128,0.12)'; }
    else if (subjComp > 0) { badgeColor = 'var(--color-warning)'; badgeBg = 'rgba(252,211,77,0.12)'; }
    else { badgeColor = 'var(--text-tertiary)'; badgeBg = 'var(--bg-glass)'; }

    html += `<div class="subject-accordion${isOpen ? ' open' : ''}" id="acc-${subj.id}">
      <div class="subject-accordion-header" onclick="toggleAccordion('${subj.id}')">
        <span class="subject-emoji">${subj.emoji}</span>
        <span class="subject-title" style="color:${subj.color}">${subj.name}</span>
        <span class="completion-badge" style="color:${badgeColor};background:${badgeBg}">${subjComp}%</span>
        <span class="arrow">▼</span>
      </div>
      <div class="subject-accordion-body">
        ${subj.nudge ? `<div style="font-size:0.75rem;color:var(--text-accent);background:rgba(167,139,250,0.1);padding:8px 12px;border-radius:var(--radius-sm);margin-bottom:12px;display:flex;gap:6px;align-items:flex-start;">
          <span>💡</span><span><strong>실전 지침:</strong> ${subj.nudge}</span>
        </div>` : ''}
        <div class="checklist-items">`;

    for (const item of items) {
      const val = subjData[item.key] || '';
      html += `<div class="checklist-item">
        <span class="checklist-icon">${item.icon}</span>
        <span class="checklist-label">${item.label}</span>
        <div class="checklist-input-group">
          <input type="number" class="checklist-input" 
            data-subject="${subj.id}" data-key="${item.key}"
            value="${val}" min="0" placeholder="0"
            onchange="onInputChange()">
          <span class="checklist-unit">${item.unit}</span>
          <span class="checklist-target">/${item.defaultTarget}</span>
        </div>
      </div>`;
    }

    // Notes
    const notes = record.notes && record.notes[subj.id] ? record.notes[subj.id] : '';
    html += `<textarea class="note-area" data-subject="${subj.id}" data-key="note"
      placeholder="오늘 ${subj.name} 메모..." onchange="onInputChange()">${notes}</textarea>`;

    html += `</div></div></div>`;
  }

  // 3 Essential Checklists for today's pledge
  const chk1 = record.pledge && record.pledge[0] ? 'checked' : '';
  const chk2 = record.pledge && record.pledge[1] ? 'checked' : '';
  const chk3 = record.pledge && record.pledge[2] ? 'checked' : '';

  html += `
  <div class="card" style="margin-top:24px;border:1px solid var(--color-primary);background:rgba(167,139,250,0.03);">
    <div class="section-title" style="margin-bottom:12px;display:flex;align-items:center;gap:6px;">
      🔥 오늘의 실천 서약 <span style="font-size:0.7rem;color:var(--color-danger);">(필수)</span>
    </div>
    <div style="display:flex;flex-direction:column;gap:12px;">
      <label style="display:flex;gap:10px;align-items:flex-start;font-size:0.8rem;color:var(--text-secondary);cursor:pointer;">
        <input type="checkbox" id="pledge0" style="margin-top:2px;accent-color:var(--color-primary);" ${chk1} onchange="onInputChange()">
        <span style="line-height:1.4;">연습장을 세로로 접어 줄 맞춰 식을 전개하고, <strong>계산 실수를 꼼꼼히 역추적</strong>했는가?</span>
      </label>
      <label style="display:flex;gap:10px;align-items:flex-start;font-size:0.8rem;color:var(--text-secondary);cursor:pointer;">
        <input type="checkbox" id="pledge1" style="margin-top:2px;accent-color:var(--color-primary);" ${chk2} onchange="onInputChange()">
        <span style="line-height:1.4;">모르는 문제가 나와도 <strong>해설지에 의존하지 않고 끝까지 자력으로</strong> 물고 늘어졌는가?</span>
      </label>
      <label style="display:flex;gap:10px;align-items:flex-start;font-size:0.8rem;color:var(--text-secondary);cursor:pointer;">
        <input type="checkbox" id="pledge2" style="margin-top:2px;accent-color:var(--color-primary);" ${chk3} onchange="onInputChange()">
        <span style="line-height:1.4;"><strong>이동 후 5분 전 착석 및 스톱워치 대기(마인드셋)</strong>를 철저히 지켰는가?</span>
      </label>
    </div>
  </div>
  <div style="height:80px;"></div> <!-- space for FAB -->
  `;

  el.innerHTML = html;
}

function toggleAccordion(subjectId) {
  const el = document.getElementById('acc-' + subjectId);
  if (el) el.classList.toggle('open');
}

function changeDate(offset) {
  State.selectedDate.setDate(State.selectedDate.getDate() + offset);
  renderDailyInput();
}

function goToToday() {
  State.selectedDate = new Date();
  renderDailyInput();
}

function onInputChange() {
  const fab = document.querySelector('.save-btn');
  if (fab) { fab.classList.remove('saved'); fab.textContent = '💾'; }
}

function saveDailyRecord() {
  const p0 = document.getElementById('pledge0');
  const p1 = document.getElementById('pledge1');
  const p2 = document.getElementById('pledge2');
  
  if (p0 && p1 && p2) {
    if (!p0.checked || !p1.checked || !p2.checked) {
      alert('오늘의 실천 서약(필수) 3가지를 모두 달성하고 체크해야 저장할 수 있습니다!');
      return;
    }
  }

  const ds = dateStr(State.selectedDate);
  if (!State.dailyRecords[ds]) State.dailyRecords[ds] = {};
  const record = State.dailyRecords[ds];
  
  if (p0) {
    record.pledge = [p0.checked, p1.checked, p2.checked];
  }

  // Gather inputs
  document.querySelectorAll('.checklist-input').forEach(input => {
    const subj = input.dataset.subject;
    const key = input.dataset.key;
    const val = parseInt(input.value) || 0;
    if (!record[subj]) record[subj] = {};
    record[subj][key] = val;
  });

  // Gather notes
  if (!record.notes) record.notes = {};
  document.querySelectorAll('.note-area').forEach(ta => {
    const subj = ta.dataset.subject;
    record.notes[subj] = ta.value;
  });

  saveState();
  checkAndAwardBadges();

  const fab = document.querySelector('.save-btn');
  if (fab) { fab.classList.add('saved'); fab.textContent = '✅'; }
  setTimeout(() => {
    if (fab) { fab.classList.remove('saved'); fab.textContent = '💾'; }
  }, 2000);

  showToast('학습 기록이 저장되었습니다!', '💾');
  renderDailyInput();
}

// ─── 3. Progress Tracker ───
function renderProgress() {
  const el = document.getElementById('page-progress');
  const today = new Date();
  const month = monthStr(today);
  const goals = State.monthlyGoals[month];

  let html = '';
  html += `<div class="section-title">📈 ${today.getMonth()+1}월 진행 현황</div>`;
  html += `<p class="section-subtitle">월간 목표 대비 달성률을 확인하세요</p>`;

  // Tab for month selection
  const availableMonths = Object.keys(State.monthlyGoals).sort();
  html += `<div class="tab-group" id="monthTabs">`;
  for (const m of availableMonths) {
    const [y, mo] = m.split('-');
    const active = m === month ? ' active' : '';
    html += `<div class="tab-item${active}" onclick="switchProgressMonth('${m}')">${mo}월</div>`;
  }
  html += `</div>`;

  html += `<div id="progressContent">`;
  html += renderProgressForMonth(month);
  html += `</div>`;

  // Weekly trend
  html += `<div style="margin-top:24px;" class="section-title">📊 최근 7일 학습 추이</div>`;
  html += `<div class="card">`;
  html += renderWeeklyChart();
  html += `</div>`;

  // Unfinished items highlight
  html += `<div style="margin-top:20px;" class="section-title">⚠️ 미진행 사항</div>`;
  html += renderUnfinishedItems(month);

  el.innerHTML = html;
}

function switchProgressMonth(month) {
  document.querySelectorAll('#monthTabs .tab-item').forEach(t => t.classList.remove('active'));
  event.target.classList.add('active');
  document.getElementById('progressContent').innerHTML = renderProgressForMonth(month);
}

function renderProgressForMonth(month) {
  let html = '';
  for (const subj of SUBJECTS) {
    const p = getMonthlyProgress(month, subj.id);
    const goals = State.monthlyGoals[month];
    const goalData = goals ? goals[subj.id] : null;

    html += `<div class="card">
      <div class="card-header">
        <div class="card-title" style="color:${subj.color}">${subj.emoji} ${subj.name}</div>
        <span style="font-size:1.1rem;font-weight:800;color:${p.percent >= 100 ? 'var(--color-success)' : p.percent >= 50 ? 'var(--color-warning)' : 'var(--text-tertiary)'}">${p.percent}%</span>
      </div>
      <div class="progress-bar" style="height:10px;margin-bottom:12px;">
        <div class="progress-fill" style="width:${Math.min(100,p.percent)}%;background:${subj.gradient};"></div>
      </div>`;

    if (goalData && goalData.targets) {
      html += `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;">`;
      const items = DAILY_ITEMS_TEMPLATE[subj.id];
      for (const item of items) {
        const target = goalData.targets[item.key] || 0;
        const current = p.totals ? (p.totals[item.key] || 0) : 0;
        const pct = target > 0 ? Math.min(100, Math.round((current/target)*100)) : 0;
        html += `<div style="padding:8px;background:var(--bg-glass);border-radius:var(--radius-sm);text-align:center;">
          <div style="font-size:0.7rem;color:var(--text-tertiary);margin-bottom:2px;">${item.label}</div>
          <div style="font-size:0.9rem;font-weight:700;">${current}<span style="font-size:0.7rem;color:var(--text-tertiary);">/${target}</span></div>
          <div class="progress-bar" style="height:4px;margin-top:4px;">
            <div class="progress-fill" style="width:${pct}%;background:${subj.color};"></div>
          </div>
        </div>`;
      }
      html += `</div>`;
    }

    if (goalData && goalData.label) {
      html += `<div style="font-size:0.72rem;color:var(--text-tertiary);margin-top:10px;padding:8px;background:var(--bg-glass);border-radius:var(--radius-sm);">
        📋 ${goalData.label}
      </div>`;
    }

    // Edit goal button
    html += `<button class="btn btn-secondary btn-sm" style="margin-top:10px;" onclick="openGoalEditor('${month}','${subj.id}')">✏️ 목표 수정</button>`;

    html += `</div>`;
  }
  return html;
}

function renderWeeklyChart() {
  const today = new Date();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(d);
  }

  const maxH = 120;
  let html = `<div style="display:flex;align-items:flex-end;justify-content:space-around;height:${maxH + 40}px;padding-top:20px;">`;
  for (const d of days) {
    const comp = getDailyCompletion(d);
    const h = Math.max(4, (comp / 100) * maxH);
    const isT = isToday(d);
    const barColor = isT ? 'linear-gradient(180deg,#A78BFA,#7C3AED)' : 'linear-gradient(180deg,rgba(167,139,250,0.4),rgba(124,58,237,0.2))';
    html += `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
      <span style="font-size:0.65rem;color:var(--text-tertiary);font-weight:600;">${comp}%</span>
      <div style="width:28px;height:${h}px;background:${barColor};border-radius:6px 6px 2px 2px;transition:height 0.5s ease;"></div>
      <span style="font-size:0.65rem;color:${isT ? 'var(--text-accent)' : 'var(--text-tertiary)'};font-weight:${isT ? '700':'400'};">${formatShortDate(d)}</span>
    </div>`;
  }
  html += `</div>`;
  return html;
}

function renderUnfinishedItems(month) {
  let html = '<div class="card">';
  let hasUnfinished = false;
  for (const subj of SUBJECTS) {
    const p = getMonthlyProgress(month, subj.id);
    const goals = State.monthlyGoals[month];
    if (!goals || !goals[subj.id]) continue;
    const targets = goals[subj.id].targets;
    const items = DAILY_ITEMS_TEMPLATE[subj.id];
    for (const item of items) {
      const target = targets[item.key] || 0;
      const current = p.totals ? (p.totals[item.key] || 0) : 0;
      if (target > 0 && current < target) {
        hasUnfinished = true;
        const remaining = target - current;
        html += `<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border-color);">
          <span style="font-size:0.9rem;">${subj.emoji}</span>
          <span style="flex:1;font-size:0.8rem;">${subj.name} - ${item.label}</span>
          <span style="font-size:0.75rem;color:var(--color-danger);font-weight:600;">-${remaining}${item.unit}</span>
        </div>`;
      }
    }
  }
  if (!hasUnfinished) {
    html += `<div class="empty-state" style="padding:20px;">
      <div class="empty-state-icon">🎉</div>
      <div class="empty-state-text">모든 항목이 목표를 달성했습니다!</div>
    </div>`;
  }
  html += '</div>';
  return html;
}

// Goal Editor Modal
function openGoalEditor(month, subjectId) {
  const goals = State.monthlyGoals[month];
  if (!goals || !goals[subjectId]) return;
  const goalData = goals[subjectId];
  const subj = SUBJECTS.find(s => s.id === subjectId);
  const items = DAILY_ITEMS_TEMPLATE[subjectId];

  let html = `<div class="modal-title">${subj.emoji} ${subj.name} - ${month.split('-')[1]}월 목표 수정</div>`;
  html += `<div style="margin-bottom:16px;">
    <label style="font-size:0.75rem;color:var(--text-tertiary);display:block;margin-bottom:4px;">목표 설명</label>
    <textarea class="note-area" id="goalLabel" style="min-height:50px;">${goalData.label || ''}</textarea>
  </div>`;

  for (const item of items) {
    const target = goalData.targets[item.key] || 0;
    html += `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
      <span style="font-size:0.85rem;">${item.icon}</span>
      <span style="flex:1;font-size:0.82rem;">${item.label}</span>
      <input type="number" class="checklist-input" id="goal-${item.key}" value="${target}" min="0" style="width:70px;">
      <span style="font-size:0.72rem;color:var(--text-tertiary);">${item.unit}</span>
    </div>`;
  }

  html += `<div class="btn-group" style="margin-top:16px;">
    <button class="btn btn-primary btn-full" onclick="saveGoal('${month}','${subjectId}')">저장</button>
    <button class="btn btn-secondary" onclick="closeModal()">취소</button>
  </div>`;

  openModal(html);
}

function saveGoal(month, subjectId) {
  const items = DAILY_ITEMS_TEMPLATE[subjectId];
  const label = document.getElementById('goalLabel').value;
  State.monthlyGoals[month][subjectId].label = label;
  for (const item of items) {
    const input = document.getElementById('goal-' + item.key);
    if (input) State.monthlyGoals[month][subjectId].targets[item.key] = parseInt(input.value) || 0;
  }
  saveState();
  closeModal();
  showToast('목표가 수정되었습니다!', '✏️');
  renderProgress();
}

// ─── 4. Textbooks ───
function renderTextbooks() {
  const el = document.getElementById('page-textbooks');
  let html = `<div class="section-title">📕 교재 & 커리큘럼 관리</div>`;
  html += `<p class="section-subtitle">과목별 교재 정보 및 처방 기록 (엑셀 데이터 기반)</p>`;

  for (const subj of SUBJECTS) {
    const tb = TEXTBOOKS[subj.id];
    if (!tb) continue;

    html += `<div class="card">
      <div class="card-title" style="color:${subj.color};margin-bottom:14px;">${subj.emoji} ${subj.name}</div>`;

    // Main textbook
    html += `<div class="textbook-card">
      <div class="textbook-type" style="color:var(--color-info);">📖 ${tb.main.type}</div>
      <div class="textbook-name">${tb.main.name}</div>
    </div>`;

    // Sub textbook
    html += `<div class="textbook-card">
      <div class="textbook-type" style="color:var(--color-warning);">📝 ${tb.sub.type}</div>
      <div class="textbook-name">${tb.sub.name}</div>
    </div>`;

    // Exam textbook
    html += `<div class="textbook-card">
      <div class="textbook-type" style="color:var(--color-danger);">🎯 ${tb.exam.type}</div>
      <div class="textbook-name">${tb.exam.name}</div>
    </div>`;

    // Note/prescription
    if (tb.note) {
      html += `<div class="textbook-note">${tb.note}</div>`;
    }

    html += `</div>`;
  }

  el.innerHTML = html;
}

// ─── 5. Exam ───
function renderExam() {
  const el = document.getElementById('page-exam');
  const today = new Date();
  let html = `<div class="section-title">🎯 시험 대비</div>`;

  // D-day cards
  for (const exam of EXAM_SCHEDULE) {
    const examDate = new Date(exam.startDate);
    const diff = Math.ceil((examDate - today) / (1000*60*60*24));
    const ddayText = diff > 0 ? `D-${diff}` : diff === 0 ? 'D-Day!' : `D+${Math.abs(diff)}`;

    html += `<div class="dday-card">
      <div class="dday-label">${exam.name}</div>
      <div class="dday-value">${ddayText}</div>
      <div class="dday-exam-name">${exam.startDate.slice(5).replace('-','/')} ~ ${exam.endDate.slice(5).replace('-','/')}</div>
    </div>`;
  }

  // Subject grade analysis (read-only from Excel)
  html += `<div class="section-title" style="margin-top:20px;">📊 과목별 등급 분석</div>`;
  html += `<div class="analysis-badge">📋 엑셀 데이터 기반 (읽기 전용)</div>`;

  for (const subj of SUBJECTS) {
    const analysis = ANALYSIS_DATA.subjects[subj.id];
    if (!analysis) continue;

    const gradeNum = Math.floor(parseFloat(analysis.currentGrade));
    const gradeClass = `grade-${Math.min(5, gradeNum)}`;

    html += `<div class="analysis-card">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="font-size:1.2rem;">${subj.emoji}</span>
          <span style="font-weight:600;color:${subj.color};">${subj.name}</span>
        </div>
        <!-- <div style="display:flex;gap:6px;">
          <span class="grade-badge ${gradeClass}">현재 ${analysis.currentGrade}</span>
          <span class="grade-badge grade-2">목표 ${analysis.expectedGrade}</span>
        </div> -->
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <div style="padding:8px;background:rgba(74,222,128,0.06);border-radius:var(--radius-sm);">
          <div style="font-size:0.68rem;color:var(--color-success);font-weight:600;margin-bottom:3px;">💪 강점</div>
          <div style="font-size:0.72rem;color:var(--text-secondary);line-height:1.4;">${analysis.strength}</div>
        </div>
        <div style="padding:8px;background:rgba(248,113,113,0.06);border-radius:var(--radius-sm);">
          <div style="font-size:0.68rem;color:var(--color-danger);font-weight:600;margin-bottom:3px;">⚠️ 약점</div>
          <div style="font-size:0.72rem;color:var(--text-secondary);line-height:1.4;">${analysis.weakness}</div>
        </div>
      </div>
      <div style="margin-top:8px;font-size:0.72rem;color:var(--text-tertiary);padding:6px 8px;background:var(--bg-glass);border-radius:var(--radius-sm);">
        💊 <strong>처방:</strong> ${analysis.prescription}
      </div>
    </div>`;
  }

  // Overall analysis
  html += `<div class="card" style="margin-top:16px;">
    <div class="card-title">🔮 종합 예측</div>
    <div style="margin-top:12px;">
      <div style="font-size:0.8rem;color:var(--text-secondary);line-height:1.6;margin-bottom:12px;">
        <strong style="color:var(--color-success);">낙관적:</strong> ${ANALYSIS_DATA.predictions.optimistic}
      </div>
      <div style="font-size:0.8rem;color:var(--text-secondary);line-height:1.6;margin-bottom:12px;">
        <strong style="color:var(--color-info);">현실적:</strong> ${ANALYSIS_DATA.predictions.realistic}
      </div>
      <div style="font-size:0.8rem;color:var(--text-secondary);line-height:1.6;">
        <strong style="color:var(--color-warning);">핵심:</strong> ${ANALYSIS_DATA.predictions.keyFactor}
      </div>
    </div>
  </div>`;

  el.innerHTML = html;
}

// ─── 6. Stats & Report ───
function renderStats() {
  const el = document.getElementById('page-stats');
  const today = new Date();
  const month = monthStr(today);
  const totalDays = getTotalRecordDays();
  const streak = getStreak();

  let html = `<div class="section-title">📊 학습 통계 리포트</div>`;
  html += `<p class="section-subtitle">${STUDENT.name}의 학습 데이터 종합 분석</p>`;

  // Export button
  html += `<div style="margin-bottom:16px;">
    <button class="btn btn-primary btn-sm" onclick="printReport()">🖨️ 리포트 인쇄 / PDF 저장</button>
  </div>`;

  // Overall stats card
  html += `<div class="card">
    <div class="card-title">📈 종합 통계</div>
    <div class="stat-row">
      <span class="stat-label">총 학습일</span>
      <span class="stat-value">${totalDays}일</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">현재 연속 학습</span>
      <span class="stat-value">${streak}일</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">획득 뱃지</span>
      <span class="stat-value">${State.badges.length}개</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">최고 연속 기록</span>
      <span class="stat-value">${getMaxStreak()}일</span>
    </div>
  </div>`;

  // Per-subject stats
  html += `<div class="section-title" style="margin-top:20px;">📚 과목별 통계 (${today.getMonth()+1}월)</div>`;

  for (const subj of SUBJECTS) {
    const p = getMonthlyProgress(month, subj.id);
    const dailyAvg = getSubjectDailyAverage(month, subj.id);

    html += `<div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
        <div class="card-title" style="color:${subj.color};">${subj.emoji} ${subj.name}</div>
        <span style="font-size:1.1rem;font-weight:800;">${p.percent}%</span>
      </div>
      <div class="progress-bar" style="height:8px;margin-bottom:10px;">
        <div class="progress-fill" style="width:${Math.min(100,p.percent)}%;background:${subj.gradient};"></div>
      </div>`;

    const items = DAILY_ITEMS_TEMPLATE[subj.id];
    html += `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:6px;">`;
    for (const item of items) {
      const avg = dailyAvg[item.key] || 0;
      html += `<div style="text-align:center;padding:6px;background:var(--bg-glass);border-radius:var(--radius-sm);">
        <div style="font-size:0.65rem;color:var(--text-tertiary);">${item.label}</div>
        <div style="font-size:0.82rem;font-weight:600;">일평균 ${avg.toFixed(1)}</div>
      </div>`;
    }
    html += `</div></div>`;
  }

  // 30-day heatmap
  html += `<div class="section-title" style="margin-top:20px;">🗓️ 최근 30일 학습 히트맵</div>`;
  html += `<div class="card">`;
  html += renderHeatmap();
  html += `</div>`;

  el.innerHTML = html;
}

function getMaxStreak() {
  const dates = Object.keys(State.dailyRecords)
    .filter(k => getDailyCompletion(new Date(k)) > 0)
    .sort();
  if (dates.length === 0) return 0;
  let max = 1, current = 1;
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i-1]);
    const curr = new Date(dates[i]);
    const diff = (curr - prev) / (1000*60*60*24);
    if (diff === 1) {
      current++;
      max = Math.max(max, current);
    } else {
      current = 1;
    }
  }
  return max;
}

function getSubjectDailyAverage(month, subjectId) {
  const items = DAILY_ITEMS_TEMPLATE[subjectId];
  const totals = {};
  let dayCount = 0;
  for (const key of items.map(i => i.key)) totals[key] = 0;

  for (const dateKey in State.dailyRecords) {
    if (dateKey.startsWith(month)) {
      const subjData = State.dailyRecords[dateKey][subjectId];
      if (subjData) {
        dayCount++;
        for (const key in totals) {
          totals[key] += (subjData[key] || 0);
        }
      }
    }
  }

  const avg = {};
  for (const key in totals) {
    avg[key] = dayCount > 0 ? totals[key] / dayCount : 0;
  }
  return avg;
}

function renderHeatmap() {
  const today = new Date();
  let html = `<div style="display:flex;flex-wrap:wrap;gap:3px;">`;
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const comp = getDailyCompletion(d);
    let bg;
    if (comp === 0) bg = 'rgba(255,255,255,0.04)';
    else if (comp < 30) bg = 'rgba(167,139,250,0.15)';
    else if (comp < 60) bg = 'rgba(167,139,250,0.3)';
    else if (comp < 90) bg = 'rgba(167,139,250,0.5)';
    else bg = 'rgba(167,139,250,0.75)';

    html += `<div style="width:24px;height:24px;border-radius:4px;background:${bg};display:flex;align-items:center;justify-content:center;font-size:0.55rem;color:var(--text-tertiary);" title="${dateStr(d)}: ${comp}%">${d.getDate()}</div>`;
  }
  html += `</div>`;
  html += `<div style="display:flex;align-items:center;gap:6px;margin-top:8px;justify-content:flex-end;">
    <span style="font-size:0.6rem;color:var(--text-tertiary);">적음</span>
    <div style="width:12px;height:12px;border-radius:2px;background:rgba(167,139,250,0.15);"></div>
    <div style="width:12px;height:12px;border-radius:2px;background:rgba(167,139,250,0.3);"></div>
    <div style="width:12px;height:12px;border-radius:2px;background:rgba(167,139,250,0.5);"></div>
    <div style="width:12px;height:12px;border-radius:2px;background:rgba(167,139,250,0.75);"></div>
    <span style="font-size:0.6rem;color:var(--text-tertiary);">많음</span>
  </div>`;
  return html;
}

function printReport() {
  window.print();
}

// ─── 7. Badges ───
function renderBadges() {
  const el = document.getElementById('page-badges');
  const earnedIds = State.badges.map(b => b.id);

  let html = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
    <div class="section-title" style="margin-bottom:0;">🏆 보상 & 뱃지</div>
    <button class="btn btn-secondary btn-sm" onclick="resetBadges()" title="학습 기록과 뱃지를 모두 초기화합니다">🔄 앱 데이터 초기화</button>
  </div>`;
  html += `<p class="section-subtitle">학습 목표를 달성하고 뱃지를 수집하세요!</p>`;

  html += `<div style="display:flex;gap:12px;margin-bottom:20px;">
    <div class="card" style="flex:1;text-align:center;">
      <div style="font-size:2rem;font-weight:900;color:var(--text-accent);">${State.badges.length}</div>
      <div style="font-size:0.75rem;color:var(--text-tertiary);">획득 뱃지</div>
    </div>
    <div class="card" style="flex:1;text-align:center;">
      <div style="font-size:2rem;font-weight:900;color:var(--text-tertiary);">${BADGE_DEFINITIONS.length - State.badges.length}</div>
      <div style="font-size:0.75rem;color:var(--text-tertiary);">잠금 뱃지</div>
    </div>
  </div>`;

  html += `<div class="badge-grid">`;
  for (const badge of BADGE_DEFINITIONS) {
    const earned = earnedIds.includes(badge.id);
    const earnedBadge = State.badges.find(b => b.id === badge.id);
    html += `<div class="badge-item ${earned ? 'earned' : 'locked'}">
      <span class="badge-icon">${badge.icon}</span>
      <div class="badge-name">${badge.name}</div>
      <div class="badge-desc">${badge.description}</div>
      ${earned && earnedBadge ? `<div class="badge-date">${earnedBadge.earnedAt.slice(0,10)}</div>` : ''}
    </div>`;
  }
  html += `</div>`;

  el.innerHTML = html;
}

function resetBadges() {
  if (confirm('뱃지를 포함한 모든 학습 기록을 초기화하시겠습니까?\n(학습 기록이 남아있으면 뱃지가 다시 자동으로 부여됩니다)')) {
    State.badges = [];
    State.dailyRecords = {};
    saveState();
    renderBadges();
    showToast('모든 데이터가 초기화되었습니다.', '🔄');
  }
}

// ─── Badge Checking ───
function checkAndAwardBadges() {
  const earnedIds = State.badges.map(b => b.id);
  const now = new Date().toISOString();
  let newBadges = [];

  for (const badge of BADGE_DEFINITIONS) {
    if (earnedIds.includes(badge.id)) continue;

    let earned = false;
    switch (badge.condition) {
      case 'first_record':
        earned = getTotalRecordDays() >= 1;
        break;
      case 'streak':
        earned = getStreak() >= badge.value;
        break;
      case 'daily_perfect':
        earned = getDailyCompletion(new Date()) === 100;
        break;
      case 'daily_perfect_count': {
        let count = 0;
        for (const dk in State.dailyRecords) {
          if (getDailyCompletion(new Date(dk)) === 100) count++;
        }
        earned = count >= badge.value;
        break;
      }
      case 'weekly_90': {
        // Check if current week avg >= 90%
        const today = new Date();
        let weekTotal = 0;
        for (let i = 0; i < 7; i++) {
          const d = new Date(today);
          d.setDate(d.getDate() - i);
          weekTotal += getDailyCompletion(d);
        }
        earned = (weekTotal / 7) >= 90;
        break;
      }
      case 'monthly_master': {
        const month = monthStr(new Date());
        let allDone = true;
        for (const subj of SUBJECTS) {
          if (getMonthlyProgress(month, subj.id).percent < 100) { allDone = false; break; }
        }
        earned = allDone && getTotalRecordDays() > 0;
        break;
      }
      case 'subject_master': {
        const month = monthStr(new Date());
        for (const subj of SUBJECTS) {
          if (getMonthlyProgress(month, subj.id).percent >= 100) { earned = true; break; }
        }
        break;
      }
      case 'total_records':
        earned = getTotalRecordDays() >= badge.value;
        break;
      case 'early_bird': {
        const hour = new Date().getHours();
        earned = hour < 6 && getTotalRecordDays() > 0;
        break;
      }
      case 'night_owl': {
        const hour = new Date().getHours();
        earned = hour >= 0 && hour < 3 && getTotalRecordDays() > 0;
        break;
      }
      case 'comeback': {
        const dates = Object.keys(State.dailyRecords).sort();
        if (dates.length >= 2) {
          for (let i = 1; i < dates.length; i++) {
            const diff = (new Date(dates[i]) - new Date(dates[i-1])) / (1000*60*60*24);
            if (diff >= 3) { earned = true; break; }
          }
        }
        break;
      }
    }

    if (earned) {
      State.badges.push({ id: badge.id, earnedAt: now });
      newBadges.push(badge);
    }
  }

  if (newBadges.length > 0) {
    saveState();
    for (const b of newBadges) {
      showToast(`새 뱃지 획득! ${b.icon} ${b.name}`, '🏆');
    }
  }
}

// ─── Modal ───
function openModal(html) {
  document.getElementById('modalContent').innerHTML = html;
  document.getElementById('modalOverlay').classList.add('active');
}

function closeModal(e) {
  if (e && e.target !== document.getElementById('modalOverlay')) return;
  document.getElementById('modalOverlay').classList.remove('active');
}

// Close modal when called without event
function closeModal(e) {
  if (!e || e.target === document.getElementById('modalOverlay')) {
    document.getElementById('modalOverlay').classList.remove('active');
  }
}

// ─── Data Export / Import ───
function exportData() {
  const data = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    student: STUDENT,
    dailyRecords: State.dailyRecords,
    monthlyGoals: State.monthlyGoals,
    badges: State.badges
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `주한이_학습기록_${dateStr(new Date())}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('데이터가 내보내기 되었습니다!', '💾');
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      if (data.dailyRecords) State.dailyRecords = data.dailyRecords;
      if (data.monthlyGoals) State.monthlyGoals = data.monthlyGoals;
      if (data.badges) State.badges = data.badges;
      saveState();
      showToast('데이터를 성공적으로 가져왔습니다!', '📂');
      navigate(State.currentPage);
    } catch (err) {
      showToast('파일을 읽을 수 없습니다.', '❌');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// ─── Custom Event Management ───
function showAddEventModal() {
  const html = `
    <div style="padding:20px;width:100%;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
        <h3 style="margin:0;font-size:1.1rem;">일정 추가하기</h3>
        <button class="header-btn" onclick="closeModal()" style="font-size:1.2rem;">✕</button>
      </div>
      
      <div style="margin-bottom:15px;">
        <label style="display:block;margin-bottom:6px;font-size:0.8rem;color:var(--text-secondary);">날짜</label>
        <input type="date" id="eventDate" class="edit-input" style="width:100%;" value="${dateStr(new Date())}">
      </div>
      
      <div style="margin-bottom:15px;">
        <label style="display:block;margin-bottom:6px;font-size:0.8rem;color:var(--text-secondary);">일정 아이콘 및 이름 (예: 📚 인강 1차 완강)</label>
        <input type="text" id="eventName" class="edit-input" style="width:100%;" placeholder="예: 📚 선행교재 오답종결">
      </div>
      
      <button class="btn btn-primary" style="width:100%;margin-top:10px;" onclick="saveCustomEvent()">저장하기</button>
    </div>
  `;
  openModal(html);
}

function saveCustomEvent() {
  const date = document.getElementById('eventDate').value;
  const name = document.getElementById('eventName').value;
  
  if (!date || !name.trim()) {
    alert('날짜와 일정 이름을 모두 입력해주세요.');
    return;
  }
  
  if (!State.customEvents) State.customEvents = [];
  
  const newEvent = {
    id: 'custom_' + Date.now(),
    date: date,
    label: name.trim(),
    type: 'custom'
  };
  
  State.customEvents.push(newEvent);
  saveState();
  closeModal();
  renderPage(State.currentPage);
  showToast('새 일정이 추가되었습니다.', '✅');
}

function deleteCustomEvent(id) {
  if (confirm('이 일정을 삭제하시겠습니까?')) {
    if (!State.customEvents) return;
    State.customEvents = State.customEvents.filter(e => e.id !== id);
    saveState();
    renderPage(State.currentPage);
    showToast('일정이 삭제되었습니다.', '🗑️');
  }
}


// ─── Keyboard shortcut ───
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 's') {
    e.preventDefault();
    if (State.currentPage === 'daily') saveDailyRecord();
  }
});

// ─── Start ───
document.addEventListener('DOMContentLoaded', init);
