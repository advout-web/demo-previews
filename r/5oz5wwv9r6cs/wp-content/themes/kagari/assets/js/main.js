/* 炭火と和酒 かがり（見本）— 動きは控えめ：少ない火の粉がゆっくり上がる／フェード／見出しに灯りがともる（点滅なし・GSAP なし） */
(function () {
	'use strict';
	var doc = document, html = doc.documentElement, body = doc.body;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var shot = html.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);
	if (shot) html.classList.add('is-shot');

	// 行ごとに順番を振る（リストの行・FV の見出し）
	doc.querySelectorAll('.reveal-stagger').forEach(function (list) {
		Array.prototype.forEach.call(list.children, function (el, i) { el.style.setProperty('--i', i); });
	});
	doc.querySelectorAll('.fv__line').forEach(function (el, i) { el.style.setProperty('--i', i); });

	// ローディングの演出：暗い幕が上がり、FV の見出しに灯りがともる（CSS の transition）
	if (shot || reduce) body.classList.add('is-ready');
	else requestAnimationFrame(function () { setTimeout(function () { body.classList.add('is-ready'); }, 80); });

	// スクロールで出す・見出しに灯りがともる（1回だけ）
	var targets = doc.querySelectorAll('.reveal, .reveal-stagger, .js-light');
	var show = function (el) { el.classList.add(el.classList.contains('js-light') ? 'is-lit' : 'is-in'); };
	if (shot || reduce || !('IntersectionObserver' in window)) {
		targets.forEach(show);
	} else {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
		targets.forEach(function (el) { io.observe(el); });
	}

	// 火の粉：数は少なく、ゆっくり上がって消える。画面の外・タブが隠れているときは止める。動きを減らす設定・撮影では出さない
	if (!reduce && !shot) {
		doc.querySelectorAll('canvas.sparks').forEach(function (cv) {
			var ctx = cv.getContext('2d');
			if (!ctx) return;
			var n = parseInt(cv.getAttribute('data-sparks'), 10) || 16;
			if (window.innerWidth < 680) n = Math.round(n * 0.6);
			var dpr = Math.min(window.devicePixelRatio || 1, 2);
			var W = 0, H = 0, ps = [], visible = false, raf = 0, last = 0;
			var size = function () {
				var r = cv.getBoundingClientRect();
				W = r.width; H = r.height;
				cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
				ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			};
			var make = function (init) {
				return {
					x: W * (0.35 + Math.random() * 0.6),
					y: init ? H * Math.random() : H + Math.random() * 40,
					r: 0.7 + Math.random() * 1.5,
					vy: 12 + Math.random() * 22,
					sway: 8 + Math.random() * 18,
					ph: Math.random() * Math.PI * 2,
					life: 0,
					max: 5 + Math.random() * 6
				};
			};
			size();
			for (var i = 0; i < n; i++) ps.push(make(true));
			var draw = function (t) {
				raf = 0;
				if (!visible || doc.hidden) return;
				var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
				last = t;
				ctx.clearRect(0, 0, W, H);
				for (var k = 0; k < ps.length; k++) {
					var p = ps[k];
					p.life += dt;
					p.y -= p.vy * dt;
					var x = p.x + Math.sin(p.ph + p.life * 0.9) * p.sway;
					var a = Math.min(1, p.life / 1.2) * Math.max(0, 1 - p.life / p.max);
					if (a <= 0 && p.life > 1 || p.y < -10) { ps[k] = make(false); continue; }
					ctx.beginPath();
					ctx.fillStyle = 'rgba(255,' + (150 + Math.round(60 * (1 - p.life / p.max))) + ',70,' + (a * 0.85).toFixed(3) + ')';
					ctx.shadowColor = 'rgba(255,140,50,.8)';
					ctx.shadowBlur = 6;
					ctx.arc(x, p.y, p.r, 0, Math.PI * 2);
					ctx.fill();
				}
				raf = requestAnimationFrame(draw);
			};
			var start = function () { if (!raf && visible && !doc.hidden) { last = 0; raf = requestAnimationFrame(draw); } };
			if ('IntersectionObserver' in window) {
				new IntersectionObserver(function (es) { visible = es[0].isIntersecting; start(); }).observe(cv);
			} else { visible = true; start(); }
			doc.addEventListener('visibilitychange', start);
			window.addEventListener('resize', function () { size(); });
		});
	}

	// ヘッダー：少し下がったら面を敷く。スマホの下の固定ボタン（予約の欄が見えているときは隠す）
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

	// FV の札「本日の営業」：営業時間の表とお休みの日から、いま開いているか・次はいつかを出す
	var today = doc.getElementById('today');
	if (today) {
		var hours = [], closed = [];
		try { hours = JSON.parse(today.getAttribute('data-hours') || '[]'); closed = JSON.parse(today.getAttribute('data-closed') || '[]'); } catch (e) {}
		var now = new Date();
		var pad = function (n) { return (n < 10 ? '0' : '') + n; };
		var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
		var isOff = function (d) { return !hours[d.getDay()] || closed.indexOf(ymd(d)) !== -1; };
		var names = ['日', '月', '火', '水', '木', '金', '土'];
		var toMin = function (t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); };
		var trim0 = function (t) { return String(t).replace(/^0/, ''); };
		var st = doc.getElementById('todayStatus');
		if (st && hours.length === 7) {
			var cur = now.getHours() * 60 + now.getMinutes();
			var h = hours[now.getDay()], text = '', open = false;
			var offToday = isOff(now) || !h;
			var nextOpen = function () {
				for (var i = 1; i < 15; i++) {
					var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
					if (isOff(d)) continue;
					return (i === 1 ? 'あす ' : (d.getMonth() + 1) + '/' + d.getDate() + '（' + names[d.getDay()] + '） ') + trim0(hours[d.getDay()][0]) + '〜';
				}
				return '';
			};
			if (!offToday && cur >= toMin(h[0]) && cur < toMin(h[1])) {
				open = true; text = 'いま開いています　' + trim0(h[1]) + 'まで';
			} else if (!offToday && cur < toMin(h[0])) {
				text = '本日 ' + trim0(h[0]) + '〜' + trim0(h[1]);
			} else if (!offToday) {
				text = '本日の営業は終わりました・' + nextOpen();
			} else {
				text = '本日はお休み・' + nextOpen();
			}
			// 「今夜の空き」の札：お休みの日は席の行を隠して「本日はお休みです」
			if (offToday) {
				var seat = today.querySelector('.fv-tag--seat');
				if (seat) {
					var rows = seat.querySelector('.fv-tag__rows'), off = seat.querySelector('.fv-tag__off');
					if (rows) rows.hidden = true;
					if (off) off.hidden = false;
				}
			}
			if (text) {
				st.classList.toggle('is-open', open);
				var s = st.querySelector('.fv-tag__status');
				if (s) s.textContent = text;
			}
		}
	}

	// 和酒の味の目安：点を押すと説明が替わる
	doc.querySelectorAll('[data-sakescale]').forEach(function (box) {
		var select = function (key) {
			box.querySelectorAll('.sakescale__dot').forEach(function (b) { var on = b.getAttribute('data-sake') === key; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
			box.querySelectorAll('.sakescale__panel').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== key; });
		};
		box.querySelectorAll('.sakescale__dot').forEach(function (el) {
			el.addEventListener('click', function () { select(el.getAttribute('data-sake')); });
		});
	});

	// 席とコースの予約（ReserveKit・見本ではブラウザの中だけに保存）
	var box = doc.getElementById('reserve-kit');
	if (box && window.ReserveKit && window.KGR_RESERVE) {
		var R = window.KGR_RESERVE;
		var kind = box.getAttribute('data-reserve') || 'page';
		var yen = function (n) { return String(R.yen || '{n}円').replace('{n}', Number(n || 0).toLocaleString('ja-JP')); };
		var courses = R.courses || [];
		var courseIds = courses.filter(function (c) { return c.type === 'course'; }).map(function (c) { return c.id; });
		var seats = R.seats || [];
		var drink = R.drink;
		// 飲み放題は「お付けする方の人数ぶん」（0〜ご来店の人数）。選んだ値（例：「3名」）から人数を読む
		var drinkOpts = function (q) { var o = ['付けない']; for (var i = 1; i <= q; i++) o.push(i + '名'); return o; };
		var drinkN = function (v, q) { var n = parseInt(String(v || ''), 10) || 0; return Math.max(0, Math.min(n, q)); };
		// 「今からその日の 0:00 まで」の分を受付の締め切りにする（席のみは前日まで、コースは 2 日前まで）
		var leadMin = function (days) {
			var t = new Date();
			var at = new Date(t.getFullYear(), t.getMonth(), t.getDate() + (days || 1), 0, 0, 0);
			return Math.ceil((at - t) / 60000);
		};
		var fields = [
			{ name: 'drink', step: 'drink', label: '飲み放題を付ける人数（' + (drink ? drink.duration + '・1名 ' + yen(drink.price) : '') + '）', type: 'select', required: true, placeholder: '選んでください', options: drinkOpts(R.max || 20), showFor: courseIds, help: '20歳未満の方とお車でお越しの方は、飲み放題の人数に含めないでください。ソフトドリンクはお店で別にご注文いただけます。' },
			{ name: 'name', label: 'お名前', type: 'text', required: true, half: true, placeholder: '山田 花子', autocomplete: 'name' },
			{ name: 'kana', label: 'ふりがな', type: 'text', required: true, half: true, placeholder: 'やまだ はなこ' },
			{ name: 'tel', label: '電話番号', type: 'tel', required: true, half: true, placeholder: '00-0000-0000', autocomplete: 'tel' },
			{ name: 'email', label: 'メールアドレス', type: 'email', required: true, half: true, placeholder: 'example@example.com', autocomplete: 'email' },
			{ name: 'purpose', label: 'ご利用の目的（任意）', type: 'select', options: ['', 'お食事', '宴会・歓送迎会', 'お祝い', '接待・会食', 'その他'] },
			{ name: 'allergy', label: 'アレルギー・苦手な食べもの（任意）', type: 'textarea', placeholder: '例：えびとかにが食べられません' },
			{ name: 'note', label: 'ひとこと（任意）', type: 'textarea', placeholder: '到着が遅れそう、小さなお子さま連れ、など' }
		];
		// 見積もりの明細（飲み放題の段に出す）：コース×人数・飲み放題×人数・お通し
		window.kgrReserveEstimate = function (st) {
			var sv = (st.services || [])[0];
			if (!sv || sv.type !== 'course') return null;
			var q = w ? w.state.qty : 2;
			var lines = [{ label: sv.name + '（' + q + '名）', amount: (Number(sv.price) || 0) * q }];
			var total = lines[0].amount;
			var dn = drink && st.form ? drinkN(st.form.drink, q) : 0;
			if (dn) {
				lines.push({ label: drink.name + '（' + dn + '名）', amount: drink.price * dn });
				total += drink.price * dn;
			}
			return { lines: lines, total: total, note: R.otoshi };
		};
		var policy = (R.rules || []).join('\n');
		var cfg = {
			template: 'restaurant',
			title: kind === 'enkai' ? '宴会・コースの予約' : '席とコースの予約',
			subtitle: 'コースと人数、席、日付と時間をお選びください',
			services: courses,
			serviceSelect: 'single',
			serviceStyle: 'list',
			staff: seats.map(function (p) { return { id: p.id, name: p.name, role: p.role, description: p.description }; }),
			allowAnyStaff: false,
			steps: ['service', 'quantity', 'staff', 'datetime', 'drink', 'form', 'confirm'],
			stepLabels: { service: 'コース', quantity: '人数', staff: '席', datetime: '日付と時間', drink: '飲み放題', form: 'お名前と連絡先' },
			texts: {
				steps: { service: 'コース', quantity: '人数', staff: '席', datetime: '日付と時間', drink: '飲み放題', form: 'お名前と連絡先', confirm: '確認' },
				staffLabel: '席',
				emptyStaff: '席の情報がまだありません。',
				selectFirst: '先にコースをお選びください',
				emptyServices: 'コースがまだありません。',
				perPerson: '／1名',
				noDetails: '席のみのご予約では、飲み放題は付けられません。このまま次へお進みください。'
			},
			quantity: { label: 'ご来店の人数', unit: '名', min: R.min || 2, max: R.max || 20, default: R.min || 2, consumesCapacity: true },
			pricing: { show: true, unit: 'perPerson', taxLabel: '税込', currency: 'JPY' },
			business: { name: R.name, hours: R.hours, closedDates: R.closed || [], slotInterval: R.interval || 30, defaultDuration: 120, capacity: 1, capacityScope: 'staff', leadTimeMinutes: leadMin(R.lead || 1), maxDaysAhead: R.days || 45 },
			fields: fields,
			estimate: { fn: 'kgrReserveEstimate', title: 'お見積り（見本）', totalLabel: '合計', taxLabel: '税込' },
			policy: { text: policy, requireAgree: true, label: 'ご予約の決まりを確認しました', privacyUrl: R.privacy, privacyLabel: 'プライバシーポリシー' },
			theme: { primary: '#D2462E', onPrimary: '#FFFFFF', accent: '#E3A44A', background: '#1E1B18', surface: '#2A2622', text: '#EDE4D3', muted: '#BDB2A0', border: '#4A4138', radius: 2, font: '"Noto Sans JP", "Hiragino Sans", sans-serif', fontUrl: '', headingFont: '"Yuji Syuku", serif', headingFontUrl: '', maxWidth: 860, shadow: false },
			done: { title: 'ご予約を受け付けました（見本）', message: 'これは見本のため、予約は送信されず、お使いのブラウザの中だけに保存されています。実際のお店で使うときは、予約の一覧と自動返信メールに対応した仕組みにつなげます（別に設定が要ります）。' },
			demoNotice: false,
			launcher: { show: false },
			backend: { type: 'local', storeKey: 'kagari-demo-' + kind }
		};
		var w = null;
		w = window.ReserveKit.mount(box, cfg);
		if (w) {
			var seatById = function (id) { for (var i = 0; i < seats.length; i++) if (seats[i].id === id) return seats[i]; return null; };
			var isCourse = function () { var sv = w.primaryService(); return !!(sv && sv.type === 'course'); };
			// 合計などの価格の形を、サイトのほかの所（kgr_format_price() の形：6,600円）にそろえる
			w.money = yen;
			// 席ごとの受付数：個室は部屋の数（1組で1部屋）、カウンターと座敷は席の数（人数ぶん）
			w.capacity = function () { var p = seatById(this.state.staffId); return p ? Number(p.capacity) || 1 : 1; };
			w.consumed = function () { var p = seatById(this.state.staffId); return p && p.room ? 1 : this.state.qty; };
			// 締め切り：コースは 2 日前まで、席のみは前日まで
			var origSlots = w.slotsFor;
			w.slotsFor = function (date) {
				var sv = this.primaryService();
				this.cfg.business.leadTimeMinutes = leadMin(sv && sv.lead ? sv.lead : (R.lead || 1));
				var out = origSlots.call(this, date);
				// コースのはじまりは、料理のラストオーダーに間に合う時間まで（サイト設定の「はじまりの時間（最後・コース）」）
				if (sv && sv.type === 'course' && R.courseLast) out = out.filter(function (x) { return x.time <= R.courseLast; });
				return out;
			};
			// 人数に合わない席（カウンターは4名まで・個室は6名まで）は選べないようにする
			var origStaff = w.rStaff;
			w.rStaff = function () {
				var all = this.cfg.staff, q = this.state.qty;
				this.cfg.staff = all.map(function (p) {
					var s = seatById(p.id);
					return s && q > s.max ? Object.assign({}, p, { services: ['__none__'], role: p.role + '（' + q + '名では選べません）' }) : p;
				});
				var out = origStaff.call(this);
				this.cfg.staff = all;
				return out;
			};
			var origInv = w.invalidate;
			w.invalidate = function () {
				var s = seatById(this.state.staffId);
				if (s && this.state.qty > s.max) this.state.staffId = null;
				if (!isCourse() && this.state.form) this.state.form.drink = '';
				// 人数に合わせて、飲み放題の人数の選択肢を 0〜人数 にする
				var q = this.state.qty;
				this.cfg.fields.forEach(function (f) { if (f.name === 'drink') f.options = drinkOpts(q); });
				if (this.state.form && drinkN(this.state.form.drink, 99) > q) this.state.form.drink = '';
				return origInv.call(this);
			};
			// 合計：コース×人数に、飲み放題×お付けする人数を足す
			var origTotal = w.total;
			w.total = function () {
				var t = origTotal.call(this);
				if (drink && isCourse() && this.state.form) t += drink.price * drinkN(this.state.form.drink, this.state.qty);
				return t;
			};
			w.cfg.fields.forEach(function (f) { if (f.name === 'drink') f.options = drinkOpts(w.state.qty); });
			if (typeof w.render === 'function') w.render();
		}
		// 幅の狭いスマホ（360px 前後）で日付の表がはみ出さないよう、部品の中の余白だけを詰める
		if (box.shadowRoot) {
			var fit = document.createElement('style');
			fit.textContent = '@media (max-width: 420px){.rk{padding:12px}.rk-cal{padding:6px}.rk-grid{gap:2px}.rk-day{min-height:36px}.rk-card{padding:12px}}';
			box.shadowRoot.appendChild(fit);
		}
	}
})();
