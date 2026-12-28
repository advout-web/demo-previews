/* 手打ちパスタの食堂 トラットリア・ファッロ（架空のお店の見本）— 動きは控えめ：線画のローディング／ラベルが順に出る／フェード（GSAP なし・reduced-motion では止める） */
(function () {
	'use strict';
	var doc = document, html = doc.documentElement, body = doc.body;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var shot = html.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);
	if (shot) html.classList.add('is-shot');
	var pad = function (n) { return (n < 10 ? '0' : '') + n; };
	var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

	// 確かめ用：?farro=YYYY-MM-DD で「今日」をその日にする（本日の手打ちパスタと本日の営業の札だけ。予約には使わない）
	var today0 = new Date();
	var qm = /[?&]farro=(\d{4})-(\d{2})-(\d{2})/.exec(location.search);
	if (qm) today0 = new Date(+qm[1], +qm[2] - 1, +qm[3], 12, 0, 0);

	// 行ごとに順番を振る（升目の行）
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

	// 本日の営業の札：時間帯ごとに「これから・営業中・終わりました・お休み」を出し、次はいつかを1行で
	var today = doc.getElementById('today');
	if (today) {
		var ranges = [], closed = [];
		try { ranges = JSON.parse(today.getAttribute('data-ranges') || '[]'); closed = JSON.parse(today.getAttribute('data-closed') || '[]'); } catch (e) {}
		var now = today0;
		var dayRanges = function (d) { return closed.indexOf(ymd(d)) !== -1 ? [] : (ranges[d.getDay()] || []); };
		var wn = ['日', '月', '火', '水', '木', '金', '土'];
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

	// パスタの形の図鑑：ラベルを押すと、形の説明とその形の一皿に切り替わる
	doc.querySelectorAll('[data-zukan]').forEach(function (bx) {
		var btns = bx.querySelectorAll('.zukan__btn');
		var texts = bx.querySelectorAll('.zukan__text');
		btns.forEach(function (b) {
			b.addEventListener('click', function () {
				var i = b.getAttribute('data-i');
				btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
				texts.forEach(function (t) { t.hidden = t.getAttribute('data-i') !== i; });
			});
		});
	});

	// 本日の手打ちパスタ：見ている人の端末の曜日で選び直す（定休日・お休みの日は、次の営業日の分を出す）
	var tp = doc.getElementById('todayPasta');
	if (tp) {
		var pm = {}, tpRanges = [], tpClosed = [];
		try { pm = JSON.parse(tp.getAttribute('data-pasta') || '{}'); tpRanges = JSON.parse(tp.getAttribute('data-ranges') || '[]'); tpClosed = JSON.parse(tp.getAttribute('data-closed') || '[]'); } catch (e) {}
		var wj = ['日', '月', '火', '水', '木', '金', '土'];
		var isOpen = function (d) { return tpClosed.indexOf(ymd(d)) === -1 && (tpRanges[d.getDay()] || []).length > 0; };
		var put = function (k, v) { var el = tp.querySelector('[data-tp="' + k + '"]'); if (el) el.textContent = v; };
		var d0 = today0, pick = null, off = 0;
		for (var i = 0; i < 14; i++) {
			var d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i);
			if (isOpen(d) && pm[d.getDay()]) { pick = pm[d.getDay()]; off = i; d0 = d; break; }
		}
		if (pick) {
			put('label', off === 0 ? '本日の手打ちパスタ' : (off === 1 ? 'あすの手打ちパスタ' : (d0.getMonth() + 1) + '/' + d0.getDate() + 'の手打ちパスタ'));
			put('day', wj[d0.getDay()] + '曜');
			put('en', pick.en); put('shape', pick.shape); put('name', pick.name);
			var nm = tp.querySelector('[data-tp="name"]'); if (nm && pick.name_html) nm.innerHTML = pick.name_html; // 品名に <wbr> を入れた HTML（PHP でエスケープ済み）
			 put('price', pick.price); put('word', pick.word);
			var a = tp.querySelector('[data-tp="link"]'); if (a) a.setAttribute('href', pick.url);
			var art = tp.querySelector('[data-tp="svg"]'); if (art && pick.svg) art.innerHTML = pick.svg; // 線画はテーマの中の SVG（入力された文字ではない）
			var note = tp.querySelector('[data-tp="note"]');
			if (note) {
				note.hidden = off === 0;
				if (off) note.textContent = '本日はお休みです。次の営業日は ' + (d0.getMonth() + 1) + '/' + d0.getDate() + '（' + wj[d0.getDay()] + '）です。';
			}
			tp.classList.toggle('is-next', off > 0);
		}
	}

	// 本日の空き：きょうがお休み（定休日・年末年始など）なら「本日はお休みです」に替える
	var sl = doc.getElementById('slotsLeft');
	if (sl) {
		var slR = [], slC = [];
		try { slR = JSON.parse(sl.getAttribute('data-ranges') || '[]'); slC = JSON.parse(sl.getAttribute('data-closed') || '[]'); } catch (e) {}
		if (slR.length === 7) {
			var off = slC.indexOf(ymd(today0)) !== -1 || !(slR[today0.getDay()] || []).length;
			var slOff = sl.querySelector('[data-sl="off"]'), slList = sl.querySelector('[data-sl="list"]');
			if (slOff) slOff.hidden = !off;
			if (slList) slList.hidden = off;
		}
	}

	// 席と記念日のコースの予約（ReserveKit。見本ではブラウザの中だけに保存）
	// 流れ：日付 → ランチかディナー → 時間 → 人数 → 席だけかコース → メッセージプレート → お名前と連絡先 → 確認
	var rbox = doc.getElementById('reserve-kit');
	if (rbox && window.ReserveKit && window.FRO_RESERVE) {
		var R = window.FRO_RESERVE;
		var kind = rbox.getAttribute('data-reserve') || 'page';
		var yen = function (n) { return String(R.yen || '{n}円').replace('{n}', Number(n || 0).toLocaleString('ja-JP')); };
		var meals = R.meals || [];
		var courses = R.courses || [];
		var lead = R.courseLead || 2;
		var plateMax = R.plateMax || 20;
		var tmin = function (t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); };
		var mealOf = function (hm) { for (var i = 0; i < meals.length; i++) if (meals[i].times.indexOf(hm) !== -1) return meals[i]; return null; };
		var mealById = function (id) { for (var i = 0; i < meals.length; i++) if (meals[i].id === id) return meals[i]; return null; };
		var cById = function (id) { for (var i = 0; i < courses.length; i++) if (courses[i].id === id) return courses[i]; return null; };
		var dinner = meals.length ? meals[meals.length - 1] : null; // 時間帯の表の最後（ディナー）だけ、コースを選べる
		var firstCourseDay = function () { var t = new Date(); return ymd(new Date(t.getFullYear(), t.getMonth(), t.getDate() + lead)); };
		var w = null;
		// コースを選べないわけ（'' なら選べる）
		var courseWhy = function () {
			if (!courses.length) return 'none';
			if (!w || !w.state.slot) return 'noslot';
			var hm = w.state.slot.slice(11), m = mealOf(hm);
			if (!m || !dinner || m.id !== dinner.id) return 'lunch';
			if (R.courseLast && tmin(hm) > tmin(R.courseLast)) return 'late';
			if (w.state.slot.slice(0, 10) < firstCourseDay()) return 'soon';
			return '';
		};
		var courseOk = function () { return courseWhy() === ''; };
		var hasAlcohol = courses.some(function (k) { return k.alcohol; });
		var cOpts = [{ value: 'seat', label: '席だけ（料理はお店で、お品書きから）' }];
		courses.forEach(function (k) { cOpts.push({ value: k.id, label: k.name + '　' + k.label }); });
		// ひらがな・カタカナ・英数字（全角も）と、空白・記号の一部だけ
		var platePattern = '^[ぁ-ゖァ-ヺー・ A-Za-z0-9Ａ-Ｚａ-ｚ０-９!?！？.&\'’♪-]{1,' + plateMax + '}$';
		var fields = [];
		if (courses.length) {
			fields.push(
				{ name: 'course', step: 'course', label: '席だけか、記念日のコースか', type: 'radio', required: true, options: cOpts, help: '記念日のコースは、ご来店の人数ぶんをご用意します。' + (hasAlcohol ? R.alcohol + 'お酒を召し上がらない方がご一緒のときは、記念日のコースでご予約いただき、乾杯のスパークリングはお店でご注文ください。' : '') },
				{ name: 'plate', step: 'course', label: 'メッセージプレート', type: 'radio', required: true, options: [{ value: 'no', label: 'なし' }, { value: 'yes', label: 'あり（コースに含みます）' }] },
				{ name: 'plateText', step: 'course', label: 'プレートに書く文字', type: 'text', required: true, placeholder: '例：Happy Birthday', pattern: platePattern, errorText: 'ひらがな・カタカナ・英数字で' + plateMax + '字までお書きください。漢字や絵文字は、お店でご相談ください。「ひとこと」の欄にお書きいただけます。', help: 'ひらがな・カタカナ・英数字で' + plateMax + '字まで。入れた文字が、下の見本の図に出ます。漢字や絵文字は、お店でご相談ください。' }
			);
		}
		fields.push(
			{ name: 'name', label: 'お名前', type: 'text', required: true, half: true, placeholder: '山田 花子', autocomplete: 'name' },
			{ name: 'kana', label: 'ふりがな', type: 'text', required: true, half: true, placeholder: 'やまだ はなこ' },
			{ name: 'tel', label: '電話番号', type: 'tel', required: true, half: true, placeholder: '00-0000-0000', autocomplete: 'tel' },
			{ name: 'email', label: 'メールアドレス', type: 'email', required: true, half: true, placeholder: 'example@example.com', autocomplete: 'email' },
			{ name: 'nigate', label: '苦手なもの（任意）', type: 'textarea', rows: 2, placeholder: '例：きのこが苦手です' },
			{ name: 'allergy', label: 'アレルギー（任意）', type: 'textarea', rows: 2, placeholder: '例：卵のアレルギーがあります', help: R.allergy || '' },
			{ name: 'note', label: 'ひとこと（任意）', type: 'textarea', rows: 3, placeholder: '到着が遅れそう、お祝いの席、など' }
		);
		var cLines = function (form) {
			var lines = [], total = 0;
			if (!courseOk() || !form || !w) return { lines: lines, total: 0 };
			var k = cById(form.course);
			if (k && k.price) { var n = w.state.qty || 1; lines.push({ label: k.name + ' × ' + n + '名', amount: k.price * n }); total = k.price * n; }
			return { lines: lines, total: total };
		};
		// 見積もりの明細（コースの段に出す）：コース×人数。プレートはコースに含むため、金額の行にしない
		window.froReserveEstimate = function (st) {
			var r = cLines(st.form);
			if (!r.lines.length) return null;
			return { lines: r.lines, total: r.total, note: st.form.plate === 'yes' ? 'メッセージプレートは、コースに含みます。' : '' };
		};
		var policy = (R.rules || []).join('\n');
		var cfg = {
			template: 'restaurant',
			title: kind === 'anniversary' ? '席と記念日のコースの予約' : '席の予約',
			subtitle: '日付、ランチかディナー、時間、人数をお選びください。' + (courses.length ? '記念日のコースは、' + (R.courseWhen || '') + 'に選べます。' : ''),
			services: [],
			steps: ['datetime', 'quantity', 'course', 'form', 'confirm'],
			stepLabels: { datetime: '日付と時間', quantity: '人数', course: 'コース', form: 'お名前と連絡先' },
			texts: {
				steps: { datetime: '日付と時間', quantity: '人数', course: 'コース', form: 'お名前と連絡先', confirm: '確認' },
				dateLabel: 'ご来店',
				remaining: '残り{n}',
				noSlots: 'この日は選べません。ほかの日をお選びください。',
				noDetails: '席だけのご予約として、このまま次へお進みください。'
			},
			quantity: { label: 'ご来店の人数', unit: '名', min: R.min || 1, max: R.max || 8, default: 2, consumesCapacity: false, help: 'おひとりでもご予約できます。' + (R.max || 8) + '名をこえるときは、お電話でご相談ください。' },
			pricing: { show: true, unit: 'perItem', taxLabel: '税込', currency: 'JPY' },
			business: { name: R.name, hours: R.hours, closedDates: R.closed || [], slotInterval: 30, defaultDuration: 30, capacity: R.groups || 4, capacityScope: 'global', leadTimeMinutes: R.sameDay || 0, maxDaysAhead: R.days || 60 },
			showRemaining: true,
			fields: fields,
			estimate: { fn: 'froReserveEstimate', title: 'お見積もり（見本）', totalLabel: '記念日のコースの合計', taxLabel: '税込' },
			policy: { text: policy, requireAgree: true, label: 'ご予約の決まりを確認しました', privacyUrl: R.privacy, privacyLabel: 'プライバシーポリシー' },
			theme: { primary: '#F2C94C', onPrimary: '#1E2219', accent: '#C4302B', background: '#FFFFFF', surface: '#FBF6EC', text: '#1E2219', muted: '#4D5245', border: '#CFC6B4', radius: 0, font: '"Murecho", "Hiragino Sans", sans-serif', fontUrl: '', headingFont: '"Zen Antique Soft", "Hiragino Mincho ProN", serif', headingFontUrl: '', maxWidth: 860, shadow: false },
			done: { title: 'ご予約を受け付けました（見本）', message: 'これは見本のため、予約は送信されず、お使いのブラウザの中だけに保存されています。実際のお店で使うときは、予約の一覧と自動返信メールに対応した仕組みにつなげます（別に設定が要ります）。' },
			demoNotice: false,
			launcher: { show: false },
			backend: { type: 'local', storeKey: 'farro-demo' }
		};
		w = window.ReserveKit.mount(rbox, cfg);
		if (w) {
			var S = w.state;
			w.money = yen;
			if (S.form && !S.form.course) S.form.course = 'seat';
			if (S.form && !S.form.plate) S.form.plate = 'no';
			S.meal = '';
			// 選んでいる時間帯（ランチ／ディナー）。時間を選んでいればその時間帯、まだなら空きのある最初の時間帯
			var curMeal = function (self) {
				if (self.state.slot && self.state.date && self.state.slot.slice(0, 10) === self.state.date) { var m = mealOf(self.state.slot.slice(11)); if (m) return m; }
				var cm = mealById(self.state.meal);
				if (cm) return cm;
				var all = self.slotsFor(self.state.date) || [];
				for (var i = 0; i < meals.length; i++) {
					if (all.some(function (x) { return x.available && meals[i].times.indexOf(x.time) !== -1; })) return meals[i];
				}
				return meals[0] || null;
			};
			var onlyMeal = null;
			var origSlotsFor = w.slotsFor;
			w.slotsFor = function (date) {
				var list = origSlotsFor.call(this, date);
				if (!onlyMeal) return list;
				return list.filter(function (x) { return onlyMeal.times.indexOf(x.time) !== -1; });
			};
			// 時間の欄：ランチ／ディナーのタブを出し、選んだ時間帯の時間だけを出す
			var origRS = w.rSlots;
			w.rSlots = function () {
				if (!this.state.date) return origRS.call(this);
				var all = origSlotsFor.call(this, this.state.date) || [];
				var cm = curMeal(this);
				var tabs = '<div class="rk-meals" role="group" aria-label="ランチかディナー" style="display:grid;grid-template-columns:repeat(' + Math.max(1, meals.length) + ',1fr);gap:6px;margin:0 0 10px">';
				var self = this;
				meals.forEach(function (m) {
					var has = all.some(function (x) { return m.times.indexOf(x.time) !== -1; });
					var ok = all.some(function (x) { return x.available && m.times.indexOf(x.time) !== -1; });
					var on = cm && cm.id === m.id;
					tabs += '<button type="button" data-meal="' + m.id + '" aria-pressed="' + (on ? 'true' : 'false') + '"' + (has ? '' : ' disabled') + ' style="font:inherit;padding:10px 6px;border:2px solid #1E2219;background:' + (on ? '#1E2219' : '#fff') + ';color:' + (on ? '#fff' : '#1E2219') + ';cursor:pointer;line-height:1.35' + (has ? '' : ';opacity:.45;cursor:not-allowed') + '"><b style="display:block">' + m.name + '</b><small>' + (has ? (ok ? m.first + '〜' + m.last : '満席') : '選べません') + '</small></button>';
				});
				tabs += '</div>';
				onlyMeal = cm;
				var h = origRS.call(this);
				onlyMeal = null;
				h = h.replace(/<p class="rk-slot-group">[\s\S]*?<\/p>/g, '').replace(/残り(\d+)/g, '残り$1組');
				var note = '<p class="rk-note" style="margin-top:8px;font-size:.85em">残り◯組は見本の表示です。同じ時間のご予約は' + (R.groups || 4) + '組までで、' + (R.groups || 4) + '組になると満席になります。</p>';
				return h.replace(/(<p class="rk-slots-head">[\s\S]*?<\/p>)/, '$1' + tabs) + note;
			};
			rbox.shadowRoot && rbox.shadowRoot.addEventListener('click', function (e) {
				var b = e.target.closest && e.target.closest('[data-meal]');
				if (!b || b.disabled) return;
				S.meal = b.getAttribute('data-meal');
				if (S.slot) { var m = mealOf(S.slot.slice(11)); if (!m || m.id !== S.meal) S.slot = null; }
				w.invalidate();
				w.render();
			});
			// 日付を替えたら、時間帯の選びをもどす
			var origClick = w.handleClick;
			w.handleClick = function (e) {
				var el = e.target.closest && e.target.closest('[data-act="day"]');
				if (el && el.getAttribute('data-v') !== this.state.date) this.state.meal = '';
				return origClick.call(this, e);
			};
			// 確認の欄：時刻は「ディナー 18:00 ご来店」の形。コースは人数ぶん。プレートの文字はそのまま（HTML にしない）
			var origRows = w.summaryRows;
			w.summaryRows = function (p) {
				var rows = origRows.call(this, p), self = this;
				rows.forEach(function (r) {
					if (r[0] === self.t.dateLabel && self.state.slot) { var m = mealOf(self.state.slot.slice(11)); r[1] = self.dateText(self.state.slot.slice(0, 10), true) + ' ' + (m ? m.name + ' ' : '') + self.state.slot.slice(11) + ' ご来店'; }
					if (r[0] === '席だけか、記念日のコースか') { var k = cById(self.state.form.course); r[1] = k ? k.name + '（' + self.state.qty + '名ぶん）' : '席だけ'; }
					if (r[0] === 'メッセージプレート') r[1] = self.state.form.plate === 'yes' ? 'あり（コースに含みます）' : 'なし';
				});
				return rows;
			};
			// コースの欄は、ディナー・ご来店日の2日前の日までのご予約のときだけ。プレートの欄はコースを選んだときだけ
			var origShown = w.fieldShown;
			w.fieldShown = function (f) {
				if (f.step === 'course' && !courseOk()) return false;
				if (f.name === 'plate' && (!this.state.form.course || this.state.form.course === 'seat')) return false;
				if (f.name === 'plateText' && (this.state.form.course === 'seat' || this.state.form.plate !== 'yes')) return false;
				return origShown.call(this, f);
			};
			var whyText = {
				lunch: 'ランチでは、記念日のコースは選べません。席だけのご予約として、このまま次へお進みください。',
				late: '記念日のコースは、ディナーの' + (R.courseLast || '') + 'までのご来店のときだけ選べます。席だけのご予約として、このまま次へお進みください。',
				soon: 'ご来店の日が近いため、記念日のコースは選べません。席だけのご予約として、このまま次へお進みください。記念日のコースは、' + (R.courseWhen || '') + 'に選べます。',
				noslot: '先に日付と時間をお選びください。',
				none: '席だけのご予約として、このまま次へお進みください。'
			};
			var origStep = w.rFieldStep;
			w.rFieldStep = function (st) {
				if (st === 'course') { var why = courseWhy(); this.t.noDetails = why ? whyText[why] : whyText.none; }
				return origStep.call(this, st);
			};
			var origInv = w.invalidate;
			w.invalidate = function () {
				if (this.state.form && (!courseOk() || !this.state.form.course)) { this.state.form.course = 'seat'; }
				if (this.state.form && this.state.form.course === 'seat') this.state.form.plate = 'no';
				return origInv.call(this);
			};
			// プレートの見本：<template id="plate-tpl"> の SVG を写して、入れた文字を textContent で入れる（HTML としては入れない）
			var tpl = doc.getElementById('plate-tpl');
			var putPlate = function () {
				var root = rbox.shadowRoot; if (!root) return;
				var inp = root.getElementById ? root.getElementById('rk-plateText') : root.querySelector('#rk-plateText');
				if (!inp) return;
				inp.setAttribute('maxlength', String(plateMax));
				inp.setAttribute('autocomplete', 'off');
				var box = inp.closest('.rk-field');
				var pv = box && box.querySelector('.fro-plate-pv');
				if (box && !pv && tpl && tpl.content) {
					pv = doc.createElement('div');
					pv.className = 'fro-plate-pv';
					pv.setAttribute('style', 'max-width:320px;margin:10px auto 0;text-align:center');
					pv.appendChild(tpl.content.cloneNode(true));
					var cap = doc.createElement('p');
					cap.setAttribute('style', 'font-size:.8em;margin:4px 0 0;color:#4D5245');
					cap.textContent = '見本の図です。文字の形は、手書きのため少し違います。';
					pv.appendChild(cap);
					box.appendChild(pv);
				}
				var tx = pv && pv.querySelector('[data-plate-text]');
				if (tx) {
					var v = String(S.form.plateText || '');
					tx.textContent = v;
					var n = Math.max(1, Array.from(v).length);
					var t = tx.parentNode; if (t && t.setAttribute) t.setAttribute('font-size', String(Math.min(30, Math.round(400 / (n * 0.95)))));
				}
			};
			var origRender = w.render;
			w.render = function (scroll) { var r = origRender.call(this, scroll); putPlate(); return r; };
			var origInput = w.handleInput;
			w.handleInput = function (e) {
				var el = e && e.target;
				var name = el && el.getAttribute ? el.getAttribute('data-field') : '';
				if (name === 'plateText') {
					var arr = Array.from(el.value || '');
					if (arr.length > plateMax) el.value = arr.slice(0, plateMax).join('');
				}
				var r = origInput.call(this, e);
				if (name === 'plateText') putPlate();
				if ((name === 'course' || name === 'plate') && e.type === 'change') {
					if (name === 'course' && this.state.form.course === 'seat') this.state.form.plate = 'no';
					this.render();
				}
				return r;
			};
			// 合計：席だけの予約は料理をお店で頼むため 0 円。記念日のコース×人数だけを足す
			w.total = function () { return cLines(this.state.form).total; };
			w.hasPrice = function () { return this.total() > 0; };
			if (typeof w.render === 'function') w.render();
		}
		// 幅の狭いスマホ（360px 前後）で日付の表がはみ出さないよう、部品の中の余白だけを詰める
		if (rbox.shadowRoot) {
			var fit = document.createElement('style');
			// 黄色（ボタンの色）は字に使わない：黄色の字になる所を、オリーブの黒とトマトの赤にする（コントラストのため）
			fit.textContent = '.rk-est h4,.rk-avatar,.rk-cand b{color:#1E2219}.rk-day .rk-mark,.rk-wday .rk-mark,.rk-privacy a,.rk-pay a{color:#A32520}.rk-stepper button:not(:disabled):hover,.rk-slot:not(:disabled):hover{color:#1E2219;border-color:#1E2219}.rk-est{border-color:#1E2219}.rk-input:focus{border-color:#1E2219}.rk-btn-primary{border:2px solid #1E2219}' + '@media (max-width: 420px){.rk{padding:12px}.rk-cal{padding:6px}.rk-grid{gap:2px}.rk-day{min-height:36px}.rk-card{padding:12px}.rk-choice{white-space:normal}.rk-slots{grid-template-columns:repeat(3,1fr)}}';
			rbox.shadowRoot.appendChild(fit);
		}
	}
})();
