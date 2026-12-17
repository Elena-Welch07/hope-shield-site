/* Hope Shield survey (Dec 17, 2026).
   One question per screen. Answers are kept only in this tab until the person presses
   "Send my answers"; then they go to the answers Google Sheet (Apps Script web app).
   Anonymous: no name, no email, no IP or device details are collected or sent. */
(function () {
  'use strict';

  // Hope Shield's database (Supabase). This key is public on purpose: it can only call submit_survey,
  // which adds one set of answers and can never read them back.
  var SEND_TO = 'https://zzyzddsfmyijerzwulmb.supabase.co/rest/v1/rpc/submit_survey';
  var PUBLIC_KEY = 'sb_publishable_Bq5OC-FQJ7Rxq4giNmHmnw_2sClixjV';

  var LIKELY = ['Definitely would', 'Probably would', 'Might or might not', 'Probably would not', 'Definitely would not'];
  var YES_AT_PRICE = ['Definitely would', 'Probably would'];
  var PAY_NOW = ['Nothing', 'Under $10', '$10 to $19', '$20 to $29', '$30 or more', 'Not sure'];
  var LOST = ['No', 'Yes, under $500', 'Yes, $500 to $5,000', 'Yes, over $5,000', 'Not sure', 'Prefer not to say'];
  var CHANNELS = ['Phone call', 'Text message', 'Email', 'Fake website, pop-up or online ad', 'Social media'];
  var CHANNELS_END = ['Other', 'None that I know of', 'Not sure'];

  // type: one = pick one, many = pick any, text = typed (optional)
  // fixedEnd: answers kept at the bottom when the others are shuffled
  // only: answers that can't be combined with others (picking one clears the rest)
  var Q = {
    S1: { section: 'About you', title: 'What is your age?', type: 'one',
          options: ['Under 40', '40 to 49', '50 to 59', '60 to 69', '70 to 79', '80 or older'] },
    S2: { section: 'About you', title: 'Do you have a parent or parent-in-law who is 50 or older?', type: 'one',
          options: ['Yes', 'No'] },
    S3: { section: 'About you', title: 'Which best describes you?', type: 'one',
          options: ['I’m answering about my own computer and email',
                    'I’m mainly answering as someone who looks out for an older parent or relative'] },

    // Path A: adult children
    A1: { section: 'About your parent', title: 'How old is this parent?', type: 'one',
          options: ['50 to 59', '60 to 69', '70 to 79', '80 to 89', '90 or older'] },
    A2: { section: 'About your parent', title: 'On a computer, which web browser does your parent mainly use?', type: 'one',
          options: ['Google Chrome', 'Safari (the Mac’s built-in browser)', 'Microsoft Edge', 'Something else',
                    'They only use a phone or tablet', 'They don’t go online', 'Not sure'] },
    A3: { section: 'About your parent', title: 'In the past 12 months, how have scammers tried to reach this parent?',
          help: 'Choose all that apply.', type: 'many', shuffle: true,
          options: CHANNELS.concat(CHANNELS_END), fixedEnd: CHANNELS_END, only: ['None that I know of', 'Not sure'] },
    A4: { section: 'About your parent', title: 'In the past 12 months, how many times have you helped them check whether something was a scam?', type: 'one',
          options: ['Never', '1 or 2 times', '3 to 5 times', '6 or more times'] },
    A5: { section: 'About your parent', title: 'Has this parent ever lost money to a scam?', type: 'one', options: LOST },
    A6: { section: 'About your parent', title: 'What does your family pay each month for security or identity protection for this parent?',
          help: 'For example Norton, McAfee, Aura or LifeLock.', type: 'one', options: PAY_NOW },
    A7: { section: 'About your parent', title: 'How would this parent feel about you getting an alert when they run into a dangerous scam online?', type: 'one',
          options: ['They’d welcome it', 'They’d accept it', 'They’d be uneasy', 'They’d refuse', 'Not sure'] },
    A8: { section: 'About your parent', title: 'Could you install a browser add-on on their computer, in person or by talking them through it?', type: 'one',
          options: ['Yes, easily', 'Yes, with some effort', 'Probably not', 'No', 'Not sure'] },

    // Path B: adults 50+ (cut-off lowered from 60 to 50, Dec 17, Elena)
    B1: { section: 'About you', title: 'On a computer, which web browser do you mainly use?', type: 'one',
          options: ['Google Chrome (the red, yellow and green circle)', 'Safari (the blue compass)', 'Microsoft Edge (the blue-green wave)',
                    'Something else', 'I only use a phone or tablet', 'I don’t go online', 'Not sure'] },
    B2: { section: 'About you', title: 'In the past 12 months, how have scammers tried to reach you?',
          help: 'Choose all that apply.', type: 'many', shuffle: true,
          options: CHANNELS.concat(CHANNELS_END), fixedEnd: CHANNELS_END, only: ['None that I know of', 'Not sure'] },
    B3: { section: 'About you', title: 'How sure are you that you can tell a scam email or website from a real one?', type: 'one',
          options: ['Not sure at all', 'Somewhat sure', 'Fairly sure', 'Very sure', 'Completely sure'] },
    B4: { section: 'About you', title: 'When something online looks suspicious, what do you usually do?',
          help: 'Choose all that apply.', type: 'many', shuffle: true,
          options: ['Ignore or delete it', 'Ask a family member', 'Call my bank or the company', 'Look it up online', 'Ask a friend',
                    'Nothing in particular', 'Other'],
          fixedEnd: ['Nothing in particular', 'Other'], only: ['Nothing in particular'] },
    B5: { section: 'About you', title: 'Have you ever lost money to a scam?', type: 'one', options: LOST },
    B6: { section: 'About you', title: 'How would you feel about a family member you choose getting an alert when you run into a dangerous scam online?', type: 'one',
          options: ['I’d welcome it', 'I’d be OK with it', 'I’d be uneasy', 'I wouldn’t want that', 'Not sure'] },
    B7: { section: 'About you', title: 'What do you pay each month for security or identity protection today?',
          help: 'For example Norton, McAfee, Aura or LifeLock.', type: 'one', options: PAY_NOW },
    B8: { section: 'About you', title: 'Could you install a browser add-on yourself?', type: 'one',
          options: ['Yes, easily', 'Yes, with help from family', 'Probably not', 'No', 'Not sure'] },

    // Shared: reaction and price
    C1: { section: 'Hope Shield', title: 'Overall, how appealing is Hope Shield to you?', type: 'one',
          options: ['Not at all appealing', 'Slightly appealing', 'Moderately appealing', 'Very appealing', 'Extremely appealing'] },
    C2: { section: 'Hope Shield', title: 'Which part matters most to you?', type: 'one', shuffle: true,
          options: ['Warnings before scam websites and emails', 'Asking Hope “Is this safe?”', 'Family email alerts', 'None of these'],
          fixedEnd: ['None of these'] },
    C3: { section: 'Price', type: 'one', options: LIKELY,
          title: function (a) {
            return 'Suppose Hope Shield cost $10 a month, with everything included, and you could cancel anytime. If it were available today, how likely would you be to ' +
              (a.path === 'A' ? 'get it for your parent?' : 'sign up?');
          } },
    C4: { section: 'Price', title: 'How sure are you that you would actually pay $10 a month?', type: 'one',
          options: ['Very sure', 'Fairly sure', 'Not very sure'] },
    C5: { section: 'Price', title: 'What if it cost $15 a month?', type: 'one', options: LIKELY },
    C6: { section: 'Price', title: 'What if it cost $5 a month?', type: 'one', options: LIKELY },
    C8: { section: 'Last few questions', title: 'Who would most likely pay for Hope Shield?', type: 'one',
          options: function (a) {
            return a.path === 'A'
              ? ['I would', 'My parent would', 'We’d split it in the family', 'No one: we wouldn’t get it', 'Not sure']
              : ['I would', 'My child or another relative would', 'We’d split it in the family', 'No one: I wouldn’t get it', 'Not sure'];
          } },
    C9: { section: 'Last few questions', title: 'What concerns you most about Hope Shield?', help: 'Choose up to 2.', type: 'many', max: 2, shuffle: true,
          options: ['The cost', 'Privacy: it can see what’s on the screen', 'Setting it up', 'Family alerts feel intrusive',
                    'It doesn’t cover phone calls or texts', 'We already have something similar', 'No concerns', 'Other'],
          fixedEnd: ['No concerns', 'Other'], only: ['No concerns'] },
    C10: { section: 'Last few questions', title: 'Anything else you’d like us to know?', help: 'Optional. Please don’t include names, emails or phone numbers.',
           type: 'text', optional: true }
  };

  // ----- Routing: the list of screens this person sees, given their answers so far -----
  function route(a) {
    var s = ['intro', 'S1'];
    if (!a.S1) return s;
    var under50 = a.S1 === 'Under 40' || a.S1 === '40 to 49';
    if (under50) {
      s.push('S2');
      if (!a.S2) return s;
      if (a.S2 === 'No') { s.push('ineligible'); return s; }
      a.path = 'A';
    } else {
      s.push('S3');
      if (!a.S3) return s;
      a.path = a.S3 === Q.S3.options[0] ? 'B' : 'A';
    }
    var p = a.path;
    s = s.concat(p === 'A' ? ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8'] : ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8']);
    s = s.concat(['product', 'C1', 'C2', 'C3']);
    if (!a.C3) return s;
    s = s.concat(YES_AT_PRICE.indexOf(a.C3) >= 0 ? ['C4', 'C5'] : ['C6']);
    return s.concat(['C8', 'C9', 'C10']);
  }
  var EXPECTED_QUESTIONS = 18; // typical length, for the progress bar before the path is known

  // ----- State (kept in this tab only, so a refresh doesn't lose answers) -----
  var KEY = 'hs-survey-v4';
  var state = load() || { answers: {}, at: 'intro', order: {} };
  function load() { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  var card = document.getElementById('card');
  var progress = document.getElementById('progress');
  var fill = document.getElementById('progress-fill');
  var ptext = document.getElementById('progress-text');

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function val(x) { return typeof x === 'function' ? x(state.answers) : x; }

  function optionsFor(id) {
    var q = Q[id], opts = val(q.options).slice();
    if (!q.shuffle) return opts;
    if (!state.order[id]) {
      var end = q.fixedEnd || [];
      var mid = opts.filter(function (o) { return end.indexOf(o) < 0; });
      for (var i = mid.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = mid[i]; mid[i] = mid[j]; mid[j] = t; }
      state.order[id] = mid.concat(end.filter(function (o) { return opts.indexOf(o) >= 0; }));
      save();
    }
    return state.order[id];
  }

  // ----- Screens -----
  function show(id, focus) {
    state.at = id; save();
    card.textContent = '';
    card.className = 'card card-' + (Q[id] ? 'question' : id);
    var seq = route(state.answers);
    var qs = seq.filter(function (s) { return Q[s]; });
    var n = qs.indexOf(id);
    var known = state.answers.C3 ? qs.length : Math.max(qs.length, EXPECTED_QUESTIONS);
    if (id === 'intro' || id === 'done' || id === 'ineligible-done') {
      progress.hidden = true;
    } else {
      progress.hidden = false;
      var done = id === 'product' ? qs.indexOf('C1') : n;
      if (id === 'ineligible') done = known;
      var pct = Math.round((Math.max(done, 0) / known) * 100);
      fill.style.width = pct + '%';
      ptext.textContent = id === 'ineligible' ? 'Almost done' : (n >= 0 ? 'Question ' + (n + 1) + ' of ' + (state.answers.C3 ? '' : 'about ') + known : 'About Hope Shield');
    }

    if (id === 'intro') introScreen();
    else if (id === 'product') productScreen();
    else if (id === 'ineligible') ineligibleScreen();
    else if (id === 'done') doneScreen(false);
    else if (id === 'ineligible-done') doneScreen(true);
    else questionScreen(id);

    window.scrollTo(0, 0);
    if (focus !== false) {
      var h = card.querySelector('h1');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    }
  }

  function nav(onNext, nextLabel, canNext, backTo) {
    var row = el('div', 'nav-row');
    if (backTo) {
      var back = el('button', 'btn-back', 'Back');
      back.type = 'button';
      back.addEventListener('click', function () { show(backTo); });
      row.appendChild(back);
    } else row.appendChild(el('span'));
    var next = el('button', 'btn btn-navy btn-large btn-next', nextLabel || 'Next');
    next.type = 'button';
    next.disabled = canNext === false;
    next.addEventListener('click', onNext);
    row.appendChild(next);
    return { row: row, next: next };
  }

  function prevOf(id) {
    var seq = route(state.answers);
    var i = seq.indexOf(id);
    return i > 0 ? seq[i - 1] : null;
  }
  function nextOf(id) {
    var seq = route(state.answers);
    var i = seq.indexOf(id);
    return seq[i + 1];
  }

  function introScreen() {
    card.appendChild(el('p', 'eyebrow', 'Hope Shield survey'));
    card.appendChild(el('h1', 'intro-title', 'A 5-minute survey about online scams'));
    card.appendChild(el('p', 'intro-lead',
      'I’m Elena, and I’m building Hope Shield to help older adults stay safe online. I’d love to hear how scams affect you and your family.'));
    var ul = el('ul', 'intro-points');
    [['About 5 minutes.', ' Most questions are a single tap.'],
     ['Anonymous.', ' We never ask for your name, email, passwords or money.'],
     ['No right answers.', ' If something wouldn’t help you, telling us so helps the most.']].forEach(function (p) {
      var li = el('li'); li.appendChild(el('strong', null, p[0])); li.appendChild(document.createTextNode(p[1])); ul.appendChild(li);
    });
    card.appendChild(ul);
    if (localStorage.getItem('hs-survey-sent')) {
      card.appendChild(el('p', 'note', 'It looks like you’ve already taken this survey. Thank you! There’s no need to take it again.'));
    }
    var sig = el('p', 'signature');
    sig.appendChild(document.createTextNode('Thank you,'));
    sig.appendChild(el('br'));
    sig.appendChild(el('span', 'sig-name', 'Elena, Hope Shield'));
    card.appendChild(sig);
    var start = el('button', 'btn btn-navy btn-large btn-start', 'Start the survey');
    start.type = 'button';
    start.addEventListener('click', function () { show('S1'); });
    card.appendChild(start);
  }

  function productScreen() {
    card.appendChild(el('p', 'eyebrow', 'Here\u2019s the idea'));
    card.appendChild(el('h1', 'q-title', 'Meet Hope Shield'));
    card.appendChild(el('p', 'q-help product-lead',
      'Hope Shield is an add-on for the Google Chrome web browser on a computer. Once it\u2019s set up, it works quietly in the background.'));
    card.appendChild(el('p', 'how-intro', 'Here\u2019s what it does:'));
    var steps = el('ol', 'how-list');
    [
      ['It warns you before a scam can trick you.',
       'If Hope Shield believes a website or email is a scam, a warning pops up before you click or type anything. It tells you in plain English why it\u2019s a scam and what to do instead.',
       'tpl-warning'],
      ['You can ask for help anytime.',
       'Not sure about something? Ask Hope, the friendly helper built into Hope Shield: \u201cIs this safe?\u201d She answers in simple, everyday words.',
       null],
      ['Your family knows when it matters.',
       'If Hope Shield stops a serious scam, a family member you choose gets a short email, so they can check in. This only happens with your permission, and the email never shows your messages or what you were looking at.',
       'tpl-email']
    ].forEach(function (s, i) {
      var li = el('li', 'how-item');
      var num = el('span', 'how-num', String(i + 1)); num.setAttribute('aria-hidden', 'true');
      var text = el('div', 'how-text');
      text.appendChild(el('h2', 'how-title', s[0]));
      text.appendChild(el('p', null, s[1]));
      li.appendChild(num); li.appendChild(text);
      if (s[2]) {
        var pic = el('div', 'how-pic');
        pic.appendChild(document.getElementById(s[2]).content.cloneNode(true));
        li.appendChild(pic);
      }
      steps.appendChild(li);
    });
    card.appendChild(steps);
    var n = nav(function () { show('C1'); }, 'Next', true, prevOf('product'));
    card.appendChild(n.row);
  }

  function questionScreen(id) {
    var q = Q[id], a = state.answers;
    card.appendChild(el('p', 'eyebrow', q.section));
    var h = el('h1', 'q-title', val(q.title));
    h.id = 'qt-' + id;
    card.appendChild(h);
    if (q.help) { var hp = el('p', 'q-help', q.help); hp.id = 'qh-' + id; card.appendChild(hp); }
    var fs = el('div', 'question');
    fs.setAttribute('role', q.type === 'one' ? 'radiogroup' : 'group');
    fs.setAttribute('aria-labelledby', 'qt-' + id);
    if (q.help) fs.setAttribute('aria-describedby', 'qh-' + id);

    var n = nav(function () { goNext(id); }, id === 'C10' ? 'Send my answers' : 'Next', true, prevOf(id));
    function refresh() {
      var v = a[id];
      n.next.disabled = !q.optional && (q.type === 'many' ? !(v && v.length) : !v);
    }

    if (q.type === 'text') {
      var ta = el('textarea', 'q-text');
      ta.rows = 5; ta.maxLength = 1500;
      ta.setAttribute('aria-labelledby', 'qt-' + id);
      if (q.help) ta.setAttribute('aria-describedby', 'qh-' + id);
      ta.value = a[id] || '';
      ta.addEventListener('input', function () { a[id] = ta.value; save(); });
      card.appendChild(ta);
    } else {
      var opts = optionsFor(id);
      var name = 'q-' + id;
      var list = el('div', 'options' + (q.type === 'many' ? ' options-many' : ''));
      opts.forEach(function (o, i) {
        var lab = el('label', 'option');
        var inp = el('input');
        inp.type = q.type === 'many' ? 'checkbox' : 'radio';
        inp.name = name; inp.value = o; inp.id = name + '-' + i;
        if (q.type === 'many') inp.checked = (a[id] || []).indexOf(o) >= 0;
        else inp.checked = a[id] === o;
        inp.addEventListener('change', function () {
          if (q.type === 'one') {
            a[id] = o;
          } else {
            var cur = (a[id] || []).slice();
            if (inp.checked) {
              if ((q.only || []).indexOf(o) >= 0) cur = [o];
              else cur = cur.filter(function (c) { return (q.only || []).indexOf(c) < 0; });
              if (cur.indexOf(o) < 0) cur.push(o);
              if (q.max && cur.length > q.max) cur = cur.slice(cur.length - q.max);
            } else cur = cur.filter(function (c) { return c !== o; });
            a[id] = cur;
            list.querySelectorAll('input').forEach(function (x) { x.checked = cur.indexOf(x.value) >= 0; });
          }
          list.querySelectorAll('.option').forEach(function (l) { l.classList.toggle('is-on', l.querySelector('input').checked); });
          save(); refresh();
        });
        var mark = el('span', 'mark'); mark.setAttribute('aria-hidden', 'true');
        lab.appendChild(inp); lab.appendChild(mark); lab.appendChild(el('span', 'option-text', o));
        if (inp.checked) lab.classList.add('is-on');
        list.appendChild(lab);
      });
      fs.appendChild(list);
      card.appendChild(fs);
    }
    refresh();
    card.appendChild(n.row);
  }

  function goNext(id) {
    if (id === 'C10') { send(false); return; }
    show(nextOf(id));
  }

  function ineligibleScreen() {
    card.appendChild(el('p', 'eyebrow', 'Thank you'));
    card.appendChild(el('h1', 'q-title', 'Thank you for stopping by!'));
    card.appendChild(el('p', 'q-help', 'This survey is for people 50 and older, and for families with a parent 50 or older. Please press Finish.'));
    var n = nav(function () { send(true); }, 'Finish', true, prevOf('ineligible'));
    card.appendChild(n.row);
  }

  function doneScreen(ineligible) {
    card.appendChild(el('p', 'eyebrow', 'All done'));
    card.appendChild(el('h1', 'intro-title', 'Thank you! Your answers will shape what we build.'));
    if (!ineligible) {
      var box = el('div', 'cta-box');
      box.appendChild(el('p', 'soon-pill soon-pill-light', 'Coming soon to Chrome'));
      box.appendChild(el('h2', 'cta-title', 'Want to be one of the first to get Hope Shield?'));
      box.appendChild(el('p', 'cta-text', 'Join the waitlist and we\u2019ll send you an email as soon as Hope Shield is ready.'));
      var go = el('a', 'btn btn-navy btn-large btn-waitlist btn-start', 'Join the waitlist');
      go.href = 'waitlist.html';
      box.appendChild(go);
      box.appendChild(el('p', 'cta-small', 'The waitlist is separate from this survey, so your answers stay anonymous.'));
      card.appendChild(box);
    }
    card.appendChild(el('p', 'note', 'Feel free to share this survey with friends and family.'));
  }

  // ----- Sending -----
  function send(ineligible) {
    var a = state.answers;
    var seq = route(a);
    var row = { path: ineligible ? 'Not eligible' : (a.path === 'A' ? 'A: family member' : 'B: 60+ for themselves') };
    seq.forEach(function (s) {
      if (!Q[s]) return;
      var v = a[s];
      row[s] = Array.isArray(v) ? v.join('; ') : (v || '');
    });
    var btn = card.querySelector('.btn-next');
    if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
    var finish = function () {
      try { localStorage.setItem('hs-survey-sent', '1'); } catch (e) {}
      try { sessionStorage.removeItem(KEY); } catch (e) {}
      state = { answers: {}, at: 'intro', order: {} };
      show(ineligible ? 'ineligible-done' : 'done');
    };
    var retry = function () {
      if (btn) { btn.disabled = false; btn.textContent = 'Try sending again'; }
      var err = card.querySelector('.send-error') || card.appendChild(el('p', 'send-error'));
      err.textContent = 'Your answers didn\u2019t send. Please check your internet connection and press the button again.';
    };
    fetch(SEND_TO, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: PUBLIC_KEY },
      body: JSON.stringify({ p: row })
    }).then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (answer) { if (answer === 'ok') finish(); else retry(); }, retry);
  }

  show(state.at && (Q[state.at] || state.at === 'product' || state.at === 'ineligible') ? state.at : 'intro', false);
})();
