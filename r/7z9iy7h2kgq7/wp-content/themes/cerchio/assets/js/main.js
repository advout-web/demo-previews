/* 薪窯ピッツェリア チェルキオ（架空のお店の見本）— 動きは控えめ：窯の口のローディング／円がゆっくり回る／フェード（GSAP なし・reduced-motion と画面の外では止める） */
(function () {
	'use strict';
	var doc = document, html = doc.documentElement, body = doc.body;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var shot = html.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);
	if (shot) html.classList.add('is-shot');
	var pad = function (n) { return (n < 10 ? '0' : '') + n; };
	var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
	var toMin = function (t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); };
	var wn = ['日', '月', '火', '水', '木', '金', '土'];
	var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

	// 確かめ用：?cerchio=YYYY-MM-DD（または YYYY-MM-DDTHH:MM）で「いま」をその日時にする（本日の営業の札と、いまの受け取りの札だけ。注文には使わない）
	var today0 = new Date();
	var qm = /[?&]cerchio=(\d{4})-(\d{2})-(\d{2})(?:T(\d{2})(?::|%3A)(\d{2}))?/i.exec(location.search);
	if (qm) today0 = new Date(+qm[1], +qm[2] - 1, +qm[3], qm[4] ? +qm[4] : 12, qm[5] ? +qm[5] : 0, 0);

	doc.querySelectorAll('.reveal-stagger').forEach(function (list) {
		Array.prototype.forEach.call(list.children, function (el, i) { el.style.setProperty('--i', i); });
	});
	doc.querySelectorAll('.fv__line').forEach(function (el, i) { el.style.setProperty('--i', i); });

	if (shot || reduce) body.classList.add('is-ready');
	else requestAnimationFrame(function () { setTimeout(function () { body.classList.add('is-ready'); }, 60); });

	// スクロールで出す（1回だけ）
	var targets = doc.querySelectorAll('.reveal, .reveal-stagger');
	var show = function (el) { el.classList.add('is-in'); };
	if (shot || reduce || !('IntersectionObserver' in window)) {
		targets.forEach(show);
	} else {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
		targets.forEach(function (el) { io.observe(el); });
	}

	// FV の円：画面の外・タブが裏のときは回すのを止める
	var fv = doc.querySelector('.fv');
	if (fv) {
		var fvIn = true;
		var setPause = function () { fv.classList.toggle('is-paused', !fvIn || doc.hidden); };
		if ('IntersectionObserver' in window) {
			new IntersectionObserver(function (es) { fvIn = es[0].isIntersecting; setPause(); }, { threshold: 0 }).observe(fv);
		}
		doc.addEventListener('visibilitychange', setPause);
	}

	// ヘッダー：少し下がったら影。スマホの下の固定ボタン（注文の欄が見えているときは隠す）
	var header = doc.getElementById('site-header');
	var sticky = doc.getElementById('sticky');
	var entry = doc.getElementById('entry');
	function onScroll() {
		var y = window.scrollY;
		if (header) header.classList.toggle('is-scrolled', y > 20);
		if (sticky) {
			var atEntry = entry ? entry.getBoundingClientRect().top < window.innerHeight * 0.6 && entry.getBoundingClientRect().bottom > 0 : false;
			sticky.classList.toggle('is-show', shot || (y > 240 && !atEntry));
		}
	}
	window.addEventListener('scroll', onScroll, { passive: true });
	onScroll();

	// スマホのメニュー
	var btn = doc.querySelector('.menu-btn'), drawer = doc.getElementById('drawer');
	if (btn && drawer) {
		var setOpen = function (open) {
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
			btn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
			drawer.classList.toggle('is-open', open);
			drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
			body.classList.toggle('is-drawer-open', open);
		};
		btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
		drawer.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
		doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
	}

	var parse = function (el, name, def) { try { return JSON.parse(el.getAttribute(name) || ''); } catch (e) { return def; } };

	// 本日の営業の札：ランチとディナーごとに「これから・営業中・終わりました・お休み」を出し、次はいつかを1行で
	var today = doc.getElementById('today');
	if (today) {
		var ranges = parse(today, 'data-ranges', []), closed = parse(today, 'data-closed', []);
		var now = today0;
		var dayRanges = function (d) { return closed.indexOf(ymd(d)) !== -1 ? [] : (ranges[d.getDay()] || []); };
		var trim0 = function (t) { return String(t).replace(/^0/, ''); };
		if (ranges.length === 7) {
			var cur = now.getHours() * 60 + now.getMinutes();
			var todays = dayRanges(now);
			today.querySelectorAll('.today__row').forEach(function (li) {
				var label = li.getAttribute('data-label'), r = null;
				todays.forEach(function (x) { if (x.label === label) r = x; });
				var st = li.querySelector('.today__state'), state = 'off', text = 'お休み';
				if (r) {
					if (cur < toMin(r.from)) { state = 'soon'; text = 'これから'; }
					else if (cur < toMin(r.to)) { state = 'open'; text = '営業中'; }
					else { state = 'done'; text = '終わりました'; }
				}
				li.setAttribute('data-state', state);
				if (st) st.textContent = text;
			});
			var status = doc.getElementById('todayStatus'), msg = '';
			var openNow = null, later = null;
			todays.forEach(function (x) {
				if (cur >= toMin(x.from) && cur < toMin(x.to)) openNow = x;
				else if (cur < toMin(x.from) && !later) later = x;
			});
			var nextDay = function () {
				for (var i = 1; i < 15; i++) {
					var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
					var rs = dayRanges(d);
					if (!rs.length) continue;
					return (i === 1 ? 'あす' : (d.getMonth() + 1) + '/' + d.getDate() + '（' + wn[d.getDay()] + '）') + ' ' + trim0(rs[0].from) + '〜';
				}
				return '';
			};
			if (openNow) msg = 'いま営業中・' + trim0(openNow.to) + 'まで';
			else if (later) msg = '次は 本日 ' + trim0(later.from) + '〜';
			else if (todays.length) msg = '本日の営業は終わりました・次は ' + nextDay();
			else msg = '本日はお休みです・次は ' + nextDay();
			today.classList.toggle('is-open', !!openNow);
			if (status && msg) status.textContent = msg;
		}
	}

	// いまの持ち帰りの受け取り：いまの時刻と当日の締め切りから、いちばん早い受け取りの時間（見本の表示）
	doc.querySelectorAll('.pickup-now').forEach(function (pn) {
		var meals = parse(pn, 'data-meals', []), rg = parse(pn, 'data-ranges', []), cl = parse(pn, 'data-closed', []);
		var lead = +pn.getAttribute('data-lead') || 0;
		if (rg.length !== 7 || !meals.length) return;
		var now = today0, cur = now.getHours() * 60 + now.getMinutes();
		var put = function (k, v) { var el = pn.querySelector('[data-pn="' + k + '"]'); if (el) el.textContent = v; };
		for (var i = 0; i < 15; i++) {
			var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
			if (cl.indexOf(ymd(d)) !== -1 || !(rg[d.getDay()] || []).length) continue;
			var hit = '';
			meals.forEach(function (m) { (m.times || []).forEach(function (t) { if (!hit && (i > 0 || toMin(t) >= cur + lead)) hit = t; }); });
			if (!hit) continue;
			var p = hit.split(':');
			put('day', i === 0 ? '本日' : (i === 1 ? 'あす' : (d.getMonth() + 1) + '/' + d.getDate() + '（' + wn[d.getDay()] + '）'));
			put('time', (+p[0]) + ':' + p[1]);
			pn.classList.toggle('is-later', i > 0);
			return;
		}
	});

	// ピッツァの図（PHP の crc_pie_svg() と同じ描き方。入力された文字は入れない）
	var spots = function (fold) {
		var o = '';
		for (var i = 0; i < 14; i++) {
			var a = (i * 360 / 14 + 7) * Math.PI / 180;
			if (fold && Math.sin(a) > -0.05) continue;
			o += '<circle cx="' + (120 + Math.cos(a) * 100).toFixed(1) + '" cy="' + ((fold ? 150 : 120) + Math.sin(a) * 100).toFixed(1) + '" r="' + (3 + (i % 3)) + '" fill="#6B4A33" opacity=".7"/>';
		}
		return o;
	};
	var mark = function (m, x, y, r) {
		var t = 'transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + Math.round(r) + ')"';
		switch (m) {
			case 'mozzarella': return '<circle ' + t + ' r="11" fill="#FFF8EC"/>';
			case 'basil': return '<path ' + t + ' d="M-8 0Q0-7 8 0Q0 7-8 0z" fill="#5E7A2C"/>';
			case 'garlic': return '<ellipse ' + t + ' rx="5" ry="3" fill="#F5EBD3" stroke="#D8C49A" stroke-width="1"/>';
			case 'oregano': return '<g ' + t + ' fill="#6E7B33"><circle cx="-4" cy="2" r="1.6"/><circle cx="3" cy="-3" r="1.6"/><circle cx="4" cy="4" r="1.3"/></g>';
			case 'cheese': return '<path ' + t + ' d="M-10-2Q-6-10 2-8Q11-6 9 2Q6 10-3 8Q-11 6-10-2z" fill="#F2D98A"/>';
			case 'blue': return '<g ' + t + ' fill="#7F8E99"><circle cx="-2" cy="0" r="2.5"/><circle cx="4" cy="3" r="1.8"/></g>';
			case 'salami': return '<g ' + t + '><circle r="10" fill="#9E3B28"/><circle cx="-3" cy="-2" r="1.6" fill="#E9B7A0"/><circle cx="3" cy="3" r="1.4" fill="#E9B7A0"/></g>';
			case 'chili': return '<path ' + t + ' d="M-7 3Q0-5 8-2" fill="none" stroke="#B3261E" stroke-width="3" stroke-linecap="round"/>';
			case 'mushroom': return '<g ' + t + ' fill="#A9845F"><path d="M-7 0a7 6 0 0 1 14 0z"/><rect x="-2" y="0" width="4" height="6" rx="1.5"/></g>';
			case 'sausage': return '<rect ' + t + ' x="-5" y="-4" width="10" height="8" rx="3" fill="#7E5235"/>';
			case 'parsley': return '<g ' + t + ' fill="#5E7A2C"><circle cx="-2" cy="-1" r="1.8"/><circle cx="2" cy="2" r="1.5"/></g>';
		}
		return '';
	};
	var top = function (p) {
		var o = '<circle cx="120" cy="120" r="88" fill="' + (p.sauce === 'bianca' ? '#F4E7CF' : '#C8432B') + '"/>';
		(p.marks || []).forEach(function (m, k) {
			var rot = k * 17, i, a;
			for (i = 0; i < 8; i++) { a = (i * 45 + rot) * Math.PI / 180; o += mark(m, 120 + Math.cos(a) * 58, 120 + Math.sin(a) * 58, i * 45 + rot); }
			for (i = 0; i < 3; i++) { a = (i * 120 + rot + 30) * Math.PI / 180; o += mark(m, 120 + Math.cos(a) * 26, 120 + Math.sin(a) * 26, i * 120 + rot); }
		});
		return o;
	};
	var uid = 0;
	var pieSVG = function (a, b, label) {
		var id = 'cp' + (++uid);
		var aria = label ? ' role="img" aria-label="' + esc(label) + '"' : ' aria-hidden="true"';
		if (a.sauce === 'fold') return '<svg class="crc-pie" viewBox="0 0 240 240"' + aria + '><path d="M20 150a100 100 0 0 1 200 0z" fill="#E2B877"/><path d="M34 150a86 86 0 0 1 172 0z" fill="#EDC98C"/>' + spots(true) + '<path d="M20 150h200" stroke="#B88A4E" stroke-width="3"/></svg>';
		var o = '<svg class="crc-pie" viewBox="0 0 240 240"' + aria + '><defs><clipPath id="' + id + 'l"><rect x="0" y="0" width="120" height="240"/></clipPath><clipPath id="' + id + 'r"><rect x="120" y="0" width="120" height="240"/></clipPath></defs><circle cx="120" cy="120" r="108" fill="#E2B877"/>' + spots(false);
		if (b) o += '<g clip-path="url(#' + id + 'l)">' + top(a) + '</g><g clip-path="url(#' + id + 'r)">' + top(b) + '</g><path d="M120 22v196" stroke="#24211F" stroke-width="2" stroke-dasharray="4 5" opacity=".55"/>';
		else o += top(a);
		return o + '</svg>';
	};

	// 持ち帰りの注文（ReserveKit。見本ではブラウザの中だけに保存）
	// 流れ：受け取りの日と時間 → ピッツァと枚数（半分ずつも） → お名前と連絡先 → 確認
	var rbox = doc.getElementById('reserve-kit');
	if (rbox && window.ReserveKit && window.CRC_RESERVE) {
		var R = window.CRC_RESERVE;
		var yen = function (n) { return String(R.yen || '{n}円').replace('{n}', Number(n || 0).toLocaleString('ja-JP')); };
		var items = R.items || [];
		var cap = Number(R.pies) || 6;
		var orderMax = Math.min(Number(R.max) || cap, cap);
		var meals = R.meals || [];
		var byId = function (id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i]; return null; };
		var halfable = items.filter(function (x) { return x.half && x.band; });
		var cart = []; // { a: id, b: id か '', n: 枚数 }
		var hb = { a: '', b: '' };
		var w = null;

		var pickB = function (a, cur) {
			var ia = byId(a); if (!ia) return '';
			var same = halfable.filter(function (x) { return x.band === ia.band && x.id !== a; });
			if (cur && same.some(function (x) { return x.id === cur; })) return cur;
			return same.length ? same[0].id : '';
		};
		var resetHb = function () { hb.a = halfable.length ? halfable[0].id : ''; hb.b = pickB(hb.a, ''); };
		resetHb();
		var count = function () { return cart.reduce(function (s, l) { return s + l.n; }, 0); };
		var linePrice = function (l) { var a = byId(l.a), b = l.b ? byId(l.b) : null; return Math.max(a ? a.price : 0, b ? b.price : 0); };
		var lineName = function (l) { var a = byId(l.a), b = l.b ? byId(l.b) : null; return b ? '半分ずつ（' + (a ? a.name : '') + '｜' + b.name + '）' : (a ? a.name : ''); };
		var orderText = function () { return cart.map(function (l) { return lineName(l) + ' × ' + l.n + '枚'; }).join('\n'); };
		var total = function () { return cart.reduce(function (s, l) { return s + linePrice(l) * l.n; }, 0); };
		var fromMin = function (m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
		var mealOf = function (hm) { for (var i = 0; i < meals.length; i++) if (meals[i].times.indexOf(hm) !== -1) return meals[i]; return null; };

		// 15分の枠ごとに使った枚数（1回のご注文は1つの枠だけを使う）
		var usedMap = function (self) {
			var m = {};
			(self.state.bookings || []).forEach(function (bk) {
				var st = String(bk.start || '');
				if (st.length < 16) return;
				var k = st.slice(0, 10) + 'T' + st.slice(11, 16);
				m[k] = (m[k] || 0) + (Number(bk.count) || 1);
			});
			return m;
		};
		// その受け取りの時間に、いくつまで選べるか
		var maxFor = function (list, i) {
			var x = list[i]; if (!x) return 0;
			return Math.max(0, Math.min(orderMax, x.remaining));
		};
		var allowed = function () {
			if (!w || !w.state.slot) return orderMax;
			var list = w.slotsFor(w.state.slot.slice(0, 10));
			for (var i = 0; i < list.length; i++) if (list[i].start === w.state.slot) return list[i].max;
			return 0;
		};

		window.crcOrderEstimate = function () {
			if (!cart.length) return null;
			return {
				lines: cart.map(function (l) { return { label: lineName(l) + ' × ' + l.n + '枚', amount: linePrice(l) * l.n }; }),
				total: total(),
				note: '箱代は価格に含みます。お支払いは、受け取りのときに店頭で。'
			};
		};

		var policy = (R.rules || []).join('\n');
		var cfg = {
			template: 'restaurant',
			title: '持ち帰りの注文',
			subtitle: '受け取りの日と時間、ピッツァと枚数、お名前と連絡先の順に進みます。',
			services: [],
			steps: ['datetime', 'pizza', 'form', 'confirm'],
			stepLabels: { datetime: '受け取りの日と時間', pizza: 'ピッツァと枚数', form: 'お名前と連絡先' },
			texts: {
				steps: { datetime: '受け取りの日と時間', pizza: 'ピッツァと枚数', form: 'お名前と連絡先', confirm: '確認' },
				dateLabel: '受け取り',
				remaining: '残り{n}枚',
				noSlots: 'この日は、受け取りの時間を選べません。ほかの日をお選びください。',
				submit: 'この内容で注文する'
			},
			calendarStyle: 'week',
			autoAdvance: false,
			pricing: { show: true, unit: 'perItem', taxLabel: '税込', currency: 'JPY' },
			business: { name: R.name, hours: R.hours, closedDates: R.closed || [], slotInterval: 15, defaultDuration: 15, capacity: cap, capacityScope: 'global', leadTimeMinutes: R.sameDay || 0, maxDaysAhead: R.days || 7 },
			showRemaining: true,
			showMarks: true,
			fields: [
				{ name: 'pizza', step: 'pizza', label: 'ピッツァ', type: 'hidden' },
				{ name: 'name', label: 'お名前', type: 'text', required: true, half: true, placeholder: '山田 花子', autocomplete: 'name' },
				{ name: 'kana', label: 'ふりがな', type: 'text', required: true, half: true, placeholder: 'やまだ はなこ' },
				{ name: 'tel', label: '電話番号', type: 'tel', required: true, half: true, placeholder: '00-0000-0000', autocomplete: 'tel' },
				{ name: 'email', label: 'メールアドレス', type: 'email', required: true, half: true, placeholder: 'example@example.com', autocomplete: 'email' },
				{ name: 'nigate', label: '苦手なもの（任意）', type: 'textarea', rows: 2, placeholder: '例：唐辛子が苦手です' },
				{ name: 'allergy', label: 'アレルギー（任意）', type: 'textarea', rows: 2, placeholder: '例：乳のアレルギーがあります', help: R.allergy || '' },
				{ name: 'note', label: 'ひとこと（任意）', type: 'textarea', rows: 3, placeholder: '受け取りが少し遅れそう、など' }
			],
			estimate: { fn: 'crcOrderEstimate', title: 'ご注文の金額（見本）', totalLabel: '合計', taxLabel: '税込' },
			policy: { text: policy, requireAgree: true, label: '注文の決まりを確認しました', privacyUrl: R.privacy, privacyLabel: 'プライバシーポリシー' },
			theme: { primary: '#E8642A', onPrimary: '#24211F', accent: '#24211F', background: '#FBEFE8', surface: '#F5E3D8', text: '#24211F', muted: '#5A5450', border: '#CDB3A5', radius: 18, font: '"M PLUS 2", "Hiragino Sans", sans-serif', fontUrl: '', headingFont: '"RocknRoll One", "Hiragino Sans", sans-serif', headingFontUrl: '', maxWidth: 860, shadow: false },
			done: { title: '注文を受け付けました（見本）', message: 'これは見本のため、注文は送信されず、お使いのブラウザの中だけに保存されています。実際のお店で使うときは、注文の一覧と自動返信メールに対応した仕組みにつなげます（別に設定が要ります）。', showCalendarLinks: false },
			demoNotice: false,
			launcher: { show: false },
			backend: { type: 'local', storeKey: 'cerchio-order' },
			// 送る内容：枚数と、窯を使う枠（受け取りの15分の枠）
			onSubmit: function (p) {
				var n = count();
				p.count = n; p.quantity = n; p.quantityLabel = 'ピッツァ'; p.quantityUnit = '枚';
				if (p.start) {
					var t = toMin(p.start.slice(11, 16)), d = p.start.slice(0, 10);
					p.occupyStart = d + 'T' + fromMin(t);
					p.occupyEnd = d + 'T' + fromMin(t + 15);
				}
				p.total = total();
				return p;
			}
		};
		w = window.ReserveKit.mount(rbox, cfg);
		if (w) {
			var S = w.state;
			w.money = yen;
			var origSlotsFor = w.slotsFor;
			w.slotsFor = function (date) {
				var list = origSlotsFor.call(this, date) || [];
				var used = usedMap(this), n = Math.max(1, count());
				list.forEach(function (x) { x.remaining = cap - (used[x.start] || 0); x.capacity = cap; });
				list.forEach(function (x, i) { x.max = maxFor(list, i); x.available = x.max >= n; });
				return list;
			};
			// 時間の欄：ランチとディナーに分けて、15分ごとのボタン。残りは「見本の表示」
			w.rSlots = function () {
				var s = this.state;
				if (!s.date) return '<p class="rk-hint">受け取りの日をお選びください。</p>';
				var list = this.slotsFor(s.date);
				var head = '<p class="rk-slots-head">' + esc(this.dateText(s.date)) + '</p>';
				if (!list.some(function (x) { return x.available; })) return head + '<p class="rk-hint">' + esc(this.t.noSlots) + '</p>';
				var h = head, n = count();
				meals.forEach(function (m) {
					var ls = list.filter(function (x) { return m.times.indexOf(x.time) !== -1; });
					if (!ls.length) return;
					h += '<p class="crc-meal">' + esc(m.name + ' の受け取り') + '</p><div class="rk-slots" data-style="chips">';
					ls.forEach(function (x) {
						var rem = Math.max(0, x.remaining);
						var sub = '残り' + rem + '枚';
						h += '<button type="button" class="rk-slot" part="slot" data-act="slot" data-v="' + esc(x.start) + '" aria-pressed="' + (s.slot === x.start) + '"' + (x.available ? '' : ' disabled') + ' aria-label="' + esc(x.time + ' ' + sub + (x.available ? '' : '・選べません')) + '">' + esc(x.time) + '<small>' + esc(sub) + '</small></button>';
					});
					h += '</div>';
				});
				h += '<p class="rk-note crc-note">残り◯枚は見本の表示です。窯で一度に焼ける枚数から、15分の枠ごとにピッツァ' + cap + '枚までです。' + cap + '枚をこえるご注文は、受け取りの枠とその前の枠の2つで焼くため、2つの枠が空いている時間だけ選べます。' + (n ? 'いまのご注文（' + n + '枚）が入る時間だけ選べます。' : '') + '</p>';
				return h;
			};
			var rowsItems = function () {
				var al = allowed(), n = count();
				var h = '<ul class="crc-items">';
				items.forEach(function (it) {
					var l = null; cart.forEach(function (x) { if (x.a === it.id && !x.b) l = x; });
					var q = l ? l.n : 0;
					h += '<li class="crc-item"><span class="crc-item__pie">' + pieSVG(it, null, '') + '</span><span class="crc-item__body"><b>' + esc(it.name) + '</b><small>' + esc(it.label + (it.half ? '・' + it.band : '・半分ずつにはできません')) + '</small></span>'
						+ '<span class="crc-step"><button type="button" data-crc="dec" data-v="' + esc(it.id) + '" aria-label="' + esc(it.name + 'を1枚へらす') + '"' + (q ? '' : ' disabled') + '>−</button><output aria-live="polite">' + q + '<small>枚</small></output><button type="button" data-crc="inc" data-v="' + esc(it.id) + '" aria-label="' + esc(it.name + 'を1枚ふやす') + '"' + (n < al ? '' : ' disabled') + '>＋</button></span></li>';
				});
				return h + '</ul>';
			};
			var rHalf = function () {
				if (!halfable.length) return '';
				var al = allowed(), n = count();
				var a = byId(hb.a), b = hb.b ? byId(hb.b) : null;
				var optsA = halfable.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === hb.a ? ' selected' : '') + '>' + esc(x.name + '（' + x.band + '）') + '</option>'; }).join('');
				var optsB = halfable.filter(function (x) { return a && x.band === a.band && x.id !== a.id; }).map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === hb.b ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('');
				var price = a ? Math.max(a.price, b ? b.price : 0) : 0;
				return '<div class="crc-half"><p class="crc-half__title">半分ずつにする</p><p class="crc-half__help">' + esc(R.half || '') + '</p>'
					+ '<div class="crc-half__grid"><div class="crc-half__pv">' + (a && b ? pieSVG(a, b, '左が' + a.name + '、右が' + b.name + 'の半分ずつの図') : (a ? pieSVG(a, null, a.name + 'の図') : '')) + '<p class="crc-half__lr"><span>左：' + esc(a ? a.name : '') + '</span><span>右：' + esc(b ? b.name : '―') + '</span></p></div>'
					+ '<div class="crc-half__form"><label class="crc-lbl" for="crc-ha">左半分</label><select id="crc-ha" class="rk-input" data-crc-sel="a">' + optsA + '</select>'
					+ '<label class="crc-lbl" for="crc-hb">右半分（同じ値段の帯）</label><select id="crc-hb" class="rk-input" data-crc-sel="b"' + (optsB ? '' : ' disabled') + '>' + (optsB || '<option value="">同じ帯のほかの品がありません</option>') + '</select>'
					+ '<p class="crc-half__price">' + (b ? esc('半分ずつ1枚 ' + yen(price) + '（高いほうの価格・税込）') : '') + '</p>'
					+ '<button type="button" class="crc-add" data-crc="hadd"' + (b && n < al ? '' : ' disabled') + '>この半分ずつを1枚くわえる</button></div></div></div>';
			};
			var rCart = function () {
				var halves = [];
				cart.forEach(function (l, i) { if (l.b) halves.push([l, i]); });
				var h = '';
				if (halves.length) {
					var al = allowed(), n = count();
					h += '<ul class="crc-cart">';
					halves.forEach(function (p) {
						var l = p[0], i = p[1], a = byId(l.a), b = byId(l.b);
						h += '<li class="crc-item"><span class="crc-item__pie">' + pieSVG(a, b, '') + '</span><span class="crc-item__body"><b>' + esc(lineName(l)) + '</b><small>' + esc(yen(linePrice(l)) + '・1枚') + '</small></span>'
							+ '<span class="crc-step"><button type="button" data-crc="hdec" data-v="' + i + '" aria-label="この半分ずつを1枚へらす">−</button><output aria-live="polite">' + l.n + '<small>枚</small></output><button type="button" data-crc="hinc" data-v="' + i + '" aria-label="この半分ずつを1枚ふやす"' + (n < al ? '' : ' disabled') + '>＋</button></span></li>';
					});
					h += '</ul>';
				}
				return h;
			};
			var rInfo = function () {
				var n = count(), al = allowed(), s = w.state, msg;
				var when = s.slot ? w.dateText(s.slot.slice(0, 10)) + ' ' + s.slot.slice(11) + ' 受け取り' : '';
				if (n >= orderMax) msg = '1回のご注文は' + orderMax + '枚までです。' + (orderMax + 1) + '枚以上は、お電話でご相談ください。';
				else if (n >= al) msg = 'この受け取りの時間に選べるのは、残りの' + al + '枚までです。もっと多いときは、前の段で時間を替えてください。';
				else msg = 'あと' + (al - n) + '枚選べます（残りの枚数は見本の表示）。';
				return '<div class="crc-info"><p class="crc-info__when">' + esc(when) + '</p><p class="crc-info__count"><b>' + n + '</b>枚<small>／' + al + '枚まで</small></p><p class="crc-info__msg" aria-live="polite">' + esc(msg) + '</p></div>';
			};
			var origStep = w.rFieldStep;
			w.rFieldStep = function (st) {
				if (st !== 'pizza') return origStep.call(this, st);
				return '<div class="crc-order">' + rInfo() + rowsItems() + rHalf() + rCart() + '<p class="crc-small">' + esc(R.note || '') + '</p><p class="crc-small">持ち帰りでは、お酒はお売りしていません。</p></div>' + this.rEstimate();
			};
			var origDone = w.stepDone;
			w.stepDone = function (st) {
				if (st === 'pizza') { var n = count(); return n >= 1 && n <= allowed(); }
				return origDone.call(this, st);
			};
			var origNext = w.goNext;
			w.goNext = function () {
				if (this.step === 'pizza' && count() < 1) { this.state.flash = 'ピッツァを1枚以上お選びください。'; this.render(); return; }
				return origNext.call(this);
			};
			// 確認の欄：「12/30（水） 18:00 受け取り」と、ピッツァの明細（文字はエスケープして入れる）
			var origRows = w.summaryRows;
			w.summaryRows = function (p) {
				var rows = origRows.call(this, p), self = this;
				rows.forEach(function (r) { if (r[0] === self.t.dateLabel && self.state.slot) r[1] = esc(self.dateText(self.state.slot.slice(0, 10), true) + ' ' + self.state.slot.slice(11) + ' 受け取り'); });
				var at = rows.length && rows[0][0] === this.t.dateLabel ? 1 : 0;
				if (cart.length) rows.splice(at, 0, ['ピッツァ', cart.map(function (l) { return esc(lineName(l) + ' × ' + l.n + '枚'); }).join('<br>')]);
				rows.splice(at + 1, 0, ['お支払い', esc('受け取りのときに、店頭で')]);
				return rows;
			};
			w.total = function () { return total(); };
			w.hasPrice = function () { return total() > 0; };
			var origReset = w.reset;
			w.reset = function (silent) { cart = []; resetHb(); return origReset.call(this, silent); };
			var sync = function () { w.state.form.pizza = orderText(); };
			// ボタンを押したあとも、同じボタンに目印（フォーカス）をのこす
			var rerender = function (key) {
				sync();
				w.invalidate();
				w.render();
				var root = rbox.shadowRoot;
				if (root && key) { var el = root.querySelector(key); if (el && !el.disabled) el.focus(); }
			};
			if (rbox.shadowRoot) {
				rbox.shadowRoot.addEventListener('click', function (e) {
					var b = e.target.closest && e.target.closest('[data-crc]');
					if (!b || b.disabled) return;
					var act = b.getAttribute('data-crc'), v = b.getAttribute('data-v'), al = allowed(), n = count(), l, i;
					if (act === 'inc' || act === 'dec') {
						l = null; cart.forEach(function (x) { if (x.a === v && !x.b) l = x; });
						if (act === 'inc' && n < al) { if (l) l.n++; else cart.push({ a: v, b: '', n: 1 }); }
						if (act === 'dec' && l) { l.n--; if (!l.n) cart.splice(cart.indexOf(l), 1); }
					} else if (act === 'hinc' || act === 'hdec') {
						i = +v; l = cart[i];
						if (l && act === 'hinc' && n < al) l.n++;
						if (l && act === 'hdec') { l.n--; if (!l.n) cart.splice(i, 1); }
					} else if (act === 'hadd') {
						if (hb.a && hb.b && n < al) {
							l = null; cart.forEach(function (x) { if (x.a === hb.a && x.b === hb.b) l = x; });
							if (l) l.n++; else cart.push({ a: hb.a, b: hb.b, n: 1 });
						}
					}
					w.state.flash = '';
					rerender('[data-crc="' + act + '"]' + (v != null ? '[data-v="' + v + '"]' : ''));
				});
				rbox.shadowRoot.addEventListener('change', function (e) {
					var sel = e.target.closest && e.target.closest('[data-crc-sel]');
					if (!sel) return;
					if (sel.getAttribute('data-crc-sel') === 'a') { hb.a = sel.value; hb.b = pickB(hb.a, hb.b); }
					else hb.b = pickB(hb.a, sel.value);
					rerender('[data-crc-sel="' + sel.getAttribute('data-crc-sel') + '"]');
				});
				var fit = doc.createElement('style');
				fit.textContent = [
					'.rk-est h4,.rk-avatar,.rk-cand b{color:#24211F}.rk-day .rk-mark,.rk-wday .rk-mark,.rk-privacy a,.rk-pay a{color:#9A3D14}',
					'.rk-btn-primary{border:2px solid #24211F;border-radius:999px}.rk-slot{border-radius:999px}.rk-slot[aria-pressed="true"]{background:#24211F;color:#F5E3D8;border-color:#24211F}',
					'.rk-slot:not(:disabled):hover{color:#24211F;border-color:#24211F}.rk-est{border-color:#24211F}.rk-input:focus{border-color:#24211F}',
					'.crc-meal{margin:14px 0 6px;font-weight:700;font-size:.92em}.crc-note{margin-top:10px;font-size:.84em;color:#5A5450}',
					'.crc-info{display:grid;grid-template-columns:1fr auto;gap:2px 14px;align-items:center;background:#24211F;color:#F5E3D8;border-radius:22px;padding:12px 18px;margin:0 0 14px}',
					'.crc-info p{margin:0}.crc-info__when{font-weight:700}.crc-info__count{grid-row:span 2;text-align:right;font-size:.9em}.crc-info__count b{font-family:Fraunces,Georgia,serif;font-size:2em;line-height:1}.crc-info__count small{display:block}.crc-info__msg{font-size:.84em}',
					'.crc-items,.crc-cart{list-style:none;margin:0;padding:0;display:grid;gap:8px}.crc-cart{margin-top:12px}',
					'.crc-item{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:10px;align-items:center;background:#F5E3D8;border-radius:999px;padding:6px 10px 6px 6px}',
					'.crc-item__pie svg,.crc-half__pv svg{display:block;width:100%;height:auto}.crc-item__body{display:flex;flex-direction:column;line-height:1.4;min-width:0}.crc-item__body b{word-break:keep-all;overflow-wrap:anywhere}.crc-item__body small{color:#5A5450;font-size:.8em}',
					'.crc-step{display:flex;align-items:center;gap:6px}.crc-step button{width:40px;height:40px;border-radius:50%;border:2px solid #24211F;background:#FBEFE8;color:#24211F;font:inherit;font-size:1.1em;cursor:pointer}.crc-step button:disabled{opacity:.35;cursor:not-allowed}',
					'.crc-step output{min-width:2.6em;text-align:center;font-family:Fraunces,Georgia,serif;font-weight:700;font-size:1.15em}.crc-step output small{font-family:"M PLUS 2",sans-serif;font-size:.7em}',
					'.crc-half{margin-top:16px;border:2px solid #24211F;border-radius:26px;padding:14px 16px}.crc-half__title{margin:0 0 4px;font-family:"RocknRoll One",sans-serif}.crc-half__help{margin:0 0 10px;font-size:.84em;color:#5A5450}',
					'.crc-half__grid{display:grid;grid-template-columns:160px minmax(0,1fr);gap:16px;align-items:center}.crc-half__lr{display:flex;justify-content:space-between;gap:6px;font-size:.78em;margin:4px 0 0}',
					'.crc-lbl{display:block;font-weight:700;font-size:.86em;margin:6px 0 4px}.crc-half select{width:100%}.crc-half__price{min-height:1.4em;margin:8px 0;font-size:.88em}',
					'.crc-add{font:inherit;font-weight:700;min-height:44px;padding:8px 18px;border-radius:999px;border:2px solid #24211F;background:#24211F;color:#F5E3D8;cursor:pointer}.crc-add:disabled{opacity:.4;cursor:not-allowed}',
					'.crc-small{font-size:.82em;color:#5A5450;margin:10px 0 0}',
					'@media (max-width:520px){.crc-half__grid{grid-template-columns:minmax(0,1fr)}.crc-half__pv{max-width:180px;margin:0 auto}.crc-item{grid-template-columns:44px minmax(0,1fr);border-radius:24px}.crc-step{grid-column:1/-1;justify-content:flex-end}}',
					'@media (max-width:420px){.rk{padding:12px}.rk-cal{padding:6px}.rk-grid{gap:2px}.rk-day{min-height:36px}.rk-card{padding:12px}.rk-choice{white-space:normal}.rk-slots{grid-template-columns:repeat(3,1fr)}.rk-week{gap:4px}.rk-week-days{gap:2px}.crc-info{grid-template-columns:minmax(0,1fr)}.crc-info__count{grid-row:auto;text-align:left}}'
				].join('');
				rbox.shadowRoot.appendChild(fit);
			}
			sync();
			w.render();
		}
	}
})();
