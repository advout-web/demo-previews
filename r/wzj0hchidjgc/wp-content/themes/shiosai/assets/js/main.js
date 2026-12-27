/* 魚と酒 しおさい（見本）— 動きは控えめ：青海波の帯がゆっくり横に流れる（CSS）／タイルが順に出る／フェード（GSAP なし） */
(function () {
	'use strict';
	var doc = document, html = doc.documentElement, body = doc.body;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var shot = html.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);
	if (shot) html.classList.add('is-shot');

	// 行ごとに順番を振る（リストの行）
	doc.querySelectorAll('.reveal-stagger').forEach(function (list) {
		Array.prototype.forEach.call(list.children, function (el, i) { el.style.setProperty('--i', i); });
	});
	doc.querySelectorAll('.fv__line').forEach(function (el, i) { el.style.setProperty('--i', i); });

	// ローディングの演出：藍の幕が下へ引いて、FV の見出しとタイルが順に出る（CSS の transition）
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

	// 青海波の帯：画面の外では流れを止める（CSS のアニメーションを止めるだけ）
	if (!reduce && !shot && 'IntersectionObserver' in window) {
		var wio = new IntersectionObserver(function (es) {
			es.forEach(function (e) { e.target.classList.toggle('is-paused', !e.isIntersecting); });
		});
		doc.querySelectorAll('.wave-band').forEach(function (el) { wio.observe(el); });
	}

	// ヘッダー：少し下がったら影。スマホの下の固定ボタン（予約の欄が見えているときは隠す）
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

	// 今日の魚のタイル：押すと食べ方の候補が出る（ほかのタイルは閉じる・Esc と外を押すと閉じる）
	doc.querySelectorAll('[data-fishtiles]').forEach(function (box) {
		var btns = box.querySelectorAll('.fish-tile__btn');
		var closeAll = function (except) {
			btns.forEach(function (b) {
				if (b === except) return;
				b.setAttribute('aria-expanded', 'false');
				var p = doc.getElementById(b.getAttribute('aria-controls'));
				if (p) p.hidden = true;
			});
		};
		btns.forEach(function (b) {
			b.addEventListener('click', function (e) {
				e.stopPropagation();
				var open = b.getAttribute('aria-expanded') !== 'true';
				closeAll(b);
				b.setAttribute('aria-expanded', open ? 'true' : 'false');
				var p = doc.getElementById(b.getAttribute('aria-controls'));
				if (p) p.hidden = !open;
			});
		});
		doc.addEventListener('click', function (e) { if (!box.contains(e.target)) closeAll(null); });
		doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(null); });
	});

	// 本日の営業の札：昼と夜の時間帯ごとに「これから・営業中・終わりました・お休み」を出し、いま開いているか・次はいつかを1行で
	var today = doc.getElementById('today');
	if (today) {
		var ranges = [], closed = [];
		try { ranges = JSON.parse(today.getAttribute('data-ranges') || '[]'); closed = JSON.parse(today.getAttribute('data-closed') || '[]'); } catch (e) {}
		var now = new Date();
		var pad = function (n) { return (n < 10 ? '0' : '') + n; };
		var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
		var dayRanges = function (d) { return closed.indexOf(ymd(d)) !== -1 ? [] : (ranges[d.getDay()] || []); };
		var names = ['日', '月', '火', '水', '木', '金', '土'];
		var toMin = function (t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); };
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
					return (i === 1 ? 'あす' : (d.getMonth() + 1) + '/' + d.getDate() + '（' + names[d.getDay()] + '）') + ' ' + rs[0].label + ' ' + trim0(rs[0].from) + '〜';
				}
				return '';
			};
			if (openNow) msg = 'いま' + openNow.label + 'の営業中・' + trim0(openNow.to) + 'まで';
			else if (later) msg = '次は 本日' + later.label + ' ' + trim0(later.from) + '〜';
			else if (todays.length) msg = '本日の営業は終わりました・次は ' + nextDay();
			else msg = '本日はお休みです・次は ' + nextDay();
			today.classList.toggle('is-open', !!openNow);
			if (status && msg) status.textContent = msg;
		}
	}

	// 夜の席の予約（ReserveKit・見本ではブラウザの中だけに保存）
	var box = doc.getElementById('reserve-kit');
	if (box && window.ReserveKit && window.SIO_RESERVE) {
		var R = window.SIO_RESERVE;
		var kind = box.getAttribute('data-reserve') || 'page';
		var yen = function (n) { return String(R.yen || '{n}円').replace('{n}', Number(n || 0).toLocaleString('ja-JP')); };
		var seats = R.seats || [];
		var funa = R.funa || [];
		var funaMax = R.funaMax || 2;
		var funaOpts = function () { var o = []; for (var i = 1; i <= funaMax; i++) o.push({ value: i + '台', label: i + '台' }); return o; };
		var funaN = function (v) { var n = parseInt(String(v || ''), 10) || 0; return Math.max(0, Math.min(n, funaMax)); };
		// 「今からその日の 0:00 まで」の分を受付の締め切りにする（席は前日まで）
		var leadMin = function (days) {
			var t = new Date();
			var at = new Date(t.getFullYear(), t.getMonth(), t.getDate() + (days || 1), 0, 0, 0);
			return Math.ceil((at - t) / 60000);
		};
		// 舟盛りを頼めるのは、ご来店の日が「今日から funaLead 日あと」以降のときだけ（2日前までのご予約）
		var funaFirstDay = function () {
			var t = new Date();
			var d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + (R.funaLead || 2));
			var p = function (n) { return (n < 10 ? '0' : '') + n; };
			return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
		};
		var fields = [];
		funa.forEach(function (f) {
			fields.push({ name: 'funa_' + f.id, step: 'funa', label: f.name + '　1台 ' + yen(f.price) + '・' + f.portion, type: 'select', placeholder: 'なし', options: funaOpts() });
		});
		fields.push(
			{ name: 'name', label: 'お名前', type: 'text', required: true, half: true, placeholder: '山田 花子', autocomplete: 'name' },
			{ name: 'kana', label: 'ふりがな', type: 'text', required: true, half: true, placeholder: 'やまだ はなこ' },
			{ name: 'tel', label: '電話番号', type: 'tel', required: true, half: true, placeholder: '00-0000-0000', autocomplete: 'tel' },
			{ name: 'email', label: 'メールアドレス', type: 'email', required: true, half: true, placeholder: 'example@example.com', autocomplete: 'email' },
			{ name: 'allergy', label: '苦手な魚・アレルギー（任意）', type: 'textarea', placeholder: '例：青い魚が苦手です／えびのアレルギーがあります' },
			{ name: 'note', label: 'ひとこと（任意）', type: 'textarea', placeholder: '到着が遅れそう、小さなお子さま連れ、お祝いの席、など' }
		);
		var w = null;
		var funaOk = function () { return !!(w && w.state.slot && w.state.slot.slice(0, 10) >= funaFirstDay()); };
		var funaLines = function (form) {
			var lines = [], total = 0;
			if (!funaOk() || !form) return { lines: lines, total: 0 };
			funa.forEach(function (f) {
				var n = funaN(form['funa_' + f.id]);
				if (n && f.price) { lines.push({ label: f.name + ' × ' + n + '台', amount: f.price * n }); total += f.price * n; }
			});
			return { lines: lines, total: total };
		};
		// 見積もりの明細（舟盛りの段に出す）：舟盛り×台数・お通し
		window.sioReserveEstimate = function (st) {
			var r = funaLines(st.form);
			if (!r.lines.length) return null;
			return { lines: r.lines, total: r.total, note: R.otoshi };
		};
		var policy = (R.rules || []).join('\n');
		var cfg = {
			template: 'restaurant',
			title: kind === 'funamori' ? '席と舟盛りの予約' : '夜の席の予約',
			subtitle: '席と人数、日付と時間をお選びください。' + (R.funaLead || 2) + '日前までなら、舟盛りも頼めます。',
			services: seats,
			serviceSelect: 'single',
			serviceStyle: 'list',
			steps: ['service', 'quantity', 'datetime', 'funa', 'form', 'confirm'],
			stepLabels: { service: '席', quantity: '人数', datetime: '日付と時間', funa: '舟盛り', form: 'お名前と連絡先' },
			texts: {
				steps: { service: '席', quantity: '人数', datetime: '日付と時間', funa: '舟盛り', form: 'お名前と連絡先', confirm: '確認' },
				selectFirst: '先に席をお選びください',
				emptyServices: '席の情報がまだありません。',
				noDetails: '舟盛りは付けずに、このまま次へお進みください。'
			},
			quantity: { label: 'ご来店の人数', unit: '名', min: R.min || 2, max: R.max || 12, default: R.min || 2, consumesCapacity: true, help: 'おひとりのときや、' + (R.max || 12) + '名をこえるときは、お電話でご相談ください。' },
			pricing: { show: true, unit: 'perItem', taxLabel: '税込', currency: 'JPY' },
			business: { name: R.name, hours: R.hours, closedDates: R.closed || [], slotInterval: R.interval || 30, defaultDuration: R.duration || 120, capacity: 1, capacityScope: 'service', leadTimeMinutes: leadMin(R.lead || 1), maxDaysAhead: R.days || 45 },
			fields: fields,
			estimate: { fn: 'sioReserveEstimate', title: 'お見積もり（見本）', totalLabel: '舟盛りの合計', taxLabel: '税込' },
			policy: { text: policy, requireAgree: true, label: 'ご予約の決まりを確認しました', privacyUrl: R.privacy, privacyLabel: 'プライバシーポリシー' },
			theme: { primary: '#E04A2F', onPrimary: '#FFFFFF', accent: '#1E3A56', background: '#FFFFFF', surface: '#F8F7F3', text: '#1E3A56', muted: '#4A5D70', border: '#B9C8D3', radius: 4, font: '"BIZ UDPGothic", "Hiragino Sans", sans-serif', fontUrl: '', headingFont: '"BIZ UDPGothic", "Hiragino Sans", sans-serif', headingFontUrl: '', maxWidth: 860, shadow: false },
			done: { title: 'ご予約を受け付けました（見本）', message: 'これは見本のため、予約は送信されず、お使いのブラウザの中だけに保存されています。実際のお店で使うときは、予約の一覧と自動返信メールに対応した仕組みにつなげます（別に設定が要ります）。' },
			demoNotice: false,
			launcher: { show: false },
			backend: { type: 'local', storeKey: 'shiosai-demo-' + kind }
		};
		w = window.ReserveKit.mount(box, cfg);
		if (w) {
			var seatById = function (id) { for (var i = 0; i < seats.length; i++) if (seats[i].id === id) return seats[i]; return null; };
			// 合計などの価格の形を、サイトのほかの所（sio_format_price() の形：5,500円）にそろえる
			w.money = yen;
			// 席は、人数に合わないもの（テーブル席は6名まで）を選べないようにする（人数を先に変えて戻ってきたとき）
			var origSvc = w.rServices;
			w.rServices = function () {
				var out = origSvc.call(this), q = this.state.qty;
				seats.forEach(function (s) {
					if (q > s.maxQuantity) {
						out = out.replace('data-act="svc" data-v="' + s.id + '"', 'data-act="svc" data-v="' + s.id + '" disabled')
							.replace('<span class="rk-tag" part="tag">' + s.tag + '</span>', '<span class="rk-tag" part="tag">' + s.tag + '・' + q + '名では選べません</span>');
					}
				});
				return out;
			};
			// 舟盛りの欄は、2日前までのご予約のときだけ出す
			var origShown = w.fieldShown;
			w.fieldShown = function (f) {
				if (f.step === 'funa' && !funaOk()) return false;
				return origShown.call(this, f);
			};
			var origStep = w.rFieldStep;
			w.rFieldStep = function (st) {
				if (st === 'funa') {
					this.t.noDetails = funaOk()
						? '舟盛りは付けずに、このまま次へお進みください。'
						: 'ご来店の日まで' + (R.funaLead || 2) + '日を切っているため、舟盛りは選べません。席だけのご予約として、このまま次へお進みください。舟盛りは、ご来店の' + (R.funaLead || 2) + '日前までのご予約のときだけ頼めます。';
				}
				return origStep.call(this, st);
			};
			var origInv = w.invalidate;
			w.invalidate = function () {
				var s = seatById(this.state.services[0]);
				if (s && this.state.qty > s.maxQuantity) this.state.services = [];
				if (!funaOk() && this.state.form) funa.forEach(function (f) { w.state.form['funa_' + f.id] = ''; });
				return origInv.call(this);
			};
			// 合計：席の予約は料理をお店で頼むため 0 円。舟盛り×台数だけを足す
			w.total = function () { return funaLines(this.state.form).total; };
			w.hasPrice = function () { return this.total() > 0; };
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
