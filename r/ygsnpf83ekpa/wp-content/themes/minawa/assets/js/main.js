/* みなわ皮ふ科クリニック（見本）— 動きは「上質・ゆっくり」：水面の輪がひろがるローディング／縦書きの見出しが字間を詰めながら出る／写真が下から開く */
(function () {
	'use strict';
	var doc = document, html = doc.documentElement, body = doc.body;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var shot = html.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);
	if (shot) html.classList.add('is-shot');

	// 読み込みが終わったら FV を出す
	function ready() { body.classList.add('is-ready'); }

	// ローディング（その回の訪問で最初の1ページだけ・約2秒・4秒で必ず開く。印は header.php の head で付ける）
	var loader = doc.getElementById('loader');
	if (html.classList.contains('is-loading') && loader && !shot && !reduce) {
		var start = Date.now(), done = false;
		var finish = function () {
			if (done) return; done = true;
			setTimeout(function () {
				html.classList.add('is-loaded'); // 白い幕が、水の輪のように中心へすぼまって消える
				setTimeout(ready, 250);
				setTimeout(function () { html.classList.remove('is-loading', 'is-loaded'); if (loader.parentNode) loader.parentNode.removeChild(loader); }, 800);
			}, Math.max(0, 1500 - (Date.now() - start)));
		};
		if (doc.readyState === 'complete') finish(); else window.addEventListener('load', finish);
		setTimeout(finish, 3000); // 画像が遅くても、幕を閉じ始めるのは3秒まで（4秒までに消える）
	} else {
		if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
		html.classList.remove('is-loading');
		if (shot || reduce) ready(); else requestAnimationFrame(function () { setTimeout(ready, 80); });
	}

	// スクロールで出す
	var targets = doc.querySelectorAll('.reveal, .reveal-stagger, .js-split, .js-mask');
	if (shot || reduce || !('IntersectionObserver' in window)) {
		targets.forEach(function (el) { el.classList.add('is-in'); });
	} else {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
		targets.forEach(function (el) { io.observe(el); });
	}

	// ヘッダー：少し下がったら背景を付ける。スマホの下のボタンは FV を過ぎてから
	var header = doc.getElementById('site-header');
	var sticky = doc.getElementById('sticky');
	var hero = doc.getElementById('heroCta') || doc.getElementById('lpCta');
	var entry = doc.getElementById('entry') || doc.getElementById('reserve');
	function onScroll() {
		var y = window.scrollY;
		if (header) header.classList.toggle('is-scrolled', y > 30);
		if (sticky) {
			var past = hero ? hero.getBoundingClientRect().bottom < 0 : y > 300;
			var r = entry ? entry.getBoundingClientRect() : null;
			var atEntry = r ? r.top < window.innerHeight * 0.6 && r.bottom > 0 : false;
			sticky.classList.toggle('is-show', shot || (past && !atEntry));
		}
	}
	window.addEventListener('scroll', onScroll, { passive: true });
	onScroll();

	// 全画面のメニュー
	var btn = doc.querySelector('.menu-btn'), drawer = doc.getElementById('drawer');
	if (btn && drawer) {
		var setOpen = function (open) {
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
			btn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
			btn.querySelector('.menu-btn__text').textContent = open ? 'Close' : 'Menu';
			drawer.classList.toggle('is-open', open);
			drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
			body.classList.toggle('is-drawer-open', open);
		};
		btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
		drawer.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
		doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
	}

	// 目次：PC でマウスを乗せると、その診療の写真がカーソルの近くに浮かぶ
	var float = doc.querySelector('.index__float');
	if (float && !reduce && window.matchMedia('(hover: hover) and (min-width: 1024px)').matches) {
		var fimg = float.querySelector('img'), grid = float.parentNode;
		doc.querySelectorAll('.index-row').forEach(function (row) {
			var src = row.getAttribute('data-photo');
			if (!src) return;
			row.addEventListener('mouseenter', function () { fimg.src = src; float.classList.add('is-on'); });
			row.addEventListener('mouseleave', function () { float.classList.remove('is-on'); });
			row.addEventListener('mousemove', function (e) {
				var b = grid.getBoundingClientRect();
				float.style.transform = 'translate(' + (e.clientX - b.left + 24) + 'px,' + (e.clientY - b.top - 120) + 'px)';
			});
		});
	}

	// カウンセリング予約（ReserveKit・見本ではブラウザの中だけに保存）
	var box = doc.getElementById('reserve-kit');
	if (box && window.ReserveKit && window.MNW_RESERVE) {
		var R = window.MNW_RESERVE, fee = R.consult || {};
		var kind = box.getAttribute('data-reserve');
		var all = [
			{ id: 'datsumo', name: '医療脱毛のカウンセリング', duration: 30, price: fee.datsumo, description: '30分・医師の診察とテスト照射（自由診療）' },
			{ id: 'spots', name: 'シミ・肝斑のカウンセリング', duration: 30, price: fee.spots, description: '30分・医師がシミの種類を見分けます（自由診療）' },
			{ id: 'skin', name: 'ニキビ跡・毛穴・しわのカウンセリング', duration: 30, price: fee.skincare, description: '30分・医師がお肌を見てご説明（自由診療）' },
			{ id: 'general', name: '一般皮膚科の診察', duration: 15, price: null, description: '湿疹・かぶれ・ニキビなど（保険診療）' }
		];
		var lp = kind === 'datsumo';
		var services = lp ? all.filter(function (s) { return s.id === 'datsumo'; }) : all;
		var cfg = {
			template: 'clinic',
			title: lp ? '医療脱毛のカウンセリング' : 'カウンセリング予約',
			subtitle: lp ? 'ご希望の日時をお選びください（30分）' : 'ご相談の内容と、ご希望の日時をお選びください',
			services: services,
			steps: lp ? ['datetime', 'form', 'confirm'] : ['service', 'datetime', 'form', 'confirm'],
			business: { name: R.name, hours: R.hours, closedDates: R.closed || [], slotInterval: 30, capacity: 2, capacityScope: 'global', leadTimeMinutes: 120, maxDaysAhead: 45 },
			fields: [
				{ name: 'name', label: 'お名前', type: 'text', required: true, half: true, placeholder: '山田 花子' },
				{ name: 'kana', label: 'ふりがな', type: 'text', required: true, half: true, placeholder: 'やまだ はなこ' },
				{ name: 'tel', label: '電話番号', type: 'tel', required: true, half: true, placeholder: '090-0000-0000' },
				{ name: 'email', label: 'メールアドレス', type: 'email', required: true, half: true, placeholder: 'example@example.com' },
				{ name: 'visit', label: '当院の受診', type: 'radio', options: ['はじめて', '受診したことがある'] },
				{ name: 'note', label: '気になること（任意）', type: 'textarea', placeholder: '気になる部位など。くわしくはカウンセリングのときに伺います。', sensitive: true }
			],
			policy: { text: '予約の変更・キャンセルは、前日までにご連絡ください。\nカウンセリングの日に、施術を申し込む必要はありません。', requireAgree: true, label: '確認しました', privacyUrl: R.privacy, privacyLabel: 'プライバシーポリシー' },
			theme: { primary: '#8A4F48', onPrimary: '#ffffff', accent: '#8A4F48', background: '#ffffff', surface: '#ffffff', text: '#3A2F31', muted: '#6E6063', border: '#E6DCD8', radius: 2, font: '"Zen Kaku Gothic New", "Hiragino Sans", sans-serif', maxWidth: 960 },
			done: { title: '予約を受け付けました（デモ）', message: 'これは見本のため、予約は送信されず、お使いのブラウザの中だけに保存されています。実際の医院では、このあと確認のメールが届きます。' },
			demoNotice: false,
			launcher: { show: false },
			backend: { type: 'local', storeKey: 'minawa-demo-' + kind }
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
