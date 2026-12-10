(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    gasUrl: 'ggtask_gas_url',
    apiToken: 'ggtask_api_token',
    museUrl: 'ggtask_muse_url',
    activeListId: 'ggtask_active_list_id',
    lang: 'ggtask_lang',
    snapshot: 'ggtask_snapshot_v1'
  };

  const DEFAULT_MUSE_URL = 'https://muse.ai/';
  const REMIND_LINE_REGEX = /^\[Remind:\s*(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2})\](?:\r?\n)?/;
  const REMIND_VALUE_REGEX = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;

  const I18N = {
    ja: {
      syncStatusTooltip: '同期待機',
      statusDisconnected: '未接続',
      statusNotSet: '未設定',
      statusSyncing: '同期中...',
      statusTesting: '接続確認中...',
      statusSynced: '同期済 {time}',
      statusSyncError: '同期エラー',
      statusAuthError: '認証エラー',
      refreshAria: '手動更新',
      refreshTitle: 'タスクを再取得',
      museBtnTitle: '同期指示をコピーしてMuseを開く',
      museBtnLabel: 'Muse連携',
      settingsAria: '設定',
      settingsTitle: '接続設定',
      listTabsAria: 'タスクリスト',
      untitledList: '無題リスト',
      emptyUnconfigured: '右上の歯車アイコンから GAS URL とシークレットトークンを設定してください。',
      emptyLoading: '読み込み中...',
      emptyNoTasks: '未完了のタスクはありません。',
      subtaskIndicator: 'サブタスク追加先: {title}',
      cancelSubtaskAria: 'サブタスク追加を解除',
      quickTitlePlaceholder: 'タスクを追加...',
      taskTitleLabel: 'タスク名',
      detailBtn: '詳細',
      addBtn: '追加',
      dueShort: '期限',
      remindShort: '通知',
      dueDateAria: '期限（日付）',
      clearDueAria: '期限をクリア',
      remindDatetimeAria: '通知日時（JST）',
      clearRemindAria: '通知日時をクリア',
      completeTaskAria: '{title} を完了にする',
      dueTooltip: '本来の期限: {date}',
      remindTooltip: '通知日時 (JST): {datetime}',
      addSubtask: 'サブタスクを追加',
      createModalTitle: 'タスク新規作成',
      editModalTitle: 'タスク編集',
      closeAria: '閉じる',
      dueFullLabel: '本来の期限 (Due)',
      remindFullLabel: 'リマインド通知日時 (JST)',
      clearBtn: 'クリア',
      notesLabel: 'メモ（自由記述）',
      notesPlaceholder: '詳細メモ（[Remind:] タグは自動管理されます）',
      addSubtaskFromEdit: 'このタスクにサブタスクを追加',
      deleteBtn: '削除',
      cancelBtn: 'キャンセル',
      saveBtn: '保存',
      settingsModalTitle: '接続設定',
      settingsHelpPrefix: '入力した GAS Web アプリ URL とトークンは、このブラウザの ',
      settingsHelpSuffix: ' にのみ保存されます（ご自身の GAS デプロイ先へ接続します）。',
      gasUrlLabel: 'GAS Web アプリ URL',
      apiTokenLabel: 'API シークレットトークン',
      museUrlLabel: 'Meta Muse URL',
      showBtn: '表示',
      hideBtn: '隠す',
      saveSettingsBtn: '保存して接続確認',
      bannerAuthError: '認証に失敗しました。設定画面でシークレットトークンを確認してください。',
      openSettingsBtn: '設定を開く',
      bannerFetchError: '取得に失敗しました: {error}',
      retryBtn: '再試行',
      commError: '通信エラー',
      errMissingConfig: '接続設定が未入力です',
      errHttp: 'HTTPエラー ({status})',
      errApi: 'APIエラー',
      toastFetchFailed: 'タスクの取得に失敗しました',
      toastAddFailed: '追加に失敗しました: {error}',
      toastCompleteFailed: '完了更新に失敗しました: {error}',
      toastTitleRequired: 'タスク名を入力してください',
      toastSaveFailed: '保存に失敗しました: {error}',
      confirmDelete: '「{title}」を完全に削除しますか？',
      defaultTaskLabel: 'このタスク',
      toastDeleteFailed: '削除に失敗しました: {error}',
      errGasHttps: 'GAS URL は https:// から始まる必要があります',
      errInvalidUrl: 'URL の形式が正しくありません',
      toastSettingsSaved: '設定を保存しました',
      errTokenMismatch: 'トークンが一致しません (401 Unauthorized)',
      errConnTestFailed: '接続テストに失敗しました: {error}',
      toastCopyFailed: 'コピーに失敗しました（ブラウザ権限を確認してください）',
      toastCopied: '同期指示をコピーしました',
      openMuseLink: 'Museを開く',
      actionCreate: '追加',
      actionComplete: '完了',
      actionUpdate: '更新',
      actionDelete: '削除'
    },
    en: {
      syncStatusTooltip: 'Sync status',
      statusDisconnected: 'Disconnected',
      statusNotSet: 'Not set',
      statusSyncing: 'Syncing...',
      statusTesting: 'Testing...',
      statusSynced: 'Synced {time}',
      statusSyncError: 'Sync error',
      statusAuthError: 'Auth error',
      refreshAria: 'Refresh',
      refreshTitle: 'Reload tasks',
      museBtnTitle: 'Copy sync prompt and open Muse',
      museBtnLabel: 'Muse Sync',
      settingsAria: 'Settings',
      settingsTitle: 'Connection settings',
      listTabsAria: 'Task lists',
      untitledList: 'Untitled',
      emptyUnconfigured: 'Open Settings (gear icon) to enter your GAS URL and secret token.',
      emptyLoading: 'Loading...',
      emptyNoTasks: 'No incomplete tasks.',
      subtaskIndicator: 'Subtask for: {title}',
      cancelSubtaskAria: 'Cancel subtask mode',
      quickTitlePlaceholder: 'Add a task...',
      taskTitleLabel: 'Task title',
      detailBtn: 'Detail',
      addBtn: 'Add',
      dueShort: 'Due',
      remindShort: 'Remind',
      dueDateAria: 'Due date',
      clearDueAria: 'Clear due date',
      remindDatetimeAria: 'Remind date and time (JST)',
      clearRemindAria: 'Clear remind datetime',
      completeTaskAria: 'Complete {title}',
      dueTooltip: 'Due date: {date}',
      remindTooltip: 'Remind (JST): {datetime}',
      addSubtask: 'Add subtask',
      createModalTitle: 'New Task',
      editModalTitle: 'Edit Task',
      closeAria: 'Close',
      dueFullLabel: 'Due Date',
      remindFullLabel: 'Remind Date & Time (JST)',
      clearBtn: 'Clear',
      notesLabel: 'Notes',
      notesPlaceholder: 'Free-form notes ([Remind:] tag is managed automatically)',
      addSubtaskFromEdit: 'Add subtask to this task',
      deleteBtn: 'Delete',
      cancelBtn: 'Cancel',
      saveBtn: 'Save',
      settingsModalTitle: 'Connection Settings',
      settingsHelpPrefix: 'Your GAS Web App URL and token are stored only in this browser\'s ',
      settingsHelpSuffix: ' (connects directly to your own GAS deployment).',
      gasUrlLabel: 'GAS Web App URL',
      apiTokenLabel: 'API Secret Token',
      museUrlLabel: 'Meta Muse URL',
      showBtn: 'Show',
      hideBtn: 'Hide',
      saveSettingsBtn: 'Save & Test',
      bannerAuthError: 'Authentication failed. Please check your secret token in Settings.',
      openSettingsBtn: 'Open Settings',
      bannerFetchError: 'Failed to fetch tasks: {error}',
      retryBtn: 'Retry',
      commError: 'Network error',
      errMissingConfig: 'Connection settings are not configured',
      errHttp: 'HTTP error ({status})',
      errApi: 'API error',
      toastFetchFailed: 'Failed to load tasks',
      toastAddFailed: 'Failed to add task: {error}',
      toastCompleteFailed: 'Failed to complete task: {error}',
      toastTitleRequired: 'Please enter a task title',
      toastSaveFailed: 'Failed to save: {error}',
      confirmDelete: 'Permanently delete "{title}"?',
      defaultTaskLabel: 'this task',
      toastDeleteFailed: 'Failed to delete: {error}',
      errGasHttps: 'GAS URL must start with https://',
      errInvalidUrl: 'Invalid URL format',
      toastSettingsSaved: 'Settings saved',
      errTokenMismatch: 'Token mismatch (401 Unauthorized)',
      errConnTestFailed: 'Connection test failed: {error}',
      toastCopyFailed: 'Copy failed (please check browser clipboard permissions)',
      toastCopied: 'Sync instructions copied',
      openMuseLink: 'Open Muse',
      actionCreate: 'Added',
      actionComplete: 'Completed',
      actionUpdate: 'Updated',
      actionDelete: 'Deleted'
    }
  };

  function translate(lang, key, params = {}) {
    const dict = I18N[lang] || I18N.ja;
    let str = dict[key] !== undefined ? dict[key] : (I18N.ja[key] || key);
    for (const [k, v] of Object.entries(params)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
    return str;
  }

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
  function generateMuseSyncPrompt({ listTitle, tasks, sessionChanges, nowJst, lang = 'ja' }) {
    const list = Array.isArray(tasks) ? tasks : [];
    const remindTasks = list.filter((t) => Boolean(t.remindAt));
    const changes = Array.isArray(sessionChanges) ? sessionChanges : [];
    const timestamp = nowJst || getNowJstString();
    const isEn = lang === 'en';

    if (isEn) {
      const lines = [
        `To Meta Muse: Please inspect Google Tasks and synchronize reminders immediately (Run time: ${timestamp} JST).`,
        '',
        '[Important Rules]',
        '1. Treat the Google Tasks connector as read-only. Never modify task titles, completion status, or notes ([Remind: ...] tags).',
        '2. Manage Muse reminders idempotently using [TaskID: <id>] in the reminder title:',
        '   - Incomplete task has [Remind: YYYY-MM-DD HH:mm] with no matching [TaskID: <id>] reminder -> Create reminder at the specified JST datetime',
        '   - Matching [TaskID: <id>] reminder exists but datetime or title changed -> Update the existing reminder in place',
        '   - Matching [TaskID: <id>] reminder exists for a completed, deleted, or untagged task -> Delete that reminder'
      ];

      if (listTitle) {
        lines.push('', `[Target List] ${listTitle}`);
      }

      lines.push('', '[Incomplete Tasks with [Remind:] Tag]');
      if (remindTasks.length === 0) {
        lines.push('- (None)');
      } else {
        for (const task of remindTasks) {
          const dueStr = extractDueDateStr(task.due);
          const dueInfo = dueStr ? ` / Due: ${dueStr}` : '';
          lines.push(`- [TaskID: ${task.id}] ${task.title} | Remind: ${task.remindAt} JST${dueInfo}`);
        }
      }

      if (changes.length > 0) {
        lines.push('', '[Recent Session Changes]');
        for (const ch of changes.slice(-15)) {
          const typeLabel = ch.typeKey ? translate('en', ch.typeKey) : (ch.type || 'Updated');
          const detail = ch.remindAt ? `Remind: ${ch.remindAt}` : 'No remind / cleared';
          lines.push(`- [${typeLabel}] [TaskID: ${ch.id}] ${ch.title} (${detail})`);
        }
      }

      return lines.join('\n');
    }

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
        const typeLabel = ch.typeKey ? translate('ja', ch.typeKey) : (ch.type || '更新');
        const detail = ch.remindAt ? `Remind: ${ch.remindAt}` : 'Remindなし/解除';
        lines.push(`- [${typeLabel}] [TaskID: ${ch.id}] ${ch.title} (${detail})`);
      }
    }

    return lines.join('\n');
  }

  /**
   * Build a serializable local snapshot object for instant startup & tab switching.
   */
  function buildSnapshot({ gasUrl, taskLists, activeListId, tasksByList, savedAt }) {
    const cleanByList = {};
    if (tasksByList && typeof tasksByList === 'object' && !Array.isArray(tasksByList)) {
      for (const [k, v] of Object.entries(tasksByList)) {
        if (Array.isArray(v)) {
          cleanByList[k] = v;
        }
      }
    }
    return {
      gasUrl: typeof gasUrl === 'string' ? gasUrl : '',
      taskLists: Array.isArray(taskLists) ? taskLists : [],
      activeListId: typeof activeListId === 'string' ? activeListId : '',
      tasksByList: cleanByList,
      savedAt: typeof savedAt === 'number' ? savedAt : Date.now()
    };
  }

  /**
   * Parse and validate a stored snapshot JSON string against the active gasUrl.
   */
  function parseSnapshot(rawJson, expectedGasUrl) {
    if (!rawJson || typeof rawJson !== 'string' || !expectedGasUrl) {
      return null;
    }
    try {
      const parsed = JSON.parse(rawJson);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return null;
      }
      if (parsed.gasUrl !== expectedGasUrl) {
        return null;
      }
      if (!Array.isArray(parsed.taskLists) || typeof parsed.activeListId !== 'string') {
        return null;
      }
      if (!parsed.tasksByList || typeof parsed.tasksByList !== 'object' || Array.isArray(parsed.tasksByList)) {
        return null;
      }
      const cleanByList = {};
      for (const [k, v] of Object.entries(parsed.tasksByList)) {
        if (Array.isArray(v)) {
          cleanByList[k] = v;
        }
      }
      return {
        gasUrl: parsed.gasUrl,
        taskLists: parsed.taskLists,
        activeListId: parsed.activeListId,
        tasksByList: cleanByList,
        savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : 0
      };
    } catch (_) {
      return null;
    }
  }

  // Export pure helpers when running under Node.js for unit tests
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      DEFAULT_MUSE_URL,
      I18N,
      translate,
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
      generateMuseSyncPrompt,
      buildSnapshot,
      parseSnapshot
    };
  }

  // Stop here when loaded outside browser DOM (e.g. Node unit tests)
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }

  // --- Browser Application Runtime ---

  const savedLang = localStorage.getItem(STORAGE_KEYS.lang);
  const state = {
    lang: savedLang === 'en' ? 'en' : 'ja',
    taskLists: [],
    activeListId: localStorage.getItem(STORAGE_KEYS.activeListId) || '',
    tasks: [],
    tasksByList: {},
    hasLoadedOnce: false,
    modalMode: 'edit',
    editingTaskId: null,
    subtaskParent: null, // { id, title }
    sessionChanges: [],
    inFlightRefresh: null,
    inFlightListId: null,
    refreshSeq: 0,
    lastRefreshAt: 0,
    lastSyncStatus: { mode: 'idle', key: 'statusDisconnected', params: {} },
    lastBanner: null // { messageKey, messageParams, isError, actionKey, onAction }
  };

  function t(key, params) {
    return translate(state.lang, key, params);
  }

  const els = {
    btnLangJa: document.getElementById('btn-lang-ja'),
    btnLangEn: document.getElementById('btn-lang-en'),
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
    btnQuickDetail: document.getElementById('btn-quick-detail'),
    btnQuickAdd: document.getElementById('btn-quick-add'),
    editModal: document.getElementById('edit-modal'),
    editModalTitle: document.getElementById('edit-modal-title'),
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
    settingsHelpText: document.getElementById('settings-help-text'),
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

  function persistSnapshot() {
    const s = getSettings();
    if (!s.gasUrl) return;
    try {
      const snap = buildSnapshot({
        gasUrl: s.gasUrl,
        taskLists: state.taskLists,
        activeListId: state.activeListId,
        tasksByList: state.tasksByList
      });
      localStorage.setItem(STORAGE_KEYS.snapshot, JSON.stringify(snap));
    } catch (_) {
      // Ignore storage quota or serialization issues
    }
  }

  function clearSnapshot() {
    state.tasksByList = {};
    try {
      localStorage.removeItem(STORAGE_KEYS.snapshot);
    } catch (_) {
      // Ignore storage access errors
    }
  }

  function hydrateFromSnapshot() {
    const s = getSettings();
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEYS.snapshot);
    } catch (_) {
      return false;
    }
    const snap = parseSnapshot(raw, s.gasUrl);
    if (!snap) {
      return false;
    }

    const listIds = new Set(snap.taskLists.map((l) => l.id));
    const savedActive = (localStorage.getItem(STORAGE_KEYS.activeListId) || '').trim();
    let resolvedActive = '';
    if (savedActive && (listIds.size === 0 || listIds.has(savedActive))) {
      resolvedActive = savedActive;
    } else if (snap.activeListId && (listIds.size === 0 || listIds.has(snap.activeListId))) {
      resolvedActive = snap.activeListId;
    } else if (snap.taskLists.length > 0) {
      resolvedActive = snap.taskLists[0].id;
    }

    state.taskLists = snap.taskLists;
    state.activeListId = resolvedActive;
    state.tasksByList = snap.tasksByList;
    state.tasks = Array.isArray(snap.tasksByList[resolvedActive]) ? snap.tasksByList[resolvedActive] : [];
    state.hasLoadedOnce = true;
    return true;
  }

  function renderSyncStatus() {
    const { mode, key, params } = state.lastSyncStatus;
    els.syncStatus.classList.remove('is-ok', 'is-loading', 'is-error');
    if (mode === 'ok') els.syncStatus.classList.add('is-ok');
    if (mode === 'loading') els.syncStatus.classList.add('is-loading');
    if (mode === 'error') els.syncStatus.classList.add('is-error');
    els.syncStatusText.textContent = t(key, params);
    els.btnRefresh.classList.toggle('is-spinning', mode === 'loading');
  }

  function setSyncStatus(mode, key, params = {}) {
    state.lastSyncStatus = { mode, key, params };
    renderSyncStatus();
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

  function renderBanner() {
    if (!state.lastBanner) {
      els.bannerArea.hidden = true;
      els.bannerArea.innerHTML = '';
      return;
    }
    const { messageKey, messageParams, isError, actionKey, onAction } = state.lastBanner;
    els.bannerArea.innerHTML = '';
    els.bannerArea.className = 'banner-area' + (isError ? ' is-error' : '');
    const text = document.createElement('span');
    text.textContent = t(messageKey, messageParams);
    els.bannerArea.appendChild(text);

    if (actionKey && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'banner-btn';
      btn.textContent = t(actionKey);
      btn.addEventListener('click', onAction);
      els.bannerArea.appendChild(btn);
    }
    els.bannerArea.hidden = false;
  }

  function showBanner(messageKey, { messageParams = {}, isError = false, actionKey = '', onAction = null } = {}) {
    state.lastBanner = { messageKey, messageParams, isError, actionKey, onAction };
    renderBanner();
  }

  function hideBanner() {
    state.lastBanner = null;
    renderBanner();
  }

  function renderSettingsHelp() {
    els.settingsHelpText.innerHTML = '';
    const prefix = document.createTextNode(t('settingsHelpPrefix'));
    const code = document.createElement('code');
    code.textContent = 'localStorage';
    const suffix = document.createTextNode(t('settingsHelpSuffix'));
    els.settingsHelpText.append(prefix, code, suffix);
  }

  function updateTokenToggleLabel() {
    const isHidden = els.settingApiToken.type === 'password';
    els.btnToggleToken.textContent = t(isHidden ? 'showBtn' : 'hideBtn');
  }

  function applyLanguage(lang) {
    state.lang = lang === 'en' ? 'en' : 'ja';
    localStorage.setItem(STORAGE_KEYS.lang, state.lang);
    document.documentElement.lang = state.lang;

    const isJa = state.lang === 'ja';
    els.btnLangJa.classList.toggle('is-active', isJa);
    els.btnLangJa.setAttribute('aria-pressed', isJa ? 'true' : 'false');
    els.btnLangEn.classList.toggle('is-active', !isJa);
    els.btnLangEn.setAttribute('aria-pressed', !isJa ? 'true' : 'false');

    for (const el of document.querySelectorAll('[data-i18n]')) {
      el.textContent = t(el.dataset.i18n);
    }
    for (const el of document.querySelectorAll('[data-i18n-placeholder]')) {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    }
    for (const el of document.querySelectorAll('[data-i18n-aria-label]')) {
      el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel));
    }
    for (const el of document.querySelectorAll('[data-i18n-title]')) {
      el.title = t(el.dataset.i18nTitle);
    }

    renderSettingsHelp();
    updateTokenToggleLabel();
    els.editModalTitle.textContent = t(state.modalMode === 'create' ? 'createModalTitle' : 'editModalTitle');
    if (state.subtaskParent) {
      els.subtaskIndicatorText.textContent = t('subtaskIndicator', { title: state.subtaskParent.title });
    }
    renderSyncStatus();
    renderBanner();
    renderTabs();
    renderTasks();
  }

  /**
   * Call GAS Web App with cache completely disabled and CORS-safe text/plain JSON POST.
   */
  async function callGasApi(payload, overrideSettings = null) {
    const settings = overrideSettings || getSettings();
    if (!settings.gasUrl || !settings.apiToken) {
      const err = new Error(t('errMissingConfig'));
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
      const err = new Error(t('errHttp', { status: res.status }));
      err.status = res.status;
      throw err;
    }

    const data = await res.json();
    if (!data || !data.ok) {
      const err = new Error((data && data.error) || t('errApi'));
      err.status = (data && data.status) || 500;
      throw err;
    }
    return data;
  }

  function recordSessionChange(typeKey, task) {
    if (!task || !task.id) return;
    state.sessionChanges.push({
      typeKey,
      id: task.id,
      title: task.title || '',
      remindAt: task.remindAt || null
    });
    if (state.sessionChanges.length > 50) {
      state.sessionChanges = state.sessionChanges.slice(-50);
    }
  }

  function renderTabs({ scrollActiveIntoView = false } = {}) {
    els.listTabs.innerHTML = '';
    let activeBtn = null;
    for (const list of state.taskLists) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      const isActive = list.id === state.activeListId;
      btn.className = 'list-tab' + (isActive ? ' is-active' : '');
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      btn.textContent = list.title || t('untitledList');
      btn.addEventListener('click', () => {
        if (list.id === state.activeListId) return;
        state.activeListId = list.id;
        localStorage.setItem(STORAGE_KEYS.activeListId, list.id);
        const cached = state.tasksByList[list.id];
        if (Array.isArray(cached)) {
          state.tasks = cached;
          state.hasLoadedOnce = true;
        } else {
          state.tasks = [];
          state.hasLoadedOnce = false;
        }
        setSubtaskParent(null);
        renderTabs({ scrollActiveIntoView: true });
        renderTasks();
        refreshTasks({ silent: false, force: true });
      });
      els.listTabs.appendChild(btn);
      if (isActive) {
        activeBtn = btn;
      }
    }
    if (scrollActiveIntoView && activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({ behavior: 'auto', inline: 'nearest', block: 'nearest' });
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
    checkBtn.setAttribute('aria-label', t('completeTaskAria', { title: node.title }));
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
        const dueLabel = t('dueTooltip', { date: dueStr });
        dueBadge.title = dueLabel;
        dueBadge.setAttribute('aria-label', dueLabel);
        dueBadge.appendChild(createSvgIcon('calendar'));
        const span = document.createElement('span');
        span.textContent = formatDueBadgeText(dueStr);
        dueBadge.appendChild(span);
        metaEl.appendChild(dueBadge);
      }

      if (node.remindAt) {
        const remindBadge = document.createElement('span');
        remindBadge.className = 'badge badge-remind';
        const remindLabel = t('remindTooltip', { datetime: node.remindAt });
        remindBadge.title = remindLabel;
        remindBadge.setAttribute('aria-label', remindLabel);
        remindBadge.appendChild(createSvgIcon('bell'));
        const span = document.createElement('span');
        span.textContent = formatRemindBadgeText(node.remindAt);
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
      subBtn.title = t('addSubtask');
      subBtn.setAttribute('aria-label', t('addSubtask'));
      subBtn.textContent = '+';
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
      els.emptyStateText.textContent = t('emptyUnconfigured');
      els.emptyState.hidden = false;
      return;
    }

    const tree = buildTaskTree(state.tasks);
    if (tree.length === 0) {
      els.emptyStateText.textContent = (!state.hasLoadedOnce && state.inFlightRefresh)
        ? t('emptyLoading')
        : t('emptyNoTasks');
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
      els.subtaskIndicatorText.textContent = t('subtaskIndicator', { title: parentObj.title });
      els.subtaskIndicator.hidden = false;
    } else {
      els.subtaskIndicator.hidden = true;
    }
  }

  async function refreshTasks({ silent = false, force = false } = {}) {
    if (!hasRequiredSettings()) {
      setSyncStatus('idle', 'statusNotSet');
      renderTasks();
      return;
    }

    const targetListId = state.activeListId || '';
    if (!force && state.inFlightRefresh && state.inFlightListId === targetListId) {
      return state.inFlightRefresh;
    }

    if (silent && !force && Date.now() - state.lastRefreshAt < 1200) {
      return;
    }

    const reqSeq = ++state.refreshSeq;
    state.inFlightListId = targetListId;
    setSyncStatus('loading', 'statusSyncing');

    const run = (async () => {
      try {
        let res;
        try {
          res = await callGasApi({
            action: 'list',
            listId: targetListId || undefined
          });
        } catch (firstErr) {
          if (firstErr && firstErr.status !== 401 && targetListId) {
            res = await callGasApi({ action: 'list' });
          } else {
            throw firstErr;
          }
        }

        const nextLists = Array.isArray(res.taskLists) ? res.taskLists : [];
        const nextActiveId = res.activeListId || targetListId || (nextLists[0] ? nextLists[0].id : '');
        const nextTasks = Array.isArray(res.tasks) ? res.tasks : [];

        if (nextActiveId) {
          state.tasksByList[nextActiveId] = nextTasks;
        }

        if (reqSeq !== state.refreshSeq) {
          persistSnapshot();
          return;
        }

        state.taskLists = nextLists;
        if (nextActiveId) {
          state.activeListId = nextActiveId;
          localStorage.setItem(STORAGE_KEYS.activeListId, nextActiveId);
        }
        state.tasks = nextTasks;
        state.hasLoadedOnce = true;
        state.lastRefreshAt = Date.now();

        const validIds = new Set(nextLists.map((l) => l.id));
        if (validIds.size > 0) {
          for (const id of Object.keys(state.tasksByList)) {
            if (!validIds.has(id)) {
              delete state.tasksByList[id];
            }
          }
        }
        persistSnapshot();

        hideBanner();
        renderTabs({ scrollActiveIntoView: !silent });
        renderTasks();
        const hhmm = getNowJstString().slice(11);
        setSyncStatus('ok', 'statusSynced', { time: hhmm });
      } catch (err) {
        if (reqSeq !== state.refreshSeq) {
          return;
        }
        setSyncStatus('error', 'statusSyncError');
        if (err && err.status === 401) {
          clearSnapshot();
          state.taskLists = [];
          state.tasks = [];
          state.hasLoadedOnce = false;
          renderTabs();
          renderTasks();
          showBanner('bannerAuthError', {
            isError: true,
            actionKey: 'openSettingsBtn',
            onAction: openSettingsModal
          });
        } else {
          if (!state.hasLoadedOnce) {
            renderTasks();
          }
          showBanner('bannerFetchError', {
            messageParams: { error: err.message || t('commError') },
            isError: true,
            actionKey: 'retryBtn',
            onAction: () => refreshTasks({ silent: false, force: true })
          });
        }
        if (!silent) {
          showToast(err.message || t('toastFetchFailed'), { isError: true });
        }
      } finally {
        if (reqSeq === state.refreshSeq) {
          state.inFlightRefresh = null;
          state.inFlightListId = null;
          if (!state.hasLoadedOnce) {
            renderTasks();
          }
        }
      }
    })();

    state.inFlightRefresh = run;
    if (!state.hasLoadedOnce) {
      renderTasks();
    }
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

    const parent = state.subtaskParent ? state.subtaskParent.id : null;

    els.btnQuickAdd.disabled = true;
    try {
      const res = await callGasApi({
        action: 'create',
        listId: state.activeListId || '@default',
        title,
        due: null,
        remindAt: null,
        notes: '',
        parent
      });

      els.quickTitle.value = '';
      setSubtaskParent(null);

      if (res && res.task) {
        recordSessionChange('actionCreate', res.task);
      }
      await refreshTasks({ silent: false, force: true });
    } catch (err) {
      showToast(t('toastAddFailed', { error: err.message || 'Error' }), { isError: true });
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
      recordSessionChange('actionComplete', task);
      state.tasks = state.tasks.filter((tItem) => tItem.id !== task.id);
      if (state.activeListId) {
        state.tasksByList[state.activeListId] = state.tasks;
      }
      persistSnapshot();
      renderTasks();
    } catch (err) {
      cardEl.classList.remove('is-completing');
      showToast(t('toastCompleteFailed', { error: err.message || 'Error' }), { isError: true });
    }
  }

  function openCreateDetailModal() {
    if (!hasRequiredSettings()) {
      openSettingsModal();
      return;
    }

    state.modalMode = 'create';
    state.editingTaskId = null;
    els.editModalTitle.textContent = t('createModalTitle');
    els.editTitle.value = els.quickTitle.value.trim();
    els.editDue.value = '';
    els.editRemind.value = '';
    els.editNotes.value = '';
    els.editSubtaskRow.hidden = true;
    els.btnDeleteTask.hidden = true;
    els.editModal.hidden = false;

    if (els.editTitle.value) {
      els.editDue.focus();
    } else {
      els.editTitle.focus();
    }
  }

  function openEditModal(taskId) {
    const task = state.tasks.find((tItem) => tItem.id === taskId);
    if (!task) return;

    state.modalMode = 'edit';
    state.editingTaskId = task.id;
    els.editModalTitle.textContent = t('editModalTitle');
    els.editTitle.value = task.title || '';
    els.editDue.value = extractDueDateStr(task.due);
    els.editRemind.value = toDatetimeLocalValue(task.remindAt);
    els.editNotes.value = task.bodyNotes || '';
    els.editSubtaskRow.hidden = Boolean(task.parent);
    els.btnDeleteTask.hidden = false;
    els.editModal.hidden = false;
  }

  function closeEditModal() {
    els.editModal.hidden = true;
    state.editingTaskId = null;
    state.modalMode = 'edit';
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    const title = els.editTitle.value.trim();
    if (!title) {
      showToast(t('toastTitleRequired'), { isError: true });
      return;
    }

    const due = els.editDue.value || null;
    const remindAt = fromDatetimeLocalValue(els.editRemind.value);
    const notes = els.editNotes.value;

    if (state.modalMode === 'create') {
      const parent = state.subtaskParent ? state.subtaskParent.id : null;
      try {
        const res = await callGasApi({
          action: 'create',
          listId: state.activeListId || '@default',
          title,
          due,
          remindAt,
          notes,
          parent
        });
        els.quickTitle.value = '';
        setSubtaskParent(null);
        if (res && res.task) {
          recordSessionChange('actionCreate', res.task);
        }
        closeEditModal();
        await refreshTasks({ silent: false, force: true });
      } catch (err) {
        showToast(t('toastAddFailed', { error: err.message || 'Error' }), { isError: true });
      }
      return;
    }

    if (!state.editingTaskId) return;
    const taskId = state.editingTaskId;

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
        recordSessionChange('actionUpdate', res.task);
      }
      closeEditModal();
      await refreshTasks({ silent: false, force: true });
    } catch (err) {
      showToast(t('toastSaveFailed', { error: err.message || 'Error' }), { isError: true });
    }
  }

  async function handleDeleteTask() {
    if (!state.editingTaskId) return;
    const task = state.tasks.find((tItem) => tItem.id === state.editingTaskId);
    const label = task ? task.title : t('defaultTaskLabel');
    if (!window.confirm(t('confirmDelete', { title: label }))) {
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
        recordSessionChange('actionDelete', task);
      }
      state.tasks = state.tasks.filter((tItem) => tItem.id !== taskId);
      if (state.activeListId) {
        state.tasksByList[state.activeListId] = state.tasks;
      }
      persistSnapshot();
      closeEditModal();
      renderTasks();
      await refreshTasks({ silent: false, force: true });
    } catch (err) {
      showToast(t('toastDeleteFailed', { error: err.message || 'Error' }), { isError: true });
    }
  }

  function openSettingsModal() {
    const s = getSettings();
    els.settingGasUrl.value = s.gasUrl;
    els.settingApiToken.value = s.apiToken;
    els.settingMuseUrl.value = s.museUrl;
    els.settingApiToken.type = 'password';
    updateTokenToggleLabel();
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
        throw new Error(t('errGasHttps'));
      }
      new URL(museUrl);
    } catch (err) {
      els.settingsError.textContent = err.message || t('errInvalidUrl');
      els.settingsError.hidden = false;
      return;
    }

    try {
      const prevSettings = getSettings();
      setSyncStatus('loading', 'statusTesting');
      await callGasApi({ action: 'list' }, { gasUrl, apiToken, museUrl });
      if (prevSettings.gasUrl !== gasUrl) {
        clearSnapshot();
        localStorage.removeItem(STORAGE_KEYS.activeListId);
        state.activeListId = '';
        state.taskLists = [];
        state.tasks = [];
        state.hasLoadedOnce = false;
      }
      saveSettings({ gasUrl, apiToken, museUrl });
      closeSettingsModal();
      await refreshTasks({ silent: false, force: true });
      showToast(t('toastSettingsSaved'));
    } catch (err) {
      setSyncStatus('error', 'statusAuthError');
      els.settingsError.textContent = err.status === 401
        ? t('errTokenMismatch')
        : t('errConnTestFailed', { error: err.message || 'Error' });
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
      sessionChanges: state.sessionChanges,
      lang: state.lang
    });

    // Open Muse synchronously in click handler to avoid iOS Safari popup blocking
    const openedWin = window.open(settings.museUrl, '_blank', 'noopener,noreferrer');

    const finishToast = (copied) => {
      if (!copied) {
        showToast(t('toastCopyFailed'), {
          isError: true,
          linkUrl: !openedWin ? settings.museUrl : '',
          linkLabel: !openedWin ? t('openMuseLink') : ''
        });
        return;
      }
      showToast(t('toastCopied'), {
        linkUrl: !openedWin ? settings.museUrl : '',
        linkLabel: !openedWin ? t('openMuseLink') : ''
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
    els.btnLangJa.addEventListener('click', () => applyLanguage('ja'));
    els.btnLangEn.addEventListener('click', () => applyLanguage('en'));

    els.btnRefresh.addEventListener('click', () => refreshTasks({ silent: false, force: true }));
    els.btnMuseSync.addEventListener('click', handleMuseSyncClick);
    els.btnSettings.addEventListener('click', openSettingsModal);

    els.quickAddForm.addEventListener('submit', handleQuickAddSubmit);
    els.btnQuickDetail.addEventListener('click', openCreateDetailModal);
    els.btnCancelSubtask.addEventListener('click', () => setSubtaskParent(null));

    els.editForm.addEventListener('submit', handleEditSubmit);
    els.btnDeleteTask.addEventListener('click', handleDeleteTask);
    els.btnCloseEdit.addEventListener('click', closeEditModal);
    els.btnCancelEdit.addEventListener('click', closeEditModal);
    els.btnClearEditDue.addEventListener('click', () => { els.editDue.value = ''; });
    els.btnClearEditRemind.addEventListener('click', () => { els.editRemind.value = ''; });
    els.btnAddSubtaskFromEdit.addEventListener('click', () => {
      const task = state.tasks.find((tItem) => tItem.id === state.editingTaskId);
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
      updateTokenToggleLabel();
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
    applyLanguage(state.lang);

    if (!hasRequiredSettings()) {
      setSyncStatus('idle', 'statusNotSet');
      renderTasks();
      openSettingsModal();
    } else {
      const hydrated = hydrateFromSnapshot();
      if (hydrated) {
        renderTabs({ scrollActiveIntoView: true });
        renderTasks();
      }
      refreshTasks({ silent: false, force: true });
    }
  }

  init();
})(typeof window !== 'undefined' ? window : globalThis);
