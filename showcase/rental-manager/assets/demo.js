(function () {
  'use strict';

  /* ========================= seed ========================= */
  var PROP = {
    name: 'Reyes Boarding House', type: 'boarding',
    tagline: 'Clean, affordable rooms with everything you need.',
    about: 'A well-kept place to stay, close to what you need every day. Inquire about available rooms anytime.',
    address: 'Aparri, Cagayan', gcashName: 'Reyes J.', gcashNumber: '0917 123 4567',
    phone: '0917 123 4567', messenger: '#', grace: 5, remindBefore: 3,
    rules: ['Rent is due on the agreed day each month.', 'Utilities (water, electricity) are billed on top of rent.', 'The deposit is refundable on move-out, less any unpaid balance or damage.', 'Please give at least 30 days’ notice before moving out.']
  };
  function todayStr() { return ymd(new Date()); }
  function monthOf(offset) { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + offset); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }

  function seed() {
    var units = [
      { id: 1, name: 'Room 1', kind: 'room', rent: 3500, deposit: 3500, beds: 2, floor: 'Ground floor', desc: 'Good for 2, near the gate.', listed: 1 },
      { id: 2, name: 'Room 2', kind: 'room', rent: 3000, deposit: 3000, beds: 1, floor: '', desc: 'Solo room, bright and airy.', listed: 1 },
      { id: 3, name: 'Room 3', kind: 'room', rent: 3500, deposit: 3500, beds: 2, floor: '2nd floor', desc: 'Corner room with window.', listed: 1 },
      { id: 4, name: 'Room 4', kind: 'room', rent: 3000, deposit: 3000, beds: 1, floor: '2nd floor', desc: 'Quiet room at the back.', listed: 1 }
    ];
    var pm = monthOf(-1), tm = monthOf(0);
    function bills(rent, elec) {
      return [
        { period: pm, rent: rent, charges: { Water: 150, Electricity: elec }, total: rent + 150 + elec, due: pm + '-05' },
        { period: tm, rent: rent, charges: { Water: 150, Electricity: elec + 40 }, total: rent + 150 + elec + 40, due: tm + '-05' }
      ];
    }
    var t = [
      { id: 1, name: 'Maria Santos', phone: '0917 100 2001', unit: 1, rent: 3500, deposit: 3500, billDay: 5, moveIn: ymd(new Date(Date.now() - 150 * 864e5)), token: 'maria', bills: bills(3500, 520), payments: [] },
      { id: 2, name: 'Jun Dela Cruz', phone: '0928 100 2002', unit: 2, rent: 3000, deposit: 3000, billDay: 5, moveIn: ymd(new Date(Date.now() - 90 * 864e5)), token: 'jun', bills: bills(3000, 480), payments: [{ amount: 3630, method: 'gcash', on: ymd(new Date(Date.now() - 20 * 864e5)), note: 'Last month' }, { amount: 3670, method: 'gcash', on: todayStr(), note: 'Paid early' }] },
      { id: 3, name: 'Ana Reyes', phone: '0939 100 2003', unit: 3, rent: 3500, deposit: 3500, billDay: 5, moveIn: ymd(new Date(Date.now() - 60 * 864e5)), token: 'ana', bills: bills(3500, 600), payments: [{ amount: 4250, method: 'cash', on: ymd(new Date(Date.now() - 18 * 864e5)), note: 'Last month' }] }
    ];
    t.forEach(reconcileT);
    return { units: units, tenants: t, seq: 4,
      announcements: [{ id: 1, title: 'Please pay on or before the 5th', body: 'Thank you for paying rent on time. Water and electricity are added to your monthly bill based on the meter.', pinned: 1, at: Date.now() }],
      annSeq: 1 };
  }

  var KEY = 'rm-demo-v1';
  function fresh() { return seed(); }
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.tenants) return s; } catch (e) {} var s2 = fresh(); save(s2); return s2; }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  var state = load();

  /* ========================= helpers ========================= */
  function peso(n) { return '₱' + Math.round(n).toLocaleString('en-PH'); }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function fmtDate(s, fmt) { var d = parse(s), en = 'en-US', m = { l: d.toLocaleDateString(en, { weekday: 'long' }), D: d.toLocaleDateString(en, { weekday: 'short' }), F: d.toLocaleDateString(en, { month: 'long' }), M: d.toLocaleDateString(en, { month: 'short' }), j: d.getDate(), Y: d.getFullYear() }; return fmt.replace(/l|D|F|M|j|Y/g, function (t) { return m[t]; }); }
  function periodLabel(p) { return new Date(p + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); }
  function unitWord(pl, lc) { var w = PROP.type === 'apartment' ? (pl ? 'Units' : 'Unit') : (pl ? 'Rooms' : 'Room'); return lc ? w.toLowerCase() : w; }
  function unit(id) { return state.units.filter(function (u) { return u.id === id; })[0]; }
  function tenant(id) { return state.tenants.filter(function (t) { return t.id === id; })[0]; }
  function tenantByToken(tok) { return state.tenants.filter(function (t) { return t.token === tok; })[0]; }
  function unitName(t) { var u = unit(t.unit); return u ? u.name : ''; }
  function chargesTotal(c) { var s = 0; for (var k in c) s += +c[k]; return s; }

  function reconcileT(t) {
    var paid = (t.payments || []).reduce(function (a, p) { return a + (+p.amount || 0); }, 0);
    (t.bills || []).slice().sort(function (a, b) { return a.period < b.period ? -1 : 1; }).forEach(function (b) {
      var applied = Math.min(b.total, Math.max(0, paid)); paid -= applied; b.paid = applied;
      b.status = applied <= 0 ? 'unpaid' : (applied + 0.001 >= b.total ? 'paid' : 'partial');
    });
  }
  function balance(t) { var billed = (t.bills || []).reduce(function (a, b) { return a + b.total; }, 0); var paid = (t.payments || []).reduce(function (a, p) { return a + (+p.amount || 0); }, 0); return Math.round((billed - paid) * 100) / 100; }
  function totalPaid(t) { return (t.payments || []).reduce(function (a, p) { return a + (+p.amount || 0); }, 0); }
  function oldestDue(t) { var ds = (t.bills || []).filter(function (b) { return b.status === 'unpaid' || b.status === 'partial'; }).map(function (b) { return b.due; }).sort(); return ds[0] || null; }
  function statusClass(s) { return s === 'paid' ? 'ok' : s === 'partial' ? 'warn' : s === 'unpaid' ? 'bad' : 'muted'; }

  function arrears() {
    var out = [];
    state.tenants.forEach(function (t) {
      var bal = balance(t); if (bal <= 0) return;
      var od = oldestDue(t);
      out.push({ t: t, balance: bal, oldestDue: od, overdue: od && parse(od) < new Date(Date.now() - PROP.grace * 864e5) });
    });
    out.sort(function (a, b) { return b.balance - a.balance; });
    return out;
  }
  function dueSoon() { return arrears().filter(function (a) { return !a.overdue && a.oldestDue && (parse(a.oldestDue) - new Date()) / 864e5 <= PROP.remindBefore; }); }
  function overdue() { return arrears().filter(function (a) { return a.overdue; }); }
  function occupancy(uId) { return state.tenants.filter(function (t) { return t.unit === uId; }).length; }
  function vacancy(u) { return Math.max(0, u.beds - occupancy(u.id)); }
  function reminderMsg(a, kind) {
    var f = a.t.name.split(' ')[0];
    var line = kind === 'overdue' ? 'Your rent at ' + PROP.name + ' is past due. Balance: ' + peso(a.balance) + '.' : 'Reminder: your rent at ' + PROP.name + ' (' + peso(a.balance) + ') is due on ' + (a.oldestDue ? fmtDate(a.oldestDue, 'M j') : 'soon') + '.';
    return 'Hi ' + f + ',\n' + line + '\nYou can pay via GCash: ' + PROP.gcashNumber + ' (' + PROP.gcashName + ').\nThank you!';
  }

  /* ---------- icons ---------- */
  var ICON = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><circle cx="16.5" cy="14" r="1.2"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    message: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.9-.9L3 21l1.9-4.6A8.4 8.4 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5z"/>',
    sms: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    back: '<path d="m15 18-6-6 6-6"/>', next: '<path d="m9 18 6-6-6-6"/>', settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8 2 2 0 1 1-2.8 2.8 1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0 1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3 2 2 0 1 1-2.8-2.8 1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8 2 2 0 1 1 2.8-2.8 1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0 1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3 2 2 0 1 1 2.8 2.8 1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>', copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>', login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>', trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    smartphone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>', sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.5 2.5M15.2 15.2l2.5 2.5M6.3 17.7l2.5-2.5M15.2 8.8l2.5-2.5"/>'
  };
  function svg(n) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[n] || ICON.info) + '</svg>'; }

  var app = document.getElementById('app');

  /* ========================= owner shell ========================= */
  function ownerShell(title, body, back) {
    var ar = arrears().length;
    var side = [['#/owner', 'Dashboard', 'home'], ['#/owner/tenants', 'Tenants', 'users'], ['#/owner/units', unitWord(true), 'tag'], ['#/owner/billing', 'Billing', 'wallet'], ['#/owner/reminders', 'Reminders', 'bell']];
    var tabs = [['#/owner', 'Home', 'home'], ['#/owner/tenants', 'Tenants', 'users'], ['#/owner/billing', 'Billing', 'wallet'], ['#/owner/reminders', 'Remind', 'bell'], ['#/owner/more', 'More', 'more']];
    var cur = location.hash.split('?')[0];
    var navItem = function (s, tab) { var on = s[0] === '#/owner' ? cur === '#/owner' : cur.indexOf(s[0]) === 0; return '<a ' + (tab ? '' : 'class="nav" ') + 'href="' + s[0] + '"' + (on ? ' aria-current="page"' : '') + '>' + svg(s[2]) + (tab ? '' : ' ') + s[1] + (s[0] === '#/owner/reminders' && ar ? '<span class="count">' + ar + '</span>' : '') + '</a>'; };
    var h = '<aside class="side"><a class="brand" href="#/owner"><span class="brand__mark">' + esc(PROP.name[0]) + '</span><span>' + esc(PROP.name) + '</span></a><div class="side__section">Daily</div>' +
      side.map(function (s) { return navItem(s, false); }).join('') +
      '<div class="side__foot stack"><a class="btn btn--primary btn--block" href="#/owner/tenant-new">' + svg('plus') + ' Add tenant</a>' +
      '<a class="btn btn--block" href="#/public">' + svg('external') + ' View website</a>' +
      '<div class="center"><span class="credit">Website by <a href="https://chesterewing.github.io/shop.html" target="_blank" rel="noopener">chstr.dev</a></span></div></div></aside>' +
      '<header class="topbar"><div class="wrap">' + (back ? '<a class="topbar__back" href="' + back + '" aria-label="Back">' + svg('back') + '</a>' : '') +
      '<h1 class="grow">' + esc(title) + '</h1><span class="demo-flag">' + svg('info') + ' Preview</span></div></header>' +
      '<main class="admin-main"><div class="wrap stack-lg">' + body + '</div></main>' +
      '<nav class="tabbar">' + tabs.map(function (s) { return navItem(s, true); }).join('') + '</nav><div class="toast" id="toast"></div>';
    app.className = 'demo-stage admin-body'; app.innerHTML = h;
    var bar = document.querySelector('.topbar'); if (bar) { window.addEventListener('scroll', function () { bar.classList.toggle('scrolled', window.scrollY > 4); }, { passive: true }); }
    wireZoom(); scrollTop();
  }

  function tenantRow(t) {
    var bal = balance(t);
    var badge = bal > 0 ? '<b style="color:var(--bad);font-weight:700">' + peso(bal) + '</b><span class="badge badge--bad">Owes</span>' : bal < 0 ? '<span class="badge badge--ok">Advance ' + peso(-bal) + '</span>' : '<span class="badge badge--ok">Paid up</span>';
    return '<a class="item" href="#/owner/tenant/' + t.id + '"><span class="platform__icon">' + svg('users') + '</span>' +
      '<span class="item__main"><b>' + esc(t.name) + '</b><span>' + esc(unitName(t) || 'No ' + unitWord(false, true)) + (t.phone ? ' · ' + esc(t.phone) : '') + '</span></span>' +
      '<span class="item__side">' + badge + '</span></a>';
  }

  function renderDashboard() {
    var ar = arrears(), od = overdue();
    var owed = ar.reduce(function (a, x) { return a + x.balance; }, 0);
    var tm = monthOf(0);
    var collected = 0, expected = 0;
    state.tenants.forEach(function (t) { (t.payments || []).forEach(function (p) { if (p.on.slice(0, 7) === tm) collected += +p.amount; }); (t.bills || []).forEach(function (b) { if (b.period === tm) expected += b.total; }); });
    var beds = state.units.reduce(function (a, u) { return a + u.beds; }, 0), occ = state.tenants.length;
    var recent = []; state.tenants.forEach(function (t) { (t.payments || []).forEach(function (p) { recent.push({ name: t.name, p: p }); }); });
    recent.sort(function (a, b) { return a.p.on < b.p.on ? 1 : -1; }); recent = recent.slice(0, 5);
    var vacant = state.units.filter(function (u) { return vacancy(u) > 0 && u.listed; });
    var hour = new Date().getHours(), greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

    var b = '<section class="hello"><img src="assets/img/building.jpg" alt="">' +
      '<small>' + fmtDate(todayStr(), 'l, F j') + '</small><h2>' + greet + ', Jen</h2>' +
      '<p>' + (ar.length ? ar.length + ' tenant' + (ar.length > 1 ? 's owe ' : ' owes ') + peso(owed) : 'Everyone is paid up. Nice.') + (od.length ? ' · ' + od.length + ' overdue' : '') + '.</p>' +
      '<div class="row"><a class="btn btn--gold" href="#/owner/billing">' + svg('wallet') + ' Billing</a><a class="btn btn--glass" href="#/owner/reminders">' + svg('bell') + ' Reminders</a></div></section>';
    b += '<div class="stats">' +
      '<a class="stat' + (od.length ? ' stat--alert' : '') + '" href="#/owner/reminders"><small>Owing / overdue</small><b>' + ar.length + (od.length ? ' <span style="font-size:1rem;color:var(--bad)">· ' + od.length + '</span>' : '') + '</b></a>' +
      '<div class="stat"><small>Collected this month</small><b>' + peso(collected) + '</b></div>' +
      '<div class="stat"><small>Expected this month</small><b>' + peso(expected) + '</b></div>' +
      '<a class="stat" href="#/owner/units"><small>Occupied</small><b>' + occ + '<span style="font-size:1rem;color:var(--ink-3)">/' + beds + '</span></b></a></div>';
    if (ar.length) {
      b += '<section class="stack"><div class="sec-title"><h3>Who owes</h3><a href="#/owner/reminders">Send reminders</a></div><div class="list">' +
        ar.map(function (x) {
          return '<a class="item" href="#/owner/tenant/' + x.t.id + '"><span class="item__date" style="background:' + (x.overdue ? 'var(--bad-soft)' : 'var(--gold-soft)') + '"><small style="color:' + (x.overdue ? 'var(--bad)' : 'var(--gold)') + '">' + (x.overdue ? 'DUE' : 'SOON') + '</small><b style="font-size:1rem">' + (x.oldestDue ? fmtDate(x.oldestDue, 'M j') : '—') + '</b></span>' +
            '<span class="item__main"><b>' + esc(x.t.name) + '</b><span>' + esc(unitName(x.t)) + ' · ' + esc(x.t.phone) + '</span></span>' +
            '<span class="item__side"><b style="font-family:var(--serif);font-size:1.15rem;color:' + (x.overdue ? 'var(--bad)' : 'var(--ink)') + '">' + peso(x.balance) + '</b><span class="badge badge--' + (x.overdue ? 'bad' : 'warn') + '">' + (x.overdue ? 'Overdue' : 'Due soon') + '</span></span></a>';
        }).join('') + '</div></section>';
    }
    if (recent.length) b += '<section class="stack"><div class="sec-title"><h3>Recent payments</h3></div><div class="list">' +
      recent.map(function (r) { return '<div class="item" style="cursor:default"><span class="platform__icon">' + svg('wallet') + '</span><span class="item__main"><b>' + esc(r.name) + '</b><span>' + fmtDate(r.p.on, 'M j') + ' · ' + esc(cap(r.p.method)) + '</span></span><span class="item__side"><b style="font-family:var(--serif);font-size:1.1rem;color:var(--ok)">+' + peso(r.p.amount) + '</b></span></div>'; }).join('') + '</div></section>';
    if (vacant.length) b += '<section class="stack"><div class="sec-title"><h3>Vacancies</h3><a href="#/owner/units">All ' + unitWord(true, true) + '</a></div><div class="list">' +
      vacant.map(function (u) { return '<a class="item" href="#/owner/unit/' + u.id + '"><span class="item__main"><b>' + esc(u.name) + '</b><span>' + peso(u.rent) + '/mo · ' + vacancy(u) + ' slot' + (vacancy(u) > 1 ? 's' : '') + ' open</span></span><span class="badge badge--ok">Vacant</span></a>'; }).join('') + '</div></section>';
    ownerShell('Dashboard', b, null);
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  function renderTenants() {
    var active = state.tenants;
    var b = '<div class="row row--between"><p class="muted">' + active.length + ' tenants</p><a class="btn btn--sm" href="#/owner/tenant-new">' + svg('plus') + ' Add</a></div>';
    if (!active.length) { b += '<div class="card empty">' + svg('users') + '<p>No tenants yet.</p></div>'; ownerShell('Tenants', b, null); return; }
    var rows = active.map(function (t) {
      var bal = balance(t);
      var badge = bal > 0 ? '<span class="badge badge--bad">Owes</span>' : bal < 0 ? '<span class="badge badge--ok">Advance</span>' : '<span class="badge badge--ok">Paid up</span>';
      return '<tr class="link" data-href="#/owner/tenant/' + t.id + '">' +
        '<td><span class="t-name">' + esc(t.name) + '</span><span class="t-sub">' + esc(t.phone || '—') + '</span></td>' +
        '<td class="hide-xs">' + esc(unitName(t) || '—') + '</td>' +
        '<td class="num hide-xs">' + peso(t.rent) + '</td>' +
        '<td class="amt">' + (bal > 0 ? '<span style="color:var(--bad)">' + peso(bal) + '</span>' : bal < 0 ? peso(-bal) : '—') + '</td>' +
        '<td>' + badge + '</td><td class="chev">' + svg('next') + '</td></tr>';
    }).join('');
    b += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tenant</th><th class="hide-xs">' + unitWord(false) + '</th><th class="num hide-xs">Rent</th><th class="amt">Balance</th><th>Status</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    b += '<p class="table-note">Tap a row to open the tenant, record a payment or add a bill.</p>';
    ownerShell('Tenants', b, null);
  }

  function renderTenant(id) {
    var t = tenant(id); if (!t) { ownerShell('Not found', '<div class="card empty">' + svg('users') + '<p>Not found.</p></div>', '#/owner/tenants'); return; }
    var bal = balance(t), paidTotal = totalPaid(t);
    var portal = location.origin + location.pathname + '#/tenant/' + t.token;
    var b = '<div class="bk-head"><div class="row row--between"><span class="muted">' + esc(unitName(t) || 'No ' + unitWord(false, true)) + (t.moveIn ? ' · since ' + fmtDate(t.moveIn, 'M Y') : '') + '</span></div>' +
      '<h2 class="mt-1">' + esc(t.name) + '</h2>' +
      '<div class="bk-money"><div class="' + (bal > 0 ? 'due' : '') + '"><small>' + (bal > 0 ? 'Owes' : bal < 0 ? 'Advance' : 'Balance') + '</small><b>' + (bal === 0 ? 'Paid up' : peso(Math.abs(bal))) + '</b></div>' +
      '<div><small>Monthly rent</small><b>' + peso(t.rent) + '</b></div><div><small>Deposit held</small><b>' + peso(t.deposit) + '</b></div></div></div>';
    b += '<div class="actions-bar">' + (t.phone ? '<a class="btn" href="tel:' + esc(t.phone) + '">' + svg('phone') + ' Call</a><a class="btn" href="sms:' + esc(t.phone) + '">' + svg('sms') + ' Text</a>' : '') +
      '<button class="btn" type="button" data-share="' + esc(portal) + '" data-share-text="Your account at ' + esc(PROP.name) + ': ">' + svg('external') + ' Send account link</button></div>';
    /* record payment */
    b += '<form class="card stack" id="payform"><h3>' + svg('wallet') + ' Record a payment</h3>' +
      '<div class="grid-2"><div class="field"><label>Amount received</label><input type="number" id="pay-amt" value="' + (bal > 0 ? Math.round(bal) : '') + '"></div>' +
      '<div class="field"><label>Method</label><select id="pay-method"><option value="gcash">GCash</option><option value="cash">Cash</option><option value="bank">Bank</option></select></div></div>' +
      '<div class="field"><label>Note (optional)</label><input type="text" id="pay-note" placeholder="e.g. this month"></div>' +
      '<button class="btn btn--ok btn--lg btn--block" type="submit">' + svg('check') + ' Save payment</button></form>';
    /* bills */
    b += '<section class="stack"><div class="sec-title"><h3>Bills</h3></div>';
    b += '<details class="panel"><summary>' + svg('plus') + ' New bill (rent + utilities)</summary><form class="panel__body stack" id="billform">' +
      '<div class="field"><label>Month</label><select id="bill-period"><option value="' + monthOf(1) + '">' + periodLabel(monthOf(1)) + '</option><option value="' + monthOf(0) + '" selected>' + periodLabel(monthOf(0)) + '</option></select></div>' +
      '<p class="subtle">Rent ' + peso(t.rent) + ' added automatically. Add utilities:</p>' +
      '<div class="row mt-2"><input type="text" id="c1l" value="Water" style="flex:1"><input type="number" id="c1a" placeholder="0" style="width:110px"></div>' +
      '<div class="row mt-2"><input type="text" id="c2l" value="Electricity" style="flex:1"><input type="number" id="c2a" placeholder="0" style="width:110px"></div>' +
      '<button class="btn btn--primary btn--block" type="submit">Create bill</button></form></details>';
    var billRows = (t.bills || []).slice().sort(function (a, c) { return a.period < c.period ? 1 : -1; }).map(function (bl) {
      var items = ['Rent ' + peso(bl.rent)].concat(Object.keys(bl.charges).map(function (k) { return k + ' ' + peso(bl.charges[k]); })).join(' · ');
      return '<tr><td><span class="t-name">' + periodLabel(bl.period) + '</span><span class="t-sub">' + esc(items) + '</span></td>' +
        '<td class="amt">' + peso(bl.total) + '</td><td class="amt hide-xs">' + peso(bl.paid) + '</td>' +
        '<td><span class="badge badge--' + statusClass(bl.status) + '">' + cap(bl.status) + '</span></td></tr>';
    }).join('');
    b += (t.bills || []).length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Month</th><th class="amt">Total</th><th class="amt hide-xs">Paid</th><th>Status</th></tr></thead><tbody>' + billRows + '</tbody></table></div>' : '<p class="table-note">No bills yet. Create one above.</p>';
    b += '</section>';
    if ((t.payments || []).length) b += '<section class="stack"><div class="sec-title"><h3>Payment history</h3></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Date</th><th class="amt">Amount</th><th class="hide-xs">Method</th></tr></thead><tbody>' +
      t.payments.slice().reverse().map(function (p) { return '<tr><td><span class="t-name">' + fmtDate(p.on, 'M j, Y') + '</span>' + (p.note ? '<span class="t-sub">' + esc(p.note) + '</span>' : '') + '</td><td class="amt" style="color:var(--ok)">+' + peso(p.amount) + '</td><td class="hide-xs">' + esc(cap(p.method)) + '</td></tr>'; }).join('') +
      '</tbody></table></div></section>';

    ownerShell(t.name, b, '#/owner/tenants');
    document.getElementById('payform').addEventListener('submit', function (e) {
      e.preventDefault(); var amt = +document.getElementById('pay-amt').value; if (!amt) return;
      t.payments = t.payments || []; t.payments.push({ amount: amt, method: document.getElementById('pay-method').value, on: todayStr(), note: document.getElementById('pay-note').value });
      reconcileT(t); save(state); toast('Payment recorded. Balance updated.'); route();
    });
    document.getElementById('billform').addEventListener('submit', function (e) {
      e.preventDefault(); var per = document.getElementById('bill-period').value;
      if ((t.bills || []).some(function (x) { return x.period === per; })) { toast('A bill for ' + periodLabel(per) + ' already exists.'); return; }
      var charges = {}; var l1 = document.getElementById('c1l').value.trim(), a1 = +document.getElementById('c1a').value; if (l1 && a1) charges[l1] = a1;
      var l2 = document.getElementById('c2l').value.trim(), a2 = +document.getElementById('c2a').value; if (l2 && a2) charges[l2] = a2;
      var total = t.rent + chargesTotal(charges);
      t.bills.push({ period: per, rent: t.rent, charges: charges, total: total, due: per + '-' + String(t.billDay).padStart(2, '0'), paid: 0, status: 'unpaid' });
      reconcileT(t); save(state); toast('Bill created.'); route();
    });
  }

  function renderUnits() {
    var b = '<div class="row row--between"><p class="muted">' + state.units.length + ' ' + unitWord(true, true) + '</p></div><div class="list">' +
      state.units.map(function (u) { var vac = vacancy(u); return '<a class="item" href="#/owner/unit/' + u.id + '"><span class="platform__icon">' + svg('home') + '</span><span class="item__main"><b>' + esc(u.name) + '</b><span>' + peso(u.rent) + '/mo · ' + u.beds + ' bed' + (u.beds > 1 ? 's' : '') + '</span></span><span class="item__side">' + (vac > 0 ? '<span class="badge badge--ok">' + vac + ' vacant</span>' : '<span class="badge badge--muted">Full</span>') + '</span></a>'; }).join('') + '</div>';
    ownerShell(unitWord(true), b, null);
  }
  function renderUnit(id) {
    var u = unit(id); if (!u) { ownerShell('Not found', '<div class="card empty"><p>Not found.</p></div>', '#/owner/units'); return; }
    var here = state.tenants.filter(function (t) { return t.unit === u.id; });
    var b = '<div class="card"><h3>' + esc(u.name) + '</h3><dl class="dl mt-3"><div><dt>Monthly rent</dt><dd>' + peso(u.rent) + '</dd></div><div><dt>Standard deposit</dt><dd>' + peso(u.deposit) + '</dd></div><div><dt>Capacity</dt><dd>' + u.beds + ' bed' + (u.beds > 1 ? 's' : '') + '</dd></div><div><dt>Vacancy</dt><dd>' + vacancy(u) + '</dd></div></dl>' + (u.desc ? '<p class="muted mt-3">' + esc(u.desc) + '</p>' : '') + '</div>';
    b += here.length ? '<section class="stack"><div class="sec-title"><h3>Tenants here</h3></div><div class="list">' + here.map(tenantRow).join('') + '</div></section>' : '<div class="card empty">' + svg('users') + '<p>Vacant — no tenants here.</p></div>';
    b += '<div class="card card--brand"><p class="subtle">' + svg('info') + ' In the full app you can add/edit ' + unitWord(true, true) + ', upload photos and list them on your website.</p></div>';
    ownerShell(u.name, b, '#/owner/units');
  }

  function renderBilling() {
    var per = monthOf(0);
    var bills = []; state.tenants.forEach(function (t) { (t.bills || []).forEach(function (bl) { if (bl.period === per) bills.push({ t: t, b: bl }); }); });
    var billed = bills.length, active = state.tenants.length;
    var total = bills.reduce(function (a, x) { return a + x.b.total; }, 0), coll = bills.reduce(function (a, x) { return a + x.b.paid; }, 0);
    var b = '<h2 style="font-size:1.3rem" class="center">' + periodLabel(per) + '</h2>';
    b += '<div class="stats"><div class="stat"><small>Billed</small><b>' + billed + '<span style="font-size:1rem;color:var(--ink-3)">/' + active + '</span></b></div>' +
      '<div class="stat"><small>Total billed</small><b>' + peso(total) + '</b></div><div class="stat"><small>Collected</small><b>' + peso(coll) + '</b></div>' +
      '<div class="stat"><small>Outstanding</small><b style="color:' + (total - coll > 0 ? 'var(--bad)' : 'inherit') + '">' + peso(total - coll) + '</b></div></div>';
    if (billed < active) b += '<div class="card card--brand stack"><b>Create this month’s bills</b><p class="subtle">' + (active - billed) + ' tenant' + (active - billed > 1 ? 's' : '') + ' not yet billed. This creates a rent-only bill for each — then add utilities per tenant.</p><button class="btn btn--primary btn--block" id="gen">' + svg('wallet') + ' Generate bills</button></div>';
    if (bills.length) {
      var brows = bills.map(function (x) { var bal = x.b.total - x.b.paid; return '<tr class="link" data-href="#/owner/tenant/' + x.t.id + '"><td><span class="t-name">' + esc(x.t.name) + '</span><span class="t-sub">' + esc(unitName(x.t)) + '</span></td>' +
        '<td class="amt">' + peso(x.b.total) + '</td><td class="amt hide-xs">' + (bal > 0 ? '<span style="color:var(--bad)">' + peso(bal) + '</span>' : '—') + '</td>' +
        '<td><span class="badge badge--' + statusClass(x.b.status) + '">' + cap(x.b.status) + '</span></td><td class="chev">' + svg('next') + '</td></tr>'; }).join('');
      b += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tenant</th><th class="amt">Billed</th><th class="amt hide-xs">Unpaid</th><th>Status</th><th></th></tr></thead><tbody>' + brows + '</tbody></table></div>';
    } else b += '<div class="card empty">' + svg('wallet') + '<p>No bills yet.</p></div>';
    ownerShell('Billing', b, null);
    var g = document.getElementById('gen'); if (g) g.addEventListener('click', function () {
      var n = 0; state.tenants.forEach(function (t) { if (t.rent > 0 && !(t.bills || []).some(function (x) { return x.period === per; })) { t.bills.push({ period: per, rent: t.rent, charges: {}, total: t.rent, due: per + '-' + String(t.billDay).padStart(2, '0'), paid: 0, status: 'unpaid' }); reconcileT(t); n++; } });
      save(state); toast(n + ' bill' + (n === 1 ? '' : 's') + ' created. Add utilities to each.'); route();
    });
  }

  function renderReminders() {
    var od = overdue(), ds = dueSoon();
    var card = function (x, kind) {
      var msg = reminderMsg(x, kind), phone = (x.t.phone || '').replace(/[^\d+]/g, '');
      return '<div class="card stack" style="gap:.7rem"><div class="row row--between"><div><b style="font-size:1.05rem">' + esc(x.t.name) + '</b><div class="subtle">' + esc(unitName(x.t)) + ' · owes <b style="color:var(--bad)">' + peso(x.balance) + '</b>' + (x.oldestDue ? ' · due ' + fmtDate(x.oldestDue, 'M j') : '') + '</div></div><span class="badge badge--' + (kind === 'overdue' ? 'bad' : 'warn') + '">' + (kind === 'overdue' ? 'Overdue' : 'Due soon') + '</span></div>' +
        '<div class="actions-bar">' + (phone ? '<a class="btn btn--sm" href="sms:' + phone + '?body=' + encodeURIComponent(msg) + '">' + svg('sms') + ' Text</a>' : '') +
        '<button class="btn btn--sm" type="button" data-copy="' + esc(msg) + '">' + svg('copy') + ' Copy message</button>' +
        '<a class="btn btn--sm" href="#/owner/tenant/' + x.t.id + '">Open</a></div></div>';
    };
    var b = '<div class="card card--brand"><p class="subtle">' + svg('info') + ' Tap <b>Text</b> to send a ready-made reminder (free). The full app can also email tenants automatically, and send SMS to everyone via a gateway.</p></div>';
    if (od.length) b += '<section class="stack"><div class="sec-title"><h3 style="color:var(--bad)">Overdue (' + od.length + ')</h3></div>' + od.map(function (x) { return card(x, 'overdue'); }).join('') + '</section>';
    if (ds.length) b += '<section class="stack"><div class="sec-title"><h3>Due soon (' + ds.length + ')</h3></div>' + ds.map(function (x) { return card(x, 'before'); }).join('') + '</section>';
    if (!od.length && !ds.length) b += '<div class="card empty">' + svg('check') + '<p>No reminders needed. Everyone is on track.</p></div>';
    ownerShell('Reminders', b, null);
  }

  function renderMore() {
    var b = '<div class="list">' +
      '<a class="item" href="#/owner/announcements"><span class="platform__icon">' + svg('message') + '</span><span class="item__main"><b>Announcements</b><span>Post notices tenants see</span></span>' + svg('next') + '</a>' +
      '<a class="item" href="#/owner/reports"><span class="platform__icon">' + svg('chart') + '</span><span class="item__main"><b>Reports</b><span>Collections per month</span></span>' + svg('next') + '</a>' +
      '<a class="item" href="#/public"><span class="platform__icon">' + svg('external') + '</span><span class="item__main"><b>View my website</b><span>What the public sees</span></span></a>' +
      '</div><div class="card card--brand"><b>Full version adds:</b><p class="subtle mt-1">Edit units & photos, staff accounts, GCash & policy settings, automatic email/SMS reminders, tenant page privacy lock, CSV export, English/Tagalog, and install as an app.</p></div>';
    ownerShell('More', b, null);
  }

  function renderAnnouncements() {
    var b = '<p class="muted">Post notices your tenants see on their account page.</p>' +
      '<details class="panel" open><summary>' + svg('plus') + ' New announcement</summary><form class="panel__body stack" id="annform">' +
      '<div class="field"><label>Title</label><input type="text" id="ann-title" required placeholder="Water interruption on the 10th"></div>' +
      '<div class="field"><label>Message</label><textarea id="ann-body" style="min-height:80px"></textarea></div>' +
      '<label class="check"><input type="checkbox" id="ann-pin"> Pin to the top</label>' +
      '<button class="btn btn--primary btn--block" type="submit">Post announcement</button></form></details>';
    b += state.announcements.map(function (a) {
      return '<div class="card stack" style="gap:.5rem"><div class="row row--between"><b>' + (a.pinned ? '📌 ' : '') + esc(a.title) + '</b><span class="subtle small">' + new Date(a.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + '</span></div>' + (a.body ? '<p class="muted small">' + esc(a.body) + '</p>' : '') +
        '<div class="row"><button class="btn btn--sm btn--bad" type="button" data-del="' + a.id + '">' + svg('trash') + '</button></div></div>';
    }).join('');
    ownerShell('Announcements', b, '#/owner/more');
    document.getElementById('annform').addEventListener('submit', function (e) {
      e.preventDefault(); var ti = document.getElementById('ann-title').value.trim(); if (!ti) return;
      state.announcements.unshift({ id: ++state.annSeq, title: ti, body: document.getElementById('ann-body').value.trim(), pinned: document.getElementById('ann-pin').checked ? 1 : 0, at: Date.now() });
      save(state); toast('Posted. Your tenants will see it.'); route();
    });
    [].forEach.call(document.querySelectorAll('[data-del]'), function (btn) { btn.addEventListener('click', function () { if (!confirm('Delete this announcement?')) return; state.announcements = state.announcements.filter(function (a) { return a.id !== +btn.dataset.del; }); save(state); route(); }); });
  }

  function renderReports() {
    var months = []; for (var i = 5; i >= 0; i--) months.push(monthOf(-i));
    var data = months.map(function (m) { var v = 0; state.tenants.forEach(function (t) { (t.payments || []).forEach(function (p) { if (p.on.slice(0, 7) === m) v += +p.amount; }); }); return { m: new Date(m + '-01').toLocaleDateString('en-US', { month: 'short' }), v: v }; });
    var peak = Math.max.apply(null, data.map(function (d) { return d.v; }).concat([1]));
    var tm = monthOf(0), coll = data[data.length - 1].v;
    var outstanding = arrears().reduce(function (a, x) { return a + x.balance; }, 0);
    var b = '<h2 style="font-size:1.3rem" class="center">' + new Date(tm + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) + '</h2>' +
      '<div class="stats"><div class="stat"><small>Collected</small><b>' + peso(coll) + '</b></div><div class="stat"><small>Outstanding (all)</small><b style="color:' + (outstanding > 0 ? 'var(--bad)' : 'inherit') + '">' + peso(outstanding) + '</b></div></div>' +
      '<div class="card"><h3>Collections, last 6 months</h3><div class="bars mt-4" style="height:130px">' + data.map(function (d) { return '<span class="' + (d.v ? '' : 'zero') + '" style="height:' + (d.v ? Math.max(6, Math.round(d.v / peak * 100)) : 2) + '%" title="' + d.m + ': ' + peso(d.v) + '"></span>'; }).join('') + '</div>' +
      '<div class="row" style="justify-content:space-between">' + data.map(function (d) { return '<span class="subtle small">' + d.m + '</span>'; }).join('') + '</div></div>' +
      '<div class="card card--brand"><p class="subtle">' + svg('info') + ' The full app exports this to Excel (CSV) and prints.</p></div>';
    ownerShell('Reports', b, null);
  }

  /* ========================= tenant view ========================= */
  function renderTenantPicker() {
    var h = custHeader() + '<div class="wrap section stack-lg" style="max-width:560px"><div class="center"><span class="eyebrow" style="justify-content:center">Tenant view</span><h1 style="font-size:1.6rem">Open a tenant’s private page</h1><p class="muted mt-2">Each tenant gets their own secret link. They only ever see their own balance — never anyone else’s.</p></div><div class="list">' +
      state.tenants.map(function (t) { var bal = balance(t); return '<a class="item" href="#/tenant/' + t.token + '"><span class="platform__icon">' + svg('users') + '</span><span class="item__main"><b>' + esc(t.name) + '</b><span>' + esc(unitName(t)) + '</span></span><span class="item__side">' + (bal > 0 ? '<span class="badge badge--bad">Owes ' + peso(bal) + '</span>' : '<span class="badge badge--ok">Paid up</span>') + '</span></a>'; }).join('') +
      '</div><p class="subtle center small">In the real app the owner just sends this link to each tenant.</p></div>' + custFooter();
    app.className = 'demo-stage site'; app.innerHTML = h; scrollTop();
  }
  function renderTenantPortal(tok) {
    var t = tenantByToken(tok); if (!t) { location.hash = '#/tenant'; return; }
    var bal = balance(t), owes = bal > 0;
    var h = custHeader() + '<div class="wrap narrow section stack-lg"><div class="center"><p class="eyebrow" style="justify-content:center">' + esc(PROP.name) + '</p><h1 style="font-size:1.6rem">Hi, ' + esc(t.name.split(' ')[0]) + '</h1><p class="muted">' + esc(unitName(t)) + '</p></div>' +
      '<div class="card status-hero center" style="padding:2rem 1.25rem"><div class="status-hero__icon" style="background:var(--' + (owes ? 'bad' : 'ok') + '-soft);color:var(--' + (owes ? 'bad' : 'ok') + ')">' + svg(owes ? 'wallet' : 'check') + '</div>' +
      (owes ? '<p class="muted">Your balance</p><h2 style="font-size:2.6rem;color:var(--bad)">' + peso(bal) + '</h2><p class="muted mt-2">Please settle this with the owner.</p>'
        : (bal < 0 ? '<h2 style="font-size:2rem;color:var(--ok)">Paid up</h2><p class="muted mt-2">You have an advance credit of ' + peso(-bal) + '.</p>' : '<h2 style="font-size:2rem;color:var(--ok)">You’re all paid up</h2><p class="muted mt-2">Thank you!</p>')) +
      '<div class="dl mt-4" style="text-align:left"><div><dt>Monthly rent</dt><dd>' + peso(t.rent) + '</dd></div><div><dt>Deposit held</dt><dd>' + peso(t.deposit) + '</dd></div><div><dt>Total paid</dt><dd>' + peso(totalPaid(t)) + '</dd></div></div></div>';
    if (owes) h += '<div class="card stack"><h3>How to pay</h3><p>GCash: <button type="button" class="copy" data-copy="' + esc(PROP.gcashNumber) + '">' + esc(PROP.gcashNumber) + ' ' + svg('copy') + '</button> <span class="subtle">· ' + esc(PROP.gcashName) + '</span></p></div>';
    if (state.announcements.length) h += '<div class="stack"><h3>Announcements</h3>' + state.announcements.map(function (a) { return '<div class="card" style="padding:1rem 1.2rem"><b>' + (a.pinned ? '📌 ' : '') + esc(a.title) + '</b>' + (a.body ? '<p class="muted small mt-1">' + esc(a.body) + '</p>' : '') + '</div>'; }).join('') + '</div>';
    if ((t.bills || []).length) h += '<div class="stack"><h3>Your bills</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Month</th><th class="amt">Total</th><th class="amt hide-xs">Unpaid</th><th>Status</th></tr></thead><tbody>' + t.bills.slice().sort(function (a, c) { return a.period < c.period ? 1 : -1; }).map(function (bl) { var bb = bl.total - bl.paid; return '<tr><td class="t-name">' + periodLabel(bl.period) + '</td><td class="amt">' + peso(bl.total) + '</td><td class="amt hide-xs">' + (bb > 0 ? '<span style="color:var(--bad)">' + peso(bb) + '</span>' : '—') + '</td><td><span class="badge badge--' + statusClass(bl.status) + '">' + cap(bl.status) + '</span></td></tr>'; }).join('') + '</tbody></table></div></div>';
    h += '<details class="panel"><summary>House rules</summary><div class="panel__body"><ul class="rules">' + PROP.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div></details>';
    h += '<p class="subtle center small">Keep this page bookmarked to check your balance anytime. Only you can see it.</p></div>' + custFooter();
    app.className = 'demo-stage site'; app.innerHTML = h; scrollTop();
  }

  /* ========================= public site ========================= */
  function custHeader() { return '<header class="site-header"><div class="wrap"><a class="brand" href="#/public"><span class="brand__mark">' + esc(PROP.name[0]) + '</span><span>' + esc(PROP.name) + '</span></a><nav class="site-nav"><a href="#/public">Available</a><a href="#/public">Contact</a></nav><a class="btn btn--primary btn--sm" href="#/public">Inquire</a></div></header>'; }
  function custFooter() { return '<footer class="lux-footer"><div class="wrap"><div class="lux-footer__bottom"><span>© ' + new Date().getFullYear() + ' ' + esc(PROP.name) + '</span><span class="credit">Website by <a href="https://chesterewing.github.io/shop.html" target="_blank" rel="noopener">chstr.dev</a></span></div></div></footer>'; }
  function renderPublic() {
    var vacant = state.units.filter(function (u) { return vacancy(u) > 0 && u.listed; });
    var minRent = vacant.length ? Math.min.apply(null, vacant.map(function (u) { return u.rent; })) : 0;
    var h = custHeader() + '<section class="lux-hero" style="min-height:min(66vh,560px)"><img class="lux-hero__img" src="assets/img/building.jpg" alt="" fetchpriority="high"><div class="wrap"><span class="eyebrow">Boarding house · ' + esc(PROP.address) + '</span><h1>' + esc(PROP.name) + '</h1><p class="lede">' + esc(PROP.tagline) + '</p><div class="row"><a class="btn btn--primary btn--lg" href="#available">See what’s available</a></div></div></section>';
    h += '<section class="section"><div class="wrap narrow"><p class="lede">' + esc(PROP.about) + '</p></div></section>';
    h += '<section class="section section--tint" id="available"><div class="wrap"><div class="section-head"><span class="eyebrow">Available now</span><h2>' + (vacant.length ? 'Open for new tenants' : 'Currently full') + '</h2>' + (vacant.length && minRent ? '<p class="lede">Rates from ' + peso(minRent) + ' a month.</p>' : '') + '</div>';
    h += vacant.length ? '<div class="rates">' + vacant.map(function (u) { return '<article class="stay"><h3>' + esc(u.name) + '</h3><div class="stay__price"><b>' + peso(u.rent) + '</b><span>/ month</span></div>' + (u.desc ? '<p class="muted">' + esc(u.desc) + '</p>' : '') + '<ul><li>' + svg('users') + ' Good for ' + u.beds + '</li>' + (u.floor ? '<li>' + svg('pin') + ' ' + esc(u.floor) + '</li>' : '') + '<li>' + svg('wallet') + ' ' + peso(u.deposit) + ' deposit</li></ul><a class="btn btn--primary btn--block" href="#inquire">Inquire about this</a></article>'; }).join('') + '</div>' : '<div class="card" style="text-align:center;padding:2.5rem"><p class="muted">No vacancies right now.</p></div>';
    h += '</div></section>';
    h += '<section class="section"><div class="wrap narrow"><div class="section-head"><span class="eyebrow">Good to know</span><h2>House rules</h2></div><ul class="rules">' + PROP.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul></div></section>';
    h += '<section class="section section--tint" id="inquire"><div class="wrap narrow"><div class="card"><div class="section-head" style="margin-bottom:1rem"><span class="eyebrow">Inquire</span><h2 style="font-size:1.6rem">Ask about a room</h2></div><form class="stack-lg" id="inqform"><div class="grid-2"><div class="field"><label>Your name</label><input type="text" id="iq-name" required></div><div class="field"><label>Mobile number</label><input type="tel" id="iq-phone" required></div></div><div class="field"><label>Message (optional)</label><textarea id="iq-msg"></textarea></div><button class="btn btn--primary btn--lg btn--block" type="submit">' + svg('message') + ' Send inquiry</button></form></div></div></section>' + custFooter();
    app.className = 'demo-stage site'; app.innerHTML = h;
    document.getElementById('inqform').addEventListener('submit', function (e) { e.preventDefault(); e.target.innerHTML = '<div class="alert alert--ok">' + svg('check') + ' Thanks! The owner will get back to you. (Demo — nothing is sent.)</div>'; });
    scrollTop();
  }

  /* ========================= shared UI ========================= */
  function toast(msg) { var t = document.getElementById('toast'); if (!t) return; t.innerHTML = '<span>' + esc(msg) + '</span>'; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 4000); }
  var _zoom = false;
  function wireZoom() { if (_zoom) return; _zoom = true; document.addEventListener('click', function (e) { var a = e.target.closest('[data-zoom]'); if (!a) return; e.preventDefault(); var box = document.createElement('div'); box.className = 'zoom'; box.innerHTML = '<img src="' + a.getAttribute('href') + '" alt=""><button type="button">×</button>'; box.addEventListener('click', function () { box.remove(); }); document.body.appendChild(box); }); }
  function scrollTop() { window.scrollTo(0, 0); }
  document.addEventListener('click', function (e) {
    var row = e.target.closest('tr.link[data-href]'); if (row) { location.hash = row.getAttribute('data-href'); return; }
    var c = e.target.closest('[data-copy]'); if (c) { var done = function () { var o = c.innerHTML; c.textContent = 'Copied!'; setTimeout(function () { c.innerHTML = o; }, 1400); }; if (navigator.clipboard) navigator.clipboard.writeText(c.dataset.copy).then(done, done); else done(); return; }
    var s = e.target.closest('[data-share]'); if (s) { var text = (s.dataset.shareText || '') + s.dataset.share; try { if (navigator.share) navigator.share({ text: text }); else navigator.clipboard.writeText(text).then(function () { toast('Link copied. Paste it to your tenant.'); }); } catch (x) {} }
  });

  /* ========================= router ========================= */
  function route() {
    var hash = location.hash.replace(/^#/, '') || '/owner';
    var path = hash.split('?')[0];
    [].forEach.call(document.querySelectorAll('.demo-seg button'), function (b) {
      var v = b.dataset.view; b.classList.toggle('is-on', (v === 'owner' && path.indexOf('/owner') === 0) || (v === 'tenant' && path.indexOf('/tenant') === 0) || (v === 'public' && path.indexOf('/public') === 0));
    });
    if (path === '/' || path === '/owner') return renderDashboard();
    if (path === '/owner/tenants') return renderTenants();
    if (path.indexOf('/owner/tenant/') === 0) return renderTenant(+path.slice(14));
    if (path === '/owner/tenant-new') return renderTenantNew();
    if (path === '/owner/units') return renderUnits();
    if (path.indexOf('/owner/unit/') === 0) return renderUnit(+path.slice(12));
    if (path === '/owner/billing') return renderBilling();
    if (path === '/owner/reminders') return renderReminders();
    if (path === '/owner/announcements') return renderAnnouncements();
    if (path === '/owner/reports') return renderReports();
    if (path === '/owner/more') return renderMore();
    if (path === '/tenant') return renderTenantPicker();
    if (path.indexOf('/tenant/') === 0) return renderTenantPortal(path.slice(8));
    if (path === '/public') return renderPublic();
    renderDashboard();
  }
  function renderTenantNew() {
    var b = '<p class="muted">The owner fills in the tenant’s details. The tenant doesn’t need an account.</p><form class="card stack-lg" id="tnew">' +
      '<div class="grid-2"><div class="field"><label>Full name</label><input type="text" id="tn-name" required></div><div class="field"><label>Mobile number</label><input type="tel" id="tn-phone"></div></div>' +
      '<div class="grid-2"><div class="field"><label>Room</label><select id="tn-unit">' + state.units.map(function (u) { return '<option value="' + u.id + '" data-rent="' + u.rent + '">' + esc(u.name) + ' (' + peso(u.rent) + ')</option>'; }).join('') + '</select></div><div class="field"><label>Monthly rent</label><input type="number" id="tn-rent"></div></div>' +
      '<div class="grid-2"><div class="field"><label>Deposit</label><input type="number" id="tn-dep"></div><div class="field"><label>Advance paid now</label><input type="number" id="tn-adv" placeholder="0"></div></div>' +
      '<button class="btn btn--primary btn--lg btn--block" type="submit">' + svg('check') + ' Add tenant</button></form>';
    ownerShell('Add tenant', b, '#/owner/tenants');
    var u = document.getElementById('tn-unit'), r = document.getElementById('tn-rent');
    var syncRent = function () { var o = u.options[u.selectedIndex]; if (o && !r.value) r.value = o.dataset.rent; }; u.addEventListener('change', function () { r.value = u.options[u.selectedIndex].dataset.rent; }); syncRent();
    document.getElementById('tnew').addEventListener('submit', function (e) {
      e.preventDefault(); var name = document.getElementById('tn-name').value.trim(); if (name.length < 2) return;
      var uid = +u.value, rent = +r.value || unit(uid).rent, adv = +document.getElementById('tn-adv').value;
      var t = { id: ++state.seq, name: name, phone: document.getElementById('tn-phone').value.trim(), unit: uid, rent: rent, deposit: +document.getElementById('tn-dep').value || 0, billDay: 5, moveIn: todayStr(), token: 't' + Date.now().toString(36), bills: [], payments: [] };
      if (adv > 0) t.payments.push({ amount: adv, method: 'cash', on: todayStr(), note: 'Advance (move-in)' });
      reconcileT(t); state.tenants.push(t); save(state); toast('Tenant added.'); location.hash = '#/owner/tenant/' + t.id;
    });
  }

  window.addEventListener('hashchange', route);
  [].forEach.call(document.querySelectorAll('.demo-seg button'), function (b) { b.addEventListener('click', function () { location.hash = b.dataset.view === 'owner' ? '#/owner' : b.dataset.view === 'tenant' ? '#/tenant' : '#/public'; }); });
  document.getElementById('demo-reset').addEventListener('click', function () { if (!confirm('Reset the demo? This clears the sample data in your browser.')) return; try { localStorage.removeItem(KEY); } catch (e) {} state = fresh(); save(state); location.hash = '#/owner'; route(); });

  (function () { var hint = document.getElementById('demo-hint'); try { if (localStorage.getItem('rm-demo-hint')) return; } catch (e) {} hint.hidden = false; hint.innerHTML = '<span>' + svg('sparkle') + ' Try it: open a tenant, record a payment, then check <b>Reminders</b> &amp; the <b>Tenant view</b>.</span><button type="button">×</button>'; hint.querySelector('button').addEventListener('click', function () { hint.hidden = true; try { localStorage.setItem('rm-demo-hint', '1'); } catch (e) {} }); setTimeout(function () { hint.hidden = true; }, 13000); })();

  route();
})();
