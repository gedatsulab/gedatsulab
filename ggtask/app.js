(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    gasUrl: 'ggtask_gas_url',
    apiToken: 'ggtask_api_token',
    museUrl: 'ggtask_muse_url',
    activeListId: 'ggtask_active_list_id'
  };

  const DEFAULT_MUSE_URL = 'https://muse.ai/';
  const REMIND_LINE_REGEX = /^\[Remind:\s*(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2})\](?:\r?\n)?/;
  const REMIND_VALUE_REGEX = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;

  /**
   * Parse Google Tasks notes into { remindAt, bodyNotes }.
   */
  function parseTaskNotes(rawNotes) {
    const normalized = typeof rawNotes === 'string' ? rawNotes.replace(/\r\n/g, '\n') : '';
    const match = normalized.match(REMIND_LINE_REGEX);
    if (!match) {
      return { remindAt: null, bodyNotes: normalized };
    }
    return {
      remindAt: match[1].replace(/\s+/, ' '),
      bodyNotes: normalized.slice(match[0].length)
    };
  }

  /**
   * Build structured Google Tasks notes using only [Remind: YYYY-MM-DD HH:mm] on line 1.
   */
  function buildTaskNotes(remindAt, bodyNotes) {
    let body = typeof bodyNotes === 'string' ? bodyNotes.replace(/\r\n/g, '\n') : '';
    while (REMIND_LINE_REGEX.test(body)) {
      body = body.replace(REMIND_LINE_REGEX, '');
    }

    const cleanRemind = remindAt === null || remindAt === undefined
      ? ''
      : String(remindAt).trim().replace(/\s+/, ' ');

    if (!cleanRemind) {
      return body;
    }
    if (!REMIND_VALUE_REGEX.test(cleanRemind)) {
      throw new Error('Invalid remindAt format. Expected YYYY-MM-DD HH:mm');
    }
    return body ? `[Remind: ${cleanRemind}]\n${body}` : `[Remind: ${cleanRemind}]`;
  }

  /**
   * Convert "YYYY-MM-DD HH:mm" -> "YYYY-MM-DDTHH:mm" for <input type="datetime-local">.
   */
  function toDatetimeLocalValue(remindAt) {
    if (!remindAt) return '';
    const clean = String(remindAt).trim().replace(/\s+/, ' ');
    if (!REMIND_VALUE_REGEX.test(clean)) return '';
    return clean.replace(' ', 'T');
  }

  /**
   * Convert "YYYY-MM-DDTHH:mm[:ss]" -> "YYYY-MM-DD HH:mm".
   */
  function fromDatetimeLocalValue(value) {
    if (!value) return null;
    const trimmed = String(value).trim();
    if (!trimmed) return null;
    const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
    if (!match) return null;
    return `${match[1]} ${match[2]}`;
  }

  /**
   * Extract "YYYY-MM-DD" from Google Tasks ISO 8601 due string.
   */
  function extractDueDateStr(dueIso) {
    if (!dueIso) return '';
    const match = String(dueIso).match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : '';
  }

  /**
   * Current date string in JST (YYYY-MM-DD).
   */
  function getTodayJstDateStr(now) {
    const date = now instanceof Date ? now : new Date();
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date);
  }

  /**
   * Current timestamp string in JST (YYYY-MM-DD HH:mm).
   */
  function getNowJstString(now) {
    const date = now instanceof Date ? now : new Date();
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).formatToParts(date);
    const map = {};
    for (const part of parts) {
      map[part.type] = part.value;
    }
    return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}`;
  }

  /**
   * Compare task positions lexicographically as Google Tasks specifies.
   */
  function comparePositions(a, b) {
    const pa = a.position || '';
    const pb = b.position || '';
    if (pa < pb) return -1;
    if (pa > pb) return 1;
    return String(a.id || '').localeCompare(String(b.id || ''));
  }

  /**
   * Build nested task tree from flat Google Tasks array.
   * Orphan subtasks (whose parent was completed/deleted) fall back to root level.
   */
  function buildTaskTree(tasks) {
    const list = Array.isArray(tasks) ? tasks : [];
    const nodeMap = new Map();

    for (const task of list) {
      const parsed = parseTaskNotes(task.notes || '');
      nodeMap.set(task.id, {
        ...task,
        remindAt: task.remindAt !== undefined ? task.remindAt : parsed.remindAt,
        bodyNotes: task.bodyNotes !== undefined ? task.bodyNotes : parsed.bodyNotes,
        children: []
      });
    }

    const roots = [];
    for (const node of nodeMap.values()) {
      if (node.parent && nodeMap.has(node.parent) && node.parent !== node.id) {
        nodeMap.get(node.parent).children.push(node);
      } else {
        roots.push(node);
      }
    }

    function sortRecursive(nodes) {
      nodes.sort(comparePositions);
      for (const n of nodes) {
        if (n.children.length > 0) {
          sortRecursive(n.children);
        }
      }
    }
    sortRecursive(roots);

    return roots;
  }

  /**
   * Format date strings for compact badge display.
   */
  function formatDueBadgeText(dueDateStr) {
    if (!dueDateStr) return '';
    const parts = dueDateStr.split('-');
    if (parts.length !== 3) return dueDateStr;
    return `${Number(parts[1])}/${Number(parts[2])}`;
  }

  function formatRemindBadgeText(remindAt) {
    if (!remindAt) return '';
    const match = remindAt.match(/^\d{4}-(\d{2})-(\d{2}) (\d{2}:\d{2})$/);
    if (!match) return remindAt;
    return `${Number(match[1])}/${Number(match[2])} ${match[3]}`;
  }

  /**
   * Generate an immediate sync instruction prompt for Meta Muse.
   */
  function generateMuseSyncPrompt({ listTitle, tasks, sessionChanges, nowJst }) {
    const list = Array.isArray(tasks) ? tasks : [];
    const remindTasks = list.filter((t) => Boolean(t.remindAt));
    const changes = Array.isArray(sessionChanges) ? sessionChanges : [];
    const timestamp = nowJst || getNowJstString();

    const lines = [
      `Meta Muse へ：Google Tasks の最新状態を確認し、リマインダーを今すぐ同期してください（実行時刻: ${timestamp} JST）。`,
      '',
      '【重要ルール】',
      '1. Google Tasks コネクタは読み取り専用として使用し、Google Tasks のタスク本文や notes（[Remind: ...] タグ等）は絶対に書き換えないでください。',
      '2. Muse 側のリマインダーはタイトルに [TaskID: <id>] を含めて管理し、以下の突合を冪等に実行してください：',
      '   - [Remind: YYYY-MM-DD HH:mm] を持つ未完了タスクで対応リマインダーがない → 指定日時（JST）で新規作成',
      '   - 対応リマインダーがあるが日時またはタイトルが変わっている → 最新値で上書き更新',
      '   - 完了・削除済み、または [Remind:] が解除されたタスクに対応する [TaskID: ...] リマインダーが残っている → 削除'
    ];

    if (listTitle) {
      lines.push('', `【対象リスト】${listTitle}`);
    }

    lines.push('', '【現在 [Remind:] が設定されている未完了タスク】');
    if (remindTasks.length === 0) {
      lines.push('- （なし）');
    } else {
      for (const task of remindTasks) {
        const dueStr = extractDueDateStr(task.due);
        const dueInfo = dueStr ? ` / 期限: ${dueStr}` : '';
        lines.push(`- [TaskID: ${task.id}] ${task.title} | Remind: ${task.remindAt} JST${dueInfo}`);
      }
    }

    if (changes.length > 0) {
      lines.push('', '【直近の操作履歴（同期確認対象）】');
      for (const ch of changes.slice(-15)) {
        const detail = ch.remindAt ? `Remind: ${ch.remindAt}` : 'Remindなし/解除';
        lines.push(`- [${ch.type}] [TaskID: ${ch.id}] ${ch.title} (${detail})`);
      }
    }

    return lines.join('\n');
  }

  // Export pure helpers when running under Node.js for unit tests
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      DEFAULT_MUSE_URL,
      parseTaskNotes,
      buildTaskNotes,
      toDatetimeLocalValue,
      fromDatetimeLocalValue,
      extractDueDateStr,
      getTodayJstDateStr,
      getNowJstString,
      buildTaskTree,
      formatDueBadgeText,
      formatRemindBadgeText,
      generateMuseSyncPrompt
    };
  }

  // Stop here when loaded outside browser DOM (e.g. Node unit tests)
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }

  // --- Browser Application Runtime ---

  const state = {
    taskLists: [],
    activeListId: localStorage.getItem(STORAGE_KEYS.activeListId) || '',
    tasks: [],
    editingTaskId: null,
    subtaskParent: null, // { id, title }
    sessionChanges: [],
    inFlightRefresh: null,
    lastRefreshAt: 0
  };

  const els = {
    syncStatus: document.getElementById('sync-status'),
    syncStatusText: document.getElementById('sync-status-text'),
    btnRefresh: document.getElementById('btn-refresh'),
    btnMuseSync: document.getElementById('btn-muse-sync'),
    btnSettings: document.getElementById('btn-settings'),
    listTabs: document.getElementById('list-tabs'),
    bannerArea: document.getElementById('banner-area'),
    taskList: document.getElementById('task-list'),
    emptyState: document.getElementById('empty-state'),
    emptyStateText: document.getElementById('empty-state-text'),
    quickAddForm: document.getElementById('quick-add-form'),
    subtaskIndicator: document.getElementById('subtask-indicator'),
    subtaskIndicatorText: document.getElementById('subtask-indicator-text'),
    btnCancelSubtask: document.getElementById('btn-cancel-subtask'),
    quickTitle: document.getElementById('quick-title'),
    btnQuickAdd: document.getElementById('btn-quick-add'),
    quickDue: document.getElementById('quick-due'),
    btnClearQuickDue: document.getElementById('btn-clear-quick-due'),
    quickRemind: document.getElementById('quick-remind'),
    btnClearQuickRemind: document.getElementById('btn-clear-quick-remind'),
    editModal: document.getElementById('edit-modal'),
    editForm: document.getElementById('edit-form'),
    editTitle: document.getElementById('edit-title'),
    editDue: document.getElementById('edit-due'),
    btnClearEditDue: document.getElementById('btn-clear-edit-due'),
    editRemind: document.getElementById('edit-remind'),
    btnClearEditRemind: document.getElementById('btn-clear-edit-remind'),
    editNotes: document.getElementById('edit-notes'),
    editSubtaskRow: document.getElementById('edit-subtask-row'),
    btnAddSubtaskFromEdit: document.getElementById('btn-add-subtask-from-edit'),
    btnDeleteTask: document.getElementById('btn-delete-task'),
    btnCloseEdit: document.getElementById('btn-close-edit'),
    btnCancelEdit: document.getElementById('btn-cancel-edit'),
    settingsModal: document.getElementById('settings-modal'),
    settingsForm: document.getElementById('settings-form'),
    settingGasUrl: document.getElementById('setting-gas-url'),
    settingApiToken: document.getElementById('setting-api-token'),
    btnToggleToken: document.getElementById('btn-toggle-token'),
    settingMuseUrl: document.getElementById('setting-muse-url'),
    settingsError: document.getElementById('settings-error'),
    btnCloseSettings: document.getElementById('btn-close-settings'),
    btnCancelSettings: document.getElementById('btn-cancel-settings'),
    toastContainer: document.getElementById('toast-container')
  };

  function getSettings() {
    const gasUrl = (localStorage.getItem(STORAGE_KEYS.gasUrl) || '').trim();
    const apiToken = (localStorage.getItem(STORAGE_KEYS.apiToken) || '').trim();
    const rawMuseUrl = (localStorage.getItem(STORAGE_KEYS.museUrl) || '').trim();
    return {
      gasUrl,
      apiToken,
      museUrl: rawMuseUrl || DEFAULT_MUSE_URL
    };
  }

  function saveSettings({ gasUrl, apiToken, museUrl }) {
    localStorage.setItem(STORAGE_KEYS.gasUrl, gasUrl.trim());
    localStorage.setItem(STORAGE_KEYS.apiToken, apiToken.trim());
    localStorage.setItem(STORAGE_KEYS.museUrl, (museUrl || '').trim() || DEFAULT_MUSE_URL);
  }

  function hasRequiredSettings() {
    const s = getSettings();
    return Boolean(s.gasUrl && s.apiToken);
  }

  function setSyncStatus(mode, text) {
    els.syncStatus.classList.remove('is-ok', 'is-loading', 'is-error');
    if (mode === 'ok') els.syncStatus.classList.add('is-ok');
    if (mode === 'loading') els.syncStatus.classList.add('is-loading');
    if (mode === 'error') els.syncStatus.classList.add('is-error');
    els.syncStatusText.textContent = text;
    els.btnRefresh.classList.toggle('is-spinning', mode === 'loading');
  }

  function showToast(message, options = {}) {
    const toast = document.createElement('div');
    toast.className = 'toast' + (options.isError ? ' is-error' : '');

    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    toast.appendChild(textSpan);

    if (options.linkUrl && options.linkLabel) {
      const link = document.createElement('a');
      link.className = 'toast-link';
      link.href = options.linkUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = options.linkLabel;
      toast.appendChild(link);
    }

    els.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, options.duration || 4200);
  }

  function showBanner(message, { isError = false, actionLabel = '', onAction = null } = {}) {
    els.bannerArea.innerHTML = '';
    els.bannerArea.className = 'banner-area' + (isError ? ' is-error' : '');
    const text = document.createElement('span');
    text.textContent = message;
    els.bannerArea.appendChild(text);

    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'banner-btn';
      btn.textContent = actionLabel;
      btn.addEventListener('click', onAction);
      els.bannerArea.appendChild(btn);
    }
    els.bannerArea.hidden = false;
  }

  function hideBanner() {
    els.bannerArea.hidden = true;
    els.bannerArea.innerHTML = '';
  }

  /**
   * Call GAS Web App with cache completely disabled and CORS-safe text/plain JSON POST.
   */
  async function callGasApi(payload, overrideSettings = null) {
    const settings = overrideSettings || getSettings();
    if (!settings.gasUrl || !settings.apiToken) {
      const err = new Error('接続設定が未入力です');
      err.status = 401;
      throw err;
    }

    const res = await fetch(settings.gasUrl, {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        ...payload,
        token: settings.apiToken
      })
    });

    if (!res.ok) {
      const err = new Error(`HTTPエラー (${res.status})`);
      err.status = res.status;
      throw err;
    }

    const data = await res.json();
    if (!data || !data.ok) {
      const err = new Error((data && data.error) || 'APIエラー');
      err.status = (data && data.status) || 500;
      throw err;
    }
    return data;
  }

  function recordSessionChange(type, task) {
    if (!task || !task.id) return;
    state.sessionChanges.push({
      type,
      id: task.id,
      title: task.title || '',
      remindAt: task.remindAt || null
    });
    if (state.sessionChanges.length > 50) {
      state.sessionChanges = state.sessionChanges.slice(-50);
    }
  }

  function renderTabs() {
    els.listTabs.innerHTML = '';
    for (const list of state.taskLists) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      const isActive = list.id === state.activeListId;
      btn.className = 'list-tab' + (isActive ? ' is-active' : '');
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      btn.textContent = list.title || '無題リスト';
      btn.addEventListener('click', () => {
        if (list.id === state.activeListId) return;
        state.activeListId = list.id;
        localStorage.setItem(STORAGE_KEYS.activeListId, list.id);
        setSubtaskParent(null);
        renderTabs();
        refreshTasks({ silent: false });
      });
      els.listTabs.appendChild(btn);
    }
  }

  function createSvgIcon(type) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '12');
    svg.setAttribute('height', '12');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    if (type === 'calendar') {
      const rect = document.createElementNS(svgNS, 'rect');
      rect.setAttribute('x', '3');
      rect.setAttribute('y', '4');
      rect.setAttribute('width', '18');
      rect.setAttribute('height', '18');
      rect.setAttribute('rx', '2');
      const l1 = document.createElementNS(svgNS, 'line');
      l1.setAttribute('x1', '16'); l1.setAttribute('y1', '2'); l1.setAttribute('x2', '16'); l1.setAttribute('y2', '6');
      const l2 = document.createElementNS(svgNS, 'line');
      l2.setAttribute('x1', '8'); l2.setAttribute('y1', '2'); l2.setAttribute('x2', '8'); l2.setAttribute('y2', '6');
      const l3 = document.createElementNS(svgNS, 'line');
      l3.setAttribute('x1', '3'); l3.setAttribute('y1', '10'); l3.setAttribute('x2', '21'); l3.setAttribute('y2', '10');
      svg.append(rect, l1, l2, l3);
    } else if (type === 'bell') {
      const p1 = document.createElementNS(svgNS, 'path');
      p1.setAttribute('d', 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9');
      const p2 = document.createElementNS(svgNS, 'path');
      p2.setAttribute('d', 'M13.73 21a2 2 0 0 1-3.46 0');
      svg.append(p1, p2);
    } else if (type === 'check') {
      svg.setAttribute('width', '14');
      svg.setAttribute('height', '14');
      const poly = document.createElementNS(svgNS, 'polyline');
      poly.setAttribute('points', '20 6 9 17 4 12');
      svg.appendChild(poly);
    }
    return svg;
  }

  function renderTaskNode(node, todayJst, isSubtask) {
    const li = document.createElement('li');
    li.className = 'task-item';

    const card = document.createElement('div');
    card.className = 'task-card';
    card.dataset.taskId = node.id;

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'task-check-btn';
    checkBtn.setAttribute('aria-label', `${node.title} を完了にする`);
    checkBtn.appendChild(createSvgIcon('check'));
    checkBtn.addEventListener('click', () => handleCompleteTask(node, card));

    const main = document.createElement('div');
    main.className = 'task-main';
    main.addEventListener('click', () => openEditModal(node.id));

    const titleEl = document.createElement('div');
    titleEl.className = 'task-title';
    titleEl.textContent = node.title;
    main.appendChild(titleEl);

    const dueStr = extractDueDateStr(node.due);
    const hasMeta = Boolean(dueStr || node.remindAt);
    if (hasMeta) {
      const metaEl = document.createElement('div');
      metaEl.className = 'task-meta';

      if (dueStr) {
        const dueBadge = document.createElement('span');
        const isOverdueOrToday = dueStr <= todayJst;
        dueBadge.className = 'badge badge-due' + (isOverdueOrToday ? ' is-overdue' : '');
        dueBadge.title = `本来の期限: ${dueStr}`;
        dueBadge.appendChild(createSvgIcon('calendar'));
        const span = document.createElement('span');
        span.textContent = `期限 ${formatDueBadgeText(dueStr)}`;
        dueBadge.appendChild(span);
        metaEl.appendChild(dueBadge);
      }

      if (node.remindAt) {
        const remindBadge = document.createElement('span');
        remindBadge.className = 'badge badge-remind';
        remindBadge.title = `通知日時 (JST): ${node.remindAt}`;
        remindBadge.appendChild(createSvgIcon('bell'));
        const span = document.createElement('span');
        span.textContent = `通知 ${formatRemindBadgeText(node.remindAt)}`;
        remindBadge.appendChild(span);
        metaEl.appendChild(remindBadge);
      }

      main.appendChild(metaEl);
    }

    if (node.bodyNotes && node.bodyNotes.trim() !== '') {
      const preview = document.createElement('div');
      preview.className = 'task-note-preview';
      preview.textContent = node.bodyNotes.replace(/\n+/g, ' ').trim();
      main.appendChild(preview);
    }

    card.append(checkBtn, main);

    if (!isSubtask) {
      const subBtn = document.createElement('button');
      subBtn.type = 'button';
      subBtn.className = 'task-sub-btn';
      subBtn.title = 'サブタスクを追加';
      subBtn.textContent = '+子';
      subBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setSubtaskParent({ id: node.id, title: node.title });
        els.quickTitle.focus();
      });
      card.appendChild(subBtn);
    }

    li.appendChild(card);

    if (node.children && node.children.length > 0) {
      const childUl = document.createElement('ul');
      childUl.className = 'task-children';
      for (const child of node.children) {
        childUl.appendChild(renderTaskNode(child, todayJst, true));
      }
      li.appendChild(childUl);
    }

    return li;
  }

  function renderTasks() {
    els.taskList.innerHTML = '';

    if (!hasRequiredSettings()) {
      els.emptyStateText.textContent = '右上の歯車アイコンから GAS URL とシークレットトークンを設定してください。';
      els.emptyState.hidden = false;
      return;
    }

    const tree = buildTaskTree(state.tasks);
    if (tree.length === 0) {
      els.emptyStateText.textContent = '未完了のタスクはありません。';
      els.emptyState.hidden = false;
      return;
    }

    els.emptyState.hidden = true;
    const todayJst = getTodayJstDateStr();
    const frag = document.createDocumentFragment();
    for (const root of tree) {
      frag.appendChild(renderTaskNode(root, todayJst, false));
    }
    els.taskList.appendChild(frag);
  }

  function setSubtaskParent(parentObj) {
    state.subtaskParent = parentObj;
    if (parentObj) {
      els.subtaskIndicatorText.textContent = `サブタスク追加先: ${parentObj.title}`;
      els.subtaskIndicator.hidden = false;
    } else {
      els.subtaskIndicator.hidden = true;
    }
  }

  function syncQuickPickerClearButtons() {
    els.btnClearQuickDue.hidden = !els.quickDue.value;
    els.btnClearQuickRemind.hidden = !els.quickRemind.value;
  }

  async function refreshTasks({ silent = false } = {}) {
    if (!hasRequiredSettings()) {
      setSyncStatus('idle', '未設定');
      renderTasks();
      return;
    }

    if (state.inFlightRefresh) {
      return state.inFlightRefresh;
    }

    if (silent && Date.now() - state.lastRefreshAt < 1200) {
      return;
    }

    setSyncStatus('loading', '同期中...');
    const run = (async () => {
      try {
        const res = await callGasApi({
          action: 'list',
          listId: state.activeListId || undefined
        });

        state.taskLists = Array.isArray(res.taskLists) ? res.taskLists : [];
        if (res.activeListId) {
          state.activeListId = res.activeListId;
          localStorage.setItem(STORAGE_KEYS.activeListId, res.activeListId);
        }
        state.tasks = Array.isArray(res.tasks) ? res.tasks : [];
        state.lastRefreshAt = Date.now();

        hideBanner();
        renderTabs();
        renderTasks();
        const hhmm = getNowJstString().slice(11);
        setSyncStatus('ok', `同期済 ${hhmm}`);
      } catch (err) {
        setSyncStatus('error', '同期エラー');
        if (err && err.status === 401) {
          showBanner('認証に失敗しました。設定画面でシークレットトークンを確認してください。', {
            isError: true,
            actionLabel: '設定を開く',
            onAction: openSettingsModal
          });
        } else {
          showBanner(`取得に失敗しました: ${err.message || '通信エラー'}`, {
            isError: true,
            actionLabel: '再試行',
            onAction: () => refreshTasks({ silent: false })
          });
        }
        if (!silent) {
          showToast(err.message || 'タスクの取得に失敗しました', { isError: true });
        }
      } finally {
        state.inFlightRefresh = null;
      }
    })();

    state.inFlightRefresh = run;
    return run;
  }

  async function handleQuickAddSubmit(e) {
    e.preventDefault();
    if (!hasRequiredSettings()) {
      openSettingsModal();
      return;
    }

    const title = els.quickTitle.value.trim();
    if (!title) return;

    const due = els.quickDue.value || null;
    const remindAt = fromDatetimeLocalValue(els.quickRemind.value);
    const parent = state.subtaskParent ? state.subtaskParent.id : null;

    els.btnQuickAdd.disabled = true;
    try {
      const res = await callGasApi({
        action: 'create',
        listId: state.activeListId || '@default',
        title,
        due,
        remindAt,
        notes: '',
        parent
      });

      els.quickTitle.value = '';
      els.quickDue.value = '';
      els.quickRemind.value = '';
      syncQuickPickerClearButtons();
      setSubtaskParent(null);

      if (res && res.task) {
        recordSessionChange('追加', res.task);
      }
      await refreshTasks({ silent: false });
    } catch (err) {
      showToast(`追加に失敗しました: ${err.message || 'エラー'}`, { isError: true });
    } finally {
      els.btnQuickAdd.disabled = false;
    }
  }

  async function handleCompleteTask(task, cardEl) {
    cardEl.classList.add('is-completing');
    try {
      await callGasApi({
        action: 'complete',
        listId: state.activeListId || '@default',
        taskId: task.id
      });
      recordSessionChange('完了', task);
      state.tasks = state.tasks.filter((t) => t.id !== task.id);
      renderTasks();
    } catch (err) {
      cardEl.classList.remove('is-completing');
      showToast(`完了更新に失敗しました: ${err.message || 'エラー'}`, { isError: true });
    }
  }

  function openEditModal(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;

    state.editingTaskId = task.id;
    els.editTitle.value = task.title || '';
    els.editDue.value = extractDueDateStr(task.due);
    els.editRemind.value = toDatetimeLocalValue(task.remindAt);
    els.editNotes.value = task.bodyNotes || '';
    els.editSubtaskRow.hidden = Boolean(task.parent);
    els.editModal.hidden = false;
  }

  function closeEditModal() {
    els.editModal.hidden = true;
    state.editingTaskId = null;
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    if (!state.editingTaskId) return;

    const taskId = state.editingTaskId;
    const title = els.editTitle.value.trim();
    if (!title) {
      showToast('タスク名を入力してください', { isError: true });
      return;
    }

    const due = els.editDue.value || null;
    const remindAt = fromDatetimeLocalValue(els.editRemind.value);
    const notes = els.editNotes.value;

    try {
      const res = await callGasApi({
        action: 'update',
        listId: state.activeListId || '@default',
        taskId,
        title,
        due,
        remindAt,
        notes
      });
      if (res && res.task) {
        recordSessionChange('更新', res.task);
      }
      closeEditModal();
      await refreshTasks({ silent: false });
    } catch (err) {
      showToast(`保存に失敗しました: ${err.message || 'エラー'}`, { isError: true });
    }
  }

  async function handleDeleteTask() {
    if (!state.editingTaskId) return;
    const task = state.tasks.find((t) => t.id === state.editingTaskId);
    const label = task ? task.title : 'このタスク';
    if (!window.confirm(`「${label}」を完全に削除しますか？`)) {
      return;
    }

    const taskId = state.editingTaskId;
    try {
      await callGasApi({
        action: 'delete',
        listId: state.activeListId || '@default',
        taskId
      });
      if (task) {
        recordSessionChange('削除', task);
      }
      closeEditModal();
      await refreshTasks({ silent: false });
    } catch (err) {
      showToast(`削除に失敗しました: ${err.message || 'エラー'}`, { isError: true });
    }
  }

  function openSettingsModal() {
    const s = getSettings();
    els.settingGasUrl.value = s.gasUrl;
    els.settingApiToken.value = s.apiToken;
    els.settingMuseUrl.value = s.museUrl;
    els.settingApiToken.type = 'password';
    els.btnToggleToken.textContent = '表示';
    els.settingsError.hidden = true;
    els.settingsModal.hidden = false;
  }

  function closeSettingsModal() {
    els.settingsModal.hidden = true;
  }

  async function handleSettingsSubmit(e) {
    e.preventDefault();
    const gasUrl = els.settingGasUrl.value.trim();
    const apiToken = els.settingApiToken.value.trim();
    const museUrl = els.settingMuseUrl.value.trim() || DEFAULT_MUSE_URL;

    els.settingsError.hidden = true;

    try {
      const parsedUrl = new URL(gasUrl);
      if (parsedUrl.protocol !== 'https:') {
        throw new Error('GAS URL は https:// から始まる必要があります');
      }
      new URL(museUrl);
    } catch (err) {
      els.settingsError.textContent = err.message || 'URL の形式が正しくありません';
      els.settingsError.hidden = false;
      return;
    }

    try {
      setSyncStatus('loading', '接続確認中...');
      await callGasApi({ action: 'list' }, { gasUrl, apiToken, museUrl });
      saveSettings({ gasUrl, apiToken, museUrl });
      closeSettingsModal();
      await refreshTasks({ silent: false });
      showToast('設定を保存しました');
    } catch (err) {
      setSyncStatus('error', '認証エラー');
      els.settingsError.textContent = err.status === 401
        ? 'トークンが一致しません (401 Unauthorized)'
        : `接続テストに失敗しました: ${err.message || 'エラー'}`;
      els.settingsError.hidden = false;
    }
  }

  function copyTextFallback(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    ta.remove();
    return ok;
  }

  function handleMuseSyncClick() {
    const settings = getSettings();
    const activeList = state.taskLists.find((l) => l.id === state.activeListId);
    const promptText = generateMuseSyncPrompt({
      listTitle: activeList ? activeList.title : '',
      tasks: state.tasks,
      sessionChanges: state.sessionChanges
    });

    // Open Muse synchronously in click handler to avoid iOS Safari popup blocking
    const openedWin = window.open(settings.museUrl, '_blank', 'noopener,noreferrer');

    const finishToast = (copied) => {
      if (!copied) {
        showToast('コピーに失敗しました（ブラウザ権限を確認してください）', {
          isError: true,
          linkUrl: !openedWin ? settings.museUrl : '',
          linkLabel: !openedWin ? 'Museを開く' : ''
        });
        return;
      }
      showToast('同期指示をコピーしました', {
        linkUrl: !openedWin ? settings.museUrl : '',
        linkLabel: !openedWin ? 'Museを開く' : ''
      });
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(promptText)
        .then(() => finishToast(true))
        .catch(() => finishToast(copyTextFallback(promptText)));
    } else {
      finishToast(copyTextFallback(promptText));
    }
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
        // Ignore registration errors in unsupported/private contexts
      });
    }
  }

  function bindEvents() {
    els.btnRefresh.addEventListener('click', () => refreshTasks({ silent: false }));
    els.btnMuseSync.addEventListener('click', handleMuseSyncClick);
    els.btnSettings.addEventListener('click', openSettingsModal);

    els.quickAddForm.addEventListener('submit', handleQuickAddSubmit);
    els.btnCancelSubtask.addEventListener('click', () => setSubtaskParent(null));

    els.quickDue.addEventListener('input', syncQuickPickerClearButtons);
    els.quickDue.addEventListener('change', syncQuickPickerClearButtons);
    els.quickRemind.addEventListener('input', syncQuickPickerClearButtons);
    els.quickRemind.addEventListener('change', syncQuickPickerClearButtons);

    els.btnClearQuickDue.addEventListener('click', () => {
      els.quickDue.value = '';
      syncQuickPickerClearButtons();
    });
    els.btnClearQuickRemind.addEventListener('click', () => {
      els.quickRemind.value = '';
      syncQuickPickerClearButtons();
    });

    els.editForm.addEventListener('submit', handleEditSubmit);
    els.btnDeleteTask.addEventListener('click', handleDeleteTask);
    els.btnCloseEdit.addEventListener('click', closeEditModal);
    els.btnCancelEdit.addEventListener('click', closeEditModal);
    els.btnClearEditDue.addEventListener('click', () => { els.editDue.value = ''; });
    els.btnClearEditRemind.addEventListener('click', () => { els.editRemind.value = ''; });
    els.btnAddSubtaskFromEdit.addEventListener('click', () => {
      const task = state.tasks.find((t) => t.id === state.editingTaskId);
      closeEditModal();
      if (task) {
        setSubtaskParent({ id: task.id, title: task.title });
        els.quickTitle.focus();
      }
    });

    els.settingsForm.addEventListener('submit', handleSettingsSubmit);
    els.btnCloseSettings.addEventListener('click', closeSettingsModal);
    els.btnCancelSettings.addEventListener('click', closeSettingsModal);
    els.btnToggleToken.addEventListener('click', () => {
      const hidden = els.settingApiToken.type === 'password';
      els.settingApiToken.type = hidden ? 'text' : 'password';
      els.btnToggleToken.textContent = hidden ? '隠す' : '表示';
    });

    // Backdrop clicks close modals
    els.editModal.addEventListener('click', (e) => {
      if (e.target === els.editModal) closeEditModal();
    });
    els.settingsModal.addEventListener('click', (e) => {
      if (e.target === els.settingsModal) closeSettingsModal();
    });

    // Auto-reload when returning to app/tab so Muse completions/deletions disappear immediately
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        refreshTasks({ silent: true });
      }
    });
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        refreshTasks({ silent: true });
      }
    });
  }

  function init() {
    registerServiceWorker();
    bindEvents();
    syncQuickPickerClearButtons();

    if (!hasRequiredSettings()) {
      setSyncStatus('idle', '未設定');
      renderTasks();
      openSettingsModal();
    } else {
      refreshTasks({ silent: false });
    }
  }

  init();
})(typeof window !== 'undefined' ? window : globalThis);
