/* 坂の途中のコーヒースタンド ななめ（見本）— 動きは控えめ：帯が斜めにすべって入る／数字が数え上がる／フェード（GSAP なし） */
(function () {
	'use strict';
	var doc = document, html = doc.documentElement, body = doc.body;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var shot = html.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);
	if (shot) html.classList.add('is-shot');

	// 行ごとに順番を振る（表の行・FV の見出し）
	doc.querySelectorAll('.reveal-stagger').forEach(function (list) {
		Array.prototype.forEach.call(list.children, function (el, i) { el.style.setProperty('--i', i); });
	});
	doc.querySelectorAll('.fv__line').forEach(function (el, i) { el.style.setProperty('--i', i); });

	// ローディングの演出：body.is-ready が付くと、帯が斜めにすべって入る（CSS の transition）
	if (shot || reduce) body.classList.add('is-ready');
	else requestAnimationFrame(function () { setTimeout(function () { body.classList.add('is-ready'); }, 60); });

	// 数字が数え上がる（レシピカード）。動きを減らす設定・撮影では最初から最後の数字
	var counted = function (el) {
		var to = parseInt(el.getAttribute('data-to'), 10) || 0;
		if (shot || reduce || to <= 0) { el.textContent = to; return; }
		var t0 = null, dur = 900;
		var step = function (t) {
			if (!t0) t0 = t;
			var p = Math.min(1, (t - t0) / dur);
			el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
			if (p < 1) requestAnimationFrame(step);
		};
		el.textContent = '0';
		requestAnimationFrame(step);
	};

	// スクロールで出す
	var targets = doc.querySelectorAll('.reveal, .reveal-stagger, .recipe');
	var show = function (el) {
		el.classList.add('is-in');
		if (el.classList.contains('recipe')) el.querySelectorAll('.js-count').forEach(counted);
	};
	if (shot || reduce || !('IntersectionObserver' in window)) {
		targets.forEach(show);
	} else {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
		targets.forEach(function (el) { io.observe(el); });
	}

	// ヘッダー：少し下がったら線を太く、スマホの下のボタン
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

	// 本日のおすすめ（曜日と季節で替わる）と「いま開いています／準備中」（営業時間の表・お休みの日）
	var today = doc.getElementById('today');
	if (today) {
		var pickList = [], hours = [], closed = [];
		try { pickList = JSON.parse(today.getAttribute('data-pick') || '[]'); hours = JSON.parse(today.getAttribute('data-hours') || '[]'); closed = JSON.parse(today.getAttribute('data-closed') || '[]'); } catch (e) {}
		var now = new Date();
		var wd = now.getDay(), month = now.getMonth() + 1;
		var pad = function (n) { return (n < 10 ? '0' : '') + n; };
		var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
		var isOff = function (d) { return !hours[d.getDay()] || closed.indexOf(ymd(d)) !== -1; };
		// 「夏だけ」は 6〜9月、「冬だけ」は 11〜2月だけ。季節でない日は、次の日からさがして季節に合う品にする
		var inSeason = function (k) {
			if (!k) return false;
			if (k.indexOf('夏だけ') !== -1) return [6, 7, 8, 9].indexOf(month) !== -1;
			if (k.indexOf('冬だけ') !== -1) return [11, 12, 1, 2].indexOf(month) !== -1;
			return true;
		};
		var pick = function (k) {
			if (inSeason(k)) return k;
			for (var i = 1; i <= 7; i++) { var c = pickList[(wd + i) % 7]; if (inSeason(c) && c.indexOf('定休') === -1) return c; }
			return '';
		};
		var pEl = doc.getElementById('todayPick');
		if (pEl) {
			if (isOff(now)) pEl.textContent = '本日はお休みです';
			else if (pick(pickList[wd])) pEl.textContent = pick(pickList[wd]);
		}
		var names = ['日', '月', '火', '水', '木', '金', '土'];
		var toMin = function (t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); };
		var trim0 = function (t) { return String(t).replace(/^0/, ''); };
		var st = doc.getElementById('todayStatus');
		if (st && hours.length === 7) {
			var cur = now.getHours() * 60 + now.getMinutes();
			var h = hours[wd], text, open = false;
			if (!isOff(now) && h && cur >= toMin(h[0]) && cur < toMin(h[1])) {
				open = true; text = 'いま開いています　' + trim0(h[1]) + 'まで';
			} else {
				for (var i = 0; i < 15; i++) {
					var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
					if (isOff(d)) continue;
					var hh = hours[d.getDay()];
					if (i === 0 && cur >= toMin(hh[0])) continue;
					text = '準備中　' + (i === 0 ? 'きょう' : i === 1 ? 'あした' : (d.getMonth() + 1) + '/' + d.getDate() + '（' + names[d.getDay()] + '）') + ' ' + trim0(hh[0]) + 'から';
					break;
				}
			}
			if (text) {
				st.classList.toggle('is-open', open);
				st.querySelector('.today__status-text').textContent = text;
			}
		}
	}

	// 豆の味の地図：点（図・ボタン）を押すと説明が替わる
	doc.querySelectorAll('[data-beanmap]').forEach(function (map) {
		var select = function (key) {
			map.querySelectorAll('.beanmap__tab, .beanmap__dot').forEach(function (b) { var on = b.getAttribute('data-bean') === key; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
			map.querySelectorAll('.beanmap__panel').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== key; });
		};
		map.querySelectorAll('[data-bean]').forEach(function (el) {
			el.addEventListener('click', function () { select(el.getAttribute('data-bean')); });
			if (el.tagName.toLowerCase() === 'g') el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(el.getAttribute('data-bean')); } });
		});
	});

	// ハンドドリップ教室の予約（ReserveKit・見本ではブラウザの中だけに保存）
	var box = doc.getElementById('reserve-kit');
	if (box && window.ReserveKit && window.NNM_RESERVE) {
		var R = window.NNM_RESERVE;
		var kind = box.getAttribute('data-reserve');
		// 当日は不可：今から「翌日（lead 日後）の 0:00」までの分を、受付の締め切りにする
		var t = new Date();
		var openAt = new Date(t.getFullYear(), t.getMonth(), t.getDate() + (R.lead || 1), 0, 0, 0);
		var leadMin = Math.ceil((openAt - t) / 60000);
		var fields = [
			{ name: 'name', label: 'お名前', type: 'text', required: true, half: true, placeholder: '山田 花子', autocomplete: 'name' },
			{ name: 'kana', label: 'ふりがな', type: 'text', required: true, half: true, placeholder: 'やまだ はなこ' },
			{ name: 'tel', label: '電話番号', type: 'tel', required: true, half: true, placeholder: '00-0000-0000', autocomplete: 'tel' },
			{ name: 'email', label: 'メールアドレス', type: 'email', required: true, half: true, placeholder: 'example@example.com', autocomplete: 'email' },
			{ name: 'dripper', label: 'ドリッパーを持っていますか', type: 'radio', required: true, options: ['持っていない', '持っている'] },
			{ name: 'dripper_type', label: 'ドリッパーの種類（持っている方だけ・任意）', type: 'text', placeholder: '例：円すい形・台形・陶器など' },
			{ name: 'note', label: 'ひとこと（任意）', type: 'textarea', placeholder: '家で使っている道具、聞いてみたいことなど' }
		];
		var cfg = {
			template: 'salon',
			title: 'ハンドドリップ教室の予約',
			subtitle: 'コースと人数、日付と時間をお選びください',
			services: R.courses || [],
			serviceSelect: 'single',
			serviceStyle: 'list',
			steps: ['service', 'quantity', 'datetime', 'form', 'confirm'],
			stepLabels: { service: 'コース', quantity: '人数', datetime: '日付と時間', form: 'お名前と連絡先' },
			texts: { steps: { service: 'コース', quantity: '人数', datetime: '日付と時間', form: 'お名前と連絡先', confirm: '確認' }, selectFirst: '先にコースをお選びください', emptyServices: 'コースがまだありません。', perPerson: '／1名' },
			quantity: { label: '参加する人数', unit: '名', min: 1, max: R.capacity || 4, default: 1, consumesCapacity: true },
			pricing: { show: true, unit: 'perPerson', taxLabel: '税込', currency: 'JPY' },
			business: { name: R.name, hours: R.hours, closedDates: R.closed || [], slotInterval: 30, defaultDuration: 60, capacity: R.capacity || 4, capacityScope: 'global', leadTimeMinutes: leadMin, maxDaysAhead: R.days || 45 },
			fields: fields,
			policy: { text: '教室は' + (R.dayLabel || '') + '曜の ' + (R.times || '') + ' から選べます。1回の定員は、2つのコースを合わせて' + (R.capacity || 4) + '名です。\n予約は翌日から。当日と定休日は選べません。定休日：' + (R.holiday || '') + '\n' + (R.pay || 'お支払いは当日、お店でお願いします。') + '\n変更・取り消しは前日までにご連絡ください。当日はお電話でお願いします。', requireAgree: true, label: 'ご予約の決まりを確認しました', privacyUrl: R.privacy, privacyLabel: 'プライバシーポリシー' },
			theme: { primary: '#151515', onPrimary: '#FFFFFF', accent: '#C6EE3A', background: '#FFFFFF', surface: '#FFFFFF', text: '#151515', muted: '#4A4A47', border: '#C9C9C4', radius: 0, font: '"M PLUS 1p", "Hiragino Sans", sans-serif', fontUrl: '', headingFont: '', headingFontUrl: '', maxWidth: 860, shadow: false },
			done: { title: '教室の予約を受け付けました（見本）', message: 'これは見本のため、予約は送信されず、お使いのブラウザの中だけに保存されています。実際のお店で使うときは、予約の一覧と自動返信メールに対応した仕組みにつなげます（別に設定が要ります）。' },
			demoNotice: false,
			launcher: { show: false },
			backend: { type: 'local', storeKey: 'naname-demo-class' }
		};
		var w = window.ReserveKit.mount(box, cfg);
		// 合計などの価格の形を、サイトのほかの所（nnm_format_price() の形：3,300円）にそろえる
		if (w && R.yen) {
			w.money = function (n) { return String(R.yen).replace('{n}', Number(n || 0).toLocaleString('ja-JP')); };
			if (typeof w.render === 'function') w.render();
		}
		// 幅の狭いスマホ（360px 前後）で日付の表がはみ出さないよう、部品の中の余白だけを詰める
		if (box.shadowRoot) {
			var fit = document.createElement('style');
			fit.textContent = '@media (max-width: 420px){.rk{padding:12px}.rk-cal{padding:6px}.rk-grid{gap:2px}.rk-day{min-height:36px}}';
			box.shadowRoot.appendChild(fit);
		}
	}
})();
