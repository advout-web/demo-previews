/* あさひ野デンタルクリニック（見本）— 動きは「信頼・誠実」：文字が行ごとにマスクから出る／線が引かれる／控えめなフェード */
(function () {
	'use strict';
	var doc = document, html = doc.documentElement, body = doc.body;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var shot = html.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);
	if (shot) html.classList.add('is-shot');

	// 読み込みが終わったら FV の文字を出す
	function ready() { body.classList.add('is-ready'); }
	// ローディング（その回の訪問で最初の1ページだけ。印は header.php の head で付ける）
	var loader = doc.getElementById('loader');
	if (html.classList.contains('is-loading') && loader && !shot && !reduce) {
		var start = Date.now(), done = false;
		var finish = function () {
			if (done) return; done = true;
			setTimeout(function () {
				html.classList.add('is-loaded');
				setTimeout(ready, 250);
				setTimeout(function () { html.classList.remove('is-loading', 'is-loaded'); loader.remove(); }, 1000);
			}, Math.max(0, 1900 - (Date.now() - start)));
		};
		if (doc.readyState === 'complete') finish(); else window.addEventListener('load', finish);
		setTimeout(finish, 4000); // 画像が遅くても4秒で開ける
	} else {
		if (loader) loader.remove();
		if (shot || reduce) ready(); else requestAnimationFrame(function () { setTimeout(ready, 80); });
	}

	// スクロールで出す
	var targets = doc.querySelectorAll('.reveal, .reveal-stagger, .js-split, .js-mask, .flow__line');
	if (shot || reduce || !('IntersectionObserver' in window)) {
		targets.forEach(function (el) { el.classList.add('is-in'); });
	} else {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
		targets.forEach(function (el) { io.observe(el); });
	}

	// ヘッダー：少し下がったら影
	var header = doc.getElementById('site-header');
	var sticky = doc.getElementById('sticky');
	var hero = doc.getElementById('heroCta') || doc.getElementById('lpCta');
	var entry = doc.getElementById('entry') || doc.getElementById('reserve');
	function onScroll() {
		var y = window.scrollY;
		if (header) header.classList.toggle('is-scrolled', y > 40);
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

	// 本日の診療（診療時間の表から作った値）
	var today = doc.getElementById('today');
	if (today) {
		try {
			var hours = JSON.parse(today.getAttribute('data-hours') || '{}');
			var now = new Date(), d = now.getDay();
			var wd = ['日', '月', '火', '水', '木', '金', '土'];
			var list = hours[d] || hours[String(d)] || null;
			var mins = now.getHours() * 60 + now.getMinutes();
			var toMin = function (t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; };
			var state = '本日は休診です', cls = 'is-closed';
			if (list && list.length) {
				var open = list.some(function (r) { return mins >= toMin(r[0]) && mins < toMin(r[1]); });
				var later = list.some(function (r) { return mins < toMin(r[0]); });
				if (open) { state = 'ただいま診療中'; cls = 'is-open'; }
				else if (later) { state = 'このあと診療します'; cls = 'is-later'; }
				else { state = '本日の診療は終了しました'; cls = 'is-closed'; }
				today.querySelector('.today__time').textContent = list.map(function (r) { return r[0].replace(/^0/, '') + '〜' + r[1].replace(/^0/, ''); }).join('／');
			} else {
				// 次の診療日
				for (var i = 1; i < 8; i++) { var n = (d + i) % 7; if (hours[n] && hours[n].length) { today.querySelector('.today__time').textContent = '次の診療日：' + wd[n] + '曜日'; break; } }
			}
			today.querySelector('.today__date').textContent = (now.getMonth() + 1) + '月' + now.getDate() + '日（' + wd[d] + '）の診療';
			today.querySelector('.today__state').textContent = state;
			today.classList.add(cls);
		} catch (err) { /* 表示できないときは何もしない */ }
	}

	// WEB予約（ReserveKit・見本ではブラウザの中だけに保存）
	var box = doc.getElementById('reserve-kit');
	if (box && window.ReserveKit && window.ASD_RESERVE) {
		var R = window.ASD_RESERVE;
		var kind = box.getAttribute('data-reserve');
		var all = [
			{ id: 'first', name: '初診（はじめての方）', duration: 60, price: null, description: '問診・写真とレントゲン・状態のご説明（保険診療）' },
			{ id: 'checkup', name: '定期検診・クリーニング', duration: 45, price: null, description: '検査と歯石・着色の除去（保険診療）' },
			{ id: 'kids', name: '小児歯科', duration: 30, price: null, description: 'お子さまの検診・治療（保険診療）' },
			{ id: 'aligner', name: 'マウスピース矯正のご相談', duration: 30, price: R.consult, description: '30分・お口の確認とお話（自由診療）' }
		];
		var services = kind === 'aligner' ? all.filter(function (s) { return s.id === 'aligner'; }) : all;
		var cfg = {
			template: 'clinic',
			title: kind === 'aligner' ? 'マウスピース矯正のご相談' : 'WEB予約',
			subtitle: kind === 'aligner' ? 'ご希望の日時をお選びください（30分）' : '診療の種類と、ご希望の日時をお選びください',
			services: services,
			steps: kind === 'aligner' ? ['datetime', 'form', 'confirm'] : ['service', 'datetime', 'form', 'confirm'],
			business: { name: R.name, hours: R.hours, closedDates: R.closed || [], slotInterval: 30, capacity: 2, capacityScope: 'global', leadTimeMinutes: 120, maxDaysAhead: 45 },
			fields: [
				{ name: 'name', label: 'お名前', type: 'text', required: true, half: true, placeholder: '山田 花子' },
				{ name: 'kana', label: 'ふりがな', type: 'text', required: true, half: true, placeholder: 'やまだ はなこ' },
				{ name: 'tel', label: '電話番号', type: 'tel', required: true, half: true, placeholder: '090-0000-0000' },
				{ name: 'email', label: 'メールアドレス', type: 'email', required: true, half: true, placeholder: 'example@example.com' },
				{ name: 'visit', label: '当院の受診', type: 'radio', options: ['はじめて', '通院したことがある'] },
				{ name: 'note', label: '気になること（任意）', type: 'textarea', placeholder: 'しみる・歯ぐきから血が出る など。くわしくは診察のときに伺います。', sensitive: true }
			],
			policy: { text: '予約の変更・キャンセルは、前日までにご連絡ください。\n急な痛みや腫れのときは、お電話でご連絡ください。', requireAgree: true, label: '確認しました', privacyUrl: R.privacy, privacyLabel: 'プライバシーポリシー' },
			theme: { primary: '#1F5F5B', onPrimary: '#ffffff', accent: '#C2502F', background: '#ffffff', surface: '#ffffff', text: '#1B3236', muted: '#5A6B66', border: '#D9E0DA', radius: 12, font: '"Noto Sans JP", "Hiragino Sans", sans-serif', maxWidth: 980 },
			done: { title: '予約を受け付けました（デモ）', message: 'これは見本のため、予約は送信されず、お使いのブラウザの中だけに保存されています。実際の医院では、このあと確認のメールが届きます。' },
			demoNotice: false,
			launcher: { show: false },
			backend: { type: 'local', storeKey: 'asahino-demo-' + kind }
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
