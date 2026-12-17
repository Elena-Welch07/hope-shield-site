/* Hope Shield waitlist: adds the email address (and who it's for) to the waitlist in Hope Shield's database.
   One email is sent when Hope Shield is ready, then the list is deleted. */
(function () {
  'use strict';
  // Hope Shield's database (Supabase). This key is public on purpose: it can only call join_waitlist,
  // which adds one email and can never read the list.
  var SEND_TO = 'https://zzyzddsfmyijerzwulmb.supabase.co/rest/v1/rpc/join_waitlist';
  var PUBLIC_KEY = 'sb_publishable_Bq5OC-FQJ7Rxq4giNmHmnw_2sClixjV';

  var form = document.getElementById('waitlist');
  var email = document.getElementById('wl-email');
  var error = document.getElementById('wl-error');
  var button = document.getElementById('wl-submit');
  var card = document.getElementById('card');

  form.querySelectorAll('.option input').forEach(function (inp) {
    inp.addEventListener('change', function () {
      form.querySelectorAll('.option').forEach(function (l) { l.classList.toggle('is-on', l.querySelector('input').checked); });
    });
  });
  email.addEventListener('input', function () { error.textContent = ''; email.removeAttribute('aria-invalid'); });

  function done() {
    card.textContent = '';
    var p = document.createElement('p'); p.className = 'eyebrow'; p.textContent = 'You’re on the list';
    var h = document.createElement('h1'); h.className = 'intro-title'; h.textContent = 'Thank you! We’ll email you when Hope Shield is ready.';
    var l = document.createElement('p'); l.className = 'intro-lead';
    l.textContent = 'That will be the only email we send. If you don’t see it, check your spam or junk folder.';
    var back = document.createElement('a'); back.className = 'btn btn-navy btn-large btn-start'; back.href = './'; back.textContent = 'Back to the homepage';
    card.appendChild(p); card.appendChild(h); card.appendChild(l); card.appendChild(back);
    h.setAttribute('tabindex', '-1'); h.focus();
  }

  function failed(msg) {
    button.disabled = false; button.textContent = 'Try again';
    error.textContent = msg || 'That didn’t send. Please check your internet connection and try again.';
  }

  var BAD = 'Please check your email address. It should look like name@example.com.';

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var value = email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) || value.length > 254) {
      error.textContent = BAD;
      email.setAttribute('aria-invalid', 'true');
      email.focus();
      return;
    }
    if (document.getElementById('wl-website').value) { done(); return; } // a robot filled the hidden box
    var picked = form.querySelector('input[name="for"]:checked');
    button.disabled = true; button.textContent = 'Sending…';
    fetch(SEND_TO, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: PUBLIC_KEY },
      body: JSON.stringify({ p_email: value, p_for: picked ? picked.value : null })
    }).then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (answer) {
        if (answer === 'ok') done();
        else if (answer === 'bad') { failed(BAD); email.focus(); }
        else failed('We’re very busy right now. Please try again in a little while.');
      }, function () { failed(); });
  });
})();
