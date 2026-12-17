/* Hope Shield waitlist: adds the first name, email address and who it's for to the waitlist
   in Hope Shield's database. We email everyone on it as soon as Hope Shield is ready. */
(function () {
  'use strict';
  // Hope Shield's database (Supabase). This key is public on purpose: it can only call join_waitlist,
  // which adds one person and can never read the list.
  var SEND_TO = 'https://zzyzddsfmyijerzwulmb.supabase.co/rest/v1/rpc/join_waitlist';
  var PUBLIC_KEY = 'sb_publishable_Bq5OC-FQJ7Rxq4giNmHmnw_2sClixjV';

  var form = document.getElementById('waitlist');
  var nameBox = document.getElementById('wl-name');
  var nameError = document.getElementById('wl-name-error');
  var email = document.getElementById('wl-email');
  var error = document.getElementById('wl-error');
  var button = document.getElementById('wl-submit');
  var card = document.getElementById('card');

  // Letters (any language), spaces, hyphens, apostrophes and periods only:
  // the name goes into our email to them, so it must never carry a link or a phone number.
  var NAME_OK = /^\p{L}[\p{L}\p{M} .'’-]{0,39}$/u;
  var NAME_BAD = 'Please type your first name, using letters only.';
  var BAD = 'Please check your email address. It should look like name@example.com.';

  form.querySelectorAll('.option input').forEach(function (inp) {
    inp.addEventListener('change', function () {
      form.querySelectorAll('.option').forEach(function (l) { l.classList.toggle('is-on', l.querySelector('input').checked); });
    });
  });
  nameBox.addEventListener('input', function () { nameError.textContent = ''; nameBox.removeAttribute('aria-invalid'); });
  email.addEventListener('input', function () { error.textContent = ''; email.removeAttribute('aria-invalid'); });

  function done(first) {
    card.textContent = '';
    var p = document.createElement('p'); p.className = 'eyebrow'; p.textContent = 'You’re on the list';
    var h = document.createElement('h1'); h.className = 'intro-title';
    h.textContent = first ? 'Thank you, ' + first + '! You’re on the waitlist.' : 'Thank you! You’re on the waitlist.';
    var l = document.createElement('p'); l.className = 'intro-lead';
    l.textContent = 'We’ll send you an email as soon as Hope Shield is ready. If you don’t see it, check your spam or junk folder.';
    var back = document.createElement('a'); back.className = 'btn btn-navy btn-large btn-start'; back.href = './'; back.textContent = 'Back to the homepage';
    card.appendChild(p); card.appendChild(h); card.appendChild(l); card.appendChild(back);
    h.setAttribute('tabindex', '-1'); h.focus();
  }

  function failed(msg) {
    button.disabled = false; button.textContent = 'Try again';
    error.textContent = msg || 'That didn’t send. Please check your internet connection and try again.';
  }

  function badName() {
    nameError.textContent = NAME_BAD;
    nameBox.setAttribute('aria-invalid', 'true');
    nameBox.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = nameBox.value.trim().replace(/\s+/g, ' ');
    var value = email.value.trim();
    if (!NAME_OK.test(first) || /\.\S/.test(first)) { badName(); return; } // a period must end a word (no web addresses)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) || value.length > 254) {
      error.textContent = BAD;
      email.setAttribute('aria-invalid', 'true');
      email.focus();
      return;
    }
    if (document.getElementById('wl-website').value) { done(first); return; } // a robot filled the hidden box
    var picked = form.querySelector('input[name="for"]:checked');
    button.disabled = true; button.textContent = 'Sending…';
    fetch(SEND_TO, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: PUBLIC_KEY },
      body: JSON.stringify({ p_email: value, p_first_name: first, p_for: picked ? picked.value : null })
    }).then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (answer) {
        if (answer === 'ok') done(first);
        else if (answer === 'bad') { failed(BAD); email.focus(); }
        else if (answer === 'name') { button.disabled = false; button.textContent = 'Join the waitlist'; badName(); }
        else failed('We’re very busy right now. Please try again in a little while.');
      }, function () { failed(); });
  });
})();
