/* おでんと燗酒 こよみ（架空のお店の見本）— 動きは控えめ：日めくりの札が一度だけめくれて現れる／升目が順に出る／フェード（GSAP なし・reduced-motion では止める） */
(function () {
	'use strict';
	var doc = document, html = doc.documentElement, body = doc.body;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var shot = html.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);
	if (shot) html.classList.add('is-shot');
	var pad = function (n) { return (n < 10 ? '0' : '') + n; };
	var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };

	// 確かめ用：?koyomi=YYYY-MM-DD で「今日」をその日にする（節気と季節の色の表示だけ。予約には使わない）
	var today0 = new Date();
	var qm = /[?&]koyomi=(\d{4})-(\d{2})-(\d{2})/.exec(location.search);
	if (qm) today0 = new Date(+qm[1], +qm[2] - 1, +qm[3], 12, 0, 0);

	// 行ごとに順番を振る（升目の行）
	doc.querySelectorAll('.reveal-stagger').forEach(function (list) {
		Array.prototype.forEach.call(list.children, function (el, i) { el.style.setProperty('--i', i); });
	});
	doc.querySelectorAll('.fv__line').forEach(function (el, i) { el.style.setProperty('--i', i); });
	doc.querySelectorAll('.counter-map__seat').forEach(function (el, i) { el.style.setProperty('--i', i); });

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

	// 暦：見ている人の端末の日付で節気を選び直し、日めくりの札・升目・季節の色・季節の一品を書きかえる
	var K = window.KYM_KOYOMI;
	if (K && K.list && K.list.length) {
		var md = ymd(today0).slice(5);
		var idx = K.list.length - 1;
		K.list.forEach(function (row, i) { if (row.start <= md) idx = i; });
		var s = K.list[idx], next = K.list[(idx + 1) % K.list.length];
		var mdText = function (st) { return (+st.slice(0, 2)) + '月' + (+st.slice(3, 5)) + '日'; };
		var set = function (key, val) { doc.querySelectorAll('[data-sekki="' + key + '"]').forEach(function (el) { el.textContent = val; }); };
		set('name', s.name); set('name2', s.name); set('yomi', s.yomi); set('word', s.word); set('season', s.season);
		set('from', mdText(s.start)); set('next', next.name); set('nextFrom', mdText(next.start));
		if (s.color) html.style.setProperty('--season', s.color);
		var names = ['日', '月', '火', '水', '木', '金', '土'];
		var setDay = function (k, v) { doc.querySelectorAll('[data-day="' + k + '"]').forEach(function (el) { el.textContent = v; }); };
		setDay('y', today0.getFullYear()); setDay('m', today0.getMonth() + 1); setDay('d', today0.getDate()); setDay('w', names[today0.getDay()] + '曜');
		var box = doc.querySelector('[data-season-item]');
		if (box && K.items) {
			var it = K.items[s.name] || null;
			var q = function (k) { return box.querySelector('[data-season="' + k + '"]'); };
			var has = q('has'), none = q('none'), ph = q('photo');
			if (it) {
				if (q('name')) q('name').textContent = it.name;
				if (q('price')) q('price').textContent = it.price;
				if (q('short')) q('short').textContent = it.short;
				if (q('link')) q('link').setAttribute('href', it.url);
				if (ph && it.photo) {
					if (ph.getAttribute('src') !== it.photo) { ph.removeAttribute('srcset'); ph.removeAttribute('sizes'); ph.setAttribute('src', it.photo); }
					ph.setAttribute('alt', it.alt || '');
					ph.parentNode.hidden = false;
				} else if (ph) ph.parentNode.hidden = true;
				if (has) has.hidden = false;
				if (none) none.hidden = true;
			} else {
				if (has) has.hidden = true;
				if (none) none.hidden = false;
				if (ph) ph.parentNode.hidden = true;
			}
		}
	}

	// おでんの種の升目：押すと説明の吹き出しが出る（ほかは閉じる・Esc と外を押すと閉じる）
	doc.querySelectorAll('[data-tane]').forEach(function (bx) {
		var btns = bx.querySelectorAll('.tane__btn');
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
		doc.addEventListener('click', function (e) { if (!bx.contains(e.target)) closeAll(null); });
		doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(null); });
	});

	// 燗の温度の物差し：目盛りを押すと、その温度の説明に替わる
	doc.querySelectorAll('[data-kan]').forEach(function (bx) {
		var btns = bx.querySelectorAll('.kan__btn');
		var texts = bx.querySelectorAll('.kan__text');
		btns.forEach(function (b) {
			b.addEventListener('click', function () {
				var i = b.getAttribute('data-i');
				btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
				texts.forEach(function (t) { t.hidden = t.getAttribute('data-i') !== i; });
			});
		});
	});

	// 本日の営業の札：時間帯ごとに「これから・営業中・終わりました・お休み」を出し、次はいつかを1行で
	var today = doc.getElementById('today');
	if (today) {
		var ranges = [], closed = [];
		try { ranges = JSON.parse(today.getAttribute('data-ranges') || '[]'); closed = JSON.parse(today.getAttribute('data-closed') || '[]'); } catch (e) {}
		var now = new Date();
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

	// カウンターの予約（ReserveKit・二部制。見本ではブラウザの中だけに保存）
	var rbox = doc.getElementById('reserve-kit');
	if (rbox && window.ReserveKit && window.KYM_RESERVE) {
		var R = window.KYM_RESERVE;
		var kind = rbox.getAttribute('data-reserve') || 'page';
		var yen = function (n) { return String(R.yen || '{n}円').replace('{n}', Number(n || 0).toLocaleString('ja-JP')); };
		var parts = R.parts || [];
		var kondate = R.kondate || [];
		var lead = R.kondateLead || 1;
		var partById = function (id) { for (var i = 0; i < parts.length; i++) if (parts[i].id === id) return parts[i]; return null; };
		var partByTime = function (t) { for (var i = 0; i < parts.length; i++) if (parts[i].times[0] === t) return parts[i]; return null; };
		var dl = String(R.deadline || '16:00').split(':');
		var dlMin = (+dl[0]) * 60 + (+dl[1] || 0);
		var todayYmd = function () { return ymd(new Date()); };
		// 当日の席の予約は、締め切り（16:00）を過ぎたら受け付けない
		var pastDeadline = function (date) { var n = new Date(); return date === todayYmd() && n.getHours() * 60 + n.getMinutes() >= dlMin; };
		// 季節の献立は、ご来店の日が「今日から lead 日あと」以降のときだけ（前日までのご予約）
		var kondateFirstDay = function () { var t = new Date(); return ymd(new Date(t.getFullYear(), t.getMonth(), t.getDate() + lead)); };
		var w = null;
		var kondateOk = function () { return !!(w && w.state.slot && w.state.slot.slice(0, 10) >= kondateFirstDay()); };
		var kById = function (id) { for (var i = 0; i < kondate.length; i++) if (kondate[i].id === id) return kondate[i]; return null; };
		var hasAlcohol = kondate.some(function (k) { return k.alcohol; });
		var kOpts = [{ value: 'seat', label: '席だけ（料理はお店で、お品書きから）' }];
		kondate.forEach(function (k) { kOpts.push({ value: k.id, label: k.name + '　' + k.label }); });
		var fields = [];
		if (kondate.length) {
			fields.push({ name: 'kondate', step: 'kondate', label: '席だけか、季節の献立か', type: 'radio', required: true, options: kOpts, help: '季節の献立は、ご来店の人数ぶんをご用意します。' + (hasAlcohol ? R.alcohol : '') });
		}
		fields.push(
			{ name: 'name', label: 'お名前', type: 'text', required: true, half: true, placeholder: '山田 花子', autocomplete: 'name' },
			{ name: 'kana', label: 'ふりがな', type: 'text', required: true, half: true, placeholder: 'やまだ はなこ' },
			{ name: 'tel', label: '電話番号', type: 'tel', required: true, half: true, placeholder: '00-0000-0000', autocomplete: 'tel' },
			{ name: 'email', label: 'メールアドレス', type: 'email', required: true, half: true, placeholder: 'example@example.com', autocomplete: 'email' },
			{ name: 'nigate', label: '苦手なもの（任意）', type: 'textarea', rows: 2, placeholder: '例：練り物が苦手です' },
			{ name: 'allergy', label: 'アレルギー（任意）', type: 'textarea', rows: 2, placeholder: '例：卵のアレルギーがあります', help: R.allergy || '' },
			{ name: 'note', label: 'ひとこと（任意）', type: 'textarea', rows: 3, placeholder: '到着が遅れそう、お祝いの席、など' }
		);
		var kLines = function (form) {
			var lines = [], total = 0;
			if (!kondateOk() || !form || !w) return { lines: lines, total: 0 };
			var k = kById(form.kondate);
			if (k && k.price) { var n = w.state.qty || 1; lines.push({ label: k.name + ' × ' + n + '名', amount: k.price * n }); total = k.price * n; }
			return { lines: lines, total: total };
		};
		// 見積もりの明細（献立の段に出す）：献立×人数・お通し
		window.kymReserveEstimate = function (st) {
			var r = kLines(st.form);
			if (!r.lines.length) return null;
			return { lines: r.lines, total: r.total, note: R.otoshi };
		};
		var policy = (R.rules || []).join('\n');
		var cfg = {
			template: 'restaurant',
			title: kind === 'kondate' ? 'カウンターと季節の献立の予約' : 'カウンターの予約',
			subtitle: '部と人数、日付をお選びください。' + (R.leadText || '前日まで') + 'のご予約なら、季節の献立も選べます。',
			services: parts,
			serviceSelect: 'single',
			serviceStyle: 'list',
			steps: ['service', 'quantity', 'datetime', 'kondate', 'form', 'confirm'],
			stepLabels: { service: '部', quantity: '人数', datetime: '日付', kondate: '献立', form: 'お名前と連絡先' },
			texts: {
				steps: { service: '部', quantity: '人数', datetime: '日付', kondate: '献立', form: 'お名前と連絡先', confirm: '確認' },
				selectFirst: '先に部をお選びください',
				emptyServices: '部の情報がまだありません。',
				dateLabel: 'ご来店',
				noSlots: 'この日は選べません。ほかの日をお選びください。',
				noDetails: '席だけのご予約として、このまま次へお進みください。'
			},
			quantity: { label: 'ご来店の人数', unit: '名', min: R.min || 1, max: R.max || 4, default: R.min || 1, consumesCapacity: true, help: 'おひとりでもご予約できます。' + (R.max || 4) + '名をこえるときは、お電話でご相談ください。' },
			pricing: { show: true, unit: 'perItem', taxLabel: '税込', currency: 'JPY' },
			business: { name: R.name, hours: R.hours, closedDates: R.closed || [], slotInterval: 15, defaultDuration: 120, capacity: R.seats || 10, capacityScope: 'global', leadTimeMinutes: 0, maxDaysAhead: R.days || 45 },
			showRemaining: true,
			fields: fields,
			estimate: { fn: 'kymReserveEstimate', title: 'お見積もり（見本）', totalLabel: '季節の献立の合計', taxLabel: '税込' },
			policy: { text: policy, requireAgree: true, label: 'ご予約の決まりを確認しました', privacyUrl: R.privacy, privacyLabel: 'プライバシーポリシー' },
			theme: { primary: '#B8344B', onPrimary: '#FFFFFF', accent: '#2B2238', background: '#FFFFFF', surface: '#F5EFEC', text: '#2B2238', muted: '#574D64', border: '#CDBFB9', radius: 0, font: '"IBM Plex Sans JP", "Hiragino Sans", sans-serif', fontUrl: '', headingFont: '"Zen Old Mincho", "Hiragino Mincho ProN", serif', headingFontUrl: '', maxWidth: 860, shadow: false },
			done: { title: 'ご予約を受け付けました（見本）', message: 'これは見本のため、予約は送信されず、お使いのブラウザの中だけに保存されています。実際のお店で使うときは、予約の一覧と自動返信メールに対応した仕組みにつなげます（別に設定が要ります）。' },
			demoNotice: false,
			launcher: { show: false },
			backend: { type: 'local', storeKey: 'koyomi-demo' }
		};
		w = window.ReserveKit.mount(rbox, cfg);
		if (w) {
			// 合計などの価格の形を、サイトのほかの所（kym_format_price() の形：5,500円）にそろえる
			w.money = yen;
			if (w.state && w.state.form && !w.state.form.kondate) w.state.form.kondate = 'seat';
			var label = function (start) { var p = start ? partByTime(start.slice(11)) : null; return p ? p.label : (start ? start.slice(11) : ''); };
			// 部のカードには、長さ（分）を出さない（入店と終わりの時刻を出しているため）
			var origSvc = w.rServices;
			w.rServices = function () { return origSvc.call(this).replace(/<span>\d+分<\/span>/g, ''); };
			// 当日の締め切りを過ぎた日は、時間の候補を出さない
			var origSlots = w.slotsFor;
			w.slotsFor = function (date) { return pastDeadline(date) ? [] : origSlots.call(this, date); };
			var origDay = w.dayInfo;
			w.dayInfo = function (date) { return pastDeadline(date) ? { status: 'out' } : origDay.call(this, date); };
			// 時間の表示は、部の名前にそろえる（例：第一部 17:30〜19:45）
			var origRS = w.rSlots;
			w.rSlots = function () {
				return origRS.call(this).replace(/(data-act="slot" data-v="(\d{4}-\d{2}-\d{2}T(\d{2}:\d{2}))"[^>]*>)\d{2}:\d{2}/g, function (m0, a, st) { return a + label(st); }).replace(/残り(\d+)名/g, '残り$1席');
			};
			var origRows = w.summaryRows;
			w.summaryRows = function (p) {
				var rows = origRows.call(this, p), self = this;
				rows.forEach(function (r) {
					if (r[0] === self.t.dateLabel && self.state.slot) r[1] = self.dateText(self.state.slot.slice(0, 10), true) + ' ' + label(self.state.slot);
					if (r[0] === '席だけか、季節の献立か') { var k = kById(self.state.form.kondate); r[1] = k ? k.name + '（' + self.state.qty + '名ぶん）' : '席だけ'; }
				});
				return rows;
			};
			var origMini = w.rMini;
			w.rMini = function () {
				var h = origMini.call(this);
				var p = this.state.slot ? partByTime(this.state.slot.slice(11)) : null;
				if (p) h = h.replace(' ' + this.state.slot.slice(11), ' ' + p.tag);
				return h;
			};
			// 献立の欄は、前日までのご予約のときだけ出す
			var origShown = w.fieldShown;
			w.fieldShown = function (f) {
				if (f.step === 'kondate' && !kondateOk()) return false;
				return origShown.call(this, f);
			};
			var origStep = w.rFieldStep;
			w.rFieldStep = function (st) {
				if (st === 'kondate') {
					this.t.noDetails = kondateOk()
						? '席だけのご予約として、このまま次へお進みください。'
						: 'ご来店の日が近いため、季節の献立は選べません。席だけのご予約として、このまま次へお進みください。季節の献立は、ご来店の' + (R.leadText || '前日まで') + 'のご予約のときだけ選べます。';
				}
				return origStep.call(this, st);
			};
			var origInv = w.invalidate;
			w.invalidate = function () {
				if (this.state.form && (!kondateOk() || !this.state.form.kondate)) this.state.form.kondate = 'seat';
				return origInv.call(this);
			};
			// 献立を選んだとき、見積もりの欄がまだ無ければ（席だけから替えたとき）、画面を描き直して出す
			var origInput = w.handleInput;
			w.handleInput = function (e) {
				var r = origInput.call(this, e);
				if (e && e.target && e.target.getAttribute && e.target.getAttribute('data-field') === 'kondate') this.render();
				return r;
			};
			// 合計：席だけの予約は料理をお店で頼むため 0 円。季節の献立×人数だけを足す
			w.total = function () { return kLines(this.state.form).total; };
			w.hasPrice = function () { return this.total() > 0; };
			if (typeof w.render === 'function') w.render();
		}
		// 幅の狭いスマホ（360px 前後）で日付の表がはみ出さないよう、部品の中の余白だけを詰める
		if (rbox.shadowRoot) {
			var fit = document.createElement('style');
			fit.textContent = '@media (max-width: 420px){.rk{padding:12px}.rk-cal{padding:6px}.rk-grid{gap:2px}.rk-day{min-height:36px}.rk-card{padding:12px}.rk-choice{white-space:normal}}';
			rbox.shadowRoot.appendChild(fit);
		}
	}
})();
