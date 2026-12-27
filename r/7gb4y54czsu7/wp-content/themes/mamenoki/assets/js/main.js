/* まめのき こども歯科・矯正歯科（見本）— 動きは「やさしく弾む」：文字が1字ずつ弾む／手描きの線が引かれる／スタンプが押される */
(function () {
	'use strict';
	var doc = document, html = doc.documentElement, body = doc.body;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var shot = html.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);
	if (shot) html.classList.add('is-shot');

	// FV の見出しの文字に順番を振る（1字ずつ弾む）
	doc.querySelectorAll('.fv__title .ch, .lp-fv__line').forEach(function (el, i) { el.style.setProperty('--i', i); });

	function ready() { body.classList.add('is-ready'); }

	// ローディング（その回の訪問で最初の1ページだけ。印は header.php の head で付ける）
	// まめが落ちて弾む → 芽が伸びる → 双葉がひらく（約2秒）。画像が遅くても4秒で開ける。
	var loader = doc.getElementById('loader');
	if (html.classList.contains('is-loading') && loader && !shot && !reduce) {
		var start = Date.now(), done = false;
		var finish = function () {
			if (done) return; done = true;
			setTimeout(function () {
				html.classList.add('is-loaded');
				setTimeout(ready, 300);
				setTimeout(function () { html.classList.remove('is-loading', 'is-loaded'); if (loader.parentNode) loader.parentNode.removeChild(loader); }, 1000);
			}, Math.max(0, 2000 - (Date.now() - start)));
		};
		if (doc.readyState === 'complete') finish(); else window.addEventListener('load', finish);
		setTimeout(finish, 4000);
	} else {
		if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
		if (shot || reduce) ready(); else requestAnimationFrame(function () { setTimeout(ready, 80); });
	}

	// スクロールで出す
	var targets = doc.querySelectorAll('.reveal, .reveal-stagger, .stamp-card, .draw-on');
	if (shot || reduce || !('IntersectionObserver' in window)) {
		targets.forEach(function (el) { el.classList.add('is-in'); });
	} else {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
		targets.forEach(function (el) { io.observe(el); });
	}

	// ヘッダー：少し下がったら影、スマホの下のボタン
	var header = doc.getElementById('site-header');
	var sticky = doc.getElementById('sticky');
	var hero = doc.getElementById('heroCta') || doc.getElementById('lpCta');
	var entry = doc.getElementById('entry') || doc.getElementById('reserve');
	function onScroll() {
		var y = window.scrollY;
		if (header) header.classList.toggle('is-scrolled', y > 30);
		if (sticky) {
			var past = hero ? hero.getBoundingClientRect().bottom < 0 : y > 300;
			var atEntry = entry ? entry.getBoundingClientRect().top < window.innerHeight * 0.6 && entry.getBoundingClientRect().bottom > 0 : false;
			sticky.classList.toggle('is-show', shot || (past && !atEntry));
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

	// 年齢でさがす（タブ。左右の矢印キーでも動く）
	var tabs = Array.prototype.slice.call(doc.querySelectorAll('.age__tab'));
	if (tabs.length) {
		var select = function (t, focus) {
			tabs.forEach(function (x) {
				var on = x === t, panel = doc.getElementById(x.getAttribute('aria-controls'));
				x.classList.toggle('is-active', on);
				x.setAttribute('aria-selected', on ? 'true' : 'false');
				x.tabIndex = on ? 0 : -1;
				if (panel) { panel.hidden = !on; panel.classList.toggle('is-active', on); }
			});
			if (focus) t.focus();
		};
		tabs.forEach(function (t, i) {
			t.tabIndex = i === 0 ? 0 : -1;
			t.addEventListener('click', function () { select(t); });
			t.addEventListener('keydown', function (e) {
				if (e.key === 'ArrowRight') select(tabs[(i + 1) % tabs.length], true);
				if (e.key === 'ArrowLeft') select(tabs[(i - 1 + tabs.length) % tabs.length], true);
			});
		});
	}

	// WEB予約（ReserveKit・見本ではブラウザの中だけに保存）
	var box = doc.getElementById('reserve-kit');
	if (box && window.ReserveKit && window.MMK_RESERVE) {
		var R = window.MMK_RESERVE;
		var kind = box.getAttribute('data-reserve');
		var all = [
			{ id: 'first', name: 'はじめての歯医者（お子さま）', duration: 30, price: null, description: '椅子にすわる・道具にさわる・お口の確認（保険診療）' },
			{ id: 'checkup', name: '定期検診・フッ素（お子さま）', duration: 30, price: null, description: 'お口の確認・歯みがきの練習・フッ素塗布（保険診療・内容により自費）' },
			{ id: 'ortho', name: '矯正の相談（お子さま）', duration: 30, price: R.consult, description: '30分・始める時期と方法のお話（自由診療）' },
			{ id: 'parent', name: '保護者の方・マタニティの診療', duration: 45, price: null, description: '検診・クリーニング・治療（保険診療）' }
		];
		var services = kind === 'ortho' ? all.filter(function (s) { return s.id === 'ortho'; }) : all;
		var ages = ['1歳未満', '1歳', '2歳', '3歳', '4歳', '5歳', '6歳', '7歳', '8歳', '9歳', '10歳', '11歳', '12歳', '13歳以上', '保護者の方のみの受診'];
		var cfg = {
			template: 'clinic',
			title: kind === 'ortho' ? '子どもの矯正相談' : 'WEB予約',
			subtitle: kind === 'ortho' ? 'ご希望の日時をお選びください（30分）' : '診療の種類と、ご希望の日時をお選びください',
			services: services,
			steps: kind === 'ortho' ? ['datetime', 'form', 'confirm'] : ['service', 'datetime', 'form', 'confirm'],
			business: { name: R.name, hours: R.hours, closedDates: R.closed || [], slotInterval: 30, capacity: 2, capacityScope: 'global', leadTimeMinutes: 120, maxDaysAhead: 45 },
			fields: [
				{ name: 'name', label: 'ご予約される方（保護者の方）のお名前', type: 'text', required: true, half: true, placeholder: '山田 花子' },
				{ name: 'kana', label: 'ふりがな', type: 'text', required: true, half: true, placeholder: 'やまだ はなこ' },
				{ name: 'child', label: 'お子さまのお名前', type: 'text', required: kind === 'ortho', half: true, placeholder: '山田 そら' },
				{ name: 'age', label: 'お子さまの年齢', type: 'select', required: true, half: true, options: kind === 'ortho' ? ages.slice(4, 14) : ages },
				{ name: 'tel', label: '電話番号', type: 'tel', required: true, half: true, placeholder: '090-0000-0000' },
				{ name: 'email', label: 'メールアドレス', type: 'email', required: true, half: true, placeholder: 'example@example.com' },
				{ name: 'visit', label: '当院の受診', type: 'radio', options: ['はじめて', '通院したことがある'] },
				{ name: 'note', label: '気になること・苦手なこと（任意）', type: 'textarea', placeholder: '歯医者がこわい・音が苦手・きょうだいもいっしょに など。くわしくは当日に伺います。', sensitive: true }
			],
			policy: { text: '予約の変更・キャンセルは、前日までにご連絡ください。\nお子さまの急な痛み・お口のけがは、お電話でご連絡ください。', requireAgree: true, label: '確認しました', privacyUrl: R.privacy, privacyLabel: 'プライバシーポリシー' },
			theme: { primary: '#2A3558', onPrimary: '#ffffff', accent: '#C9472E', background: '#ffffff', surface: '#ffffff', text: '#2A3558', muted: '#5B6584', border: '#E6DCC8', radius: 18, font: '"Zen Kaku Gothic New", "Hiragino Sans", sans-serif', maxWidth: 980 },
			done: { title: '予約を受け付けました（デモ）', message: 'これは見本のため、予約は送信されず、お使いのブラウザの中だけに保存されています。実際の医院で使うときは、確認のメールを送るように設定できます。' },
			demoNotice: false,
			launcher: { show: false },
			backend: { type: 'local', storeKey: 'mamenoki-demo-' + kind }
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
