/* 甘味と茶 ゆずりは（見本）— 動きは控えめ：障子が左右に開く（1回だけ）／フェード／短冊が順に出る（GSAP なし） */
(function () {
	'use strict';
	var doc = document, html = doc.documentElement, body = doc.body;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var shot = html.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);
	if (shot) html.classList.add('is-shot');

	// 行ごとに順番を振る（短冊・FV の見出し）
	doc.querySelectorAll('.reveal-stagger').forEach(function (list) {
		Array.prototype.forEach.call(list.children, function (el, i) { el.style.setProperty('--i', i); });
	});
	doc.querySelectorAll('.fv__line').forEach(function (el, i) { el.style.setProperty('--i', i); });

	if (shot || reduce) body.classList.add('is-ready');
	else requestAnimationFrame(function () { setTimeout(function () { body.classList.add('is-ready'); }, 60); });

	// スクロールで出す
	var targets = doc.querySelectorAll('.reveal, .reveal-stagger');
	if (shot || reduce || !('IntersectionObserver' in window)) {
		targets.forEach(function (el) { el.classList.add('is-in'); });
	} else {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
		targets.forEach(function (el) { io.observe(el); });
	}

	// ヘッダー：少し下がったら影、スマホの下のボタン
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

	// 障子：ローディングが終わったら、1回だけ左右に開く（reduced-motion・撮影では最初から開いた状態。CSS 側で止める）
	// body.is-ready が付くと CSS の transition で開く。

	// 本日の甘味（曜日で替わる）と「いまの時間：営業中／準備中」（営業時間の表のいちばん上の行・毎月のお休み）
	var today = doc.getElementById('today');
	if (today) {
		var kanmi = [], hours = [], closed = [];
		try { kanmi = JSON.parse(today.getAttribute('data-kanmi') || '[]'); hours = JSON.parse(today.getAttribute('data-hours') || '[]'); closed = JSON.parse(today.getAttribute('data-closed') || '[]'); } catch (e) {}
		var now = new Date();
		var wd = now.getDay();
		var pad = function (n) { return (n < 10 ? '0' : '') + n; };
		var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
		var isOff = function (d) { return !hours[d.getDay()] || closed.indexOf(ymd(d)) !== -1; };
		var kEl = doc.getElementById('todayKanmi');
		// 「冬だけ」の品は 11〜2月だけ出す。ほかの月は、冬だけではない品のうち最初のものに替える
		var winter = [11, 12, 1, 2].indexOf(now.getMonth() + 1) !== -1;
		var pick = function (k) {
			if (!k || winter || k.indexOf('冬だけ') === -1) return k;
			for (var i = 1; i <= 7; i++) { var c = kanmi[(wd + i) % 7]; if (c && c.indexOf('冬だけ') === -1 && c.indexOf('定休') === -1) return c; }
			return '';
		};
		if (kEl) {
			if (isOff(now)) kEl.textContent = '本日はお休みです';
			else if (pick(kanmi[wd])) kEl.textContent = pick(kanmi[wd]);
		}
		var names = ['日', '月', '火', '水', '木', '金', '土'];
		var toMin = function (t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); };
		var st = doc.getElementById('todayStatus');
		if (st && hours.length === 7) {
			var cur = now.getHours() * 60 + now.getMinutes();
			var h = hours[wd], text, open = false;
			if (!isOff(now) && h && cur >= toMin(h[0]) && cur < toMin(h[1])) {
				open = true; text = '営業中　' + h[1] + 'まで';
			} else {
				for (var i = 0; i < 15; i++) {
					var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
					if (isOff(d)) continue;
					var hh = hours[d.getDay()];
					if (i === 0 && cur >= toMin(hh[0])) continue;
					text = '準備中　' + (i === 0 ? 'きょう' : i === 1 ? 'あした' : (d.getMonth() + 1) + '/' + d.getDate() + '（' + names[d.getDay()] + '）') + ' ' + hh[0] + 'から';
					break;
				}
			}
			if (text) {
				st.classList.toggle('is-open', open);
				st.querySelector('.today__status-text').textContent = text;
			}
		}
	}

	// 席の見取り図：席（図・ボタン）を押すと説明が替わる
	doc.querySelectorAll('[data-seatmap]').forEach(function (map) {
		var select = function (key) {
			map.querySelectorAll('.seatmap__tab').forEach(function (b) { var on = b.getAttribute('data-seat') === key; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
			map.querySelectorAll('.seatmap__panel').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== key; });
			map.querySelectorAll('.seatmap__area').forEach(function (g) { g.classList.toggle('is-active', g.getAttribute('data-seat') === key); });
		};
		map.querySelectorAll('[data-seat]').forEach(function (el) {
			el.addEventListener('click', function () { select(el.getAttribute('data-seat')); });
			if (el.tagName.toLowerCase() === 'g') el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(el.getAttribute('data-seat')); } });
		});
		var first = map.querySelector('.seatmap__tab.is-active');
		if (first) select(first.getAttribute('data-seat'));
	});

	// 席の予約（ReserveKit・見本ではブラウザの中だけに保存）
	var box = doc.getElementById('reserve-kit');
	if (box && window.ReserveKit && window.YZR_RESERVE) {
		var R = window.YZR_RESERVE;
		var kind = box.getAttribute('data-reserve');
		// 当日は不可：今から「翌日（lead 日後）の 0:00」までの分を、受付の締め切りにする
		var t = new Date();
		var open = new Date(t.getFullYear(), t.getMonth(), t.getDate() + (R.lead || 1), 0, 0, 0);
		var leadMin = Math.ceil((open - t) / 60000);
		var fields = [
			{ name: 'name', label: 'お名前', type: 'text', required: true, half: true, placeholder: '山田 花子', autocomplete: 'name' },
			{ name: 'kana', label: 'ふりがな', type: 'text', required: true, half: true, placeholder: 'やまだ はなこ' },
			{ name: 'tel', label: '電話番号', type: 'tel', required: true, half: true, placeholder: '090-0000-0000', autocomplete: 'tel' },
			{ name: 'email', label: 'メールアドレス', type: 'email', required: false, half: true, placeholder: 'example@example.com', autocomplete: 'email' },
			{ name: 'kids', label: 'お子さま連れですか', type: 'radio', required: true, options: ['はい', 'いいえ'] }
		];
		(R.sets || []).forEach(function (s) {
			fields.push({ name: 'set_' + s.id, label: s.label, help: s.sub + '。1名さまにつき1セットが目安です（' + (s.max || 4) + 'セットまで）', type: 'select', required: false, placeholder: 'いりません', options: s.opts });
		});
		fields.push({ name: 'note', label: 'ひとこと（任意）', type: 'textarea', placeholder: 'アレルギーのこと、ベビーカーでお越しになることなど' });
		var cfg = {
			template: 'salon',
			title: '席の予約',
			subtitle: '席と人数、日付と時間をお選びください',
			services: R.seats || [],
			serviceSelect: 'single',
			serviceStyle: 'list',
			steps: ['service', 'quantity', 'datetime', 'form', 'confirm'],
			stepLabels: { service: '席', quantity: '人数', datetime: '日付と時間', form: 'お名前と連絡先' },
			texts: { steps: { service: '席', quantity: '人数', datetime: '日付と時間', form: 'お名前と連絡先', confirm: '確認' }, selectFirst: '先に席をお選びください', emptyServices: '席がまだありません。', free: '席の予約に料金はかかりません' },
			quantity: { label: 'ご来店の人数', unit: '名', min: 1, max: 6, default: 2, consumesCapacity: true },
			pricing: { show: false },
			business: { name: R.name, hours: R.hours, closedDates: R.closed || [], slotInterval: 30, defaultDuration: R.minutes || 90, capacity: 4, capacityScope: 'service', leadTimeMinutes: leadMin, maxDaysAhead: R.days || 30 },
			fields: fields,
			policy: { text: 'ご予約は翌日から、はじまりの時間は' + (R.times || '') + 'のあいだです（ご利用は' + (R.minutes || 90) + '分）。\n定休日（' + (R.holiday || '') + '）は選べません。\nお支払いは、お帰りのときにお店でお願いします。\n変更・取り消しは前日までにご連絡ください（当日はお電話で）。', requireAgree: true, label: '確認しました', privacyUrl: R.privacy, privacyLabel: 'プライバシーポリシー' },
			theme: { primary: '#5F6B3C', onPrimary: '#FFFFFF', accent: '#B85A2E', background: '#FBF9F3', surface: '#FFFFFF', text: '#2A2926', muted: '#5C5A53', border: '#DDD3C0', radius: 4, font: '"Zen Kaku Gothic Antique", "Hiragino Sans", sans-serif', fontUrl: '', headingFont: '', headingFontUrl: '', maxWidth: 860, shadow: false },
			done: { title: '席の予約を受け付けました（見本）', message: 'これは見本のため、予約は送信されず、お使いのブラウザの中だけに保存されています。実際のお店で使うときは、確認のメールを送るように設定できます。' },
			demoNotice: false,
			launcher: { show: false },
			backend: { type: 'local', storeKey: 'yuzuriha-demo-' + kind }
		};
		window.ReserveKit.mount(box, cfg);
		// 幅の狭いスマホ（360px 前後）で日付の表がはみ出さないよう、部品の中の余白だけを詰める
		if (box.shadowRoot) {
			var fit = document.createElement('style');
			fit.textContent = '@media (max-width: 420px){.rk{padding:12px}.rk-cal{padding:6px}.rk-grid{gap:2px}.rk-day{min-height:36px}}';
			box.shadowRoot.appendChild(fit);
		}
	}
})();
