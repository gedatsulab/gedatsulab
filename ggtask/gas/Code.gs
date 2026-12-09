/**
 * Custom Google Tasks Proxy API (Google Apps Script Web App)
 *
 * Requires Advanced Google Service: Tasks API (v1)
 * Requires Script Property: API_SECRET_TOKEN
 */

const REMIND_LINE_REGEX = /^\[Remind:\s*(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2})\](?:\r?\n)?/;
const REMIND_VALUE_REGEX = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
const DATE_PREFIX_REGEX = /^(\d{4}-\d{2}-\d{2})(?:$|T)/;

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
 * Parse Google Tasks notes into { remindAt, bodyNotes }.
 * Only [Remind: YYYY-MM-DD HH:mm] on line 1 is recognized.
 */
function parseTaskNotes(rawNotes) {
  var normalized = typeof rawNotes === 'string' ? rawNotes.replace(/\r\n/g, '\n') : '';
  var match = normalized.match(REMIND_LINE_REGEX);
  if (!match) {
    return {
      remindAt: null,
      bodyNotes: normalized
    };
  }
  return {
    remindAt: match[1].replace(/\s+/, ' '),
    bodyNotes: normalized.slice(match[0].length)
  };
}

/**
 * Build Google Tasks notes from remindAt and bodyNotes.
 * - Strips any existing leading [Remind: ...] lines to prevent duplicates.
 * - If remindAt is present, prepends [Remind: YYYY-MM-DD HH:mm].
 * - If remindAt is empty/null, returns free-form bodyNotes only.
 */
function buildTaskNotes(remindAt, bodyNotes) {
  var body = typeof bodyNotes === 'string' ? bodyNotes.replace(/\r\n/g, '\n') : '';
  while (REMIND_LINE_REGEX.test(body)) {
    body = body.replace(REMIND_LINE_REGEX, '');
  }

  var cleanRemind = remindAt === null || remindAt === undefined
    ? ''
    : String(remindAt).trim().replace(/\s+/, ' ');

  if (!cleanRemind) {
    return body;
  }

  if (!REMIND_VALUE_REGEX.test(cleanRemind)) {
    throw createHttpError(400, 'Invalid remindAt format. Expected YYYY-MM-DD HH:mm');
  }

  return body ? '[Remind: ' + cleanRemind + ']\n' + body : '[Remind: ' + cleanRemind + ']';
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
 * Core request router for all 5 actions: list, create, update, complete, delete.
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
          notes: buildTaskNotes(req.remindAt, req.notes)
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

        if (hasTitle) {
          var nextTitle = req.title !== null && req.title !== undefined ? String(req.title).trim() : '';
          if (!nextTitle) {
            throw createHttpError(400, 'title cannot be empty');
          }
          patchBody.title = nextTitle;
        }

        var existingTask = null;
        if (hasRemind || hasNotes) {
          var nextRemind = req.remindAt;
          var nextBody = req.notes;
          if (!hasRemind || !hasNotes) {
            existingTask = Tasks.Tasks.get(listId, taskId);
            var parsedExisting = parseTaskNotes(existingTask && existingTask.notes ? existingTask.notes : '');
            if (!hasRemind) nextRemind = parsedExisting.remindAt;
            if (!hasNotes) nextBody = parsedExisting.bodyNotes;
          }
          patchBody.notes = buildTaskNotes(nextRemind, nextBody);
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
        Tasks.Tasks.patch({ status: 'completed' }, listId, completeId);
        return {
          ok: true,
          status: 200,
          taskId: completeId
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
