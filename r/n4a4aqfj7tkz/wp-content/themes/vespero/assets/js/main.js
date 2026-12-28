/* リストランテ ヴェスペロ（架空のお店の見本）— 動きは控えめ：ワイングラスが満ちるローディング／空の帯がスクロールでわずかに夜の色へ／罫が中央から一度だけ引かれる／フェード（GSAP なし・reduced-motion では止める） */
(function () {
	'use strict';
	var doc = document, html = doc.documentElement, body = doc.body;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var shot = html.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);
	if (shot) html.classList.add('is-shot');
	var pad = function (n) { return (n < 10 ? '0' : '') + n; };
	var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
	var toMin = function (t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); };
	var wn = ['日', '月', '火', '水', '木', '金', '土'];
	var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

	// 確かめ用：?vespero=YYYY-MM-DD（または YYYY-MM-DDTHH:MM）で「いま」をその日時にする（本日の営業の札だけ。予約には使わない）
	var today0 = new Date();
	var qm = /[?&]vespero=(\d{4})-(\d{2})-(\d{2})(?:T(\d{2})(?::|%3A)(\d{2}))?/i.exec(location.search);
	if (qm) today0 = new Date(+qm[1], +qm[2] - 1, +qm[3], qm[4] ? +qm[4] : 12, qm[5] ? +qm[5] : 0, 0);

	doc.querySelectorAll('.reveal-stagger').forEach(function (list) {
		Array.prototype.forEach.call(list.children, function (el, i) { el.style.setProperty('--i', i); });
	});
	doc.querySelectorAll('.fv__line').forEach(function (el, i) { el.style.setProperty('--i', i); });

	if (shot || reduce) body.classList.add('is-ready');
	else requestAnimationFrame(function () { setTimeout(function () { body.classList.add('is-ready'); }, 650); });

	// スクロールで出す（1回だけ）
	var targets = doc.querySelectorAll('.reveal, .reveal-stagger, .glasses, .chips-demo');
	var show = function (el) { el.classList.add('is-in'); };
	if (shot || reduce || !('IntersectionObserver' in window)) {
		targets.forEach(show);
	} else {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
		targets.forEach(function (el) { io.observe(el); });
	}

	// 空の帯：スクロールで、わずかに夜の色へ（最大 0.45。reduced-motion とスクリーンショットでは動かさない）
	var skies = doc.querySelectorAll('.fv__sky, .page-hero__sky');
	var skyTick = false;
	var setSky = function () {
		skyTick = false;
		var h = window.innerHeight || 800;
		var p = Math.max(0, Math.min(1, window.scrollY / (h * 0.9)));
		skies.forEach(function (s) { s.style.setProperty('--night', (p * 0.45).toFixed(3)); });
	};

	// ヘッダー：少し下がったら細い線。スマホの下の固定ボタン（予約の欄が見えているときは隠す）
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
		if (skies.length && !reduce && !shot && !skyTick) { skyTick = true; requestAnimationFrame(setSky); }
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

	var parse = function (el, name, def) { try { return JSON.parse(el.getAttribute(name) || ''); } catch (e) { return def; } };

	// 本日の営業の札：ランチとディナーごとに「これから・営業中・終わりました・お休み」を出し、次はいつかを1行で
	var today = doc.getElementById('today');
	if (today) {
		var ranges = parse(today, 'data-ranges', []), closed = parse(today, 'data-closed', []);
		var now = today0;
		var dayRanges = function (d) { return closed.indexOf(ymd(d)) !== -1 ? [] : (ranges[d.getDay()] || []); };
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
					return (i === 1 ? 'あす' : (d.getMonth() + 1) + '/' + d.getDate() + '（' + wn[d.getDay()] + '）') + ' ' + rs[0].label + ' ' + trim0(rs[0].from) + '〜';
				}
				return '';
			};
			var dateHead = (now.getMonth() + 1) + '/' + now.getDate() + '（' + wn[now.getDay()] + '）';
			if (openNow) msg = dateHead + ' いま' + openNow.label + 'の営業中・' + trim0(openNow.to) + 'まで';
			else if (later) msg = dateHead + ' 次は ' + later.label + ' ' + trim0(later.from) + '〜';
			else if (todays.length) msg = dateHead + ' 本日の営業は終わりました・次は ' + nextDay();
			else msg = dateHead + ' 本日はお休みです・次は ' + nextDay();
			today.classList.toggle('is-open', !!openNow);
			if (status && msg) status.textContent = msg;
		}
	}

	// 小さな皿の絵（PHP の vsp_plate_svg() と同じ。入力された文字は入れない）
	var plateSVG = '<svg class="plate-mark" viewBox="0 0 40 22" aria-hidden="true"><path d="M2 12h36" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M7 12l3 6h20l3-6" stroke="currentColor" stroke-width="1.3" fill="none" stroke-linejoin="round"/><path d="M14 12c0-3.5 2.6-6 6-6s6 2.5 6 6" fill="#E7C3A6" stroke="currentColor" stroke-width="1.1"/></svg>';

	// 食の好みのチップの見本（押すと、選んだ数の小さな皿の絵が並ぶ。送信はしない）
	doc.querySelectorAll('[data-chips-demo]').forEach(function (box) {
		var row = box.querySelector('[data-plates]'), cnt = box.querySelector('[data-count]');
		var upd = function () {
			var n = box.querySelectorAll('.chip[aria-pressed="true"]').length;
			if (row) row.innerHTML = new Array(n + 1).join(plateSVG);
			if (cnt) cnt.textContent = n ? n + 'つ選んでいます' : 'まだ選んでいません';
		};
		box.addEventListener('click', function (e) {
			var c = e.target.closest && e.target.closest('.chip');
			if (!c) return;
			c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
			upd();
		});
	});

	// グラスの絵（PHP の vsp_glass_svg() と同じ描き方。入力された文字は入れない）
	var gid = 0;
	var glassSVG = function (color, sparkling, i) {
		var id = 'vg' + (++gid);
		var bub = sparkling ? '<g class="glass__bubbles" fill="#FFF8E6"><rect x="27" y="40" width="2" height="2"/><rect x="34" y="33" width="2" height="2"/><rect x="31" y="46" width="1.6" height="1.6"/></g>' : '';
		return '<svg class="glass" viewBox="0 0 60 120" aria-hidden="true" style="--i:' + (i || 0) + '"><defs><clipPath id="' + id + '"><path d="M14 10h32l-1.5 26a14.5 14.5 0 0 1-29 0z"/></clipPath></defs>'
			+ (color ? '<g clip-path="url(#' + id + ')"><rect class="glass__wine" x="10" y="24" width="40" height="40" fill="' + esc(color) + '"/>' + bub + '</g>' : '')
			+ '<path d="M14 10h32l-1.5 26a14.5 14.5 0 0 1-29 0z" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M30 51v52M18 108h24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
	};

	// コースの予約（ReserveKit。見本ではブラウザの中だけに保存）
	// 流れ：日付 → ランチかディナー → 入店の時間 → 人数 → コースとペアリング → 苦手なものと記念日 → お名前と連絡先 → 確認
	var rbox = doc.getElementById('reserve-kit');
	if (rbox && window.ReserveKit && window.VSP_RESERVE) {
		var R = window.VSP_RESERVE;
		var yen = function (n) { return String(R.yen || '{n}円').replace('{n}', Number(n || 0).toLocaleString('ja-JP')); };
		var meals = R.meals || [];
		var courses = R.courses || [];
		var pairings = R.pairings || [];
		var minP = Number(R.min) || 2, maxP = Number(R.max) || 6;
		var lead = Number(R.lead) || 0;
		var sel = { meal: '', course: '', pair: [], chips: [], other: '', occ: (R.occasions || ['なし'])[0] || 'なし' };
		var w = null;

		var mealById = function (id) { for (var i = 0; i < meals.length; i++) if (meals[i].id === id) return meals[i]; return null; };
		var mealOfTime = function (hm) { for (var i = 0; i < meals.length; i++) if (meals[i].times.indexOf(hm) !== -1) return meals[i]; return null; };
		var mealsOn = function (date) {
			var wd = new Date(date + 'T00:00:00').getDay();
			return meals.filter(function (m) { return (m.days || []).indexOf(wd) !== -1; });
		};
		var courseById = function (id) { for (var i = 0; i < courses.length; i++) if (courses[i].id === id) return courses[i]; return null; };
		var pairById = function (id) { for (var i = 0; i < pairings.length; i++) if (pairings[i].id === id) return pairings[i]; return null; };
		var pairOk = function (p) { return !!p && (!(p.only || []).length || p.only.indexOf(sel.course) !== -1); };
		var pairsNow = function () { return pairings.filter(pairOk); };
		var wbr = function (t) { return esc(t).replace(/の/g, 'の<wbr>').replace(/（/g, '<wbr>（'); };
		var syncPairOk = function () { sel.pair = sel.pair.map(function (id) { return id && pairOk(pairById(id)) ? id : ''; }); };
		var coursesFor = function (mid) { return courses.filter(function (c) { return (c.meals || []).indexOf(mid) !== -1; }); };
		var qty = function () { return w ? w.state.qty : minP; };
		// いちばん早く予約できる日（ご来店の◯日前の日まで）
		var minDate = function () { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + lead); return ymd(d); };
		var dateOf = function () { return w && w.state.slot ? w.state.slot.slice(0, 10) : (w ? w.state.date : ''); };

		// 同じ日・同じ時間帯（ランチ／ディナー）の、予約された人数の合計
		var usedFor = function (self, date, meal) {
			var n = 0;
			(self.state.bookings || []).forEach(function (bk) {
				var st = String(bk.start || '');
				if (st.slice(0, 10) !== date) return;
				var m = mealOfTime(st.slice(11, 16));
				if (m && m.id === meal.id) n += Number(bk.count) || 1;
			});
			return n;
		};
		// いまの入店の時間で、何名まで選べるか
		var allowed = function () {
			if (!w || !w.state.slot) return maxP;
			var list = w.slotsFor(w.state.slot.slice(0, 10));
			for (var i = 0; i < list.length; i++) if (list[i].start === w.state.slot) return Math.max(0, Math.min(maxP, list[i].remaining));
			return 0;
		};
		var syncPair = function () {
			var n = qty();
			while (sel.pair.length < n) sel.pair.push('');
			sel.pair.length = n;
		};
		var syncCourse = function () {
			var m = w && w.state.slot ? mealOfTime(w.state.slot.slice(11, 16)) : null;
			var list = m ? coursesFor(m.id) : [];
			if (!list.some(function (c) { return c.id === sel.course; })) sel.course = list.length === 1 ? list[0].id : '';
			syncPairOk();
		};
		var dislikesText = function () { return sel.chips.concat(sel.other.trim() ? ['その他：' + sel.other.trim()] : []).join('、'); };
		var pairText = function () {
			return sel.pair.map(function (id, i) { var p = pairById(id); return (i + 1) + '人目：' + (p ? p.name : 'なし'); }).join('\n');
		};
		var total = function () {
			var c = courseById(sel.course), t = c ? c.price * qty() : 0;
			sel.pair.forEach(function (id) { var p = pairById(id); if (p) t += p.price; });
			return t;
		};

		window.vspReserveEstimate = function () {
			var c = courseById(sel.course);
			if (!c) return null;
			var lines = [{ label: c.name + ' × ' + qty() + '名', amount: c.price * qty() }];
			pairings.forEach(function (p) {
				var n = sel.pair.filter(function (x) { return x === p.id; }).length;
				if (n) lines.push({ label: p.name + ' × ' + n + '名', amount: p.price * n });
			});
			return { lines: lines, total: total(), note: (R.pay || '') + (R.price ? '\n' + R.price : '') };
		};

		var cfg = {
			template: 'restaurant',
			title: 'コースのご予約',
			subtitle: '日付と時間、人数、コースとペアリング、苦手なものと記念日、お名前と連絡先の順に進みます。',
			services: [],
			steps: ['datetime', 'quantity', 'course', 'likes', 'form', 'confirm'],
			stepLabels: { datetime: '日付と時間', quantity: '人数', course: 'コースとペアリング', likes: '苦手なものと記念日', form: 'お名前と連絡先' },
			texts: {
				steps: { datetime: '日付と時間', quantity: '人数', course: 'コースとペアリング', likes: '苦手なものと記念日', form: 'お名前と連絡先', confirm: '確認' },
				dateLabel: 'ご来店',
				remaining: '残り{n}',
				noSlots: 'この日は、ご予約できる時間がありません。ほかの日をお選びください。',
				submit: 'この内容で予約する',
				noDetails: 'このまま次へお進みください。',
				legend: '休＝お休み　少＝残りわずか　満＝満席'
			},
			calendarStyle: 'month',
			autoAdvance: false,
			quantity: { label: '人数', unit: '名', min: minP, max: maxP, default: minP, consumesCapacity: true },
			pricing: { show: true, unit: 'perPerson', taxLabel: '税込', currency: 'JPY' },
			business: { name: R.name, hours: R.hours, closedDates: R.closed || [], slotInterval: 30, defaultDuration: 30, capacity: 99, capacityScope: 'global', leadTimeMinutes: 0, maxDaysAhead: R.days || 60 },
			showRemaining: true,
			showMarks: true,
			fields: [
				{ name: 'course', step: 'course', label: 'コース', type: 'hidden' },
				{ name: 'pairing', step: 'course', label: 'ペアリング', type: 'hidden' },
				{ name: 'dislikes', step: 'likes', label: '苦手なもの', type: 'hidden' },
				{ name: 'occasion', step: 'likes', label: '記念日', type: 'hidden' },
				{ name: 'name', label: 'お名前', type: 'text', required: true, half: true, placeholder: '山田 花子', autocomplete: 'name' },
				{ name: 'kana', label: 'ふりがな', type: 'text', required: true, half: true, placeholder: 'やまだ はなこ' },
				{ name: 'tel', label: '電話番号', type: 'tel', required: true, half: true, placeholder: '00-0000-0000', autocomplete: 'tel' },
				{ name: 'email', label: 'メールアドレス', type: 'email', required: true, half: true, placeholder: 'example@example.com', autocomplete: 'email' },
				{ name: 'allergy', label: 'アレルギー（任意）', type: 'textarea', rows: 2, placeholder: '例：えびとかにのアレルギーがあります', help: R.allergy || '詳しくはお電話でご相談ください。' },
				{ name: 'note', label: 'ひとこと（任意）', type: 'textarea', rows: 3, placeholder: '例：窓ぎわの席だとうれしいです' }
			],
			estimate: { fn: 'vspReserveEstimate', title: 'お見積もり（見本）', totalLabel: '合計', taxLabel: '税込' },
			policy: { title: 'ご予約の決まり', text: (R.rules || []).join('\n'), requireAgree: true, label: 'ご予約の決まりを確認しました', privacyUrl: R.privacy, privacyLabel: 'プライバシーポリシー' },
			theme: { primary: '#4B1A28', onPrimary: '#F4EFE8', accent: '#4B1A28', background: '#F6F2EC', surface: '#EDE8E1', text: '#2A1E22', muted: '#5E5056', border: '#CBBDB0', radius: 2, font: '"M PLUS 1", "Hiragino Sans", sans-serif', fontUrl: '', headingFont: '"Shippori Mincho B1", "Hiragino Mincho ProN", serif', headingFontUrl: '', maxWidth: 860, shadow: false },
			done: { title: 'ご予約を受け付けました（見本）', message: 'これは見本のため、予約は送信されず、お使いのブラウザの中だけに保存されています。実際のお店で使うときは、予約の一覧と自動返信メールに対応した仕組みにつなげます。' },
			demoNotice: false,
			launcher: { show: false },
			backend: { type: 'local', storeKey: 'vespero-reserve' },
			onSubmit: function (p) {
				p.count = qty(); p.quantity = qty(); p.quantityLabel = '人数'; p.quantityUnit = '名';
				p.total = total();
				return p;
			}
		};
		w = window.ReserveKit.mount(rbox, cfg);
		if (w) {
			w.money = yen;
			var origSlotsFor = w.slotsFor;
			// 入店の時間：同じ日の同じ時間帯の人数の合計で、残りを出す（ディナーは16名・ランチは12名で満席）
			w.slotsFor = function (date) {
				if (date < minDate()) return [];
				var list = origSlotsFor.call(this, date) || [];
				var self = this, need = Math.max(minP, this.state.qty || minP);
				list.forEach(function (x) {
					var m = mealOfTime(x.time);
					if (!m) { x.remaining = 0; x.available = false; return; }
					x.meal = m.id;
					x.capacity = m.seats;
					x.remaining = m.seats - usedFor(self, date, m);
					x.available = x.remaining >= need;
				});
				return list.filter(function (x) { return !!x.meal; });
			};
			// カレンダーの印は文字だけ（休・少・満）
			w.mark = function (info) {
				if (info.status === 'closed') return '休';
				if (info.status === 'full') return '満';
				if (info.status === 'open' && info.ratio <= 0.25) return '少';
				return '';
			};
			// 最初に開く月は、いちばん早く予約できる日の月
			var origDayInfo = w.dayInfo;
			w.dayInfo = function (date) {
				var d0 = new Date(); d0.setHours(0, 0, 0, 0);
				if (date >= ymd(d0) && date < minDate()) return { status: 'past' };
				return origDayInfo.call(this, date);
			};
			// 最初に開く月は、いちばん早く予約できる日の月（年末年始で空く月を飛ばす）
			if (!w.state.date) {
				var d1 = new Date(minDate() + 'T00:00:00');
				for (var k = 0; k < (Number(R.days) || 60); k++) {
					var dk = ymd(new Date(d1.getFullYear(), d1.getMonth(), d1.getDate() + k));
					if (w.dayInfo(dk).status === 'open') { w.state.calMonth = dk.slice(0, 8) + '01'; break; }
				}
			}
			// 時間の欄：ランチとディナーを切り替えるボタンと、30分ごとの入店の時間。残りは「見本の表示」
			w.rSlots = function () {
				var s = this.state;
				if (!s.date) return '<p class="rk-hint">ご来店の日をお選びください。' + esc(R.leadText ? 'ご予約は、' + R.leadText + 'です。' : '') + '</p>';
				var list = this.slotsFor(s.date);
				var head = '<p class="rk-slots-head">' + esc(this.dateText(s.date)) + '</p>';
				if (!list.some(function (x) { return x.available; })) return head + '<p class="rk-hint">' + esc(this.t.noSlots) + '</p>';
				var on = mealsOn(s.date).filter(function (m) { return list.some(function (x) { return x.meal === m.id; }); });
				if (s.slot && s.slot.slice(0, 10) === s.date) { var sm = mealOfTime(s.slot.slice(11, 16)); if (sm) sel.meal = sm.id; }
				if (!on.some(function (m) { return m.id === sel.meal; })) {
					var d = on.filter(function (m) { return m.id === 'dinner'; })[0] || on[0];
					sel.meal = d ? d.id : '';
				}
				var h = head + '<div class="vsp-meals" role="group" aria-label="ランチかディナー">';
				meals.forEach(function (m) {
					var ok = on.some(function (x) { return x.id === m.id; });
					h += '<button type="button" class="vsp-meal-btn" data-vsp="meal" data-v="' + esc(m.id) + '" aria-pressed="' + (sel.meal === m.id) + '"' + (ok ? '' : ' disabled') + '><b>' + esc(m.name) + '</b><small>' + esc(ok ? '入店 ' + m.first + '〜' + m.last : 'この日はお休み') + '</small></button>';
				});
				h += '</div>';
				var m = mealById(sel.meal);
				var ls = list.filter(function (x) { return x.meal === sel.meal; });
				if (m && ls.length) {
					var rem = Math.max(0, ls[0].remaining);
					h += '<p class="vsp-left">' + esc(m.name + 'の残り' + rem + '名（見本の表示）') + '</p><div class="rk-slots" data-style="chips">';
					ls.forEach(function (x) {
						h += '<button type="button" class="rk-slot" part="slot" data-act="slot" data-v="' + esc(x.start) + '" aria-pressed="' + (s.slot === x.start) + '"' + (x.available ? '' : ' disabled') + ' aria-label="' + esc(x.time + ' 入店' + (x.available ? '' : '・満席')) + '">' + esc(x.time) + (x.available ? '' : '<small>満席</small>') + '</button>';
					});
					h += '</div>';
				}
				var mt = meals.map(function (x) { return x.name + 'は合計' + x.seats + '名'; }).join('、');
				h += '<p class="rk-note vsp-note">' + esc('残り◯名は見本の表示です。同じ日の' + mt + 'で満席になります。ご入店の時間は30分ごとです。') + '</p>';
				return h;
			};
			// 人数：2〜6名。その時間帯の残りの人数まで
			w.clampQty = function (n) { return Math.max(minP, Math.min(Math.min(maxP, Math.max(minP, allowed())), n)); };
			w.rQuantity = function () {
				var s = this.state, al = Math.min(maxP, allowed()), h = '';
				var m = s.slot ? mealOfTime(s.slot.slice(11, 16)) : null;
				var when = s.slot ? this.dateText(s.slot.slice(0, 10)) + ' ' + (m ? m.name + ' ' : '') + s.slot.slice(11) + ' 入店' : '';
				h += '<p class="vsp-when">' + esc(when) + '</p><div class="rk-qty" part="quantity"><span class="rk-qty-label">人数</span><div class="rk-stepper">'
					+ '<button type="button" data-act="qty" data-v="-1" aria-label="1名へらす"' + (s.qty <= minP ? ' disabled' : '') + '>−</button><output aria-live="polite">' + s.qty + '<small>名</small></output>'
					+ '<button type="button" data-act="qty" data-v="1" aria-label="1名ふやす"' + (s.qty >= al ? ' disabled' : '') + '>+</button></div><div class="rk-qty-quick">';
				for (var i = minP; i <= maxP; i++) h += '<button type="button" data-act="qtyset" data-v="' + i + '" aria-pressed="' + (s.qty === i) + '"' + (i > al ? ' disabled' : '') + '>' + i + '名</button>';
				h += '</div></div>';
				h += '<p class="rk-help">' + esc('1組' + minP + '〜' + maxP + '名さまです。' + (maxP + 1) + '名以上は、お電話でご相談ください。') + (al < maxP ? esc('この日の' + (m ? m.name : '') + 'で選べるのは、残りの' + al + '名までです。') : '') + '</p>';
				return h;
			};
			// コースとペアリング・苦手なものと記念日の段
			var rCourse = function () {
				var s = w.state, m = s.slot ? mealOfTime(s.slot.slice(11, 16)) : null;
				if (!m) return '<p class="rk-hint">先に、日付と時間をお選びください。</p>';
				var list = coursesFor(m.id), n = qty(), h = '';
				h += '<p class="vsp-sub">' + esc(m.name + 'のコース（' + n + '名さま・人数ぶん同じコースをご用意します）') + '</p><div class="vsp-courses" role="radiogroup" aria-label="コース">';
				list.forEach(function (c) {
					h += '<button type="button" class="vsp-course" role="radio" data-vsp="course" data-v="' + esc(c.id) + '" aria-checked="' + (sel.course === c.id) + '"><span class="vsp-course__name">' + esc(c.name) + '</span><span class="vsp-course__meta">' + esc('全' + c.plates + '皿・1名' + c.label) + '</span></button>';
				});
				h += '</div>';
				var cc = courseById(sel.course);
				if (cc && cc.raw && R.raw) h += '<p class="vsp-small">' + esc(R.raw) + '</p>';
				h += '<p class="vsp-sub">ペアリング（おひとりずつ選べます）</p><ol class="vsp-pairs">';
				sel.pair.forEach(function (id, i) {
					var p = pairById(id), gl = '';
					if (p) p.colors.forEach(function (col, k) { gl += glassSVG(col, p.pour[k] === 'sparkling', k); });
					else gl = '<span class="vsp-none">ペアリングなし</span>';
					h += '<li class="vsp-pair"><p class="vsp-pair__who">' + esc((i + 1) + '人目') + '</p><div class="vsp-pair__opts" role="radiogroup" aria-label="' + esc((i + 1) + '人目のペアリング') + '">'
						+ '<button type="button" role="radio" data-vsp="pair" data-i="' + i + '" data-v="" aria-checked="' + (!id) + '">なし</button>';
					pairsNow().forEach(function (x) { h += '<button type="button" role="radio" data-vsp="pair" data-i="' + i + '" data-v="' + esc(x.id) + '" aria-checked="' + (id === x.id) + '"><span class="vsp-pname">' + wbr(x.name) + '</span><small>' + esc(x.label) + '</small></button>'; });
					h += '</div><div class="vsp-pair__glasses' + (p ? ' is-full' : '') + '" aria-hidden="true">' + gl + '</div></li>';
				});
				h += '</ol>';
				pairings.forEach(function (x) {
					if (!(x.only || []).length || pairOk(x)) return;
					var names = x.only.map(function (id) { var c = courseById(id); return c ? c.name : ''; }).filter(Boolean).join('・');
					if (names) h += '<p class="vsp-small">' + esc(x.name + 'は、' + names + 'のときだけ選べます。') + '</p>';
				});
				if (R.alcohol) h += '<p class="vsp-small vsp-alcohol">' + esc(R.alcohol) + '</p>';
				return '<div class="vsp-course-step">' + h + '</div>' + w.rEstimate();
			};
			var rLikes = function () {
				var chips = R.chips || [], h = '';
				h += '<p class="vsp-sub">苦手なもの（いくつでも選べます）</p><ul class="vsp-chips" role="group" aria-label="苦手なもの">';
				chips.forEach(function (c) { h += '<li><button type="button" class="vsp-chip" data-vsp="chip" data-v="' + esc(c) + '" aria-pressed="' + (sel.chips.indexOf(c) !== -1) + '">' + esc(c) + '</button></li>'; });
				h += '</ul><label class="vsp-lbl" for="vsp-other">その他（任意・自由にお書きください）</label><input type="text" id="vsp-other" class="rk-input" data-vsp-other maxlength="60" placeholder="例：パクチー" autocomplete="off">';
				var n = sel.chips.length + (sel.other.trim() ? 1 : 0);
				h += '<p class="vsp-plates"><span class="vsp-plates__row" aria-hidden="true">' + new Array(n + 1).join(plateSVG) + '</span><span class="vsp-plates__count" aria-live="polite">' + esc(n ? n + 'つ選んでいます' : 'まだ選んでいません') + '</span></p>';
				h += '<p class="vsp-small">' + esc(R.dislike || '') + '</p>';
				h += '<p class="vsp-small">アレルギーは、次の段の「アレルギー」の欄でお知らせください。</p>';
				h += '<p class="vsp-sub">記念日ですか</p><div class="vsp-occ" role="radiogroup" aria-label="記念日">';
				(R.occasions || []).forEach(function (o) { h += '<button type="button" role="radio" data-vsp="occ" data-v="' + esc(o) + '" aria-checked="' + (sel.occ === o) + '">' + esc(o) + '</button>'; });
				h += '</div>';
				if (sel.occ && sel.occ !== (R.occasions || [])[0]) h += '<p class="vsp-small">当日どう過ごしたいかは、お店でうかがいます。</p>';
				return '<div class="vsp-likes">' + h + '</div>';
			};
			var origStep = w.rFieldStep;
			w.rFieldStep = function (st) {
				if (st === 'course') return rCourse();
				if (st === 'likes') return rLikes();
				return origStep.call(this, st);
			};
			var origDone = w.stepDone;
			w.stepDone = function (st) {
				if (st === 'course') { var m = this.state.slot ? mealOfTime(this.state.slot.slice(11, 16)) : null; return !!(m && coursesFor(m.id).some(function (c) { return c.id === sel.course; })); }
				if (st === 'likes') return true;
				if (st === 'quantity') return this.state.qty >= minP && this.state.qty <= allowed();
				return origDone.call(this, st);
			};
			var origNext = w.goNext;
			w.goNext = function () {
				if (this.step === 'course' && !this.stepDone('course')) { this.state.flash = 'コースをお選びください。'; this.render(); return; }
				if (this.step === 'datetime' && !this.state.slot) { this.state.flash = 'ご入店の時間をお選びください。'; this.render(); return; }
				return origNext.call(this);
			};
			// 確認の欄：日時・人数・コース・ペアリング・苦手なもの・記念日（自由記入の文字は、あとで textContent で入れる）
			var origRows = w.summaryRows;
			w.summaryRows = function (p) {
				var rows = origRows.call(this, p), self = this, s = this.state;
				var m = s.slot ? mealOfTime(s.slot.slice(11, 16)) : null;
				rows.forEach(function (r) { if (r[0] === self.t.dateLabel && s.slot) r[1] = esc(self.dateText(s.slot.slice(0, 10), true) + ' ' + (m ? m.name + ' ' : '') + s.slot.slice(11) + ' 入店'); });
				var at = 0;
				rows.forEach(function (r, i) { if (r[0] === '人数') at = i + 1; });
				var c = courseById(sel.course), add = [];
				if (c) add.push(['コース', esc(c.name + '（1名' + c.label + '）')]);
				add.push(['ペアリング', sel.pair.map(function (id, i) { var x = pairById(id); return esc((i + 1) + '人目：' + (x ? x.name : 'なし')); }).join('<br>')]);
				add.push(['苦手なもの', (sel.chips.length ? esc(sel.chips.join('、')) : '') + (sel.other.trim() ? (sel.chips.length ? '、' : '') + 'その他：<span data-vsp-fill="other"></span>' : '') || 'なし']);
				add.push(['記念日', esc(sel.occ)]);
				add.push(['お支払い', esc('当日、お店で')]);
				Array.prototype.splice.apply(rows, [at, 0].concat(add));
				return rows;
			};
			w.total = function () { return total(); };
			w.hasPrice = function () { return total() > 0; };
			var origReset = w.reset;
			w.reset = function (silent) { sel.course = ''; sel.pair = []; sel.chips = []; sel.other = ''; sel.occ = (R.occasions || ['なし'])[0]; return origReset.call(this, silent); };
			var sync = function () {
				syncPair(); syncCourse();
				var c = courseById(sel.course);
				w.state.form.course = c ? c.name : '';
				w.state.form.pairing = pairText();
				w.state.form.dislikes = dislikesText();
				w.state.form.occasion = sel.occ;
			};
			var origInv = w.invalidate;
			w.invalidate = function () {
				if (this.state.qty > allowed() && allowed() >= minP) this.state.qty = allowed();
				var r = origInv.call(this);
				sync();
				return r;
			};
			// 描いたあと：自由記入の文字を textContent・value で入れる
			var origRender = w.render;
			w.render = function (a) {
				sync();
				var r = origRender.call(this, a);
				var root = rbox.shadowRoot;
				if (root) {
					var inp = root.querySelector('[data-vsp-other]');
					if (inp && inp.value !== sel.other) inp.value = sel.other;
					root.querySelectorAll('[data-vsp-fill="other"]').forEach(function (el) { el.textContent = sel.other.trim(); });
				}
				return r;
			};
			var rerender = function (key) {
				sync();
				w.render();
				var root = rbox.shadowRoot;
				if (root && key) { var el = root.querySelector(key); if (el && !el.disabled) el.focus(); }
			};
			if (rbox.shadowRoot) {
				rbox.shadowRoot.addEventListener('click', function (e) {
					var b = e.target.closest && e.target.closest('[data-vsp]');
					if (!b || b.disabled) return;
					var act = b.getAttribute('data-vsp'), v = b.getAttribute('data-v') || '', key = '[data-vsp="' + act + '"][data-v="' + v + '"]';
					if (act === 'meal') {
						sel.meal = v;
						if (w.state.slot) { var m = mealOfTime(w.state.slot.slice(11, 16)); if (!m || m.id !== v) w.state.slot = null; }
					} else if (act === 'course') { sel.course = v; syncPairOk(); }
					else if (act === 'pair') { var i = +b.getAttribute('data-i'); sel.pair[i] = v; key += '[data-i="' + i + '"]'; }
					else if (act === 'chip') { var k = sel.chips.indexOf(v); if (k === -1) sel.chips.push(v); else sel.chips.splice(k, 1); }
					else if (act === 'occ') sel.occ = v;
					w.state.flash = '';
					rerender(key);
				});
				rbox.shadowRoot.addEventListener('input', function (e) {
					var el = e.target;
					if (!el.matches || !el.matches('[data-vsp-other]')) return;
					var had = !!sel.other.trim();
					sel.other = el.value;
					sync();
					var n = sel.chips.length + (sel.other.trim() ? 1 : 0);
					var root = rbox.shadowRoot, row = root.querySelector('.vsp-plates__row'), cnt = root.querySelector('.vsp-plates__count');
					if (row && had !== !!sel.other.trim()) row.innerHTML = new Array(n + 1).join(plateSVG);
					if (cnt) cnt.textContent = n ? n + 'つ選んでいます' : 'まだ選んでいません';
				});
				var fit = doc.createElement('style');
				fit.textContent = [
					':host{--vsp-wine:#4B1A28;--vsp-brass:#A8854A;--vsp-ink:#2A1E22;--vsp-muted:#5E5056;--vsp-line:#CBBDB0}',
					'.rk-est h4,.rk-avatar,.rk-cand b{color:var(--vsp-wine)}.rk-day .rk-mark,.rk-wday .rk-mark,.rk-privacy a,.rk-pay a{color:var(--vsp-wine)}',
					'.rk-btn-primary{border-radius:0;letter-spacing:.06em}.rk-btn{border-radius:0}.rk-slot{border-radius:0;min-height:44px}.rk-slot[aria-pressed="true"]{background:var(--vsp-wine);color:#F4EFE8;border-color:var(--vsp-wine)}',
					'.rk-slot small{display:block;font-size:.72em}.rk-est{border-color:var(--vsp-brass);border-radius:0}.rk-input{border-radius:0}.rk-input:focus{border-color:var(--vsp-wine)}',
					'.rk-qty-quick button{border-radius:0}.rk-qty-quick button[aria-pressed="true"]{background:var(--vsp-wine);color:#F4EFE8;border-color:var(--vsp-wine)}.rk-stepper button{border-radius:0}',
					'.vsp-meals{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:6px 0 12px}',
					'.vsp-meal-btn{font:inherit;display:flex;flex-direction:column;align-items:center;gap:2px;min-height:56px;padding:8px;border:1px solid var(--vsp-line);background:#F6F2EC;color:var(--vsp-ink);cursor:pointer}',
					'.vsp-meal-btn b{font-family:"Shippori Mincho B1",serif;font-size:1.05em}.vsp-meal-btn small{font-size:.78em;color:var(--vsp-muted)}',
					'.vsp-meal-btn[aria-pressed="true"]{background:var(--vsp-wine);border-color:var(--vsp-wine);color:#F4EFE8}.vsp-meal-btn[aria-pressed="true"] small{color:#E7D8CF}.vsp-meal-btn:disabled{opacity:.45;cursor:not-allowed}',
					'.vsp-left{margin:4px 0 6px;font-size:.88em;color:var(--vsp-wine)}.vsp-note{margin-top:10px;font-size:.82em;color:var(--vsp-muted)}',
					'.vsp-when{margin:0 0 10px;padding:8px 12px;border-top:1px solid var(--vsp-brass);border-bottom:1px solid var(--vsp-brass);text-align:center;font-family:"Shippori Mincho B1",serif}',
					'.vsp-sub{margin:16px 0 8px;font-family:"Shippori Mincho B1",serif;font-weight:700;color:var(--vsp-wine)}.vsp-sub:first-child{margin-top:0}',
					'.vsp-courses{display:grid;gap:8px}.vsp-course{font:inherit;text-align:left;display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;padding:12px 14px;border:1px solid var(--vsp-line);background:#F6F2EC;color:var(--vsp-ink);cursor:pointer;min-height:48px}',
					'.vsp-course[aria-checked="true"]{border-color:var(--vsp-wine);box-shadow:inset 0 0 0 1px var(--vsp-wine);background:#F1E6E4}.vsp-course__name{font-family:"Shippori Mincho B1",serif;font-weight:700}.vsp-course__meta{font-size:.86em;color:var(--vsp-muted)}',
					'.vsp-pairs{list-style:none;margin:0;padding:0;display:grid;gap:10px}.vsp-pair{display:grid;grid-template-columns:4.2em minmax(0,1fr) auto;gap:8px 12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--vsp-line)}',
					'.vsp-pair__who{margin:0;font-family:"Playfair Display",serif;font-style:italic;color:var(--vsp-wine)}.vsp-pair__opts{display:flex;flex-wrap:wrap;gap:6px}',
					'.vsp-pair__opts button,.vsp-occ button{font:inherit;font-size:.86em;min-height:44px;padding:6px 10px;border:1px solid var(--vsp-line);background:#F6F2EC;color:var(--vsp-ink);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.3;word-break:keep-all;overflow-wrap:break-word}.vsp-pname{display:block;text-align:center}',
					'.vsp-pair__opts button small{font-size:.8em;color:var(--vsp-muted)}.vsp-pair__opts button[aria-checked="true"],.vsp-occ button[aria-checked="true"]{background:var(--vsp-wine);border-color:var(--vsp-wine);color:#F4EFE8}.vsp-pair__opts button[aria-checked="true"] small{color:#E7D8CF}',
					'.vsp-pair__glasses{display:flex;gap:2px;color:var(--vsp-ink);min-height:56px;align-items:flex-end}.vsp-pair__glasses .glass{width:22px;height:44px}.vsp-none{font-size:.78em;color:var(--vsp-muted)}',
					'.glass__wine{transform:translateY(40px);transition:transform .9s cubic-bezier(.3,.7,.3,1);transition-delay:calc(var(--i,0)*.12s)}.is-full .glass__wine{transform:none}',
					'.vsp-chips{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px}.vsp-chip{font:inherit;font-size:.9em;min-height:44px;padding:6px 12px;border:1px solid var(--vsp-line);background:#F6F2EC;color:var(--vsp-ink);cursor:pointer}',
					'.vsp-chip[aria-pressed="true"]{background:var(--vsp-wine);border-color:var(--vsp-wine);color:#F4EFE8}.vsp-lbl{display:block;font-weight:700;font-size:.86em;margin:12px 0 4px}',
					'.vsp-plates{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0 4px;min-height:30px}.vsp-plates__row{display:flex;flex-wrap:wrap;gap:2px;color:var(--vsp-wine)}.vsp-plates__row svg{width:32px;height:18px}.vsp-plates__count{font-size:.86em;color:var(--vsp-muted)}',
					'.vsp-occ{display:flex;flex-wrap:wrap;gap:6px}.vsp-small{font-size:.82em;color:var(--vsp-muted);margin:8px 0 0;line-height:1.7}',
					'@media (max-width:560px){.vsp-pair{grid-template-columns:minmax(0,1fr) auto}.vsp-pair__opts{grid-column:1/-1;order:3}}',
					'@media (max-width:420px){.rk{padding:12px}.rk-cal{padding:6px}.rk-grid{gap:2px}.rk-day{min-height:36px}.rk-card{padding:12px}.rk-choice{white-space:normal}.rk-slots{grid-template-columns:repeat(3,minmax(0,1fr))}.rk-qty-quick{flex-wrap:wrap}.vsp-pair__opts button{flex:1 1 40%}.vsp-meal-btn small{font-size:.72em}.rk-est li{gap:8px}}'
				].join('');
				rbox.shadowRoot.appendChild(fit);
			}
			sync();
			w.render();
		}
	}
})();
