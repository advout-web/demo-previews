/* 喫茶 こはく灯（見本）— 動きは控えめ：湯気がゆっくり立つ／フェード／メニューの行が順に出る（GSAP なし） */
(function () {
	'use strict';
	var doc = document, html = doc.documentElement, body = doc.body;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var shot = html.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);
	if (shot) html.classList.add('is-shot');

	// 行ごとに順番を振る（メニューの行・FV の見出し）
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

	// 黒板：本日の豆（曜日で替わる）と「営業中／準備中」（営業時間の表のいちばん上の行から）
	var chalk = doc.getElementById('chalk');
	if (chalk) {
		var beans = [], hours = [];
		try { beans = JSON.parse(chalk.getAttribute('data-beans') || '[]'); hours = JSON.parse(chalk.getAttribute('data-hours') || '[]'); } catch (e) {}
		var now = new Date();
		var wd = now.getDay();
		var beanEl = doc.getElementById('chalkBean');
		if (beanEl && beans[wd]) beanEl.textContent = beans[wd];
		var names = ['日', '月', '火', '水', '木', '金', '土'];
		var toMin = function (t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); };
		var st = doc.getElementById('chalkStatus');
		if (st && hours.length === 7) {
			var cur = now.getHours() * 60 + now.getMinutes();
			var h = hours[wd], text, open = false;
			if (h && cur >= toMin(h[0]) && cur < toMin(h[1])) {
				open = true; text = '営業中　' + h[1] + 'まで';
			} else {
				// 次に開く日
				for (var i = 0; i < 8; i++) {
					var d = (wd + i) % 7, hh = hours[d];
					if (!hh) continue;
					if (i === 0 && cur >= toMin(hh[0])) continue;
					text = '準備中　' + (i === 0 ? 'きょう' : i === 1 ? 'あした' : names[d] + '曜') + ' ' + hh[0] + 'から';
					break;
				}
			}
			if (text) {
				st.classList.toggle('is-open', open);
				st.querySelector('.chalk__status-text').textContent = text;
			}
		}
	}

	// お取り置き予約（ReserveKit・見本ではブラウザの中だけに保存）
	var box = doc.getElementById('reserve-kit');
	if (box && window.ReserveKit && window.KHB_RESERVE) {
		var R = window.KHB_RESERVE;
		var kind = box.getAttribute('data-reserve');
		// 当日は不可：今から「翌日（lead 日後）の 0:00」までの分を、受付の締め切りにする
		var t = new Date();
		var open = new Date(t.getFullYear(), t.getMonth(), t.getDate() + (R.lead || 1), 0, 0, 0);
		var leadMin = Math.ceil((open - t) / 60000);
		var cfg = {
			template: 'salon',
			title: 'お取り置き予約',
			subtitle: '品目と、受け取りの日と時間をお選びください',
			services: R.items || [],
			serviceSelect: 'multiple',
			serviceStyle: 'list',
			steps: ['service', 'datetime', 'form', 'confirm'],
			stepLabels: { service: '品目', datetime: '受け取りの日時' },
			business: { name: R.name, hours: R.hours, closedDates: R.closed || [], slotInterval: 30, defaultDuration: 5, capacity: 4, capacityScope: 'global', leadTimeMinutes: leadMin, maxDaysAhead: R.days || 14 },
			fields: [
				{ name: 'name', label: 'お名前', type: 'text', required: true, half: true, placeholder: '山田 花子', autocomplete: 'name' },
				{ name: 'kana', label: 'ふりがな', type: 'text', required: true, half: true, placeholder: 'やまだ はなこ' },
				{ name: 'tel', label: '電話番号', type: 'tel', required: true, half: true, placeholder: '090-0000-0000', autocomplete: 'tel' },
				{ name: 'email', label: 'メールアドレス', type: 'email', required: false, half: true, placeholder: 'example@example.com', autocomplete: 'email' },
				{ name: 'grind', label: '豆の挽き方（豆を選んだとき）', type: 'radio', required: false, options: ['豆のまま', 'ペーパー用', 'ネル用', 'フレンチプレス用'] },
				{ name: 'note', label: 'ひとこと（任意）', type: 'textarea', placeholder: '同じ品目を2つ以上ご希望のときは数を。お使いの道具が分かれば、挽き方を合わせます。' }
			],
			policy: { text: '受け取りは翌日から、' + (R.pickup || '') + 'のあいだです。火曜と年末年始は選べません。\nお支払いは、受け取りのときにお店でお願いします。\n変更・取り消しは前日までにご連絡ください（当日はお電話で）。', requireAgree: true, label: '確認しました', privacyUrl: R.privacy, privacyLabel: 'プライバシーポリシー' },
			theme: { primary: '#3B2418', onPrimary: '#F3EADB', accent: '#9E2B25', background: '#FFFBF4', surface: '#FFFFFF', text: '#3B2418', muted: '#6B4E3D', border: '#DCCDB2', radius: 4, font: '"Zen Kaku Gothic New", "Hiragino Sans", sans-serif', maxWidth: 860, shadow: false },
			done: { title: 'お取り置きを受け付けました（見本）', message: 'これは見本のため、予約は送信されず、お使いのブラウザの中だけに保存されています。実際のお店で使うときは、確認のメールを送るように設定できます。' },
			demoNotice: false,
			launcher: { show: false },
			backend: { type: 'local', storeKey: 'kohakubi-demo-' + kind }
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
