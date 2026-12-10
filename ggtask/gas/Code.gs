/**
 * Custom Google Tasks Proxy API (Google Apps Script Web App)
 *
 * Requires Advanced Google Service: Tasks API (v1)
 * Requires Script Property: API_SECRET_TOKEN
 */

const REMIND_LINE_REGEX = /^\[Remind:\s*(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2})\](?:\r?\n)?/;
const REMIND_VALUE_REGEX = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
const REPEAT_LINE_REGEX = /^\[Repeat:\s*([^\]]+)\](?:\r?\n)?/;
const DATE_PREFIX_REGEX = /^(\d{4}-\d{2}-\d{2})(?:$|T)/;

const WEEKDAY_ORDER = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const WEEKDAY_TO_JS = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
const JS_TO_WEEKDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/**
 * Create a JSON ContentService response.
 * Note: GAS Web Apps automatically include CORS headers for simple requests
 * (GET or POST with Content-Type: text/plain;charset=utf-8).
 */
function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Create an Error carrying an HTTP-style status code.
 */
function createHttpError(statusCode, message) {
  var err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

/**
 * Verify request token against Script Property API_SECRET_TOKEN.
 * Rejects if server property is missing/empty or does not match strictly.
 */
function verifyToken(providedToken) {
  var expected = PropertiesService.getScriptProperties().getProperty('API_SECRET_TOKEN');
  if (!expected || String(expected).trim() === '') {
    return false;
  }
  return String(providedToken || '') === String(expected);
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
  var trimmed = String(rawRepeat).trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.indexOf('weekly:') === 0) {
    var rawDays = trimmed.slice('weekly:'.length).split(',');
    var daySet = {};
    for (var i = 0; i < rawDays.length; i++) {
      var code = rawDays[i].trim().toUpperCase();
      if (!Object.prototype.hasOwnProperty.call(WEEKDAY_TO_JS, code)) {
        throw createHttpError(400, 'Invalid repeat weekday: ' + code);
      }
      daySet[code] = true;
    }
    var ordered = [];
    for (var j = 0; j < WEEKDAY_ORDER.length; j++) {
      if (daySet[WEEKDAY_ORDER[j]]) {
        ordered.push(WEEKDAY_ORDER[j]);
      }
    }
    if (ordered.length === 0) {
      throw createHttpError(400, 'Weekly repeat requires at least one weekday');
    }
    return 'weekly:' + ordered.join(',');
  }

  if (trimmed === 'monthly:last') {
    return 'monthly:last';
  }

  var dayMatch = trimmed.match(/^monthly:day=(\d{1,2})$/);
  if (dayMatch) {
    var dayNum = Number(dayMatch[1]);
    if (dayNum >= 1 && dayNum <= 31) {
      return 'monthly:day=' + dayNum;
    }
    throw createHttpError(400, 'Monthly day must be between 1 and 31');
  }

  var nthMatch = trimmed.match(/^monthly:nth=(-1|[1-4]),([A-Za-z]{2})$/);
  if (nthMatch) {
    var nth = Number(nthMatch[1]);
    var dow = nthMatch[2].toUpperCase();
    if (Object.prototype.hasOwnProperty.call(WEEKDAY_TO_JS, dow)) {
      return 'monthly:nth=' + nth + ',' + dow;
    }
  }

  throw createHttpError(400, 'Invalid repeat format');
}

/**
 * Parse Google Tasks notes into { remindAt, repeat, bodyNotes }.
 * - Line 1: optional [Remind: YYYY-MM-DD HH:mm]
 * - Next line: optional [Repeat: <spec>]
 */
function parseTaskNotes(rawNotes) {
  var normalized = typeof rawNotes === 'string' ? rawNotes.replace(/\r\n/g, '\n') : '';
  var remindAt = null;
  var repeat = null;
  var rest = normalized;

  var remindMatch = rest.match(REMIND_LINE_REGEX);
  if (remindMatch) {
    remindAt = remindMatch[1].replace(/\s+/, ' ');
    rest = rest.slice(remindMatch[0].length);
  }

  var repeatMatch = rest.match(REPEAT_LINE_REGEX);
  if (repeatMatch) {
    try {
      repeat = normalizeRepeatSpec(repeatMatch[1]);
      rest = rest.slice(repeatMatch[0].length);
    } catch (e) {
      repeat = null;
    }
  }

  return {
    remindAt: remindAt,
    repeat: repeat,
    bodyNotes: rest
  };
}

/**
 * Build Google Tasks notes from remindAt, bodyNotes, and optional repeat.
 * - Strips any existing leading [Remind: ...] / [Repeat: ...] lines to prevent duplicates.
 * - Always places [Remind: YYYY-MM-DD HH:mm] on line 1 when set, followed by [Repeat: ...] when set.
 */
function buildTaskNotes(remindAt, bodyNotes, repeat) {
  var body = typeof bodyNotes === 'string' ? bodyNotes.replace(/\r\n/g, '\n') : '';
  while (REMIND_LINE_REGEX.test(body) || REPEAT_LINE_REGEX.test(body)) {
    if (REMIND_LINE_REGEX.test(body)) {
      body = body.replace(REMIND_LINE_REGEX, '');
    }
    if (REPEAT_LINE_REGEX.test(body)) {
      body = body.replace(REPEAT_LINE_REGEX, '');
    }
  }

  var cleanRemind = remindAt === null || remindAt === undefined
    ? ''
    : String(remindAt).trim().replace(/\s+/, ' ');

  if (cleanRemind && !REMIND_VALUE_REGEX.test(cleanRemind)) {
    throw createHttpError(400, 'Invalid remindAt format. Expected YYYY-MM-DD HH:mm');
  }

  var cleanRepeat = normalizeRepeatSpec(repeat);
  var headerLines = [];
  if (cleanRemind) {
    headerLines.push('[Remind: ' + cleanRemind + ']');
  }
  if (cleanRepeat) {
    headerLines.push('[Repeat: ' + cleanRepeat + ']');
  }
  if (body) {
    headerLines.push(body);
  }
  return headerLines.join('\n');
}

function pad2(n) {
  return n < 10 ? '0' + n : String(n);
}

function formatYmd(y, m, d) {
  return y + '-' + pad2(m) + '-' + pad2(d);
}

function parseYmd(ymd) {
  var match = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return {
    y: Number(match[1]),
    m: Number(match[2]),
    d: Number(match[3])
  };
}

function getTodayJstDateStr(nowMs) {
  var ms = typeof nowMs === 'number' ? nowMs : Date.now();
  var jst = new Date(ms + 9 * 60 * 60 * 1000);
  return formatYmd(jst.getUTCFullYear(), jst.getUTCMonth() + 1, jst.getUTCDate());
}

function daysInMonth(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function addDaysYmd(ymd, deltaDays) {
  var p = parseYmd(ymd);
  var dt = new Date(Date.UTC(p.y, p.m - 1, p.d + deltaDays));
  return formatYmd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

function diffDaysYmd(ymdA, ymdB) {
  var a = parseYmd(ymdA);
  var b = parseYmd(ymdB);
  var msA = Date.UTC(a.y, a.m - 1, a.d);
  var msB = Date.UTC(b.y, b.m - 1, b.d);
  return Math.round((msA - msB) / 86400000);
}

function weekdayOfYmd(y, m, d) {
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function getNthWeekdayOfMonth(y, m, nth, targetDow) {
  var totalDays = daysInMonth(y, m);
  if (nth === -1) {
    for (var d = totalDays; d >= 1; d--) {
      if (weekdayOfYmd(y, m, d) === targetDow) {
        return formatYmd(y, m, d);
      }
    }
  } else {
    var firstDow = weekdayOfYmd(y, m, 1);
    var offset = (targetDow - firstDow + 7) % 7;
    var day = 1 + offset + (nth - 1) * 7;
    if (day <= totalDays) {
      return formatYmd(y, m, day);
    }
  }
  return null;
}

function nextMonthYm(y, m) {
  return m === 12 ? { y: y + 1, m: 1 } : { y: y, m: m + 1 };
}

/**
 * Compute the strictly next occurrence date (YYYY-MM-DD > anchorYmd) for a repeat spec.
 */
function computeNextOccurrenceDate(anchorYmd, rawRepeat) {
  var spec = normalizeRepeatSpec(rawRepeat);
  if (!spec) return null;

  if (spec.indexOf('weekly:') === 0) {
    var dayCodes = spec.slice('weekly:'.length).split(',');
    var allowed = {};
    for (var i = 0; i < dayCodes.length; i++) {
      allowed[dayCodes[i]] = true;
    }
    for (var step = 1; step <= 7; step++) {
      var cand = addDaysYmd(anchorYmd, step);
      var p = parseYmd(cand);
      var code = JS_TO_WEEKDAY[weekdayOfYmd(p.y, p.m, p.d)];
      if (allowed[code]) {
        return cand;
      }
    }
  }

  var anchor = parseYmd(anchorYmd);
  if (spec === 'monthly:last') {
    var lastCand = formatYmd(anchor.y, anchor.m, daysInMonth(anchor.y, anchor.m));
    if (lastCand > anchorYmd) {
      return lastCand;
    }
    var nmLast = nextMonthYm(anchor.y, anchor.m);
    return formatYmd(nmLast.y, nmLast.m, daysInMonth(nmLast.y, nmLast.m));
  }

  var dayMatch = spec.match(/^monthly:day=(\d+)$/);
  if (dayMatch) {
    var targetDay = Number(dayMatch[1]);
    var candDay = Math.min(targetDay, daysInMonth(anchor.y, anchor.m));
    var candYmd = formatYmd(anchor.y, anchor.m, candDay);
    if (candYmd > anchorYmd) {
      return candYmd;
    }
    var nmDay = nextMonthYm(anchor.y, anchor.m);
    return formatYmd(nmDay.y, nmDay.m, Math.min(targetDay, daysInMonth(nmDay.y, nmDay.m)));
  }

  var nthMatch = spec.match(/^monthly:nth=(-1|[1-4]),([A-Z]{2})$/);
  if (nthMatch) {
    var nth = Number(nthMatch[1]);
    var targetDow = WEEKDAY_TO_JS[nthMatch[2]];
    var nthCand = getNthWeekdayOfMonth(anchor.y, anchor.m, nth, targetDow);
    if (nthCand && nthCand > anchorYmd) {
      return nthCand;
    }
    var nmNth = nextMonthYm(anchor.y, anchor.m);
    return getNthWeekdayOfMonth(nmNth.y, nmNth.m, nth, targetDow);
  }

  return null;
}

/**
 * Compute next { nextDue, nextRemindAt } preserving lead time between due and remindAt.
 */
function computeNextSchedule(existingTask, parsedNotes, todayJst) {
  var origDueMatch = existingTask && existingTask.due ? String(existingTask.due).match(DATE_PREFIX_REGEX) : null;
  var origDueYmd = origDueMatch ? origDueMatch[1] : null;

  var origRemindYmd = null;
  var origRemindTime = null;
  if (parsedNotes && parsedNotes.remindAt) {
    var parts = parsedNotes.remindAt.split(' ');
    origRemindYmd = parts[0];
    origRemindTime = parts[1];
  }

  var anchor = todayJst;
  if (origDueYmd) {
    anchor = origDueYmd > todayJst ? origDueYmd : todayJst;
  } else if (origRemindYmd) {
    anchor = origRemindYmd > todayJst ? origRemindYmd : todayJst;
  }

  var nextDate = computeNextOccurrenceDate(anchor, parsedNotes.repeat);
  if (origDueYmd && origRemindYmd) {
    var offsetDays = diffDaysYmd(origRemindYmd, origDueYmd);
    return {
      nextDue: nextDate,
      nextRemindAt: addDaysYmd(nextDate, offsetDays) + ' ' + origRemindTime
    };
  }
  if (origRemindYmd) {
    return {
      nextDue: null,
      nextRemindAt: nextDate + ' ' + origRemindTime
    };
  }
  return {
    nextDue: nextDate,
    nextRemindAt: null
  };
}

/**
 * Normalize due date into Google Tasks ISO 8601 format (YYYY-MM-DDT00:00:00.000Z) or null.
 */
function normalizeDue(due) {
  if (due === null || due === undefined) {
    return null;
  }
  var trimmed = String(due).trim();
  if (!trimmed) {
    return null;
  }
  var match = trimmed.match(DATE_PREFIX_REGEX);
  if (!match) {
    throw createHttpError(400, 'Invalid due format. Expected YYYY-MM-DD or ISO 8601');
  }
  return match[1] + 'T00:00:00.000Z';
}

/**
 * Format a Google Tasks resource for the PWA frontend.
 */
function formatTask(task) {
  var parsed = parseTaskNotes(task.notes || '');
  return {
    id: task.id,
    title: task.title || '',
    due: task.due || null,
    parent: task.parent || null,
    position: task.position || '',
    notes: task.notes || '',
    remindAt: parsed.remindAt,
    repeat: parsed.repeat,
    bodyNotes: parsed.bodyNotes,
    status: task.status || 'needsAction',
    updated: task.updated || null
  };
}

/**
 * Fetch all task lists with pagination.
 */
function fetchAllTaskLists() {
  var lists = [];
  var pageToken = null;
  do {
    var options = { maxResults: 100 };
    if (pageToken) {
      options.pageToken = pageToken;
    }
    var res = Tasks.Tasklists.list(options);
    var items = (res && res.items) ? res.items : [];
    for (var i = 0; i < items.length; i++) {
      lists.push({
        id: items[i].id,
        title: items[i].title || ''
      });
    }
    pageToken = res && res.nextPageToken ? res.nextPageToken : null;
  } while (pageToken);
  return lists;
}

/**
 * Resolve target listId (requested listId, or @default task list ID).
 */
function resolveListId(requestedListId, taskLists) {
  if (requestedListId && String(requestedListId).trim() !== '') {
    return String(requestedListId).trim();
  }
  try {
    var defaultList = Tasks.Tasklists.get('@default');
    if (defaultList && defaultList.id) {
      return defaultList.id;
    }
  } catch (e) {
    // Fall back to first task list below
  }
  if (taskLists && taskLists.length > 0) {
    return taskLists[0].id;
  }
  return '@default';
}

/**
 * Fetch all incomplete, non-deleted, non-hidden tasks in a list across pages.
 * Preserves parent and position for client-side tree reconstruction.
 */
function fetchIncompleteTasks(listId) {
  var tasks = [];
  var pageToken = null;
  do {
    var options = {
      showCompleted: false,
      showDeleted: false,
      showHidden: false,
      maxResults: 100
    };
    if (pageToken) {
      options.pageToken = pageToken;
    }
    var res = Tasks.Tasks.list(listId, options);
    var items = (res && res.items) ? res.items : [];
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (item.deleted || item.hidden || item.status === 'completed') {
        continue;
      }
      tasks.push(formatTask(item));
    }
    pageToken = res && res.nextPageToken ? res.nextPageToken : null;
  } while (pageToken);

  tasks.sort(function (a, b) {
    if (a.position < b.position) return -1;
    if (a.position > b.position) return 1;
    return 0;
  });

  return tasks;
}

/**
 * GET endpoint (supports action=list via query parameters).
 */
function doGet(e) {
  var params = (e && e.parameter) ? Object.assign({}, e.parameter) : {};
  if (!params.action) {
    params.action = 'list';
  }
  return jsonResponse(handleRequest(params));
}

/**
 * POST endpoint (receives JSON body as text/plain or application/json).
 */
function doPost(e) {
  var payload = {};
  var rawContents = e && e.postData && e.postData.contents ? String(e.postData.contents) : '';
  if (rawContents.trim() !== '') {
    try {
      payload = JSON.parse(rawContents);
    } catch (err) {
      return jsonResponse({
        ok: false,
        status: 400,
        error: 'Invalid JSON request body'
      });
    }
  } else if (e && e.parameter) {
    payload = Object.assign({}, e.parameter);
  }
  return jsonResponse(handleRequest(payload));
}

/**
 * Core request router for all 6 actions: list, create, update, complete, delete, move.
 */
function handleRequest(req) {
  if (!req || typeof req !== 'object') {
    return { ok: false, status: 400, error: 'Invalid request payload' };
  }

  if (!verifyToken(req.token)) {
    return { ok: false, status: 401, error: 'Unauthorized' };
  }

  var action = String(req.action || '').trim();
  var listId = (req.listId && String(req.listId).trim() !== '') ? String(req.listId).trim() : '@default';

  try {
    switch (action) {
      case 'list': {
        var taskLists = fetchAllTaskLists();
        var activeListId = resolveListId(req.listId, taskLists);
        var tasks = fetchIncompleteTasks(activeListId);
        return {
          ok: true,
          status: 200,
          taskLists: taskLists,
          activeListId: activeListId,
          tasks: tasks,
          fetchedAt: new Date().toISOString()
        };
      }

      case 'create': {
        var title = req.title !== undefined && req.title !== null ? String(req.title).trim() : '';
        if (!title) {
          throw createHttpError(400, 'title is required');
        }
        var createResource = {
          title: title,
          notes: buildTaskNotes(req.remindAt, req.notes, req.repeat)
        };
        var normalizedCreateDue = normalizeDue(req.due);
        if (normalizedCreateDue !== null) {
          createResource.due = normalizedCreateDue;
        }
        var insertOpts = {};
        if (req.parent && String(req.parent).trim() !== '') {
          insertOpts.parent = String(req.parent).trim();
        }
        var created = Tasks.Tasks.insert(createResource, listId, insertOpts);
        return {
          ok: true,
          status: 200,
          task: formatTask(created)
        };
      }

      case 'update': {
        var taskId = req.taskId ? String(req.taskId).trim() : '';
        if (!taskId) {
          throw createHttpError(400, 'taskId is required');
        }

        var patchBody = {};
        var hasTitle = Object.prototype.hasOwnProperty.call(req, 'title');
        var hasDue = Object.prototype.hasOwnProperty.call(req, 'due');
        var hasRemind = Object.prototype.hasOwnProperty.call(req, 'remindAt');
        var hasNotes = Object.prototype.hasOwnProperty.call(req, 'notes');
        var hasRepeat = Object.prototype.hasOwnProperty.call(req, 'repeat');

        if (hasTitle) {
          var nextTitle = req.title !== null && req.title !== undefined ? String(req.title).trim() : '';
          if (!nextTitle) {
            throw createHttpError(400, 'title cannot be empty');
          }
          patchBody.title = nextTitle;
        }

        var existingTask = null;
        if (hasRemind || hasNotes || hasRepeat) {
          var nextRemind = req.remindAt;
          var nextBody = req.notes;
          var nextRepeat = req.repeat;
          if (!hasRemind || !hasNotes || !hasRepeat) {
            existingTask = Tasks.Tasks.get(listId, taskId);
            var parsedExisting = parseTaskNotes(existingTask && existingTask.notes ? existingTask.notes : '');
            if (!hasRemind) nextRemind = parsedExisting.remindAt;
            if (!hasNotes) nextBody = parsedExisting.bodyNotes;
            if (!hasRepeat) nextRepeat = parsedExisting.repeat;
          }
          patchBody.notes = buildTaskNotes(nextRemind, nextBody, nextRepeat);
        }

        var normalizedUpdateDue;
        if (hasDue) {
          normalizedUpdateDue = normalizeDue(req.due);
          patchBody.due = normalizedUpdateDue;
        }

        var updated = Tasks.Tasks.patch(patchBody, listId, taskId);

        // Fallback if Google Tasks API patch leaves `due` intact when `due: null` was sent
        if (hasDue && normalizedUpdateDue === null && updated && updated.due) {
          var fullTask = existingTask || Tasks.Tasks.get(listId, taskId);
          delete fullTask.due;
          if (patchBody.title !== undefined) fullTask.title = patchBody.title;
          if (patchBody.notes !== undefined) fullTask.notes = patchBody.notes;
          updated = Tasks.Tasks.update(fullTask, listId, taskId);
        }

        return {
          ok: true,
          status: 200,
          task: formatTask(updated)
        };
      }

      case 'complete': {
        var completeId = req.taskId ? String(req.taskId).trim() : '';
        if (!completeId) {
          throw createHttpError(400, 'taskId is required');
        }
        var existingBeforeComplete = Tasks.Tasks.get(listId, completeId);
        Tasks.Tasks.patch({ status: 'completed' }, listId, completeId);

        var nextTaskFormatted = null;
        var parsedRepeat = parseTaskNotes(existingBeforeComplete && existingBeforeComplete.notes ? existingBeforeComplete.notes : '');
        if (parsedRepeat.repeat) {
          var schedule = computeNextSchedule(existingBeforeComplete, parsedRepeat, getTodayJstDateStr());
          var nextResource = {
            title: (existingBeforeComplete && existingBeforeComplete.title) || '',
            notes: buildTaskNotes(schedule.nextRemindAt, parsedRepeat.bodyNotes, parsedRepeat.repeat)
          };
          if (schedule.nextDue) {
            nextResource.due = normalizeDue(schedule.nextDue);
          }
          var nextInsertOpts = {};
          if (existingBeforeComplete && existingBeforeComplete.parent) {
            nextInsertOpts.parent = String(existingBeforeComplete.parent);
          }
          var createdNext = Tasks.Tasks.insert(nextResource, listId, nextInsertOpts);
          nextTaskFormatted = formatTask(createdNext);
        }

        return {
          ok: true,
          status: 200,
          taskId: completeId,
          nextTask: nextTaskFormatted
        };
      }

      case 'delete': {
        var deleteId = req.taskId ? String(req.taskId).trim() : '';
        if (!deleteId) {
          throw createHttpError(400, 'taskId is required');
        }
        Tasks.Tasks.remove(listId, deleteId);
        return {
          ok: true,
          status: 200,
          taskId: deleteId
        };
      }

      case 'move': {
        var moveId = req.taskId ? String(req.taskId).trim() : '';
        if (!moveId) {
          throw createHttpError(400, 'taskId is required');
        }
        var moveOpts = {};
        if (req.parent && String(req.parent).trim() !== '') {
          moveOpts.parent = String(req.parent).trim();
        }
        if (req.previous && String(req.previous).trim() !== '') {
          moveOpts.previous = String(req.previous).trim();
        }
        var moved = Tasks.Tasks.move(listId, moveId, moveOpts);
        return {
          ok: true,
          status: 200,
          task: formatTask(moved)
        };
      }

      default:
        return { ok: false, status: 400, error: 'Unknown action: ' + action };
    }
  } catch (err) {
    return {
      ok: false,
      status: (err && err.statusCode) ? err.statusCode : 500,
      error: (err && err.message) ? err.message : 'Internal Server Error'
    };
  }
}
