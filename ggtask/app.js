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
  const TAB_SYNC_TTL_MS = 60 * 1000;
  const VISIBILITY_SYNC_MIN_GAP_MS = 15 * 1000;
  const SWIPE_MIN_DISTANCE_PX = 60;
  const SWIPE_DIRECTION_RATIO = 1.5;
  const SWIPE_MAX_DURATION_MS = 700;
  const SWIPE_EDGE_GUARD_PX = 24;
  const REMIND_LINE_REGEX = /^\[Remind:\s*(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2})\](?:\r?\n)?/;
  const REMIND_VALUE_REGEX = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
  const REPEAT_LINE_REGEX = /^\[Repeat:\s*([^\]]+)\](?:\r?\n)?/;
  const WEEKDAY_ORDER = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  const VALID_WEEKDAYS = new Set(WEEKDAY_ORDER);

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
      actionDelete: '削除',
      repeatLabel: '繰り返し',
      repeatNone: 'なし',
      repeatWeekly: '毎週（曜日指定）',
      repeatMonthlyDay: '毎月（日指定）',
      repeatMonthlyNth: '毎月（第N曜日指定）',
      repeatLastDay: '月末',
      repeatDayFormat: '{day}日',
      repeatNth1: '第1',
      repeatNth2: '第2',
      repeatNth3: '第3',
      repeatNth4: '第4',
      repeatNthLast: '最終',
      weekdayShortMO: '月',
      weekdayShortTU: '火',
      weekdayShortWE: '水',
      weekdayShortTH: '木',
      weekdayShortFR: '金',
      weekdayShortSA: '土',
      weekdayShortSU: '日',
      weekdayLongMO: '月曜日',
      weekdayLongTU: '火曜日',
      weekdayLongWE: '水曜日',
      weekdayLongTH: '木曜日',
      weekdayLongFR: '金曜日',
      weekdayLongSA: '土曜日',
      weekdayLongSU: '日曜日',
      repeatTooltip: '繰り返し: {spec}',
      toastSelectWeekday: '毎週の繰り返しには曜日を1つ以上選択してください',
      toastNextRepeatCreated: '次回の繰り返しタスクを作成しました: {title}',
      dragHandleAria: 'ドラッグして並び替え',
      toastMoveFailed: '並び替えの保存に失敗しました: {error}',
      museSetupTitle: 'Muse 初期設定（初回のみ）',
      museSetupDesc: 'GGTask を使い始める最初に 1 回だけ実行し、Google Tasks コネクタ接続と [Remind:] ルールを Muse に記憶させます。',
      museSetupBtn: 'Muse初期設定をコピーして開く',
      toastMuseSetupCopied: 'Muse初期設定の指示をコピーしました'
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
      actionDelete: 'Deleted',
      repeatLabel: 'Repeat',
      repeatNone: 'None',
      repeatWeekly: 'Weekly (by weekday)',
      repeatMonthlyDay: 'Monthly (by day)',
      repeatMonthlyNth: 'Monthly (by Nth weekday)',
      repeatLastDay: 'Last day',
      repeatDayFormat: 'Day {day}',
      repeatNth1: '1st',
      repeatNth2: '2nd',
      repeatNth3: '3rd',
      repeatNth4: '4th',
      repeatNthLast: 'Last',
      weekdayShortMO: 'Mon',
      weekdayShortTU: 'Tue',
      weekdayShortWE: 'Wed',
      weekdayShortTH: 'Thu',
      weekdayShortFR: 'Fri',
      weekdayShortSA: 'Sat',
      weekdayShortSU: 'Sun',
      weekdayLongMO: 'Monday',
      weekdayLongTU: 'Tuesday',
      weekdayLongWE: 'Wednesday',
      weekdayLongTH: 'Thursday',
      weekdayLongFR: 'Friday',
      weekdayLongSA: 'Saturday',
      weekdayLongSU: 'Sunday',
      repeatTooltip: 'Repeat: {spec}',
      toastSelectWeekday: 'Select at least one weekday for weekly repeat',
      toastNextRepeatCreated: 'Created next recurring task: {title}',
      dragHandleAria: 'Drag to reorder',
      toastMoveFailed: 'Failed to save new order: {error}',
      museSetupTitle: 'Muse Initial Setup (One-time)',
      museSetupDesc: 'Run once on first setup to teach Muse your Google Tasks connector & [Remind:] sync rules.',
      museSetupBtn: 'Copy Setup Prompt & Open Muse',
      toastMuseSetupCopied: 'Muse setup instructions copied'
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
   * Normalize and validate a repeat specification string.
   * Supported:
   * - weekly:MO,WE,FR
   * - monthly:day=1..31
   * - monthly:last
   * - monthly:nth=1..4|-1,MO..SU
   */
  function normalizeRepeatSpec(rawRepeat) {
    if (rawRepeat === null || rawRepeat === undefined) {
      return null;
    }
    const trimmed = String(rawRepeat).trim();
    if (!trimmed) {
      return null;
    }

    if (trimmed.startsWith('weekly:')) {
      const rawDays = trimmed.slice('weekly:'.length).split(',');
      const daySet = new Set();
      for (const raw of rawDays) {
        const code = raw.trim().toUpperCase();
        if (!VALID_WEEKDAYS.has(code)) {
          throw new Error(`Invalid repeat weekday: ${code}`);
        }
        daySet.add(code);
      }
      const ordered = WEEKDAY_ORDER.filter((d) => daySet.has(d));
      if (ordered.length === 0) {
        throw new Error('Weekly repeat requires at least one weekday');
      }
      return `weekly:${ordered.join(',')}`;
    }

    if (trimmed === 'monthly:last') {
      return 'monthly:last';
    }

    const dayMatch = trimmed.match(/^monthly:day=(\d{1,2})$/);
    if (dayMatch) {
      const dayNum = Number(dayMatch[1]);
      if (dayNum >= 1 && dayNum <= 31) {
        return `monthly:day=${dayNum}`;
      }
      throw new Error('Monthly day must be between 1 and 31');
    }

    const nthMatch = trimmed.match(/^monthly:nth=(-1|[1-4]),([A-Za-z]{2})$/);
    if (nthMatch) {
      const nth = Number(nthMatch[1]);
      const dow = nthMatch[2].toUpperCase();
      if (VALID_WEEKDAYS.has(dow)) {
        return `monthly:nth=${nth},${dow}`;
      }
    }

    throw new Error('Invalid repeat format');
  }

  /**
   * Parse Google Tasks notes into { remindAt, repeat, bodyNotes }.
   */
  function parseTaskNotes(rawNotes) {
    const normalized = typeof rawNotes === 'string' ? rawNotes.replace(/\r\n/g, '\n') : '';
    let remindAt = null;
    let repeat = null;
    let rest = normalized;

    const remindMatch = rest.match(REMIND_LINE_REGEX);
    if (remindMatch) {
      remindAt = remindMatch[1].replace(/\s+/, ' ');
      rest = rest.slice(remindMatch[0].length);
    }

    const repeatMatch = rest.match(REPEAT_LINE_REGEX);
    if (repeatMatch) {
      try {
        repeat = normalizeRepeatSpec(repeatMatch[1]);
        rest = rest.slice(repeatMatch[0].length);
      } catch (_) {
        repeat = null;
      }
    }

    return { remindAt, repeat, bodyNotes: rest };
  }

  /**
   * Build structured Google Tasks notes:
   * - Line 1 MUST be [Remind: YYYY-MM-DD HH:mm] whenever remindAt is set.
   * - [Repeat: ...] follows on the next line when repeat is set.
   */
  function buildTaskNotes(remindAt, bodyNotes, repeat) {
    let body = typeof bodyNotes === 'string' ? bodyNotes.replace(/\r\n/g, '\n') : '';
    while (REMIND_LINE_REGEX.test(body) || REPEAT_LINE_REGEX.test(body)) {
      if (REMIND_LINE_REGEX.test(body)) {
        body = body.replace(REMIND_LINE_REGEX, '');
      }
      if (REPEAT_LINE_REGEX.test(body)) {
        body = body.replace(REPEAT_LINE_REGEX, '');
      }
    }

    const cleanRemind = remindAt === null || remindAt === undefined
      ? ''
      : String(remindAt).trim().replace(/\s+/, ' ');

    if (cleanRemind && !REMIND_VALUE_REGEX.test(cleanRemind)) {
      throw new Error('Invalid remindAt format. Expected YYYY-MM-DD HH:mm');
    }

    const cleanRepeat = normalizeRepeatSpec(repeat);
    const headerLines = [];
    if (cleanRemind) {
      headerLines.push(`[Remind: ${cleanRemind}]`);
    }
    if (cleanRepeat) {
      headerLines.push(`[Repeat: ${cleanRepeat}]`);
    }
    if (body) {
      headerLines.push(body);
    }
    return headerLines.join('\n');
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
        repeat: task.repeat !== undefined ? task.repeat : parsed.repeat,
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
   * Format repeat spec into a compact localized badge label.
   */
  function formatRepeatBadgeText(repeatSpec, lang = 'ja') {
    let spec;
    try {
      spec = normalizeRepeatSpec(repeatSpec);
    } catch (_) {
      return '';
    }
    if (!spec) return '';

    const isEn = lang === 'en';
    if (spec.startsWith('weekly:')) {
      const days = spec.slice('weekly:'.length).split(',');
      const labels = days.map((code) => translate(lang, `weekdayShort${code}`));
      return isEn ? labels.join(', ') : labels.join('・');
    }

    if (spec === 'monthly:last') {
      return isEn ? 'Last day' : '毎月末';
    }

    const dayMatch = spec.match(/^monthly:day=(\d+)$/);
    if (dayMatch) {
      const d = Number(dayMatch[1]);
      return isEn ? `Day ${d}` : `毎月${d}日`;
    }

    const nthMatch = spec.match(/^monthly:nth=(-1|[1-4]),([A-Z]{2})$/);
    if (nthMatch) {
      const nthKey = nthMatch[1] === '-1' ? 'repeatNthLast' : `repeatNth${nthMatch[1]}`;
      const nthLabel = translate(lang, nthKey);
      const dayLabel = translate(lang, `weekdayShort${nthMatch[2]}`);
      return isEn ? `${nthLabel} ${dayLabel}` : `毎月${nthLabel}${dayLabel}`;
    }

    return spec;
  }

  /**
   * Decide whether switching to a list tab should trigger a background sync.
   */
  function shouldSyncOnTabSwitch({ hasCachedTasks, lastFetchedAt, now = Date.now(), ttlMs = TAB_SYNC_TTL_MS }) {
    if (!hasCachedTasks || !lastFetchedAt) {
      return true;
    }
    return (now - lastFetchedAt) >= ttlMs;
  }

  /**
   * Decide whether returning to the app/tab should trigger a background sync.
   */
  function shouldSyncOnVisibilityReturn({ lastFetchedAt, now = Date.now(), minGapMs = VISIBILITY_SYNC_MIN_GAP_MS }) {
    if (!lastFetchedAt) {
      return true;
    }
    return (now - lastFetchedAt) >= minGapMs;
  }

  /**
   * Apply a new sibling order locally (for optimistic reorder & fallback reconciliation).
   */
  function applyLocalReorder(tasks, parentId, orderedSiblingIds) {
    const list = Array.isArray(tasks) ? tasks : [];
    const targetParent = parentId || null;
    const orderIndex = new Map();
    if (Array.isArray(orderedSiblingIds)) {
      orderedSiblingIds.forEach((id, idx) => {
        orderIndex.set(id, String(idx + 1).padStart(20, '0'));
      });
    }
    return list.map((tItem) => {
      if ((tItem.parent || null) === targetParent && orderIndex.has(tItem.id)) {
        return { ...tItem, position: orderIndex.get(tItem.id) };
      }
      return tItem;
    });
  }

  /**
   * Merge the moved task returned by Google Tasks and preserve the user's dropped order.
   */
  function reconcileMovedTaskOrder(tasks, parentId, orderedSiblingIds, movedTaskFromServer) {
    const list = Array.isArray(tasks) ? tasks : [];
    const targetParent = parentId || null;
    const merged = movedTaskFromServer && movedTaskFromServer.id
      ? list.map((tItem) => (tItem.id === movedTaskFromServer.id ? movedTaskFromServer : tItem))
      : list.slice();

    const siblings = merged
      .filter((tItem) => (tItem.parent || null) === targetParent)
      .sort(comparePositions)
      .map((tItem) => tItem.id);

    const matchesExpected =
      Array.isArray(orderedSiblingIds) &&
      siblings.length === orderedSiblingIds.length &&
      siblings.every((id, idx) => id === orderedSiblingIds[idx]);

    if (matchesExpected) {
      return merged;
    }
    return applyLocalReorder(merged, targetParent, orderedSiblingIds);
  }

  /**
   * Generate one-time onboarding prompt teaching Meta Muse how to sync GGTask.
   */
  function generateMuseSetupPrompt({ lang = 'ja' } = {}) {
    if (lang === 'en') {
      return [
        'To Meta Muse: Please learn and remember the following permanent rules for syncing my Google Tasks.',
        'From now on, whenever I say "sync Google Tasks" or send a manual sync request, follow this exact procedure:',
        '',
        '[1. Connection & Read-Only Rules]',
        '- Connect via the Google Tasks MCP connector (do NOT use Google Calendar integration).',
        '- Treat Google Tasks as strictly read-only. Never complete, delete, or edit task titles, due dates, or notes.',
        '- Google Tasks notes only use the single tag format [Remind: YYYY-MM-DD HH:mm] (24h JST) on line 1. Never add or expect any other status tags.',
        '',
        '[2. Idempotent Reminder Sync via [TaskID: <id>]]',
        '- Fetch all incomplete tasks across all Google Tasks lists.',
        '- Include [TaskID: <id>] in every Muse reminder title you create to link it uniquely to Google Tasks `id`.',
        '- Incomplete task has [Remind: YYYY-MM-DD HH:mm] and no matching [TaskID: <id>] reminder -> Create a Muse reminder for that JST datetime.',
        '- Matching [TaskID: <id>] reminder exists, but datetime or title changed -> Update that existing reminder in place.',
        '- Matching [TaskID: <id>] reminder exists, but the task is completed/deleted or [Remind:] was removed -> Delete that Muse reminder.',
        '- If datetime and title already match -> Do nothing.',
        '',
        '[3. Due-Today Notifications]',
        '- Notify me of incomplete tasks whose `due` date (in JST) is today (or overdue), avoiding duplicate same-day notifications if nothing changed.',
        '',
        'Please confirm you have connected to Google Tasks and remembered these rules.'
      ].join('\n');
    }

    return [
      'Meta Muse へ：今後の Google Tasks 同期のため、以下の基本ルールを記憶してください。',
      '今後私が手動同期の指示を送ったときは、毎回この手順どおりに実行してください。',
      '',
      '【1. 接続と読み取り専用ルール】',
      '- Google Tasks MCP コネクタで接続して使用してください（Google Calendar 連携は使用しません）。',
      '- Google Tasks に対しては完全に「読み取り専用」として振る舞い、タスクの完了・削除・title や due や notes の書き換えは絶対に行わないでください。',
      '- Google Tasks の notes 欄では 1 行目の `[Remind: YYYY-MM-DD HH:mm]`（24時間表記・JST）のみを使用します。それ以外の状態遷移タグを付けたり期待したりしないでください。',
      '',
      '【2. [TaskID: <id>] による冪等リマインダー同期】',
      '- 全タスクリストから未完了タスク（完了・削除・非表示を除く）を取得してください。',
      '- Muse 側のリマインダータイトルには必ず `[TaskID: <id>]` を含め、Google Tasks の不変 ID と一意に紐付けてください。',
      '- 未完了タスクに `[Remind: YYYY-MM-DD HH:mm]` があり対応する `[TaskID: <id>]` リマインダーがない → 指定日時（JST）で新規作成。',
      '- 対応する `[TaskID: <id>]` リマインダーがあるが日時またはタイトルが変わっている → 最新値で上書き更新。',
      '- Muse 側に `[TaskID: <id>]` リマインダーが残っているが、タスクが完了・削除済みまたは `[Remind:]` が解除されている → そのリマインダーを削除。',
      '- 一致していれば何もしない（冪等性維持）。',
      '',
      '【3. 本日期限（due）タスクの通知】',
      '- `due`（本来の締切日・JST 換算）が本日、または期限切れの未完了タスクがあれば通知してください（同日内の内容変化なし時の重複通知は控えること）。',
      '',
      '上記ルールを記憶し、Google Tasks コネクタが使える状態か確認して返答してください。'
    ].join('\n');
  }

  /**
   * Generate a super-simple manual sync prompt for daily Meta Muse usage.
   */
  function generateMuseSyncPrompt({ nowJst, lang = 'ja' } = {}) {
    const timestamp = nowJst || getNowJstString();
    if (lang === 'en') {
      return `Please check Google Tasks now and manually sync my Muse reminders following the Google Tasks sync rules you remembered (Run time: ${timestamp} JST).`;
    }
    return `記憶している Google Tasks 同期ルールに従って、今すぐ Google Tasks を確認し、Muse のリマインダーを手動同期してください（実行時刻: ${timestamp} JST）。`;
  }

  /**
   * Build a serializable local snapshot object for instant startup & tab switching.
   */
  function buildSnapshot({ gasUrl, taskLists, activeListId, tasksByList, fetchedAtByList, savedAt }) {
    const cleanByList = {};
    if (tasksByList && typeof tasksByList === 'object' && !Array.isArray(tasksByList)) {
      for (const [k, v] of Object.entries(tasksByList)) {
        if (Array.isArray(v)) {
          cleanByList[k] = v;
        }
      }
    }
    const cleanFetchedAt = {};
    if (fetchedAtByList && typeof fetchedAtByList === 'object' && !Array.isArray(fetchedAtByList)) {
      for (const [k, v] of Object.entries(fetchedAtByList)) {
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
          cleanFetchedAt[k] = v;
        }
      }
    }
    return {
      gasUrl: typeof gasUrl === 'string' ? gasUrl : '',
      taskLists: Array.isArray(taskLists) ? taskLists : [],
      activeListId: typeof activeListId === 'string' ? activeListId : '',
      tasksByList: cleanByList,
      fetchedAtByList: cleanFetchedAt,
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
      const cleanFetchedAt = {};
      if (parsed.fetchedAtByList && typeof parsed.fetchedAtByList === 'object' && !Array.isArray(parsed.fetchedAtByList)) {
        for (const [k, v] of Object.entries(parsed.fetchedAtByList)) {
          if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
            cleanFetchedAt[k] = v;
          }
        }
      }
      return {
        gasUrl: parsed.gasUrl,
        taskLists: parsed.taskLists,
        activeListId: parsed.activeListId,
        tasksByList: cleanByList,
        fetchedAtByList: cleanFetchedAt,
        savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : 0
      };
    } catch (_) {
      return null;
    }
  }

  /**
   * Evaluate a touch gesture to decide if it is an intentional horizontal list swipe.
   * Returns 'next' (swipe left -> next list), 'prev' (swipe right -> previous list), or null.
   */
  function evaluateHorizontalSwipe({ startX, startY, endX, endY, durationMs, viewportWidth }) {
    if (typeof durationMs === 'number' && durationMs > SWIPE_MAX_DURATION_MS) {
      return null;
    }
    if (
      typeof viewportWidth === 'number' &&
      (startX < SWIPE_EDGE_GUARD_PX || startX > viewportWidth - SWIPE_EDGE_GUARD_PX)
    ) {
      return null;
    }
    const dx = endX - startX;
    const dy = endY - startY;
    if (Math.abs(dx) < SWIPE_MIN_DISTANCE_PX) {
      return null;
    }
    if (Math.abs(dx) <= Math.abs(dy) * SWIPE_DIRECTION_RATIO) {
      return null;
    }
    return dx < 0 ? 'next' : 'prev';
  }

  /**
   * Return the adjacent task list ID in the given direction ('next' | 'prev'), or null at bounds.
   */
  function getAdjacentListId(taskLists, activeListId, direction) {
    if (!Array.isArray(taskLists) || taskLists.length <= 1) {
      return null;
    }
    const idx = taskLists.findIndex((l) => l.id === activeListId);
    if (idx < 0) {
      return null;
    }
    if (direction === 'next') {
      return idx + 1 < taskLists.length ? taskLists[idx + 1].id : null;
    }
    if (direction === 'prev') {
      return idx - 1 >= 0 ? taskLists[idx - 1].id : null;
    }
    return null;
  }

  // Export pure helpers when running under Node.js for unit tests
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      DEFAULT_MUSE_URL,
      TAB_SYNC_TTL_MS,
      VISIBILITY_SYNC_MIN_GAP_MS,
      SWIPE_MIN_DISTANCE_PX,
      SWIPE_DIRECTION_RATIO,
      SWIPE_MAX_DURATION_MS,
      SWIPE_EDGE_GUARD_PX,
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
      formatRepeatBadgeText,
      normalizeRepeatSpec,
      shouldSyncOnTabSwitch,
      shouldSyncOnVisibilityReturn,
      evaluateHorizontalSwipe,
      getAdjacentListId,
      applyLocalReorder,
      reconcileMovedTaskOrder,
      generateMuseSetupPrompt,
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
    fetchedAtByList: {},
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
    taskContainer: document.getElementById('task-container'),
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
    editRepeatType: document.getElementById('edit-repeat-type'),
    repeatWeeklyPanel: document.getElementById('repeat-weekly-panel'),
    repeatMonthlyDayPanel: document.getElementById('repeat-monthly-day-panel'),
    repeatMonthlyNthPanel: document.getElementById('repeat-monthly-nth-panel'),
    editRepeatMonthDay: document.getElementById('edit-repeat-month-day'),
    editRepeatNth: document.getElementById('edit-repeat-nth'),
    editRepeatNthWeekday: document.getElementById('edit-repeat-nth-weekday'),
    weekdayButtons: Array.from(document.querySelectorAll('#repeat-weekly-panel .weekday-btn')),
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
    btnMuseSetup: document.getElementById('btn-muse-setup'),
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
        tasksByList: state.tasksByList,
        fetchedAtByList: state.fetchedAtByList
      });
      localStorage.setItem(STORAGE_KEYS.snapshot, JSON.stringify(snap));
    } catch (_) {
      // Ignore storage quota or serialization issues
    }
  }

  function clearSnapshot() {
    state.tasksByList = {};
    state.fetchedAtByList = {};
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
    state.fetchedAtByList = snap.fetchedAtByList || {};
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

  function renderRepeatSelectOptions() {
    const prevType = els.editRepeatType.value || 'none';
    const prevMonthDay = els.editRepeatMonthDay.value || '1';
    const prevNth = els.editRepeatNth.value || '1';
    const prevNthWeekday = els.editRepeatNthWeekday.value || 'MO';

    const typeOptions = [
      ['none', t('repeatNone')],
      ['weekly', t('repeatWeekly')],
      ['monthly_day', t('repeatMonthlyDay')],
      ['monthly_nth', t('repeatMonthlyNth')]
    ];
    els.editRepeatType.innerHTML = '';
    for (const [val, label] of typeOptions) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = label;
      els.editRepeatType.appendChild(opt);
    }
    els.editRepeatType.value = typeOptions.some(([v]) => v === prevType) ? prevType : 'none';

    for (const btn of els.weekdayButtons) {
      const code = btn.dataset.day;
      btn.textContent = t(`weekdayShort${code}`);
      btn.setAttribute('aria-label', t(`weekdayLong${code}`));
    }

    els.editRepeatMonthDay.innerHTML = '';
    for (let d = 1; d <= 31; d++) {
      const opt = document.createElement('option');
      opt.value = String(d);
      opt.textContent = t('repeatDayFormat', { day: d });
      els.editRepeatMonthDay.appendChild(opt);
    }
    const lastOpt = document.createElement('option');
    lastOpt.value = 'last';
    lastOpt.textContent = t('repeatLastDay');
    els.editRepeatMonthDay.appendChild(lastOpt);
    els.editRepeatMonthDay.value = prevMonthDay === 'last' || (Number(prevMonthDay) >= 1 && Number(prevMonthDay) <= 31)
      ? prevMonthDay
      : '1';

    const nthOptions = [
      ['1', t('repeatNth1')],
      ['2', t('repeatNth2')],
      ['3', t('repeatNth3')],
      ['4', t('repeatNth4')],
      ['-1', t('repeatNthLast')]
    ];
    els.editRepeatNth.innerHTML = '';
    for (const [val, label] of nthOptions) {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = label;
      els.editRepeatNth.appendChild(opt);
    }
    els.editRepeatNth.value = nthOptions.some(([v]) => v === prevNth) ? prevNth : '1';

    els.editRepeatNthWeekday.innerHTML = '';
    for (const code of WEEKDAY_ORDER) {
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = t(`weekdayLong${code}`);
      els.editRepeatNthWeekday.appendChild(opt);
    }
    els.editRepeatNthWeekday.value = VALID_WEEKDAYS.has(prevNthWeekday) ? prevNthWeekday : 'MO';
  }

  function syncRepeatSubpanels() {
    const mode = els.editRepeatType.value;
    els.repeatWeeklyPanel.hidden = mode !== 'weekly';
    els.repeatMonthlyDayPanel.hidden = mode !== 'monthly_day';
    els.repeatMonthlyNthPanel.hidden = mode !== 'monthly_nth';
  }

  function setRepeatFormFromSpec(repeatSpec) {
    let spec = null;
    try {
      spec = normalizeRepeatSpec(repeatSpec);
    } catch (_) {
      spec = null;
    }

    for (const btn of els.weekdayButtons) {
      btn.classList.remove('is-selected');
      btn.setAttribute('aria-pressed', 'false');
    }
    els.editRepeatMonthDay.value = '1';
    els.editRepeatNth.value = '1';
    els.editRepeatNthWeekday.value = 'MO';

    if (!spec) {
      els.editRepeatType.value = 'none';
      syncRepeatSubpanels();
      return;
    }

    if (spec.startsWith('weekly:')) {
      const selected = new Set(spec.slice('weekly:'.length).split(','));
      els.editRepeatType.value = 'weekly';
      for (const btn of els.weekdayButtons) {
        const active = selected.has(btn.dataset.day);
        btn.classList.toggle('is-selected', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
      syncRepeatSubpanels();
      return;
    }

    if (spec === 'monthly:last') {
      els.editRepeatType.value = 'monthly_day';
      els.editRepeatMonthDay.value = 'last';
      syncRepeatSubpanels();
      return;
    }

    const dayMatch = spec.match(/^monthly:day=(\d+)$/);
    if (dayMatch) {
      els.editRepeatType.value = 'monthly_day';
      els.editRepeatMonthDay.value = dayMatch[1];
      syncRepeatSubpanels();
      return;
    }

    const nthMatch = spec.match(/^monthly:nth=(-1|[1-4]),([A-Z]{2})$/);
    if (nthMatch) {
      els.editRepeatType.value = 'monthly_nth';
      els.editRepeatNth.value = nthMatch[1];
      els.editRepeatNthWeekday.value = nthMatch[2];
      syncRepeatSubpanels();
      return;
    }

    els.editRepeatType.value = 'none';
    syncRepeatSubpanels();
  }

  function readRepeatSpecFromForm() {
    const mode = els.editRepeatType.value;
    if (mode === 'none') {
      return { ok: true, repeat: null };
    }
    if (mode === 'weekly') {
      const days = els.weekdayButtons
        .filter((btn) => btn.classList.contains('is-selected'))
        .map((btn) => btn.dataset.day);
      if (days.length === 0) {
        return { ok: false, errorKey: 'toastSelectWeekday' };
      }
      return { ok: true, repeat: normalizeRepeatSpec(`weekly:${days.join(',')}`) };
    }
    if (mode === 'monthly_day') {
      const val = els.editRepeatMonthDay.value;
      return {
        ok: true,
        repeat: val === 'last' ? 'monthly:last' : `monthly:day=${Number(val)}`
      };
    }
    if (mode === 'monthly_nth') {
      const nth = els.editRepeatNth.value;
      const dow = els.editRepeatNthWeekday.value;
      return { ok: true, repeat: `monthly:nth=${nth},${dow}` };
    }
    return { ok: true, repeat: null };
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
    renderRepeatSelectOptions();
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

  function triggerSlideAnimation(el, cls) {
    if (!el || el.hidden) return;
    el.classList.remove('slide-in-next', 'slide-in-prev');
    void el.offsetWidth;
    el.classList.add(cls);
    const onEnd = () => {
      el.classList.remove(cls);
      el.removeEventListener('animationend', onEnd);
    };
    el.addEventListener('animationend', onEnd);
  }

  function selectTaskList(listId, { animateDirection = null } = {}) {
    if (!listId || listId === state.activeListId) return;
    state.activeListId = listId;
    localStorage.setItem(STORAGE_KEYS.activeListId, listId);
    const cached = state.tasksByList[listId];
    const hasCached = Array.isArray(cached);
    if (hasCached) {
      state.tasks = cached;
      state.hasLoadedOnce = true;
    } else {
      state.tasks = [];
      state.hasLoadedOnce = false;
    }
    setSubtaskParent(null);
    renderTabs({ scrollActiveIntoView: true });
    renderTasks();

    if (animateDirection === 'next' || animateDirection === 'prev') {
      const cls = animateDirection === 'next' ? 'slide-in-next' : 'slide-in-prev';
      triggerSlideAnimation(els.taskList, cls);
      triggerSlideAnimation(els.emptyState, cls);
    }

    const lastFetched = state.fetchedAtByList[listId] || 0;
    if (shouldSyncOnTabSwitch({ hasCachedTasks: hasCached, lastFetchedAt: lastFetched })) {
      refreshTasks({ silent: hasCached, force: true });
    } else {
      const hhmm = getNowJstString(new Date(lastFetched)).slice(11);
      setSyncStatus('ok', 'statusSynced', { time: hhmm });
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
      btn.addEventListener('click', () => selectTaskList(list.id));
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
    } else if (type === 'repeat') {
      const p1 = document.createElementNS(svgNS, 'polyline');
      p1.setAttribute('points', '17 1 21 5 17 9');
      const p2 = document.createElementNS(svgNS, 'path');
      p2.setAttribute('d', 'M3 11V9a4 4 0 0 1 4-4h14');
      const p3 = document.createElementNS(svgNS, 'polyline');
      p3.setAttribute('points', '7 23 3 19 7 15');
      const p4 = document.createElementNS(svgNS, 'path');
      p4.setAttribute('d', 'M21 13v2a4 4 0 0 1-4 4H3');
      svg.append(p1, p2, p3, p4);
    } else if (type === 'grip') {
      const coords = [
        [9, 5], [15, 5],
        [9, 12], [15, 12],
        [9, 19], [15, 19]
      ];
      for (const [cx, cy] of coords) {
        const dot = document.createElementNS(svgNS, 'circle');
        dot.setAttribute('cx', String(cx));
        dot.setAttribute('cy', String(cy));
        dot.setAttribute('r', '1.4');
        dot.setAttribute('fill', 'currentColor');
        dot.setAttribute('stroke', 'none');
        svg.appendChild(dot);
      }
    } else if (type === 'check') {
      svg.setAttribute('width', '14');
      svg.setAttribute('height', '14');
      const poly = document.createElementNS(svgNS, 'polyline');
      poly.setAttribute('points', '20 6 9 17 4 12');
      svg.appendChild(poly);
    }
    return svg;
  }

  function startTaskDrag(startEvent, li, handleBtn) {
    if (startEvent.button !== 0 && startEvent.pointerType === 'mouse') {
      return;
    }
    const containerUl = li.parentElement;
    if (!containerUl) return;

    const initialSiblings = Array.from(containerUl.children).filter((el) => el.classList.contains('task-item'));
    if (initialSiblings.length <= 1) {
      return;
    }

    startEvent.preventDefault();
    const pointerId = startEvent.pointerId;
    const taskId = li.dataset.taskId;
    const parentId = li.dataset.parentId || null;
    const initialOrder = initialSiblings.map((el) => el.dataset.taskId);

    li.classList.add('is-dragging');
    document.body.classList.add('is-reordering');

    let finished = false;

    function maybeAutoScroll(clientY) {
      const topThreshold = 90;
      const bottomThreshold = window.innerHeight - 90;
      if (clientY < topThreshold) {
        window.scrollBy(0, -10);
      } else if (clientY > bottomThreshold) {
        window.scrollBy(0, 10);
      }
    }

    function onPointerMove(e) {
      if (e.pointerId !== pointerId) return;
      e.preventDefault();
      maybeAutoScroll(e.clientY);

      const siblings = Array.from(containerUl.children).filter((el) => el.classList.contains('task-item') && el !== li);
      let insertBeforeEl = null;
      for (const sib of siblings) {
        const rect = sib.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        if (e.clientY < midY) {
          insertBeforeEl = sib;
          break;
        }
      }
      if (insertBeforeEl) {
        if (li.nextElementSibling !== insertBeforeEl) {
          containerUl.insertBefore(li, insertBeforeEl);
        }
      } else if (containerUl.lastElementChild !== li) {
        containerUl.appendChild(li);
      }
    }

    function cleanup() {
      li.classList.remove('is-dragging');
      document.body.classList.remove('is-reordering');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      if (typeof handleBtn.releasePointerCapture === 'function') {
        try { handleBtn.releasePointerCapture(pointerId); } catch (_) { /* ignore */ }
      }
    }

    async function onPointerUp(e) {
      if (e.pointerId !== pointerId || finished) return;
      finished = true;
      cleanup();

      const finalSiblings = Array.from(containerUl.children).filter((el) => el.classList.contains('task-item'));
      const newOrder = finalSiblings.map((el) => el.dataset.taskId);
      const changed = newOrder.length === initialOrder.length && newOrder.some((id, idx) => id !== initialOrder[idx]);
      if (!changed) {
        return;
      }

      const newIndex = newOrder.indexOf(taskId);
      const previousId = newIndex > 0 ? newOrder[newIndex - 1] : null;
      const prevTasksSnapshot = state.tasks.slice();

      state.tasks = applyLocalReorder(state.tasks, parentId, newOrder);
      if (state.activeListId) {
        state.tasksByList[state.activeListId] = state.tasks;
      }
      persistSnapshot();
      renderTasks();

      try {
        const res = await callGasApi({
          action: 'move',
          listId: state.activeListId || '@default',
          taskId,
          parent: parentId,
          previous: previousId
        });
        state.tasks = reconcileMovedTaskOrder(state.tasks, parentId, newOrder, res && res.task ? res.task : null);
        if (state.activeListId) {
          state.tasksByList[state.activeListId] = state.tasks;
        }
        persistSnapshot();
      } catch (err) {
        state.tasks = prevTasksSnapshot;
        if (state.activeListId) {
          state.tasksByList[state.activeListId] = state.tasks;
        }
        persistSnapshot();
        renderTasks();
        showToast(t('toastMoveFailed', { error: err.message || 'Error' }), { isError: true });
      }
    }

    function onPointerCancel(e) {
      if (e.pointerId !== pointerId || finished) return;
      finished = true;
      cleanup();
      renderTasks();
    }

    if (typeof handleBtn.setPointerCapture === 'function') {
      try { handleBtn.setPointerCapture(pointerId); } catch (_) { /* ignore */ }
    }
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
  }

  function renderTaskNode(node, todayJst, isSubtask) {
    const li = document.createElement('li');
    li.className = 'task-item';
    li.dataset.taskId = node.id;
    li.dataset.parentId = node.parent || '';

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
    const hasMeta = Boolean(dueStr || node.remindAt || node.repeat);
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

      if (node.repeat) {
        const repeatText = formatRepeatBadgeText(node.repeat, state.lang);
        if (repeatText) {
          const repeatBadge = document.createElement('span');
          repeatBadge.className = 'badge badge-repeat';
          const repeatLabel = t('repeatTooltip', { spec: repeatText });
          repeatBadge.title = repeatLabel;
          repeatBadge.setAttribute('aria-label', repeatLabel);
          repeatBadge.appendChild(createSvgIcon('repeat'));
          const span = document.createElement('span');
          span.textContent = repeatText;
          repeatBadge.appendChild(span);
          metaEl.appendChild(repeatBadge);
        }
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

    const actionsEl = document.createElement('div');
    actionsEl.className = 'task-actions';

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
      actionsEl.appendChild(subBtn);
    }

    const dragBtn = document.createElement('button');
    dragBtn.type = 'button';
    dragBtn.className = 'task-drag-handle';
    dragBtn.title = t('dragHandleAria');
    dragBtn.setAttribute('aria-label', t('dragHandleAria'));
    dragBtn.appendChild(createSvgIcon('grip'));
    dragBtn.addEventListener('pointerdown', (e) => startTaskDrag(e, li, dragBtn));
    actionsEl.appendChild(dragBtn);

    card.appendChild(actionsEl);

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

        const fetchedNow = Date.now();
        if (nextActiveId) {
          state.tasksByList[nextActiveId] = nextTasks;
          state.fetchedAtByList[nextActiveId] = fetchedNow;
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
        state.lastRefreshAt = fetchedNow;

        const validIds = new Set(nextLists.map((l) => l.id));
        if (validIds.size > 0) {
          for (const id of Object.keys(state.tasksByList)) {
            if (!validIds.has(id)) {
              delete state.tasksByList[id];
            }
          }
          for (const id of Object.keys(state.fetchedAtByList)) {
            if (!validIds.has(id)) {
              delete state.fetchedAtByList[id];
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
        state.tasks.push(res.task);
        if (state.activeListId) {
          state.tasksByList[state.activeListId] = state.tasks;
        }
        persistSnapshot();
        renderTasks();
      } else {
        await refreshTasks({ silent: false, force: true });
      }
    } catch (err) {
      showToast(t('toastAddFailed', { error: err.message || 'Error' }), { isError: true });
    } finally {
      els.btnQuickAdd.disabled = false;
    }
  }

  async function handleCompleteTask(task, cardEl) {
    cardEl.classList.add('is-completing');
    try {
      const res = await callGasApi({
        action: 'complete',
        listId: state.activeListId || '@default',
        taskId: task.id
      });
      recordSessionChange('actionComplete', task);
      state.tasks = state.tasks.filter((tItem) => tItem.id !== task.id);
      if (res && res.nextTask) {
        state.tasks.push(res.nextTask);
        recordSessionChange('actionCreate', res.nextTask);
        showToast(t('toastNextRepeatCreated', { title: res.nextTask.title }));
      }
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
    setRepeatFormFromSpec(null);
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
    setRepeatFormFromSpec(task.repeat || null);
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
    const repeatRead = readRepeatSpecFromForm();
    if (!repeatRead.ok) {
      showToast(t(repeatRead.errorKey), { isError: true });
      return;
    }
    const repeat = repeatRead.repeat;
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
          repeat,
          notes,
          parent
        });
        els.quickTitle.value = '';
        setSubtaskParent(null);
        if (res && res.task) {
          recordSessionChange('actionCreate', res.task);
          state.tasks.push(res.task);
          if (state.activeListId) {
            state.tasksByList[state.activeListId] = state.tasks;
          }
          persistSnapshot();
          closeEditModal();
          renderTasks();
        } else {
          closeEditModal();
          await refreshTasks({ silent: false, force: true });
        }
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
        repeat,
        notes
      });
      if (res && res.task) {
        recordSessionChange('actionUpdate', res.task);
        state.tasks = state.tasks.map((tItem) => (tItem.id === taskId ? res.task : tItem));
        if (state.activeListId) {
          state.tasksByList[state.activeListId] = state.tasks;
        }
        persistSnapshot();
        closeEditModal();
        renderTasks();
      } else {
        closeEditModal();
        await refreshTasks({ silent: false, force: true });
      }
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
      state.tasks = state.tasks.filter((tItem) => tItem.id !== taskId && tItem.parent !== taskId);
      if (state.activeListId) {
        state.tasksByList[state.activeListId] = state.tasks;
      }
      persistSnapshot();
      closeEditModal();
      renderTasks();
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

  function copyAndOpenMuse(promptText, museUrl, successKey) {
    // Open Muse synchronously in click handler to avoid iOS Safari popup blocking
    const openedWin = window.open(museUrl, '_blank', 'noopener,noreferrer');

    const finishToast = (copied) => {
      if (!copied) {
        showToast(t('toastCopyFailed'), {
          isError: true,
          linkUrl: !openedWin ? museUrl : '',
          linkLabel: !openedWin ? t('openMuseLink') : ''
        });
        return;
      }
      showToast(t(successKey), {
        linkUrl: !openedWin ? museUrl : '',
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

  function handleMuseSyncClick() {
    const settings = getSettings();
    const promptText = generateMuseSyncPrompt({ lang: state.lang });
    copyAndOpenMuse(promptText, settings.museUrl, 'toastCopied');
  }

  function handleMuseSetupClick() {
    const settings = getSettings();
    const inputMuseUrl = els.settingMuseUrl ? els.settingMuseUrl.value.trim() : '';
    const targetMuseUrl = inputMuseUrl || settings.museUrl;
    const promptText = generateMuseSetupPrompt({ lang: state.lang });
    copyAndOpenMuse(promptText, targetMuseUrl, 'toastMuseSetupCopied');
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js', { scope: '/ggtask/' }).catch(() => {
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
    els.editRepeatType.addEventListener('change', syncRepeatSubpanels);
    for (const btn of els.weekdayButtons) {
      btn.addEventListener('click', () => {
        const nextSelected = !btn.classList.contains('is-selected');
        btn.classList.toggle('is-selected', nextSelected);
        btn.setAttribute('aria-pressed', nextSelected ? 'true' : 'false');
      });
    }
    els.btnAddSubtaskFromEdit.addEventListener('click', () => {
      const task = state.tasks.find((tItem) => tItem.id === state.editingTaskId);
      closeEditModal();
      if (task) {
        setSubtaskParent({ id: task.id, title: task.title });
        els.quickTitle.focus();
      }
    });

    els.settingsForm.addEventListener('submit', handleSettingsSubmit);
    els.btnMuseSetup.addEventListener('click', handleMuseSetupClick);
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

    // Horizontal swipe on task list area switches between lists
    if (els.taskContainer) {
      let swipeTrack = null;

      els.taskContainer.addEventListener('touchstart', (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        if (document.body.classList.contains('is-reordering')) return;
        if (!els.editModal.hidden || !els.settingsModal.hidden) return;
        if (state.taskLists.length <= 1) return;
        if (e.target && e.target.closest && e.target.closest('.task-drag-handle, input, textarea, select')) {
          return;
        }
        const touch = e.touches[0];
        swipeTrack = {
          startX: touch.clientX,
          startY: touch.clientY,
          startTime: Date.now(),
          cancelled: false
        };
      }, { passive: true });

      els.taskContainer.addEventListener('touchmove', (e) => {
        if (!swipeTrack) return;
        if (!e.touches || e.touches.length !== 1 || document.body.classList.contains('is-reordering')) {
          swipeTrack.cancelled = true;
        }
      }, { passive: true });

      els.taskContainer.addEventListener('touchend', (e) => {
        const track = swipeTrack;
        swipeTrack = null;
        if (!track || track.cancelled || !e.changedTouches || e.changedTouches.length === 0) {
          return;
        }
        const touch = e.changedTouches[0];
        const dir = evaluateHorizontalSwipe({
          startX: track.startX,
          startY: track.startY,
          endX: touch.clientX,
          endY: touch.clientY,
          durationMs: Date.now() - track.startTime,
          viewportWidth: window.innerWidth
        });
        if (!dir) return;
        const nextId = getAdjacentListId(state.taskLists, state.activeListId, dir);
        if (nextId) {
          selectTaskList(nextId, { animateDirection: dir });
        }
      }, { passive: true });

      els.taskContainer.addEventListener('touchcancel', () => {
        swipeTrack = null;
      }, { passive: true });
    }

    // Auto-reload when returning to app/tab (with 15s gap guard)
    function handleVisibilityReturn() {
      const lastFetched = state.fetchedAtByList[state.activeListId] || 0;
      if (shouldSyncOnVisibilityReturn({ lastFetchedAt: lastFetched })) {
        refreshTasks({ silent: true });
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        handleVisibilityReturn();
      }
    });
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        handleVisibilityReturn();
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
