(function () {
  'use strict';
  /* Message rendering shared by the visitor thread and the owner app: bubbles,
     the edited marker, the deleted line, reaction chips, the reaction picker and
     the inline edit form. Both pages pass in their own API call and let this
     module keep the screen in step with what the server returns. */

  var REACTIONS = ['\u{1F44D}', '\u2764\uFE0F', '\u{1F602}', '\u{1F389}', '\u{1F64C}', '\u{1F440}'];

  function when(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return '';
    var today = new Date();
    try {
      return date.toDateString() === today.toDateString()
        ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }

  function button(className, label, text) {
    var node = document.createElement('button');
    node.type = 'button';
    node.className = className;
    if (label) node.setAttribute('aria-label', label);
    if (text) node.textContent = text;
    return node;
  }

  function create(options) {
    var log = options.log;
    var side = options.side === 'owner' ? 'owner' : 'user';
    var act = options.act;
    var onError = options.onError || function () {};
    var onCount = options.onCount || function () {};

    var nodes = new Map();
    var data = new Map();
    var lastSeq = 0;
    var rev = 0;
    var count = 0;

    function mine(message) {
      return message.f === side;
    }
    function whoLabel(message) {
      if (mine(message)) return 'You';
      return message.f === 'owner' ? 'Owner' : 'User';
    }
    function run(action, payload) {
      return act(action, payload).then(function (result) {
        if (result && result.message) apply(result.message);
        return result;
      }).catch(function (error) { onError(error); });
    }

    function fill(li, message) {
      li.innerHTML = '';
      var gone = Boolean(message.d);

      var bubble = document.createElement('p');
      bubble.className = 'fs-chat-bubble' + (gone ? ' fs-chat-bubble--gone' : '');
      bubble.textContent = gone ? 'Message deleted' : message.t;
      li.appendChild(bubble);

      var meta = document.createElement('span');
      meta.className = 'fs-chat-meta';
      var line = whoLabel(message) + ' \u00b7 ' + when(message.at);
      if (message.e && !gone) line += ' \u00b7 edited ' + when(message.e);
      meta.textContent = line;
      li.appendChild(meta);

      var reactions = message.r || {};
      var emojis = Object.keys(reactions).filter(function (emoji) {
        return Array.isArray(reactions[emoji]) && reactions[emoji].length;
      });
      if (emojis.length && !gone) {
        var row = document.createElement('div');
        row.className = 'fs-chat-reacts';
        emojis.forEach(function (emoji) {
          var people = reactions[emoji];
          var chip = button('fs-chat-react' + (people.indexOf(side) >= 0 ? ' is-mine' : ''),
            emoji + ' ' + people.length + (people.indexOf(side) >= 0 ? ', yours' : ''),
            emoji + ' ' + people.length);
          chip.setAttribute('aria-pressed', people.indexOf(side) >= 0 ? 'true' : 'false');
          chip.addEventListener('click', function () { run('react', { seq: message.seq, emoji: emoji }); });
          row.appendChild(chip);
        });
        li.appendChild(row);
      }

      if (gone) return;

      var tools = document.createElement('div');
      tools.className = 'fs-chat-tools';
      var toggle = button('fs-chat-tool', 'Message actions', '\u00b7\u00b7\u00b7');
      toggle.setAttribute('aria-expanded', 'false');
      var picker = document.createElement('div');
      picker.className = 'fs-chat-picker';
      picker.hidden = true;

      REACTIONS.forEach(function (emoji) {
        var pick = button('fs-chat-emoji', 'React with ' + emoji, emoji);
        pick.addEventListener('click', function () {
          picker.hidden = true;
          toggle.setAttribute('aria-expanded', 'false');
          run('react', { seq: message.seq, emoji: emoji });
        });
        picker.appendChild(pick);
      });

      if (mine(message)) {
        var edit = button('fs-chat-action', 'Edit this message', 'Edit');
        edit.addEventListener('click', function () {
          picker.hidden = true;
          toggle.setAttribute('aria-expanded', 'false');
          startEdit(li, message);
        });
        picker.appendChild(edit);
      }
      if (mine(message) || side === 'owner') {
        var remove = button('fs-chat-action fs-chat-action--danger', 'Delete this message', 'Delete');
        remove.addEventListener('click', function () {
          picker.hidden = true;
          toggle.setAttribute('aria-expanded', 'false');
          if (!window.confirm('Delete this message? Both sides will see "Message deleted".')) return;
          run('remove', { seq: message.seq });
        });
        picker.appendChild(remove);
      }

      toggle.addEventListener('click', function () {
        picker.hidden = !picker.hidden;
        toggle.setAttribute('aria-expanded', picker.hidden ? 'false' : 'true');
      });

      tools.appendChild(toggle);
      li.appendChild(tools);
      li.appendChild(picker);
    }

    function startEdit(li, message) {
      var original = data.get(message.seq) || message;
      var form = document.createElement('form');
      form.className = 'fs-chat-edit';
      var area = document.createElement('textarea');
      area.rows = 2;
      area.maxLength = 1000;
      area.value = message.t;
      area.setAttribute('aria-label', 'Edit this message');
      var actions = document.createElement('div');
      actions.className = 'fs-chat-edit-actions';
      var save = button('fs-btn fs-btn-primary', 'Save the edit', 'Save');
      save.type = 'submit';
      var cancel = button('fs-btn fs-btn-ghost', 'Cancel the edit', 'Cancel');
      actions.appendChild(save);
      actions.appendChild(cancel);
      form.appendChild(area);
      form.appendChild(actions);

      var bubble = li.querySelector('.fs-chat-bubble');
      if (bubble) bubble.replaceWith(form);
      var tools = li.querySelector('.fs-chat-tools');
      if (tools) tools.hidden = true;
      area.focus();
      area.setSelectionRange(area.value.length, area.value.length);

      cancel.addEventListener('click', function () { fill(li, original); });
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        var text = area.value.trim();
        if (!text) return;
        save.disabled = true;
        run('edit', { seq: message.seq, text: text });
      });
      area.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') { event.preventDefault(); fill(li, original); }
      });
    }

    function node(message) {
      var li = document.createElement('li');
      li.className = 'fs-chat-msg ' + (mine(message) ? 'fs-chat-msg--mine' : 'fs-chat-msg--theirs');
      li.setAttribute('data-seq', message.seq);
      fill(li, message);
      return li;
    }

    function apply(message) {
      if (!message || typeof message.seq !== 'number') return;
      data.set(message.seq, message);
      var fresh = node(message);
      var existing = nodes.get(message.seq);
      if (existing && existing.parentNode) existing.replaceWith(fresh);
      else log.appendChild(fresh);
      nodes.set(message.seq, fresh);
      if (message.seq > lastSeq) lastSeq = message.seq;
      var empty = log.querySelector('.fs-chat-empty');
      if (empty) empty.remove();
    }

    /* One poll's worth of state: new messages, then anything older that changed
       since the last revision. */
    function hydrate(payload) {
      var stick = log.scrollHeight - log.scrollTop - log.clientHeight < 90;
      var added = false;
      (payload.messages || []).forEach(function (message) {
        var before = nodes.size;
        apply(message);
        if (nodes.size > before) added = true;
      });
      (payload.updates || []).forEach(apply);
      if (typeof payload.rev === 'number') rev = payload.rev;
      if (typeof payload.count === 'number') {
        count = payload.count;
        onCount(count);
      }
      if (added && stick) log.scrollTop = log.scrollHeight;
    }

    function clear() {
      nodes.clear();
      data.clear();
      lastSeq = 0;
      rev = 0;
      count = 0;
      log.innerHTML = '';
    }

    return {
      apply: apply,
      hydrate: hydrate,
      clear: clear,
      lastSeq: function () { return lastSeq; },
      rev: function () { return rev; },
      count: function () { return count; }
    };
  }

  window.FS_CHAT_UI = { REACTIONS: REACTIONS, create: create, when: when };
})();
