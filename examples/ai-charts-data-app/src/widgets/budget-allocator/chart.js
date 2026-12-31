// BIC generated chart — Budget allocator [D3]
// host contract v1.24.0. A host implementing a DIFFERENT major
// version may not interoperate with this file's mark/slot grammar.
// Regenerate with the MCP generate_chart tool — hand edits are lost.
// bic:keyboard-marks
d3.llmText = function (key, english, vars, count) {
  var fill = function (s, vv) {
    vv = vv || vars;
    return String(s).replace(/\{([a-z][a-z0-9_]*)\}(\.(?!\.))?/g, function (m, k, point) {
      if (!vv || !Object.prototype.hasOwnProperty.call(vv, k)) return m;
      var t = String(vv[k]);
      return point && !/\.$/.test(t) ? t + point : t;
    });
  };
  var en = fill(english);
  var host = d3.llmText.host;
  if (typeof host === 'function') {
    try { var h = host(key, english, vars, count); if (typeof h === 'string' && h !== en && h !== english) return h; } catch (e) {}
  }
  var cat = d3.llmText._cat, lang = d3.llmText._lang;
  if (cat && lang && Object.prototype.hasOwnProperty.call(cat, key)) {
    var v = cat[key];
    if (v && typeof v === 'object') {
      var form = 'other';
      try { form = new Intl.PluralRules(lang).select(typeof count === 'number' ? count : 0); } catch (e) {}
      v = v[form] != null ? v[form] : v.other != null ? v.other : v.many;
    }
    var tv = vars;
    if (vars && typeof vars.grain === 'string' && Object.prototype.hasOwnProperty.call(cat, 'd3.grain.' + vars.grain)
        && typeof cat['d3.grain.' + vars.grain] === 'string' && cat['d3.grain.' + vars.grain]) {
      tv = {};
      for (var vk in vars) if (Object.prototype.hasOwnProperty.call(vars, vk)) tv[vk] = vars[vk];
      tv.grain = cat['d3.grain.' + vars.grain];
      if (vars.grain === 'period' && typeof v === 'string') v = d3.llmText.once(v);
    }
    if (typeof v === 'string' && v) {
      var t = fill(v, tv), left = String(t).match(/\{[a-z][a-z0-9_]*\}/g) || [];
      if (left.every(function (x) { return en.indexOf(x) >= 0; })) return t;
    }
  }
  return en;
};
d3.llmText.once = function (s) {
  var P = '(?:p[e\u00e9]r[i\u00ed]o|jakso|okres|obd|razd|id\u0151szak|d\u00f6nem|\u043f\u0435\u0440[\u0438\u0456]\u043e\u0434|\u03c0\u03b5\u03c1[\u03b9\u03af][\u03bf\u03cc]\u03b4|\u05ea\u05e7\u05d5\u05e4|\u0641\u062a\u0631|\u671f[\u9593\u95f4]|\uae30\uac04|\u0905\u0935\u0927\u093f)(?![a-z_]*\\})';   // not the slot {periods}
  return s.replace(new RegExp('((?:\\S*(?:[^\u00e7]i|[\u0131u\u00fc])n bir )?)\\{grain\\}[- ](\\S*?' + P + '\\S*)', 'gi'), function (m, of, w) {
    return of + (/n bir $/i.test(of) && /^d\u00f6nemi/i.test(w) ? w : w.replace(/(d\u00f6nem(?:ler)?)in?(?=[dei]|[^a-z\u0131]|$)/i, '$1'));
  }).replace(new RegExp('(' + P + '[^.]*?\\.?) ?([(\uff08])\\{grain\\}([)\uff09]|[,:\uff0c\uff1a] ?(?=\\{))', 'gi'), function (m, w, open, end) {
    return /[)\uff09]/.test(end) ? w : w + (open === '(' ? ' (' : open);
  }).replace(new RegExp('(' + P + '[^\\s.,;:\u3000-\u303f]*) \\{grain\\}', 'gi'), '$1')
    .replace(new RegExp('(' + P + '\\S* \\{member\\})[-\u2013]\\{grain\\}', 'gi'), '$1');
};
d3.llmText._lang = null;
d3.llmText._cat = null;
d3.llmText.use = function (lang, catalog) {
  d3.llmText._lang = lang || null; d3.llmText._cat = catalog || null;
  d3.llmText.dates(lang);
};
d3.llmText.dates = function (lang) {
  try {
    var o = d3.llmText._d3orig;
    if (!o) {
      o = d3.llmText._d3orig = { timeFormat: d3.timeFormat, utcFormat: d3.utcFormat, timeParse: d3.timeParse,
        utcParse: d3.utcParse, scaleTime: d3.scaleTime, scaleUtc: d3.scaleUtc };
    }
    var restore = function () { for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k) && o[k]) d3[k] = o[k]; };
    var base = String(lang || '').toLowerCase().split(/[-_]/)[0];
    if (!base || base === 'en' || typeof d3.timeFormatLocale !== 'function' || typeof Intl === 'undefined') { restore(); return; }
    var mk = function (opts) { var x = { timeZone: 'UTC' }; for (var k in opts) x[k] = opts[k]; return new Intl.DateTimeFormat(lang, x); };
    var months = [], shortMonths = [], days = [], shortDays = [], m, w;
    var fM = mk({ month: 'long' }), fMs = mk({ month: 'short' }), fD = mk({ weekday: 'long' }), fDs = mk({ weekday: 'short' });
    for (m = 0; m < 12; m++) { var dm = new Date(Date.UTC(2021, m, 15)); months.push(fM.format(dm)); shortMonths.push(fMs.format(dm)); }
    for (w = 0; w < 7; w++) { var dw = new Date(Date.UTC(2021, 0, 3 + w)); days.push(fD.format(dw)); shortDays.push(fDs.format(dw)); }   // 3 Jan 2021 is a Sunday
    if (months[0] === 'January' && days[0] === 'Sunday') { restore(); return; }   // no names for the language here: keep d3's
    var L = d3.timeFormatLocale({ dateTime: '%x %X', date: '%Y-%m-%d', time: '%H:%M:%S', periods: ['AM', 'PM'],
      days: days, shortDays: shortDays, months: months, shortMonths: shortMonths });
    var wrote = {}, digits = function (spec) { return String(spec).replace(/%[aA],? /, '').replace(/%[bB]/, '%m'); };
    var ordered = function (make, utc) {
      var made = {};   // one formatter for a format: a chart may ask for it again for every mark
      return function (spec) { return Object.prototype.hasOwnProperty.call(made, spec) ? made[spec] : (made[spec] = one(make, utc, spec)); };
    };
    var one = function (make, utc, spec) {
        var plain = make(spec);
        var s = /^([^%]*)(?:%([aA]),? )?%([bB]) (?:%(?:-?d|e)(,? %Y)?|(%Y))((?:[^%]|%-?[HIMSLp%])*)$/.exec(String(spec));
        if (!s) return plain;
        var how = { calendar: 'gregory', numberingSystem: 'latn', month: s[3] === 'b' ? 'short' : 'long' };
        if (utc) how.timeZone = 'UTC';
        if (s[2]) how.weekday = s[2] === 'a' ? 'short' : 'long';
        if (!s[5]) how.day = 'numeric';
        if (s[4] || s[5]) how.year = 'numeric';
        var date = new Intl.DateTimeFormat(lang, how), rest = s[6] ? make(s[6]) : null, inDigits = make(digits(spec));
        var f = function (d) {
          var at = d instanceof Date ? d : new Date(+d);
          if (isNaN(+at)) return plain(d);
          var t = s[1] + date.format(at) + (rest ? rest(at) : '');
          wrote[spec + '\n' + t] = inDigits(at);
          return t;
        };
        f.toString = function () { return String(spec); };
        return f;
    };
    var reads = function (make, english) {
      return function (spec) {
        var p = make(spec), en = english(spec), f = function (t) {
          var k = spec + '\n' + t;
          return Object.prototype.hasOwnProperty.call(wrote, k) ? make(digits(spec))(wrote[k]) : p(t) || en(t);
        };
        f.toString = p.toString;
        return f;
      };
    };
    var inUtc = ordered(L.utcFormat, true), inLocal = ordered(L.format, false);
    d3.timeFormat = inLocal; d3.utcFormat = inUtc; d3.timeParse = reads(L.parse, o.timeParse); d3.utcParse = reads(L.utcParse, o.utcParse);
    var multi = function (utc) {
      var F = utc ? inUtc : inLocal, P = utc ? 'utc' : 'time';
      var iv = function (n) { return d3[P + n]; };
      var fL = F('.%L'), fS = F(':%S'), fMi = F('%H:%M'), fH = F('%H:00'), fDy = F('%a %d'), fW = F('%b %d'), fMo = F('%B'), fY = F('%Y');
      var wk = utc ? d3.utcSunday : d3.timeSunday;
      return function (date) {
        return (iv('Second')(date) < date ? fL : iv('Minute')(date) < date ? fS : iv('Hour')(date) < date ? fMi
          : iv('Day')(date) < date ? fH : iv('Month')(date) < date ? (wk(date) < date ? fDy : fW)
          : iv('Year')(date) < date ? fMo : fY)(date);
      };
    };
    var wrap = function (make, utc) {
      if (typeof make !== 'function') return make;
      var dress = function (sc) {
        var cp = sc.copy;
        sc.tickFormat = function (count, spec) { return spec == null ? multi(utc) : (utc ? inUtc : inLocal)(spec); };
        if (typeof cp === 'function') sc.copy = function () { return dress(cp.apply(sc, arguments)); };
        return sc;
      };
      return function () { return dress(make.apply(this, arguments)); };
    };
    d3.scaleTime = wrap(o.scaleTime, false); d3.scaleUtc = wrap(o.scaleUtc, true);
  } catch (e) {}
};
d3.llmText.touch = function () {
  try { return !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover: none)').matches); } catch (e) { return false; }
};
d3.llmSlider = function (svg, cfg) {
  var TYPE_FLOOR = 10;   // the minimum readable type, px
  cfg = cfg || {};
  var options = cfg.options || {}, container = cfg.container;
  var key = cfg.key || 'value';
  var onChange = typeof cfg.onChange === 'function' ? cfg.onChange : function () {};
  var snaps = cfg.snapValues, dom = cfg.domain;
  var isSnap = Array.isArray(snaps) && snaps.length > 1;
  var noop = { value: function () { return null; }, set: function () {}, reset: function () {}, g: null,
               bounds: function () { return { left: 0, right: 0 }; } };
  var numericOk = dom && dom.length === 2 && isFinite(+dom[0]) && isFinite(+dom[1]) && +dom[1] > +dom[0];
  var handleOnly = cfg.handleOnly === true && !isSnap && typeof cfg.position === 'function';
  if (!svg || (!isSnap && !numericOk) || (cfg.handleOnly === true && !handleOnly)) {
    return cfg.handleOnly === true ? { value: noop.value, set: noop.set, reset: noop.reset, g: null, bounds: noop.bounds,
      domain: function () { return this; }, refresh: function () { return this; } } : noop;
  }
  var isDate = isSnap && snaps[0] instanceof Date;
  var fg = options.themeFg || '#252423', accent = options.themeAccent || fg, page = d3.llmFade.page(options);
  var x = cfg.x != null ? cfg.x : 0, y = cfg.y != null ? cfg.y : 0, w = cfg.width != null ? cfg.width : 120;
  var step = isSnap ? 1 : (+cfg.step > 0 ? +cfg.step : (dom[1] - dom[0]) / 100);
  var continuous = handleOnly && !(+cfg.step > 0);   // a handle-only dot with no step keeps the value it is given
  var fmt = typeof cfg.format === 'function' ? cfg.format
    : function (v) { return isDate ? new Date(+v).toISOString().slice(0, 10) : String(v); };
  var fsz = Math.max(TYPE_FLOOR, +cfg.fontSize > 0 ? +cfg.fontSize
    : Math.min(14, Math.min(options.width || 600, options.height || 400) / 55));
  var fszSub = Math.max(TYPE_FLOOR, fsz * 0.9);   // label and readout: one size for the drawing and the measure
  var tw = d3.llmSlider.textWidth;
  var withSteppers = cfg.steppers !== false;
  var gap = fsz * 0.6, box = Math.max(20, Math.round(fsz * 1.5));
  var minusLeft = x - gap - box;                                   // [-] box spans [minusLeft, x - gap]
  var labelRight = withSteppers ? minusLeft - fsz * 0.5 : x - fsz * 0.8;
  var plusLeft = x + w + gap;                                      // [+] box spans [plusLeft, plusLeft + box]
  var readoutLeft = withSteppers ? plusLeft + box + fsz * 0.5 : x + w + fsz * 0.8;
  var bag = {};
  if (container) {
    if (!container.__lchKnobs || typeof container.__lchKnobs !== 'object') container.__lchKnobs = {};
    bag = container.__lchKnobs;
  }
  var ui = options.uiState && typeof options.uiState === 'object' ? options.uiState : {};
  var restored = ui.knobs && typeof ui.knobs === 'object' ? ui.knobs[key] : undefined;
  function coerce(v) {                     // UNTRUSTED input -> a valid internal value, or null
    if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
    if (isSnap) {
      var n = isDate ? +new Date(v) : +v;
      if (!isFinite(n)) return null;
      var best = -1, bd = Infinity;
      for (var i = 0; i < snaps.length; i++) {
        var d = Math.abs(+snaps[i] - n);
        if (d < bd) { bd = d; best = i; }
      }
      return best;                         // snap knobs hold an INDEX internally
    }
    var f = +v;
    if (!isFinite(f) || f < dom[0] || f > dom[1]) return null;
    return continuous ? f : Math.round((f - dom[0]) / step) * step + dom[0];
  }
  var cur = coerce(restored);
  if (cur === null) cur = coerce(cfg.value);
  if (cur === null) cur = coerce(cfg['default']);
  if (cur === null) cur = isSnap ? 0 : dom[0];
  var scale = isSnap ? d3.scaleLinear().domain([0, snaps.length - 1]).range([x, x + w])
                     : d3.scaleLinear().domain(dom).range([x, x + w]);
  function stop(ev) { if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation(); }
  function place(v) {                      // handle-only: where the caller's position() puts the value
    var p = cfg.position(v);
    return p && isFinite(+p[0]) && isFinite(+p[1]) ? [+p[0], +p[1]] : [0, 0];
  }
  function invertPlace(px) {               // handle-only: the value whose handle sits at pixel px
    if (typeof cfg.invert === 'function') { var iv = +cfg.invert(px); if (isFinite(iv)) return iv; }
    var lo = dom[0], hi = dom[1], pLo = place(lo)[0], pHi = place(hi)[0];
    if (pLo === pHi) return cur;
    var rising = pHi > pLo;
    if (rising ? px <= pLo : px >= pLo) return lo;
    if (rising ? px >= pHi : px <= pHi) return hi;
    for (var i = 0; i < 60; i++) {
      var mid = (lo + hi) / 2;
      if ((place(mid)[0] < px) === rising) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  var g = svg.append('g').attr('class', 'llm-slider lch-control').attr('data-knob', key).on('click', stop);
  var labelText = '', labelW = 0;
  if (cfg.label && !handleOnly) {
    labelText = String(cfg.label);
    var labelNode = g.append('text').attr('class', 'llm-slider-label')
      .attr('x', labelRight).attr('y', y + fsz * 0.35).attr('text-anchor', 'end')
      .attr('font-size', fszSub).attr('fill', fg).text(labelText);
    labelW = measure(labelNode, labelText, fszSub);
    if (+cfg.labelRoom > 0 && labelW > +cfg.labelRoom) {
      var keep = labelText;
      while (keep.length > 1 && measure(labelNode.text(keep + '\u2026'), keep + '\u2026', fszSub) > +cfg.labelRoom) keep = keep.slice(0, -1);
      labelText = keep.length > 1 ? keep + '\u2026' : '';
      labelNode.text(labelText);
      labelW = labelText ? measure(labelNode, labelText, fszSub) : 0;
    }
  }
  if (!handleOnly) g.append('line').attr('class', 'llm-slider-track')
    .attr('x1', x).attr('x2', x + w).attr('y1', y).attr('y2', y)
    .attr('stroke', fg).attr('stroke-width', 2).attr('opacity', d3.llmFade(fg, page, { opacity: 0.35, contrast: 3 }));   // where the handle can go
  var ringR = fsz * 0.55 + 2, half = 'A' + ringR + ',' + ringR + ' 0 1 1 ', ring = !handleOnly ? null : g.append('path')
    .attr('d', 'M0,' + -ringR + half + '0,' + ringR + half + '0,' + -ringR + 'Z').attr('fill', page).attr('pointer-events', 'none');
  var handle = g.append('g').attr('class', 'llm-slider-handle').attr('cursor', 'ew-resize');
  handle.append('circle').attr('r', fsz * 0.55).attr('cy', handleOnly ? 0 : y).attr('fill', accent)
    .attr('stroke', fg).attr('stroke-width', 1);
  var grab = handle.append('rect').attr('x', -12).attr('y', (handleOnly ? 0 : y) - 12).attr('width', 24).attr('height', 24)
    .attr('fill', 'transparent').attr('pointer-events', 'all');
  handle.attr('role', 'slider').attr('tabindex', 0).attr('aria-label', String(cfg.label || cfg.ariaLabel || key)).attr('aria-orientation', 'horizontal');
  handle.on('keydown', function (event) {
    var k = event && event.key, big = isSnap ? Math.max(1, Math.round(snaps.length / 10)) : 10;
    var by = k === 'ArrowRight' || k === 'ArrowUp' ? 1 : k === 'ArrowLeft' || k === 'ArrowDown' ? -1
      : k === 'PageUp' ? big : k === 'PageDown' ? -big : 0;
    if (by) nudge(by);
    else if (k === 'Home') setCur(isSnap ? 0 : dom[0], 'end');
    else if (k === 'End') setCur(isSnap ? snaps.length - 1 : dom[1], 'end');
    else return;
    if (event && typeof event.preventDefault === 'function') event.preventDefault();
    stop(event);
  });
  var readout = handleOnly ? null : g.append('text').attr('class', 'llm-slider-readout')
    .attr('x', readoutLeft).attr('y', y + fsz * 0.35)
    .attr('font-size', fszSub).attr('fill', fg);
  var readoutText = '';
  function measure(sel, txt, fs) {
    try {
      var node = typeof sel.node === 'function' ? sel.node() : null;
      if (node && typeof node.getComputedTextLength === 'function') {
        var mw = node.getComputedTextLength();
        if (mw > 0) return mw;
      }
    } catch (e) { /* fall through to the estimate */ }
    return tw(txt, fs);
  }
  function valueOf() { return isSnap ? snaps[cur] : cur; }
  function stored() { return isSnap ? (isDate ? new Date(+snaps[cur]).toISOString() : snaps[cur]) : cur; }
  function paint() {
    handle.attr('aria-valuemin', isSnap ? 0 : dom[0]).attr('aria-valuemax', isSnap ? snaps.length - 1 : dom[1])
      .attr('aria-valuenow', cur).attr('aria-valuetext', String(fmt(valueOf())));
    if (handleOnly) { var at = place(cur), spot = 'translate(' + at[0] + ',' + at[1] + ')'; handle.attr('transform', spot); ring.attr('transform', spot); return; }
    var hx = scale(cur);
    handle.attr('transform', 'translate(' + hx + ',0)');
    if (withSteppers) grab.attr('x', Math.max(x - gap + 1, Math.min(x + w + gap - 25, hx - 12)) - hx);
    readoutText = String(fmt(valueOf()));
    readout.text(readoutText);
  }
  function reportControl() {
    if (typeof options.onControlChange !== 'function') return;
    try { options.onControlChange({ control: 'slider', key: key, value: String(stored()) }); }
    catch (e) { /* a host that refuses the report must never take the chart down with it */ }
  }
  function persist(phase) {
    bag[key] = stored();
    onChange(valueOf(), phase);
    if (phase === 'end' || phase === 'reset') reportControl();
    if (typeof options.setUiState !== 'function') return;
    var live = container && container.__lchUiLiveOpts === options && container.__lchUiLiveSeed === options.uiState
      ? container.__lchUiLive : null;
    var base = live || ui;
    var next = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) next[k] = base[k];
    next.knobs = {};
    for (k in bag) if (Object.prototype.hasOwnProperty.call(bag, k)) next.knobs[k] = bag[k];
    if (container) { container.__lchUiLive = next; container.__lchUiLiveOpts = options; container.__lchUiLiveSeed = options.uiState; }
    try { options.setUiState(next); } catch (e) { /* persistence is advisory, never fatal */ }
  }
  function setCur(c, phase) {
    var v = isSnap ? Math.max(0, Math.min(snaps.length - 1, Math.round(c)))
                   : Math.max(dom[0], Math.min(dom[1], c));
    if (v === cur && phase !== 'init') return;
    cur = v;
    paint();
    if (phase === 'drag') onChange(valueOf(), 'drag'); else persist(phase);
  }
  function nudge(dir) { setCur(isSnap ? cur + dir : cur + dir * step, 'end'); }
  function mkStepper(parent, dir, left) {
    var s = parent.append('g').attr('class', 'llm-slider-step lch-control').attr('cursor', 'pointer')
      .attr('aria-label', dir < 0 ? d3.llmText('d3.slider.decrease', 'Decrease {label}', { label: String(cfg.label || cfg.ariaLabel || key) }) : d3.llmText('d3.slider.increase', 'Increase {label}', { label: String(cfg.label || cfg.ariaLabel || key) }))
      .on('click', function () { nudge(dir); });
    d3.llmFade.outline(d3.llmFade.crisp(s.append('rect'), left, y - box / 2, box, box), fg, options).attr('rx', 3);
    s.append('text').attr('x', left + box / 2).attr('y', y + fsz * 0.35).attr('text-anchor', 'middle')
      .attr('font-size', fsz).attr('fill', fg).text(dir < 0 ? '-' : '+');
    if (box < 24) s.append('rect').attr('class', 'llm-press').call(d3.llmFade.crisp, dir < 0 ? left + box - 24 : left, y - 12, 24, 24).attr('fill', 'transparent');
    return s;
  }
  if (withSteppers && !handleOnly) {
    var stepG = g.append('g').attr('class', 'llm-slider-steppers');
    mkStepper(stepG, -1, minusLeft);
    mkStepper(stepG, +1, plusLeft);
  }
  handle.call(d3.drag()
    .on('drag', function (event) {
      var v = handleOnly ? invertPlace(event.x) : scale.invert(event.x);
      setCur(isSnap || continuous ? v : Math.round((v - dom[0]) / step) * step + dom[0], 'drag');
    })
    .on('end', function () { persist('end'); }));
  paint();
  if (!handleOnly) bag[key] = stored();   // a handle-only dot writes the bag only when the reader lets go
  onChange(valueOf(), 'init');
  var api = {
    value: valueOf,
    g: g,
    set: function (v, fire) { var c = coerce(v); if (c === null) return; setCur(c, fire === false ? 'drag' : 'end'); },
    reset: function (fire) { var c = coerce(cfg['default']); if (c === null) return; setCur(c, fire === false ? 'drag' : 'reset'); },
    bounds: function () {
      if (handleOnly) { var hp = place(cur); return { left: hp[0], right: hp[0] }; }
      var left = labelText ? labelRight - labelW : (withSteppers ? minusLeft : x);
      var right = readoutLeft + measure(readout, readoutText, fszSub);
      return { left: left, right: right };
    }
  };
  if (handleOnly) {
    api.domain = function (d) {
      if (d && d.length === 2 && isFinite(+d[0]) && isFinite(+d[1]) && +d[1] >= +d[0]) {
        dom = [+d[0], +d[1]];
        cur = Math.max(dom[0], Math.min(dom[1], cur));
        paint();
      }
      return api;
    };
    api.refresh = function () { paint(); return api; };
  }
  return api;
};
d3.llmSlider.textWidth = function (txt, fontSize) {
  var s = String(txt == null ? '' : txt), f = +fontSize > 0 ? +fontSize : 10;
  var wide = s.match(/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/g), n = wide ? wide.length : 0;
  return ((s.length - n) * 0.6 + n) * f;
};
d3.llmFade = function (ink, page, opts) {
  opts = opts || {};
  var need = opts.contrast > 0 ? +opts.contrast : 4.5, k0 = opts.opacity >= 0 && opts.opacity <= 1 ? Math.round(opts.opacity * 100) : 0;
  for (var k = k0; k < 100; k++) if (d3.llmFade.contrast(ink, page, k / 100) >= need + 0.05) return k / 100;   // 0.05: the screen's own rounding
  return 1;
};
d3.llmFade.contrast = function (ink, page, strength) {
  var a = d3.rgb(ink), b = d3.rgb(page), s = strength == null ? 1 : +strength;
  if (isNaN(a.r) || isNaN(b.r)) return 0;
  var part = function (v) { v = Math.round(v) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  var light = function (r, g, l) { return 0.2126 * part(r) + 0.7152 * part(g) + 0.0722 * part(l); };
  var x = light(a.r * s + b.r * (1 - s), a.g * s + b.g * (1 - s), a.b * s + b.b * (1 - s)), y = light(b.r, b.g, b.b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
d3.llmFade.hint = function (fg, bg) {
  return d3.llmFade(fg, bg, { contrast: Math.max(4.5, Math.min(5, d3.llmFade.contrast(fg, bg) - 3)) });
};
d3.llmFade.hintOn = function (box, fg, bg) {
  var b = box.node(), css = '.lch-hinted::placeholder{color:inherit;opacity:var(--lch-hint,0.7);}';
  if (!b) return box;
  b.classList.add('lch-hinted');
  b.style.setProperty('--lch-hint', String(d3.llmFade.hint(fg, bg)));
  var sheet = b.ownerDocument.createElementNS('http://www.w3.org/1999/xhtml', 'style');
  b.parentNode.appendChild(sheet);
  try { sheet.sheet.insertRule(css, 0); } catch (e) { sheet.textContent = css; }   // no sheet until the chart is on the page
  return box;
};
d3.llmFade.ringOn = function (box, accent, fg, bg) {
  var b = box.node(), edge = b.style.border, pad = b.style.padding, ring = '2px solid ' + d3.llmFade.edge(accent, fg, bg);
  return box.style('outline', 'none').on('focus.lchring', function () { d3.select(this).style('border', ring).style('padding', '0 3px'); })
    .on('blur.lchring', function () { d3.select(this).style('border', edge).style('padding', pad); });
};
d3.llmFade.page = function (options) {
  var o = options || {}, ok = function (v) { return typeof v === 'string' && v && v !== 'transparent' && !isNaN(d3.rgb(v).r); };
  return ok(o.backgroundColor) ? o.backgroundColor : ok(o.themeBg) ? o.themeBg : '#ffffff';
};
d3.llmFade.text = function (ink, on, opacity) { return d3.llmFade(ink, typeof on === 'string' ? on : d3.llmFade.page(on), { opacity: opacity }); };
d3.llmFade.word = function (color, ink, on) { return d3.llmFade.contrast(color, typeof on === 'string' ? on : d3.llmFade.page(on)) >= 4.5 ? color : ink; };
d3.llmFade.words = function (colors, ink, ons) {
  var own = colors.every(function (c, i) { return d3.llmFade.word(c, null, Array.isArray(ons) ? ons[i] : ons) === c; });
  return colors.map(function (c) { return own ? c : ink; });
};
d3.llmFade.over = function (tint, strength, page) {
  var a = d3.rgb(tint), b = d3.rgb(page);
  return isNaN(a.r) ? page : d3.rgb(a.r * strength + b.r * (1 - strength), a.g * strength + b.g * (1 - strength), a.b * strength + b.b * (1 - strength)).formatHex();
};
d3.llmFade.ink = function (ink, fill) {
  if (d3.llmFade.contrast(ink, fill) >= 4.5) return ink;
  var dark = d3.llmFade.contrast('#111111', fill), light = d3.llmFade.contrast('#ffffff', fill);
  return light > dark ? '#ffffff' : dark >= 4.5 ? '#111111' : '#000000';
};
d3.llmFade.edge = function (accent, ink, page) { return d3.llmFade.contrast(accent, page) >= 3 ? accent : ink; };
d3.llmFade.pointed = function (ink, page) {
  for (var k = 6; k < 100; k++) if (d3.llmFade.contrast(ink, page, k / 100) >= 1.1) break;
  return d3.llmFade.over(ink, k / 100, page);
};
d3.llmFade.checkRoom = function (fontSize) { return Math.round(fontSize * 1.15); };
d3.llmFade.check = function (row, fontSize) {
  return row.append('path').attr('class', 'lch-check').attr('aria-hidden', 'true').attr('pointer-events', 'none').attr('display', 'none')
    .attr('fill', 'none').attr('stroke-width', Math.max(1.5, fontSize / 7)).attr('stroke-linecap', 'round').attr('stroke-linejoin', 'round');
};
d3.llmFade.checkAt = function (mark, x, mid, fontSize) {
  var s = fontSize * 0.3, f = function (v) { return Math.round(v * 10) / 10; };
  return mark.attr('d', 'M' + f(x + s * 0.3) + ',' + f(mid) + 'L' + f(x + s) + ',' + f(mid + s * 0.8) + 'L' + f(x + s * 2.4) + ',' + f(mid - s * 0.9));
};
d3.llmFade.outline = function (rect, ink, options) {
  return rect.attr('fill', 'transparent').attr('stroke', ink).attr('stroke-opacity', d3.llmFade(ink, d3.llmFade.page(options), { opacity: 0.35, contrast: 3 }));
};
d3.llmFade.crisp = function (rect, x, y, w, h) {
  var l = Math.round(x), t = Math.round(y);
  return rect.attr('x', l + 0.5).attr('y', t + 0.5).attr('width', Math.max(0, Math.round(x + w) - l)).attr('height', Math.max(0, Math.round(y + h) - t));
};
d3.llmTextRun = function (text, fontSize, em) {
  var s = String(text == null ? '' : text);
  var wide = (s.match(/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60\uffe0-\uffe6]/g) || []).length;
  return (s.length - wide) * fontSize * (em > 0 ? em : 0.6) + wide * fontSize;
};
d3.llmWrapLines = function (svg, text, room, fontSize, most, cut) {
  var TYPE_FLOOR = 10, FS = Math.max(TYPE_FLOOR, +fontSize || TYPE_FLOOR), lines = [], cur = '', gap = '';
  var probe = svg.append('text').attr('font-size', FS).attr('visibility', 'hidden');
  function measure(s) {
    var w = 0;
    probe.text(s);
    try { w = probe.node().getComputedTextLength(); } catch (e) { w = 0; }
    return w > 0 ? w : d3.llmTextRun(s, FS);   // not laid out yet
  }
  var parts = String(text == null ? '' : text).match(/(?:(?![\u00a0\u2003\u2007\u202f])\s)+|\u2003?[\u2e80-\u2fff\u3001-\u9fff\uf900-\ufaff\uff00-\uff60][\u3001\u3002\u3009\u300b\u300d\u300f\u3011\u30fc\uff01\uff09\uff0c\uff0e\uff1a\uff1b\uff1f]*|(?:[^\s\u2e80-\u9fff\uf900-\ufaff\uff00-\uff60]|[\u00a0\u2003\u2007\u202f]| (?=[%\u066a\u00bb?!:;]+[.,;:)]*(?:\s|$)))+/g) || [];
  if (/[\u0e00-\u0e7f]/.test(text) && typeof Intl.Segmenter === 'function') {
    var words = new Intl.Segmenter('th', { granularity: 'word' });
    parts = [].concat.apply([], parts.map(function (p) { return /[\u0e00-\u0e7f]/.test(p) ? Array.from(words.segment(p), function (w) { return w.segment; }) : [p]; }));
    parts = parts.map(function (p, i) { return i && parts[i - 1] === '\u2003' ? '\u2003' + p : p; }).filter(function (p) { return p !== '\u2003'; });
  }
  function loosen(p) {
    if (!/[\u00a0\u2007\u202f]/.test(p) || !p.trim() || !(measure(p) > room)) return [p];
    var q = p.replace(/([^\d\s(\u00ab\u201c\u201e])[\u00a0\u2007\u202f]+(?=[\p{L}\p{N}])/gu, '$1\n').split('\n');
    if (q.length < 2) return p.split(/[\u00a0\u2007\u202f]+/).join('\n \n').split('\n');
    return [].concat.apply([], q.map(function (s, i) { return i ? [' '].concat(loosen(s)) : loosen(s); }));
  }
  parts = [].concat.apply([], parts.map(loosen));
  parts.forEach(function (p) {
    if (!p.trim()) { gap = cur ? ' ' : ''; return; }
    if (cur && !(most > 0 && lines.length >= most - 1) && measure(cur + gap + p) > room) { lines.push(cur); cur = p; }
    else cur += gap + p;
    gap = '';
  });
  if (cur) lines.push(cur);
  var last = lines[lines.length - 1];
  if (cut && lines.length && measure(last) > room) {
    var head = d3.llmWrapLines(svg, last, room - measure('\u2026'), FS)[0].replace(/[\s,;:.([\u2013\u2014-]+$/, '');
    if (head && measure(head + '\u2026') <= room) lines[lines.length - 1] = head + '\u2026';
  }
  probe.remove();
  return lines;
};
d3.llmNumberEntry = function (svg, cfg) {
  var TYPE_FLOOR = 10, XHTML = 'http://www.w3.org/1999/xhtml';
  cfg = cfg || {};
  var options = cfg.options || {}, container = cfg.container;
  var key = cfg.key || 'value';
  var onChange = typeof cfg.onChange === 'function' ? cfg.onChange : function () {};
  var allowEmpty = cfg.allowEmpty !== false;
  var levels = Array.isArray(cfg.levels) && cfg.levels.length ? cfg.levels.map(String) : null;
  var lo = cfg.min != null && isFinite(+cfg.min) ? +cfg.min : -Infinity;
  var hi = cfg.max != null && isFinite(+cfg.max) ? +cfg.max : Infinity;
  var noop = { value: function () { return null; }, set: function () {}, reset: function () {},
    outOfRange: function () { return false; }, bounds: function () { return { left: 0, right: 0 }; }, node: null,
    destroy: function () {} };
  if (!svg || typeof svg.append !== 'function') return noop;
  var fg = options.themeFg || '#252423', bg = options.themeBg || '#ffffff';
  var neg = options.themeNegative || '#c4314b';
  var fsz = Math.max(TYPE_FLOOR, +cfg.fontSize > 0 ? +cfg.fontSize
    : Math.min(14, Math.min(options.width || 600, options.height || 400) / 55));
  var x = cfg.x != null ? +cfg.x : 0, y = cfg.y != null ? +cfg.y : 0;
  var w = cfg.width != null ? Math.max(fsz * 3, +cfg.width) : fsz * 7;
  var h = +cfg.height > 0 ? +cfg.height : Math.max(24, Math.round(fsz * 1.8));   // a finger's 24 px
  var culture = options.cultureCode || undefined, decimal = '.', group = ',';
  try {
    var parts = new Intl.NumberFormat(culture).formatToParts(12345.6);
    parts.forEach(function (p) { if (p.type === 'decimal') decimal = p.value; if (p.type === 'group') group = p.value; });
  } catch (e) { /* the defaults are the invariant culture's */ }
  var fmtNum;
  try {
    var nf = new Intl.NumberFormat(culture, { maximumFractionDigits: 6 });
    var pf = new Intl.NumberFormat(culture, { style: 'percent', maximumFractionDigits: 4 });
    fmtNum = function (v) { return cfg.percent ? pf.format(v) : nf.format(v); };
  } catch (e) { fmtNum = function (v) { return cfg.percent ? (v * 100) + '%' : String(v); }; }
  var fmt = typeof cfg.format === 'function' ? cfg.format : fmtNum;
  function levelOf(s) {
    var t = String(s == null ? '' : s).trim().toLowerCase();
    for (var i = 0; i < levels.length; i++) if (levels[i].toLowerCase() === t) return levels[i];
    return undefined;
  }
  function parseTyped(s) {
    var t = String(s == null ? '' : s).trim();
    if (t === '') return allowEmpty ? null : undefined;
    if (levels) return levelOf(t);
    t = t.replace(/[$\u20AC\u00A3\u00A5]/g, '').trim();   // the box's own format printed a currency sign ('$62,542'): it reads back as the number
    var pct = false, mult = 1;
    if (/%$/.test(t)) { pct = true; t = t.slice(0, -1).trim(); }
    var suf = /([kKmMbB])$/.exec(t);
    if (suf) { mult = { k: 1e3, m: 1e6, b: 1e9 }[suf[1].toLowerCase()]; t = t.slice(0, -1).trim(); }
    t = t.replace(/[\s\u00a0\u202f']/g, '');
    if (group && group !== decimal) t = t.split(group).join('');
    if (decimal !== '.') t = t.split(decimal).join('.');
    if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return undefined;
    var v = +t * mult;
    if (!isFinite(v)) return undefined;
    if (pct || cfg.percent) v = v / 100;   // '3.2%' is 0.032 anywhere; '3.2' is 0.032 in a percent box
    return v;
  }
  function coerce(v) {
    if (v === null || v === '') return allowEmpty ? null : undefined;
    if (v === undefined || typeof v === 'boolean' || typeof v === 'object') return undefined;
    if (levels) return levelOf(v);
    var n = typeof v === 'number' ? v : NaN;
    if (!isFinite(n) || n < lo || n > hi) return undefined;
    return n;
  }
  function show(v) { return v === null || v === undefined ? '' : (levels ? String(v) : String(fmt(v))); }
  var bag = {};
  if (container) {
    if (!container.__lchKnobs || typeof container.__lchKnobs !== 'object') container.__lchKnobs = {};
    bag = container.__lchKnobs;
  }
  var ui = options.uiState && typeof options.uiState === 'object' ? options.uiState : {};
  var hasRestore = ui.knobs && typeof ui.knobs === 'object' && Object.prototype.hasOwnProperty.call(ui.knobs, key);
  var cur = hasRestore ? coerce(ui.knobs[key]) : undefined;
  var dflt = coerce(cfg['default'] === undefined ? null : cfg['default']);
  if (cur === undefined) cur = dflt === undefined ? null : dflt;
  var g = svg.append('g').attr('class', 'llm-entry lch-control');
  var labelRight = cfg.labelRight != null ? +cfg.labelRight : x - fsz * 0.6, labelW = 0;
  if (cfg.label) {
    var ln = g.append('text').attr('class', 'llm-entry-label').attr('x', labelRight).attr('y', y + fsz * 0.35)
      .attr('text-anchor', 'end').attr('font-size', Math.max(TYPE_FLOOR, fsz * 0.9)).attr('fill', fg)
      .text(String(cfg.label));
    labelW = String(cfg.label).length * Math.max(TYPE_FLOOR, fsz * 0.9) * 0.6;
    try { var m = ln.node().getComputedTextLength(); if (m > 0) labelW = m; } catch (e) { /* estimate */ }
  }
  var fo = g.append('foreignObject').attr('class', 'lch-control').attr('x', x).attr('y', y - h / 2)
    .attr('width', w).attr('height', h);
  var doc = fo.node().ownerDocument;
  var div = doc.createElementNS(XHTML, 'div');
  div.setAttribute('class', 'lch-control');
  div.setAttribute('style', 'margin:0;padding:0;width:100%;height:100%;box-sizing:border-box;line-height:0;');
  var input = doc.createElementNS(XHTML, 'input');
  input.setAttribute('type', 'text');
  input.setAttribute('inputmode', levels ? 'text' : 'decimal');
  input.setAttribute('class', 'lch-control lch-entry');
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('spellcheck', 'false');
  if (cfg.label) input.setAttribute('aria-label', String(cfg.label));
  if (cfg.placeholder != null && cfg.placeholder !== '') input.setAttribute('placeholder', String(cfg.placeholder));
  var baseStyle = 'display:block;box-sizing:border-box;width:100%;height:100%;margin:0;padding:0 ' + Math.round(fsz * 0.4) + 'px;' +
    'font-family:inherit;font-size:' + fsz + 'px;text-align:right;' +
    'color:var(--lch-hc-foreground,' + fg + ');background:var(--lch-hc-background,' + bg + ');' +
    'border:1px solid var(--lch-hc-foreground,' + fg + ');border-radius:3px;outline:none;' +
    '--lch-hint:' + d3.llmFade.hint(fg, bg) + ';';   // on the box itself: a ::placeholder rule is page-wide, and two charts on one page can differ
  function mark(bad) {
    input.setAttribute('style', baseStyle + (bad ? 'box-shadow:0 0 0 2px ' + neg + ';' : ''));
    input.setAttribute('aria-invalid', bad ? 'true' : 'false');
  }
  mark(false);
  input.value = show(cur);
  var ph = doc.createElementNS(XHTML, 'style');
  ph.textContent = '.lch-entry::placeholder{color:inherit;opacity:var(--lch-hint,0.7);}';
  div.appendChild(ph);
  div.appendChild(input);
  fo.node().appendChild(div);
  function persist(phase) {
    bag[key] = cur;
    onChange(cur, phase);
    if (typeof options.setUiState !== 'function') return;
    var live = container && container.__lchUiLiveOpts === options && container.__lchUiLiveSeed === options.uiState
      ? container.__lchUiLive : null;
    var base = live || ui, next = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) next[k] = base[k];
    next.knobs = {};
    for (k in bag) if (Object.prototype.hasOwnProperty.call(bag, k)) next.knobs[k] = bag[k];
    if (container) { container.__lchUiLive = next; container.__lchUiLiveOpts = options; container.__lchUiLiveSeed = options.uiState; }
    try { options.setUiState(next); } catch (e) { /* persistence is advisory, never fatal */ }
  }
  function report() {
    if (typeof options.onControlChange !== 'function') return;
    try { options.onControlChange({ control: 'entry', key: key, value: cur }); }
    catch (e) { /* telemetry is advisory, never fatal */ }
  }
  var committedText = input.value;
  function commit() {
    var v = parseTyped(input.value);
    if (v === undefined) { mark(true); return false; }
    mark(false);
    var changed = v !== cur;
    cur = v;
    input.value = show(cur);
    committedText = input.value;
    if (changed) { persist('change'); report(); }
    return true;
  }
  function stop(ev) { if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation(); }
  input.addEventListener('keydown', function (ev) {
    stop(ev);
    if (ev.key === 'Enter') { if (typeof ev.preventDefault === 'function') ev.preventDefault(); commit(); }
    else if (ev.key === 'Escape') {
      if (typeof ev.preventDefault === 'function') ev.preventDefault();
      input.value = committedText; mark(false);
      if (typeof input.blur === 'function') input.blur();
    }
  });
  input.addEventListener('keyup', stop);
  input.addEventListener('keypress', stop);
  input.addEventListener('change', function (ev) { stop(ev); commit(); });
  ['click', 'dblclick', 'mousedown', 'pointerdown', 'pointerup', 'mouseup', 'contextmenu', 'wheel']
    .forEach(function (t) { div.addEventListener(t, stop); });
  bag[key] = cur;
  onChange(cur, 'init');
  return {
    node: input,
    value: function () { return cur; },
    set: function (v, fire) {
      var c = typeof v === 'string' ? parseTyped(v) : coerce(v);
      if (c === undefined) return;
      cur = c; input.value = show(cur); committedText = input.value; mark(false);
      if (fire === false) { bag[key] = cur; onChange(cur, 'change'); } else persist('change');
    },
    reset: function (fire) {
      cur = dflt === undefined ? null : dflt; input.value = show(cur); committedText = input.value; mark(false);
      if (fire === false) { bag[key] = cur; onChange(cur, 'reset'); } else persist('reset');
    },
    outOfRange: function () { return typeof cur === 'number' && (cur < lo || cur > hi); },
    bounds: function () { return { left: cfg.label ? labelRight - labelW : x, right: x + w }; },
    destroy: function () { g.remove(); }
  };
};
d3.llmResponseCurves = function (data, cfg) {
  cfg = cfg || {};
  var columns = (data && data.columns) || [];
  var allRows = (data && data.rows) || [];
  var colIdx = {};
  for (var ci = 0; ci < columns.length; ci++) {
    var cn = columns[ci] && (columns[ci].name !== undefined ? columns[ci].name : columns[ci]);
    if (cn !== undefined && cn !== null) colIdx[String(cn)] = ci;
  }
  function cell(row, name) {
    if (row === null || row === undefined) return undefined;
    if (Array.isArray(row)) return colIdx[name] === undefined ? undefined : row[colIdx[name]];
    return row[name];
  }
  function num(v) {
    if (v === null || v === undefined || v === '' || typeof v === 'boolean') return NaN;
    var x = typeof v === 'number' ? v : +String(v).trim();
    return isFinite(x) ? x : NaN;
  }
  var spendCol = String(cfg.spend), outcomeCol = String(cfg.outcome);
  var channelCol = String(cfg.channel), periodCol = String(cfg.period);
  var memberCol = cfg.member === undefined || cfg.member === null || String(cfg.member) === '' ? null : String(cfg.member);
  var memberMissing = false;
  if (memberCol !== null) {
    var firstRow = allRows.length ? allRows[0] : null;
    var hasMember = colIdx[memberCol] !== undefined ||
      (firstRow && !Array.isArray(firstRow) && typeof firstRow === 'object' && Object.prototype.hasOwnProperty.call(firstRow, memberCol));
    if (!hasMember && (columns.length || firstRow)) { memberMissing = true; memberCol = null; }
  }
  var rowFloor = +cfg.minRows > 0 ? +cfg.minRows : 8;
  var EXTEND = +cfg.extend > 1 ? Math.min(+cfg.extend, 3) : 1;
  var conf = +cfg.confidence > 0 && +cfg.confidence < 1 ? +cfg.confidence : 0.9;
  var nonNegAll = cfg.nonNegative === true || cfg.nonNegative === outcomeCol ||
    (Array.isArray(cfg.nonNegative) && cfg.nonNegative.map(String).indexOf(outcomeCol) >= 0);
  var GRID = 400, NARROW = 3, CONFOUND_R = 0.8, AIC_MARGIN = 2;
  function lgamma(x) {
    var g = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
      12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
    x -= 1;
    var a = g[0], t = x + 7.5;
    for (var i = 1; i < 9; i++) a += g[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }
  function betacf(a, b, x) {
    var TINY = 1e-300, qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < TINY) d = TINY;
    d = 1 / d;
    var h = d;
    for (var m = 1; m <= 300; m++) {
      var m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
      c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
      c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d;
      var del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-16) break;
    }
    return h;
  }
  function ibeta(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    var bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  function tcdf(t, df) {
    var tail = 0.5 * ibeta(df / (df + t * t), df / 2, 0.5);
    return t >= 0 ? 1 - tail : tail;
  }
  function tquantile(p, df) {
    var lo = 0, hi = 1;
    while (tcdf(hi, df) < p && hi < 1e7) hi *= 2;
    for (var i = 0; i < 200; i++) {
      var mid = (lo + hi) / 2;
      if (tcdf(mid, df) < p) lo = mid; else hi = mid;
      if (hi - lo < 1e-13 * Math.max(1, hi)) break;
    }
    return (lo + hi) / 2;
  }
  var tCache = {};
  function tFor(df) {                     // the two-sided quantile at the chosen confidence; 0 when no degree of freedom is left
    if (!(df >= 1)) return 0;
    if (tCache[df] === undefined) tCache[df] = tquantile(1 - (1 - conf) / 2, df);
    return tCache[df];
  }
  function periodKey(v) {
    if (v === null || v === undefined) return null;
    if (v instanceof Date) return isFinite(+v) ? 'd' + (+v) : null;
    if (typeof v === 'number') return isFinite(v) ? 'n' + v : null;
    var s = String(v).trim();
    return s === '' ? null : 's' + s;
  }
  function periodValue(v) {
    if (v instanceof Date) return +v;
    if (typeof v === 'number') return v;
    var s = String(v).trim();
    if (/^-?\d+(\.\d+)?$/.test(s)) return +s;
    return Date.parse(s);
  }
  function olsLine(xs, ys) {
    var n = xs.length, sx = 0, sy = 0, i;
    for (i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; }
    var xb = sx / n, yb = sy / n, sxx = 0, sxy = 0;
    for (i = 0; i < n; i++) { sxx += (xs[i] - xb) * (xs[i] - xb); sxy += (xs[i] - xb) * (ys[i] - yb); }
    var b = sxx > 0 ? sxy / sxx : 0, a = yb - b * xb, rss = 0;
    for (i = 0; i < n; i++) { var e = ys[i] - a - b * xs[i]; rss += e * e; }
    var df = n - 2, s2 = df >= 1 ? rss / df : 0;
    var cov = sxx > 0 ? [[s2 * (1 / n + xb * xb / sxx), -s2 * xb / sxx], [-s2 * xb / sxx, s2 / sxx]] : [[s2 / n, 0], [0, 0]];
    return { a: a, b: b, rss: rss, df: df >= 1 ? df : 0, cov: cov, aic: aic(rss, n, 2) };
  }
  function aic(rss, n, p) { return n * Math.log(Math.max(rss, 1e-300) / n) + 2 * p; }
  function lsAt(xs, ys, K) {              // (c, V, rss) of the curve at this K by least squares; null when V is not positive
    var n = xs.length, gs = new Array(n), gb = 0, yb = 0, i;
    for (i = 0; i < n; i++) { gs[i] = xs[i] / (K + xs[i]); gb += gs[i]; yb += ys[i]; }
    gb /= n; yb /= n;
    var sgg = 0, sgy = 0;
    for (i = 0; i < n; i++) { sgg += (gs[i] - gb) * (gs[i] - gb); sgy += (gs[i] - gb) * (ys[i] - yb); }
    if (!(sgg > 0)) return null;
    var V = sgy / sgg;
    if (!(V > 0)) return null;
    var c = yb - V * gb, rss = 0;
    for (i = 0; i < n; i++) { var e = ys[i] - c - V * gs[i]; rss += e * e; }
    return { c: c, V: V, rss: rss };
  }
  function invert(M) {                    // Gauss-Jordan with partial pivoting on the correlation scale; null when singular
    var k = M.length, d = [], A = [], i, j, r;
    for (i = 0; i < k; i++) { d[i] = Math.sqrt(M[i][i]); if (!(d[i] > 0)) return null; }
    for (i = 0; i < k; i++) {
      A.push([]);
      for (j = 0; j < k; j++) A[i].push(M[i][j] / (d[i] * d[j]));
      for (j = 0; j < k; j++) A[i].push(i === j ? 1 : 0);
    }
    for (i = 0; i < k; i++) {
      var piv = i;
      for (r = i + 1; r < k; r++) if (Math.abs(A[r][i]) > Math.abs(A[piv][i])) piv = r;
      if (!(Math.abs(A[piv][i]) > 1e-15)) return null;
      var tmp = A[i]; A[i] = A[piv]; A[piv] = tmp;
      var p = A[i][i];
      for (j = 0; j < 2 * k; j++) A[i][j] /= p;
      for (r = 0; r < k; r++) {
        if (r === i) continue;
        var f = A[r][i];
        if (f !== 0) for (j = 0; j < 2 * k; j++) A[r][j] -= f * A[i][j];
      }
    }
    var out = [];
    for (i = 0; i < k; i++) { out.push([]); for (j = 0; j < k; j++) out[i].push(A[i][k + j] / (d[i] * d[j])); }
    return out;
  }
  function polish(xs, ys, c, V, K, kMin, kMax) {
    var n = xs.length;
    function rssOf(c0, V0, K0) {
      var s = 0;
      for (var i = 0; i < n; i++) { var e = ys[i] - c0 - V0 * xs[i] / (K0 + xs[i]); s += e * e; }
      return s;
    }
    var rss = rssOf(c, V, K);
    for (var it = 0; it < 20; it++) {
      var A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], r3 = [0, 0, 0], i, u, w;
      for (i = 0; i < n; i++) {
        var den = K + xs[i], row = [1, xs[i] / den, -V * xs[i] / (den * den)], res = ys[i] - c - V * xs[i] / den;
        for (u = 0; u < 3; u++) { r3[u] += row[u] * res; for (w = 0; w < 3; w++) A[u][w] += row[u] * row[w]; }
      }
      var inv = invert(A);
      if (!inv) break;
      var step = [0, 0, 0];
      for (u = 0; u < 3; u++) for (w = 0; w < 3; w++) step[u] += inv[u][w] * r3[w];
      var scale = 1, next = null;
      for (var h = 0; h < 10; h++) {
        var c2 = c + scale * step[0], V2 = V + scale * step[1], K2 = K + scale * step[2];
        if (V2 > 0 && K2 >= kMin && K2 <= kMax) {
          var r2 = rssOf(c2, V2, K2);
          if (r2 <= rss) { next = { c: c2, V: V2, K: K2, rss: r2 }; break; }
        }
        scale /= 2;
      }
      if (!next) break;
      var small = Math.abs(next.K - K) <= 1e-14 * K && Math.abs(next.V - V) <= 1e-14 * V;
      c = next.c; V = next.V; K = next.K; rss = next.rss;
      if (small) break;
    }
    return { c: c, V: V, K: K, rss: rss };
  }
  function profileFit(xs, ys) {
    var n = xs.length, lo = Infinity, hi = -Infinity, i;
    for (i = 0; i < n; i++) { if (xs[i] < lo) lo = xs[i]; if (xs[i] > hi) hi = xs[i]; }
    var lnLo = Math.log(Math.max(1e-6, 0.02 * lo)), lnHi = Math.log(200 * hi), step = (lnHi - lnLo) / (GRID - 1);
    function lnK(j) { return j === GRID - 1 ? lnHi : lnLo + j * step; }
    var best = -1, bestFit = null;
    for (var j = 0; j < GRID; j++) {
      var r = lsAt(xs, ys, Math.exp(lnK(j)));
      if (r && (bestFit === null || r.rss < bestFit.rss)) { best = j; bestFit = r; bestFit.K = Math.exp(lnK(j)); }
    }
    if (best < 0) return { noV: true };
    if (best === GRID - 1) return { edge: true };
    function F(lk) { var q = lsAt(xs, ys, Math.exp(lk)); return q ? q.rss : Infinity; }
    var a = lnK(best > 0 ? best - 1 : 0), b = lnK(best + 1), inv = (Math.sqrt(5) - 1) / 2;
    var c1 = b - inv * (b - a), d1 = a + inv * (b - a), fc = F(c1), fd = F(d1);
    for (var it = 0; it < 300 && b - a > 1e-10; it++) {
      if (fc < fd) { b = d1; d1 = c1; fd = fc; c1 = b - inv * (b - a); fc = F(c1); }
      else { a = c1; c1 = d1; fc = fd; d1 = a + inv * (b - a); fd = F(d1); }
    }
    var K = Math.exp((a + b) / 2), q = lsAt(xs, ys, K);
    if (!q || q.rss > bestFit.rss) { q = bestFit; K = bestFit.K; }
    q = polish(xs, ys, q.c, q.V, K, Math.exp(lnK(best > 0 ? best - 1 : 0)), Math.exp(lnK(best + 1)));
    K = q.K;
    var JtJ = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], row;
    for (i = 0; i < n; i++) {
      var den = K + xs[i];
      row = [1, xs[i] / den, -q.V * xs[i] / (den * den)];
      for (var u = 0; u < 3; u++) for (var w = 0; w < 3; w++) JtJ[u][w] += row[u] * row[w];
    }
    var inverse = invert(JtJ), df = n - 3, s2 = df >= 1 ? q.rss / df : 0, cov = null;
    if (inverse) {
      cov = [];
      for (var u2 = 0; u2 < 3; u2++) { cov.push([]); for (var w2 = 0; w2 < 3; w2++) cov[u2].push(s2 * inverse[u2][w2]); }
    }
    return { c: q.c, V: q.V, K: K, rss: q.rss, cov: cov, df: df >= 1 ? df : 0, aic: aic(q.rss, n, 3) };
  }
  function pearson(xs, ys) {              // null when either side does not vary
    var n = xs.length, i;
    if (n < 3) return null;
    var mx = 0, my = 0;
    for (i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
    mx /= n; my /= n;
    var sxx = 0, syy = 0, sxy = 0;
    for (i = 0; i < n; i++) { sxx += (xs[i] - mx) * (xs[i] - mx); syy += (ys[i] - my) * (ys[i] - my); sxy += (xs[i] - mx) * (ys[i] - my); }
    return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : null;
  }
  function memberStats(mp) {
    var M = mp.names.length, n = mp.xs.length, cnt = [], i;
    for (i = 0; i < M; i++) cnt.push(0);
    for (i = 0; i < n; i++) cnt[mp.mi[i]]++;
    return { M: M, n: n, cnt: cnt };
  }
  function trendStats(st, mp) {
    var tb = [], stt = [], k = [], i;
    for (i = 0; i < st.M; i++) { tb.push(0); stt.push(0); }
    for (i = 0; i < st.n; i++) tb[mp.mi[i]] += mp.rk[i];
    for (i = 0; i < st.M; i++) tb[i] = st.cnt[i] > 0 ? tb[i] / st.cnt[i] : 0;
    for (i = 0; i < st.n; i++) { var dt = mp.rk[i] - tb[mp.mi[i]]; stt[mp.mi[i]] += dt * dt; }
    var kSum = 0;
    for (i = 0; i < st.M; i++) { k.push(st.cnt[i] === 0 ? 0 : stt[i] > 1e-12 ? 2 : 1); kSum += k[i]; }
    return { tb: tb, stt: stt, k: k, kSum: kSum };
  }
  function lineOf(st, mp, tr, v) {        // each member's intercept (at its mean rank) and slope over the ranks, fitted to v
    var mean = [], slope = [], i;
    for (i = 0; i < st.M; i++) { mean.push(0); slope.push(0); }
    for (i = 0; i < st.n; i++) mean[mp.mi[i]] += v[i];
    for (i = 0; i < st.M; i++) mean[i] = st.cnt[i] > 0 ? mean[i] / st.cnt[i] : 0;
    for (i = 0; i < st.n; i++) { var j = mp.mi[i]; if (tr.k[j] === 2) slope[j] += (mp.rk[i] - tr.tb[j]) * (v[i] - mean[j]); }
    for (i = 0; i < st.M; i++) slope[i] = tr.k[i] === 2 ? slope[i] / tr.stt[i] : 0;
    return { mean: mean, slope: slope };
  }
  function within(st, mp, tr, v) {        // v with each member's own line removed
    var L = lineOf(st, mp, tr, v), out = new Array(st.n);
    for (var i = 0; i < st.n; i++) { var j = mp.mi[i]; out[i] = v[i] - L.mean[j] - L.slope[j] * (mp.rk[i] - tr.tb[j]); }
    return out;
  }
  function sumAt(st, tr, L, tL) {         // the members' lines summed at rank tL
    var s = 0;
    for (var j = 0; j < st.M; j++) if (st.cnt[j] > 0) s += L.mean[j] + L.slope[j] * (tL - tr.tb[j]);
    return s;
  }
  function weighted(mp, v) {              // v times its member's weight 1/a_i: every member counts alike in the shape
    var out = new Array(v.length);
    for (var i = 0; i < v.length; i++) out[i] = v[i] * mp.w[mp.mi[i]];
    return out;
  }
  function gOf(mp, K) {                   // a_i u/(K + u) with u = x/s_i, and its derivative in K; 0 for a member with no spend
    var n = mp.xs.length, g = new Array(n), d = new Array(n);
    for (var i = 0; i < n; i++) {
      var s = mp.s[mp.mi[i]], a = mp.a[mp.mi[i]];
      if (!(s > 0)) { g[i] = 0; d[i] = 0; continue; }
      var u = mp.xs[i] / s;
      g[i] = a * u / (K + u); d[i] = -a * u / ((K + u) * (K + u));
    }
    return { g: g, d: d };
  }
  function memberLs(st, mp, tr, yd, K) {  // (V, rss) at this K, the members' lines concentrated out; null when V is not positive
    var gd = within(st, mp, tr, weighted(mp, gOf(mp, K).g)), sgg = 0, sgy = 0, i;
    for (i = 0; i < st.n; i++) { sgg += gd[i] * gd[i]; sgy += gd[i] * yd[i]; }
    if (!(sgg > 0)) return null;
    var V = sgy / sgg;
    if (!(V > 0)) return null;
    var rss = 0;
    for (i = 0; i < st.n; i++) { var e = yd[i] - V * gd[i]; rss += e * e; }
    return { V: V, rss: rss };
  }
  function memberFit(mp, tryCurve) {
    var st = memberStats(mp), tr = trendStats(st, mp), n = st.n, M = st.M, i, S = 0, A = 0, nPos = 0;
    var ym = lineOf(st, mp, tr, mp.ys).mean;
    mp.a = ym.slice();
    for (i = 0; i < M; i++) if (mp.s[i] > 0) { S += mp.s[i]; A += mp.a[i]; nPos++; }
    var aPos = 0, aN = 0;
    for (i = 0; i < M; i++) if (mp.a[i] > 0) { aPos += mp.a[i]; aN++; }
    mp.w = [];
    for (i = 0; i < M; i++) mp.w.push(mp.a[i] > 0 ? 1 / mp.a[i] : aN > 0 ? aN / aPos : 1);
    var tL = -Infinity;                   // the latest period in view: where the members' lines are read
    for (i = 0; i < n; i++) if (mp.rk[i] > tL) tL = mp.rk[i];
    var lev = 0;                          // sum over members of the leverage of their line at tL, on the weighted scale
    for (i = 0; i < M; i++) {
      if (st.cnt[i] === 0) continue;
      var h = 1 / st.cnt[i] + (tr.k[i] === 2 ? (tL - tr.tb[i]) * (tL - tr.tb[i]) / tr.stt[i] : 0);
      lev += h / (mp.w[i] * mp.w[i]);
    }
    var yd = within(st, mp, tr, weighted(mp, mp.ys));
    var gl = new Array(n);
    for (i = 0; i < n; i++) { var si = mp.s[mp.mi[i]]; gl[i] = si > 0 ? mp.a[mp.mi[i]] * mp.xs[i] / si : 0; }
    var gld = within(st, mp, tr, weighted(mp, gl)), sxx = 0, sxy = 0;
    for (i = 0; i < n; i++) { sxx += gld[i] * gld[i]; sxy += gld[i] * yd[i]; }
    var b = sxx > 0 ? sxy / sxx : 0, lrss = 0;
    for (i = 0; i < n; i++) { var le = yd[i] - b * gld[i]; lrss += le * le; }
    var ldf = n - tr.kSum - 1, ls2 = ldf >= 1 ? lrss / ldf : 0, vb = sxx > 0 ? ls2 / sxx : 0;
    var glAt = sumAt(st, tr, lineOf(st, mp, tr, gl), tL), r = S > 0 ? A / S : 0;
    var resLine = new Array(n);
    for (i = 0; i < n; i++) resLine[i] = mp.ys[i] - b * gl[i];
    var lineL = lineOf(st, mp, tr, resLine);
    var line = { a: sumAt(st, tr, lineL, tL), b: b * r, rss: lrss, df: ldf >= 1 ? ldf : 0, aic: aic(lrss, n, tr.kSum + 1),
      cov: [[ls2 * lev + glAt * glAt * vb, -glAt * vb * r], [-glAt * vb * r, vb * r * r]], memberLine: lineL };
    var us = [], urk = [], umi = [], uLo = Infinity, uHi = -Infinity;
    for (i = 0; i < n; i++) {
      var sm = mp.s[mp.mi[i]];
      if (!(sm > 0)) continue;
      var uu = mp.xs[i] / sm;
      us.push(uu); urk.push(mp.rk[i]); umi.push(mp.mi[i]);
      if (uu < uLo) uLo = uu; if (uu > uHi) uHi = uu;
    }
    var ust = memberStats({ names: mp.names, mi: umi, xs: us }), saa = 0, srr = 0, sar = 0;
    var um = lineOf(ust, { mi: umi, rk: urk }, { k: [], tb: [], stt: [] }, us).mean, rm = lineOf(ust, { mi: umi, rk: urk }, { k: [], tb: [], stt: [] }, urk).mean;
    for (i = 0; i < us.length; i++) {
      var da = us[i] - um[umi[i]], dr = urk[i] - rm[umi[i]];
      saa += da * da; srr += dr * dr; sar += da * dr;
    }
    var confR = us.length - M >= 2 && saa > 0 && srr > 0 ? sar / Math.sqrt(saa * srr) : null;
    var out = { line: line, prof: null, S: S, A: A, uLo: uLo, uHi: uHi, confoundR: confR, st: st, tr: tr, tL: tL };
    if (!tryCurve || n < 4 || !(uHi > 0) || !(S > 0) || !(A > 0) || n - tr.kSum < 3) return out;
    var lnLo = Math.log(Math.max(1e-6, 0.02 * uLo)), lnHi = Math.log(200 * uHi), step = (lnHi - lnLo) / (GRID - 1);
    function lnK(j) { return j === GRID - 1 ? lnHi : lnLo + j * step; }
    var best = -1, bestFit = null;
    for (var j = 0; j < GRID; j++) {
      var q0 = memberLs(st, mp, tr, yd, Math.exp(lnK(j)));
      if (q0 && (bestFit === null || q0.rss < bestFit.rss)) { best = j; bestFit = q0; bestFit.K = Math.exp(lnK(j)); }
    }
    if (best < 0) { out.prof = { noV: true }; return out; }
    if (best === GRID - 1) { out.prof = { edge: true }; return out; }
    function F(lk) { var q = memberLs(st, mp, tr, yd, Math.exp(lk)); return q ? q.rss : Infinity; }
    var lo = lnK(best > 0 ? best - 1 : 0), hi = lnK(best + 1), inv = (Math.sqrt(5) - 1) / 2;
    var c1 = hi - inv * (hi - lo), d1 = lo + inv * (hi - lo), fc = F(c1), fd = F(d1);
    for (var it = 0; it < 300 && hi - lo > 1e-10; it++) {
      if (fc < fd) { hi = d1; d1 = c1; fd = fc; c1 = hi - inv * (hi - lo); fc = F(c1); }
      else { lo = c1; c1 = d1; fc = fd; d1 = lo + inv * (hi - lo); fd = F(d1); }
    }
    var K = Math.exp((lo + hi) / 2), q = memberLs(st, mp, tr, yd, K);
    if (!q || q.rss > bestFit.rss) { q = bestFit; K = bestFit.K; }
    var V = q.V, rss = q.rss, kMin = Math.exp(lnK(best > 0 ? best - 1 : 0)), kMax = Math.exp(lnK(best + 1));
    function jac(V0, K0) {                 // the within residuals and Jacobian columns over (V, K)
      var go = gOf(mp, K0), gd = within(st, mp, tr, weighted(mp, go.g)), hd = within(st, mp, tr, weighted(mp, go.d)), res = new Array(n), s0 = 0;
      for (var k = 0; k < n; k++) { res[k] = yd[k] - V0 * gd[k]; s0 += res[k] * res[k]; }
      return { gd: gd, hd: hd, res: res, rss: s0, g: go.g, d: go.d };
    }
    var J = jac(V, K);
    rss = J.rss;
    for (var pit = 0; pit < 20; pit++) {
      var A00 = 0, A01 = 0, A11 = 0, r0 = 0, r1 = 0;
      for (i = 0; i < n; i++) {
        var j0 = J.gd[i], j1 = V * J.hd[i];
        A00 += j0 * j0; A01 += j0 * j1; A11 += j1 * j1; r0 += j0 * J.res[i]; r1 += j1 * J.res[i];
      }
      var Ai = invert([[A00, A01], [A01, A11]]);
      if (!Ai) break;
      var sV = Ai[0][0] * r0 + Ai[0][1] * r1, sK = Ai[1][0] * r0 + Ai[1][1] * r1, scale = 1, next = null;
      for (var h2 = 0; h2 < 10; h2++) {
        var V2 = V + scale * sV, K2 = K + scale * sK;
        if (V2 > 0 && K2 >= kMin && K2 <= kMax) {
          var J2 = jac(V2, K2);
          if (J2.rss <= rss) { next = { V: V2, K: K2, J: J2 }; break; }
        }
        scale /= 2;
      }
      if (!next) break;
      var small = Math.abs(next.K - K) <= 1e-14 * K && Math.abs(next.V - V) <= 1e-14 * V;
      V = next.V; K = next.K; J = next.J; rss = J.rss;
      if (small) break;
    }
    var B00 = 0, B01 = 0, B11 = 0;
    for (i = 0; i < n; i++) { var k0 = J.gd[i], k1 = V * J.hd[i]; B00 += k0 * k0; B01 += k0 * k1; B11 += k1 * k1; }
    var Bi = invert([[B00, B01], [B01, B11]]), df = n - tr.kSum - 2, s2 = df >= 1 ? rss / df : 0, cov = null;
    var gAt = sumAt(st, tr, lineOf(st, mp, tr, J.g), tL), dAt = sumAt(st, tr, lineOf(st, mp, tr, J.d), tL);
    var resCurve = new Array(n);
    for (i = 0; i < n; i++) resCurve[i] = mp.ys[i] - V * J.g[i];
    var curveL = lineOf(st, mp, tr, resCurve), c = sumAt(st, tr, curveL, tL);
    if (Bi) {
      var C = [[s2 * Bi[0][0], s2 * Bi[0][1]], [s2 * Bi[1][0], s2 * Bi[1][1]]];
      var hv = [gAt, V * dAt], Ch = [C[0][0] * hv[0] + C[0][1] * hv[1], C[1][0] * hv[0] + C[1][1] * hv[1]];
      var vc = s2 * lev + hv[0] * Ch[0] + hv[1] * Ch[1];
      cov = [[vc, -A * Ch[0], -S * Ch[1]], [-A * Ch[0], A * A * C[0][0], A * S * C[0][1]], [-S * Ch[1], A * S * C[1][0], S * S * C[1][1]]];
    }
    out.prof = { c: c, V: A * V, K: S * K, rss: rss, cov: cov, df: df >= 1 ? df : 0, aic: aic(rss, n, tr.kSum + 2), memberLine: curveL, Vu: V, Ku: K };
    return out;
  }
  function fitChannel(name, pts, tryCurve, mp) {
    var n = pts.length, xs = [], ys = [], ps = [], i;
    for (i = 0; i < n; i++) { xs.push(pts[i].x); ys.push(pts[i].y); ps.push(pts[i].rank); }
    var lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs);
    if (mp) return fitMembers(name, pts, lo, hi, tryCurve, mp);
    var line = olsLine(xs, ys), prof = tryCurve && n >= 4 ? profileFit(xs, ys) : null;
    var mm = prof && prof.cov ? prof : null, why, curved = false, dAIC = null;
    if (!tryCurve || n < 4) why = 'rows';
    else if (prof.noV) why = 'noV';
    else if (prof.edge) why = 'edge';
    else if (!mm) why = 'singular';
    else {
      dAIC = line.aic - mm.aic;
      curved = dAIC > AIC_MARGIN;
      why = curved ? 'curved' : 'aic';
    }
    var r = pearson(ps, xs);
    var confound = r !== null && Math.abs(r) >= CONFOUND_R ? { r: r, direction: r > 0 ? 'rose' : 'fell' } : null;
    var cv = {
      name: name, n: n, lo: lo, hi: hi, span: lo > 0 ? hi / lo : Infinity, narrow: !(hi / lo >= NARROW), confound: confound,
      confoundR: r, nonNeg: nonNegAll, mm: mm ? { c: mm.c, V: mm.V, K: mm.K, rss: mm.rss, cov: mm.cov, df: mm.df, aic: mm.aic } : null,
      line: line, dAIC: dAIC, why: why, curved: curved, isLine: !curved,
      verdict: curved ? d3.llmText('d3.allocator.verdict_curved', 'diminishing returns shown') : d3.llmText('d3.allocator.verdict_straight', 'straight in this data')
    };
    if (curved) {
      cv.c = mm.c; cv.V = mm.V; cv.K = mm.K; cv.a = null; cv.b = null; cv.cov = mm.cov; cv.df = mm.df;
      cv.params = ['c', 'V', 'K']; cv.falling = false;
    } else {
      cv.c = line.a; cv.V = null; cv.K = null; cv.a = line.a; cv.b = line.b; cv.cov = line.cov; cv.df = line.df;
      cv.params = ['a', 'b']; cv.falling = !(line.b > 0);
    }
    cv.periods = n; cv.members = null;
    return cv;
  }
  function fitMembers(name, pts, lo, hi, tryCurve, mp) {
    var f = memberFit(mp, tryCurve), n = f.st.n, prof = f.prof, line = f.line;
    var mm = prof && prof.cov ? prof : null, why, curved = false, dAIC = null;
    if (!tryCurve || n < 4) why = 'rows';
    else if (!prof || prof.noV) why = 'noV';
    else if (prof.edge) why = 'edge';
    else if (!mm) why = 'singular';
    else {
      dAIC = line.aic - mm.aic;
      curved = dAIC > AIC_MARGIN;
      why = curved ? 'curved' : 'aic';
    }
    var r = f.confoundR, span = f.uLo > 0 ? f.uHi / f.uLo : Infinity;
    var confound = r !== null && Math.abs(r) >= CONFOUND_R ? { r: r, direction: r > 0 ? 'rose' : 'fell' } : null;
    var L = curved ? mm.memberLine : line.memberLine, tr = f.tr;
    var members = mp.names.map(function (nm, i) {
      return { name: nm, s: mp.s[i], a: mp.a[i], n: f.st.cnt[i], trend: L.slope[i],
        c: f.st.cnt[i] > 0 ? L.mean[i] + L.slope[i] * (f.tL - tr.tb[i]) : 0 };
    });
    var shift = Object.create(null);
    for (var k = 0; k < n; k++) shift[mp.rk[k]] = (shift[mp.rk[k]] || 0) + L.slope[mp.mi[k]] * (f.tL - mp.rk[k]);
    var cv = {
      name: name, n: n, lo: lo, hi: hi, span: span, narrow: !(span >= NARROW), confound: confound, confoundR: r,
      nonNeg: nonNegAll, mm: mm ? { c: mm.c, V: mm.V, K: mm.K, rss: mm.rss, cov: mm.cov, df: mm.df, aic: mm.aic } : null,
      line: { a: line.a, b: line.b, rss: line.rss, df: line.df, aic: line.aic, cov: line.cov }, dAIC: dAIC, why: why,
      curved: curved, isLine: !curved, verdict: curved ? d3.llmText('d3.allocator.verdict_curved', 'diminishing returns shown') : d3.llmText('d3.allocator.verdict_straight', 'straight in this data'),
      periods: pts.length, members: members, shiftByRank: shift
    };
    if (curved) {
      cv.c = mm.c; cv.V = mm.V; cv.K = mm.K; cv.a = null; cv.b = null; cv.cov = mm.cov; cv.df = mm.df;
      cv.params = ['c', 'V', 'K']; cv.falling = false;
    } else {
      cv.c = line.a; cv.V = null; cv.K = null; cv.a = line.a; cv.b = line.b; cv.cov = line.cov; cv.df = line.df;
      cv.params = ['a', 'b']; cv.falling = !(line.b > 0);
    }
    return cv;
  }
  function fval(cv, x) { return cv.isLine ? cv.a + cv.b * x : cv.c + cv.V * x / (cv.K + x); }
  function fder(cv, x) { return cv.isLine ? cv.b : cv.V * cv.K / ((cv.K + x) * (cv.K + x)); }
  function fgrad(cv, x) { return cv.isLine ? [1, x] : [1, x / (cv.K + x), -cv.V * x / ((cv.K + x) * (cv.K + x))]; }
  function quad(C, g) {
    var s = 0;
    for (var i = 0; i < g.length; i++) for (var j = 0; j < g.length; j++) s += g[i] * C[i][j] * g[j];
    return s;
  }
  var rowPos = null;                      // a row's position in data.rows, so a point can name the rows behind it
  function positionOf(rows, k, row) {
    if (rows === allRows) return k;
    if (rowPos === null && typeof Map === 'function') {
      rowPos = new Map();
      for (var q = 0; q < allRows.length; q++) rowPos.set(allRows[q], q);
    }
    var hit = rowPos ? rowPos.get(row) : undefined;
    return hit === undefined ? k : hit;
  }
  function tabulate(rows) {
    var byChannel = Object.create(null), order = [], seenPeriod = Object.create(null), periods = [], blanks = 0;
    for (var k = 0; k < rows.length; k++) {
      var row = rows[k], ch = cell(row, channelCol), pr = cell(row, periodCol);
      var chKey = ch === null || ch === undefined ? '' : String(ch).trim(), pKey = periodKey(pr);
      var x = num(cell(row, spendCol)), y = num(cell(row, outcomeCol));
      var mv = memberCol === null ? null : cell(row, memberCol), mKey = mv === null || mv === undefined ? '' : String(mv).trim();
      if (chKey === '' || pKey === null || !isFinite(x) || !isFinite(y) || (memberCol !== null && mKey === '')) { blanks++; continue; }
      if (!byChannel[chKey]) {
        byChannel[chKey] = { name: chKey, cells: Object.create(null), keys: [], members: Object.create(null), memberOrder: [], memberPoints: 0 };
        order.push(chKey);
      }
      if (!seenPeriod[pKey]) { seenPeriod[pKey] = { key: pKey, raw: pr, first: periods.length, value: periodValue(pr) }; periods.push(seenPeriod[pKey]); }
      var chan = byChannel[chKey], pt = chan.cells[pKey];
      if (!pt) { pt = chan.cells[pKey] = { x: 0, y: 0, rows: [], period: pr, pKey: pKey }; chan.keys.push(pKey); }
      pt.x += x; pt.y += y; pt.rows.push(positionOf(rows, k, row));
      if (memberCol !== null) {           // the member's own point in this period: rows finer than (member, period) are summed
        var mem = chan.members[mKey];
        if (!mem) { mem = chan.members[mKey] = { name: mKey, cells: Object.create(null), keys: [] }; chan.memberOrder.push(mKey); }
        var mpt = mem.cells[pKey];
        if (!mpt) { mpt = mem.cells[pKey] = { x: 0, y: 0 }; mem.keys.push(pKey); chan.memberPoints++; }
        mpt.x += x; mpt.y += y;
      }
    }
    var chronological = periods.length > 0 && periods.every(function (p) { return isFinite(p.value); });
    periods.sort(function (a, b) {
      if (chronological && a.value !== b.value) return a.value < b.value ? -1 : 1;
      return a.first - b.first;
    });
    var rank = Object.create(null);
    periods.forEach(function (p, i) { rank[p.key] = i; });
    return { byChannel: byChannel, order: order, periods: periods, rank: rank, blanks: blanks };
  }
  var holder = cfg.container && typeof cfg.container === 'object' ? cfg.container : null;
  var modelKey = JSON.stringify(memberCol === null ? [spendCol, outcomeCol, channelCol, periodCol, nonNegAll]
    : [spendCol, outcomeCol, channelCol, periodCol, nonNegAll, memberCol]);
  var last = holder && holder.__lchCurvesLast && holder.__lchCurvesLast.key === modelKey ? holder.__lchCurvesLast.fit : null;
  var current = null, lastSolve = { total: null, locks: {} };
  function defaultTotal() {              // before any solve, the total the reader has now: the latest period's spends
    if (lastSolve.total !== null && isFinite(lastSolve.total)) return lastSolve.total;
    var s = 0, sp = now().current.spends;
    for (var i = 0; i < sp.length; i++) s += sp[i];
    return s;
  }
  function fit(rowsInView) {
    var rows = rowsInView ? (Array.isArray(rowsInView) ? rowsInView : rowsInView.rows || []) : allRows;
    var tab = tabulate(rows), notes = [], names = tab.order.slice();
    var restsOn = function (nm) { var ch = tab.byChannel[nm]; return memberCol === null ? ch.keys.length : ch.memberPoints; };
    var rarest = names.length ? Infinity : 0;
    names.forEach(function (nm) { rarest = Math.min(rarest, restsOn(nm)); });
    var belowFloor = names.length > 0 && rarest < rowFloor;
    if (belowFloor && last) {
      var keep = {};
      for (var key in last) if (Object.prototype.hasOwnProperty.call(last, key)) keep[key] = last[key];
      keep.stale = true; keep.nInView = names.reduce(function (s, nm) { return s + restsOn(nm); }, 0);
      return keep;
    }
    if (memberMissing) notes.push(d3.llmText('d3.allocator.member_missing', '{member} is not in the data, so each curve rests on its channel\'s per-period totals', { member: String(cfg.member) }));
    if (tab.blanks) notes.push(d3.llmText('d3.allocator.blank_rows', tab.blanks === 1 ? '{count} row with a blank left out' : '{count} rows with a blank left out', { count: tab.blanks }, tab.blanks));
    var curves = names.map(function (nm) {
      var chan = tab.byChannel[nm];
      var pts = chan.keys.map(function (k) {
        var p = chan.cells[k];
        return { x: p.x, y: p.y, period: p.period, rank: tab.rank[k], rows: p.rows };
      });
      pts.sort(function (a, b) { return a.rank - b.rank; });
      var mp = null;
      if (memberCol !== null) {           // each member's points, in period order, and its typical spend (their mean)
        mp = { names: chan.memberOrder.slice(), s: [], mi: [], xs: [], ys: [], rk: [] };
        mp.names.forEach(function (mn, mIdx) {
          var mem = chan.members[mn], ks = mem.keys.slice().sort(function (a, b) { return tab.rank[a] - tab.rank[b]; }), sx = 0;
          ks.forEach(function (pk) {
            var c = mem.cells[pk];
            mp.mi.push(mIdx); mp.xs.push(c.x); mp.ys.push(c.y); mp.rk.push(tab.rank[pk]); sx += c.x;
          });
          mp.s.push(ks.length ? sx / ks.length : 0);
        });
      }
      var cv = fitChannel(nm, pts, !belowFloor, mp);
      var shift = cv.shiftByRank;
      delete cv.shiftByRank;
      cv.points = pts.map(function (p) {
        return shift ? { x: p.x, y: p.y + (shift[p.rank] || 0), yObserved: p.y, period: p.period, rows: p.rows }
          : { x: p.x, y: p.y, period: p.period, rows: p.rows };
      });
      return cv;
    });
    var latest = tab.periods.length ? tab.periods[tab.periods.length - 1] : null;
    var cur = { period: latest ? latest.raw : null, spends: [], absent: [] };
    curves.forEach(function (cv, i) {
      var pt = latest ? tab.byChannel[cv.name].cells[latest.key] : null;
      cur.spends.push(pt ? pt.x : 0);
      if (!pt) cur.absent.push(cv.name);
    });
    curves.forEach(function (cv) { cv.capHi = cv.isLine || !(EXTEND > 1) ? cv.hi : cv.hi * EXTEND; });
    var tr = { lo: 0, hi: 0 };
    curves.forEach(function (cv) { tr.lo += cv.lo; tr.hi += cv.capHi; });
    var out = { curves: curves, channels: names, periods: tab.periods.map(function (p) { return p.raw; }), floor: rowFloor,
      rarest: names.length ? rarest : 0, belowFloor: belowFloor, stale: false, nInView: curves.reduce(function (s, cv) { return s + cv.n; }, 0),
      totalRange: tr, current: cur, notes: notes, confidence: conf, member: memberCol };
    if (belowFloor) notes.push(memberCol === null
      ? d3.llmText('d3.allocator.below_floor', 'fewer than {floor} periods for the rarest channel: every channel is read as a straight line', { floor: rowFloor })
      : d3.llmText('d3.allocator.below_floor_member', 'fewer than {floor} {member}-period rows for the rarest channel: every channel is read as a straight line', { floor: rowFloor, member: memberCol }));
    if (!belowFloor) { last = out; if (holder) holder.__lchCurvesLast = { key: modelKey, fit: out }; }
    return out;
  }
  function now() { return current || (current = fit()); }
  function curveAt(i) {
    var cs = now().curves;
    if (typeof i === 'string') { for (var k = 0; k < cs.length; k++) if (cs[k].name === i) return k; return -1; }
    return i >= 0 && i < cs.length ? i : -1;
  }
  function at(i, x) {
    var k = curveAt(i);
    if (k < 0) return null;
    var cv = now().curves[k];
    x = +x;
    var mean = fval(cv, x), se = Math.sqrt(Math.max(0, quad(cv.cov, fgrad(cv, x)))), half = tFor(cv.df) * se;
    var lo = mean - half, hi = mean + half, clipped = false;
    if (cv.nonNeg && (lo < 0 || hi < 0)) { lo = Math.max(0, lo); hi = Math.max(0, hi); clipped = true; }
    return { mean: mean, lo: lo, hi: hi, se: se, marginal: fder(cv, x), outside: x < cv.lo || x > cv.hi, clipped: clipped };
  }
  function marginalAt(i, x, step) {
    var k = curveAt(i);
    if (k < 0) return NaN;
    return fder(now().curves[k], +x) * (+step > 0 ? +step : 1);
  }
  function niceStep(total) {
    var v = 0.01 * Math.abs(+total);
    if (!(v > 0)) return 1;
    var e = Math.floor(Math.log(v) / Math.LN10), f = v / Math.pow(10, e);
    return (f < Math.SQRT2 ? 1 : f < Math.sqrt(10) ? 2 : f < Math.sqrt(50) ? 5 : 10) * Math.pow(10, e);
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lockOf(locks, name) {
    if (!locks || !Object.prototype.hasOwnProperty.call(locks, name)) return null;
    var v = num(locks[name]);
    return isFinite(v) ? v : null;
  }
  function bindingOrder(cs, idx) {        // largest observed spend first, then channel name: the same answer on every machine
    return idx.slice().sort(function (p, q) {
      if (cs[p].hi !== cs[q].hi) return cs[q].hi - cs[p].hi;
      return cs[p].name < cs[q].name ? -1 : cs[p].name > cs[q].name ? 1 : 0;
    });
  }
  function solveCore(cs, total, locks) {
    var N = cs.length, spends = new Array(N), binding = new Array(N), notes = [], free = [], fixed = 0, i;
    for (i = 0; i < N; i++) {
      var lk = lockOf(locks, cs[i].name);
      if (lk !== null) { spends[i] = clamp(lk, cs[i].lo, cs[i].capHi); binding[i] = 'locked'; fixed += spends[i]; }
      else free.push(i);
    }
    var loSum = 0, hiSum = 0;
    free.forEach(function (j) { loSum += cs[j].lo; hiSum += cs[j].capHi; });
    var requested = +total, B = isFinite(requested) ? requested : fixed + loSum;
    var R = B - fixed, clamped = false;
    if (R < loSum) { R = loSum; clamped = true; } else if (R > hiSum) { R = hiSum; clamped = true; }
    var rising = free.filter(function (j) { return !cs[j].isLine || cs[j].b > 0; });
    var falling = free.filter(function (j) { return cs[j].isLine && !(cs[j].b > 0); });
    falling.forEach(function (j) { spends[j] = cs[j].lo; binding[j] = 'falling'; });
    var RA = R, level = null;
    falling.forEach(function (j) { RA -= cs[j].lo; });
    var capSum = 0, floorSum = 0;
    rising.forEach(function (j) { capSum += cs[j].capHi; floorSum += cs[j].lo; });
    var slack = 1e-12 * Math.max(1, Math.abs(RA));
    if (RA > capSum + slack) {
      var excess = RA - capSum;
      rising.forEach(function (j) { spends[j] = cs[j].capHi; });
      falling.slice().sort(function (p, q) {
        if (cs[p].b !== cs[q].b) return cs[q].b - cs[p].b;
        return bindingOrder(cs, [p, q])[0] === p ? -1 : 1;
      }).forEach(function (j) {
        var add = Math.min(cs[j].capHi - cs[j].lo, excess);
        spends[j] += add; excess -= add;
      });
      notes.push(d3.llmText('d3.allocator.rising_full', 'the rising channels are full; the rest of the total went to the channels whose outcome falls with spend'));
      level = null;
      rising.forEach(function (j) { var d = fder(cs[j], cs[j].capHi); level = level === null ? d : Math.min(level, d); });
    } else if (rising.length === 0) {
      level = null;
    } else if (RA >= capSum - slack) {
      level = null;
      rising.forEach(function (j) { spends[j] = cs[j].capHi; var d = fder(cs[j], cs[j].capHi); level = level === null ? d : Math.min(level, d); });
    } else if (RA <= floorSum + slack) {
      level = null;
      rising.forEach(function (j) { spends[j] = cs[j].lo; var d = fder(cs[j], cs[j].lo); level = level === null ? d : Math.max(level, d); });
    } else {
      var mLow = Infinity, mHigh = 0;
      rising.forEach(function (j) { mLow = Math.min(mLow, fder(cs[j], cs[j].capHi)); mHigh = Math.max(mHigh, fder(cs[j], cs[j].lo)); });
      var xAt = function (cv, m) {
        if (cv.isLine) return cv.b >= m ? cv.capHi : cv.lo;
        return clamp(Math.sqrt(cv.V * cv.K / m) - cv.K, cv.lo, cv.capHi);
      };
      var total_ = function (m) { var s = 0; for (var q = 0; q < rising.length; q++) s += xAt(cs[rising[q]], m); return s; };
      var uLo = Math.log(mLow) - 1e-6, uHi = Math.log(mHigh) + 1e-6;
      for (var it = 0; it < 80; it++) {
        var um = (uLo + uHi) / 2;
        if (total_(Math.exp(um)) >= RA) uLo = um; else uHi = um;
      }
      level = Math.exp((uLo + uHi) / 2);
      var tied = [];
      rising.forEach(function (j) {
        var cv = cs[j];
        if (cv.isLine && Math.abs(cv.b - level) <= 1e-13 * level) { tied.push(j); spends[j] = cv.lo; }
        else spends[j] = xAt(cv, level);
      });
      if (tied.length) {
        var rest = RA;
        rising.forEach(function (j) { rest -= spends[j]; });
        bindingOrder(cs, tied).forEach(function (j) {
          var add = Math.min(cs[j].capHi - cs[j].lo, Math.max(0, rest));
          spends[j] += add; rest -= add;
        });
      }
    }
    rising.forEach(function (j) {
      var cv = cs[j], tol = 1e-9 * Math.max(1, cv.capHi);
      binding[j] = spends[j] >= cv.capHi - tol ? 'cap' : spends[j] <= cv.lo + tol ? 'floor' : cv.isLine ? 'remainder' : 'free';
    });
    var sum = 0;
    for (i = 0; i < N; i++) sum += spends[i];
    var beyond = spends.map(function (s, j) { return s > cs[j].hi * (1 + 1e-12); });
    return { spends: spends, m: level, binding: binding, beyond: beyond, marginals: cs.map(function (cv, j) { return fder(cv, spends[j]); }),
      total: sum, requested: requested, clamped: clamped, feasible: { lo: fixed + loSum, hi: fixed + hiSum }, notes: notes,
      channels: cs.map(function (cv) { return cv.name; }) };
  }
  function solve(total, locks) {
    var res = solveCore(now().curves, total, locks);
    lastSolve = { total: +total, locks: locks || {} };
    return res;
  }
  function vector(cs, p) {
    var v = p && !Array.isArray(p) && Array.isArray(p.spends) ? p.spends : p;
    if (Array.isArray(v)) return v.slice();
    return cs.map(function (cv) { return v && Object.prototype.hasOwnProperty.call(v, cv.name) ? +v[cv.name] : NaN; });
  }
  function lossCore(cs, plan, best) {
    var p = vector(cs, plan), b = vector(cs, best), delta = 0, variance = 0, dfMin = Infinity, changed = [];
    for (var i = 0; i < cs.length; i++) {
      if (!isFinite(p[i]) || !isFinite(b[i]) || p[i] === b[i]) continue;
      changed.push(cs[i].name);
      dfMin = Math.min(dfMin, cs[i].df);
      delta += fval(cs[i], b[i]) - fval(cs[i], p[i]);
      var gb = fgrad(cs[i], b[i]), gp = fgrad(cs[i], p[i]), g = [];
      for (var k = 0; k < gb.length; k++) g.push(gb[k] - gp[k]);
      variance += Math.max(0, quad(cs[i].cov, g));
    }
    var se = Math.sqrt(variance), t = changed.length ? tFor(dfMin) : 0;
    var noInfo = changed.length > 0 && !(dfMin >= 1);
    return { delta: delta, se: se, t: t, df: changed.length ? (dfMin >= 1 ? dfMin : 0) : null, lo: delta - t * se, hi: delta + t * se,
      within: noInfo || Math.abs(delta) <= t * se, changed: changed };
  }
  function loss(plan, best) { return lossCore(now().curves, plan, best); }
  function domainCore(cs, k, total, locks) {
    var fixed = 0, loFree = 0, hiFree = 0;
    for (var j = 0; j < cs.length; j++) {
      if (j === k) continue;
      var lk = lockOf(locks, cs[j].name);
      if (lk !== null) fixed += clamp(lk, cs[j].lo, cs[j].capHi);
      else { loFree += cs[j].lo; hiFree += cs[j].capHi; }
    }
    var a = Math.max(cs[k].lo, total - fixed - hiFree), b = Math.min(cs[k].capHi, total - fixed - loFree);
    return [a, Math.max(a, b)];
  }
  function others(locks, name) {
    var o = {};
    if (locks) for (var key in locks) if (Object.prototype.hasOwnProperty.call(locks, key) && key !== name) o[key] = locks[key];
    return o;
  }
  function domainOf(i, total, locks) {
    var k = curveAt(i);
    if (k < 0) return null;
    var cs = now().curves;
    var base = others(locks === undefined ? lastSolve.locks : locks, cs[k].name);
    var t = total === undefined ? defaultTotal() : total;
    return domainCore(cs, k, solveCore(cs, t, base).total, base);
  }
  function nearBest(i, total, locks) {
    var k = curveAt(i);
    if (k < 0) return null;
    var cs = now().curves, name = cs[k].name;
    var t = total === undefined ? defaultTotal() : total;
    var base = others(locks === undefined ? lastSolve.locks : locks, name);
    var best = solveCore(cs, t, base), x0 = best.spends[k], dom = domainCore(cs, k, best.total, base);
    function within(x) {
      var held = others(base, name);
      held[name] = x;
      return lossCore(cs, solveCore(cs, t, held).spends, best.spends).within;
    }
    function side(edge) {
      var scale = Math.max(1, Math.abs(x0));
      if (Math.abs(edge - x0) <= 1e-12 * scale) return x0;
      if (within(edge)) return edge;
      var good = x0, bad = edge;
      for (var it = 0; it < 200 && Math.abs(bad - good) > 1e-13 * scale; it++) {
        var mid = (good + bad) / 2;
        if (within(mid)) good = mid; else bad = mid;
      }
      return good;
    }
    return [side(dom[0]), side(dom[1])];
  }
  function totalRange(locks) {
    var cs = now().curves, lo = 0, hi = 0;
    cs.forEach(function (cv) {
      var lk = lockOf(locks, cv.name);
      if (lk !== null) { var v = clamp(lk, cv.lo, cv.capHi); lo += v; hi += v; } else { lo += cv.lo; hi += cv.capHi; }
    });
    return { lo: lo, hi: hi };
  }
  function plainFormat(culture, opts) {
    var make = function (o) {
      try { return new Intl.NumberFormat(culture || 'en-US', o); } catch (e) {
        try { return new Intl.NumberFormat('en-US', o); } catch (e2) { return new Intl.NumberFormat('en-US'); }
      }
    };
    var o = opts && typeof opts === 'object' ? opts : null;
    var big = make(o || { maximumFractionDigits: 0 }), small = o ? big : make({ maximumFractionDigits: 2 });
    var f = function (v) {
      if (v === null || v === undefined) return '';
      var x = typeof v === 'number' ? v : (String(v).trim() === '' ? NaN : +v);
      if (!isFinite(x)) return typeof v === 'string' ? v : '';
      return (Math.abs(x) >= 100 ? big : small).format(x).replace(/\u2212/g, '-');
    };
    f.plain = true;
    return f;
  }
  function format(name, culture, opts) {
    var ix = colIdx[String(name)], col = ix === undefined ? null : columns[ix];
    var mf = col && typeof col === 'object' ? col.modelFormat : null;
    var own = function () {
      if (typeof mf !== 'string' || !mf.trim()) return null;
      return d3.llmModelFormat(mf, culture, { intl: opts && typeof opts === 'object' ? opts : null, minus: '-' });
    };
    return own() || plainFormat(culture, opts);
  }
  var api = {
    fit: function (rowsInView) { current = fit(rowsInView); return current; },
    at: at,
    solve: solve,
    loss: loss,
    nearBest: nearBest,
    domainOf: domainOf,
    totalRange: totalRange,
    marginalAt: marginalAt,
    niceStep: niceStep,
    tQuantile: tquantile,
    format: format
  };
  Object.defineProperty(api, 'curves', { enumerable: true, get: function () { return now().curves; } });
  Object.defineProperty(api, 'state', { enumerable: true, get: function () { return now(); } });
  return api;
};
d3.llmModelFormat = (function () {
    var MINUS = '\u2212';
    function signIn(mf) {
        var sec = mf.split(';')[0], tok = (/\[\$([^\-\]]+)/.exec(sec) || [])[1] || '';
        var text = sec.replace(/\[\$([^\-\]]*)[^\]]*\]/g, function (m0, s) { return s ? '"' + s + '"' : ''; }).replace(/\[[^\]]*\]/g, '')
            .replace(/"[^"]*"|\\[\s\S]|[*_][\s\S]|([A-Za-z]+)(?=[$\u00A2-\u00A5\u0E3F\u17DB\u20A0-\u20CF])/g, function (m0, letters) { return letters ? '"' + letters + '"' : m0; });
        var flat = text.replace(/[*_][\s\S]/g, '\u0002').replace(/["\\]/g, '');
        var sym = tok || (/(?:HK|[A-Z]{0,2}[AC-JLN-Z])?\$|[$\u00A2-\u00A5\u0E3F\u17DB\u20A0-\u20CF]/.exec(flat) || [''])[0], at = flat.indexOf(sym), after = !!sym && at > flat.search(/[0#?]/), near = flat.charAt(after ? at - 1 : at + sym.length);
        return { text: text, symbol: sym, after: after, gap: sym && /[ \u00A0\u202F]/.test(near) ? near : '' };
    }
    function read(mf) {
        if (typeof mf !== 'string' || !mf.trim()) return null;
        var sign = signIn(mf), sym = sign.symbol, noTok = sign.text;
        var bare = noTok.replace(/"[^"]*"/g, '').replace(/\\./g, '');
        var pct = bare.indexOf('%') >= 0;
        if (!pct && !/[0#]/.test(bare)) return null;
        var dm = /\.([0#]+)/.exec(bare), maxD = dm ? dm[1].length : 0, minD = dm ? dm[1].replace(/#/g, '').length : 0;
        var plus = /^\s*\+/.test(bare);
        var scale = 1, pre = sign.after ? '' : sym + sign.gap, suf = sign.after ? sign.gap + sym : '', grouped = bare, lits = [], li = 0;
        var marked = noTok.replace(/"([^"]*)"|\\(.)/g, function (m0, quoted, escaped) { lits.push(quoted !== undefined ? quoted : escaped); return '\u0001'; });
        var run = /[0#?][0#?,]*(?:\.[0#?]*,*)?/.exec(marked);
        var lead = run ? marked.slice(0, run.index) : '', trail = run ? marked.slice(run.index + run[0].length) : '';
        if (run && !/[0#?]/.test(lead + trail)) {
            var sides = run[0].split('.'), commas = /,*$/.exec(sides[0])[0].length + (sides.length > 1 ? /,*$/.exec(sides[1])[0].length : 0);
            for (var c3 = commas; c3 > 0; c3--) scale *= 1000;
            grouped = sides[0].replace(/,+$/, '');
            var textOf = function (s, withLetters) {
                return s.replace(/[_*]?[\s\S]/g, function (ch) {
                    var last = ch.charAt(ch.length - 1), out = last === '\u0001' ? lits[li++] : last;
                    if (ch.length > 1) return '';
                    return last === '\u0001' || /[ \u00A0\u202F$\u00A2-\u00A5\u0E3F\u17DB\u20A0-\u20CF]/.test(last) || (withLetters && /[A-Za-z\u00C0-\uFFFF]/.test(last)) ? out : '';
                });
            };
            pre = textOf(lead, false).replace(/^\s+/, '');
            suf = textOf(trail, true).replace(/\s+$/, '');
        }
        return { prefix: pre, symbol: sym, suffix: suf, symbolAfter: sign.after, symbolGap: sign.gap, scale: scale, percent: pct, minDigits: minD, maxDigits: maxD, grouping: grouped.indexOf(',') >= 0, plus: plus };
    }
    function make(mf, culture, opts) {
        var s = read(mf);
        if (!s) return null;
        opts = opts && typeof opts === 'object' ? opts : {};
        var o = s.percent ? { style: 'percent', minimumFractionDigits: s.minDigits, maximumFractionDigits: s.maxDigits }
            : { minimumFractionDigits: s.minDigits, maximumFractionDigits: s.maxDigits, useGrouping: s.grouping };
        var intl = opts.intl && typeof opts.intl === 'object' ? opts.intl : null;
        if (intl) {
            if (intl.maximumSignificantDigits !== undefined || intl.notation !== undefined) o = s.percent ? { style: 'percent' } : { useGrouping: s.grouping };
            for (var k in intl) if (Object.prototype.hasOwnProperty.call(intl, k)) o[k] = intl[k];
        }
        var nf;
        try { nf = new Intl.NumberFormat(culture || undefined, o); }
        catch (e) { try { nf = new Intl.NumberFormat('en', o); } catch (e2) { return null; } }
        var minus = typeof opts.minus === 'string' ? opts.minus : MINUS;
        var body = function (x) { return nf.format(x / s.scale) + s.suffix; };
        return function (v) { v = +v; return v < 0 ? minus + s.prefix + body(-v) : (s.plus && v > 0 ? '+' : '') + s.prefix + body(v); };
    }
    make.read = read;
    return make;
})();
d3.llmFitLabel = function (sel, widthAccessor, opts) {
  var TYPE_FLOOR = 10;   // the minimum readable type, px: a string is fitted at no smaller size than a chart may draw it
  if (widthAccessor != null && typeof widthAccessor === 'object' && !Array.isArray(widthAccessor)) {
    var wobj = widthAccessor, wopts = {};
    for (var wk in wobj) if (Object.prototype.hasOwnProperty.call(wobj, wk) && wk !== 'width' && wk !== 'room') wopts[wk] = wobj[wk];
    if (opts != null && typeof opts === 'object') {
      for (var wk2 in opts) if (Object.prototype.hasOwnProperty.call(opts, wk2)) wopts[wk2] = opts[wk2];
    } else if (typeof opts === 'number' && opts > 0 && wopts.fontSize == null) {
      wopts.fontSize = Math.max(TYPE_FLOOR, opts);
    }
    widthAccessor = wobj.width != null ? wobj.width : wobj.room;
    opts = wopts;
  }
  if (typeof sel === 'string' || typeof sel === 'number') {
    var so = (opts != null && typeof opts === 'object') ? opts
      : ((arguments[3] != null && typeof arguments[3] === 'object') ? arguments[3] : {});
    var sfs = Math.max(TYPE_FLOOR, (typeof opts === 'number' && opts > 0) ? opts : (+so.fontSize > 0 ? +so.fontSize : TYPE_FLOOR));
    var sopts = {};
    for (var sk in so) if (Object.prototype.hasOwnProperty.call(so, sk)) sopts[sk] = so[sk];
    sopts.text = String(sel);
    sopts.shrinkTo = null;
    var holder = null, sn = null;
    try {
      if (typeof document !== 'undefined' && document && document.body && document.createElementNS) {
        holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        holder.setAttribute('width', '0'); holder.setAttribute('height', '0');
        holder.style.position = 'absolute'; holder.style.left = '-10000px'; holder.style.visibility = 'hidden';
        sn = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        holder.appendChild(sn);
        document.body.appendChild(holder);
      }
    } catch (e) { holder = null; sn = null; }
    if (!sn) {
      sn = { textContent: '', style: {}, fs: sfs,
             getAttribute: function (a) { return a === 'font-size' ? String(sn.fs) : null; },
             setAttribute: function (a, v) { if (a === 'font-size') sn.fs = +v; } };
    }
    var fitted;
    try {
      sn.setAttribute('font-size', String(sfs));
      if (so.fontFamily) sn.setAttribute('font-family', String(so.fontFamily));
      if (so.fontWeight) sn.setAttribute('font-weight', String(so.fontWeight));
      d3.llmFitLabel({ each: function (fn) { fn.call(sn, null, 0); return this; } }, widthAccessor, sopts);
      fitted = sn.textContent == null ? '' : String(sn.textContent);
    } catch (e) { fitted = String(sel); }
    try { if (holder && holder.parentNode) holder.parentNode.removeChild(holder); } catch (e) { /* detached */ }
    return fitted;
  }
  opts = opts || {};
  var pad = opts.pad == null ? 4 : opts.pad;
  var minWidth = opts.minWidth == null ? 14 : opts.minWidth;
  var ell = opts.ellipsis == null ? '\u2026' : opts.ellipsis;
  var fallbackFs = opts.fontSize == null ? 10 : opts.fontSize;
  var shrinkTo = opts.shrinkTo == null ? null : +opts.shrinkTo;
  var overflow = opts.overflow === 'drop' ? 'drop' : 'truncate';
  var NEAR_MISS_PX = 1, SHORT_KEEP = 3;   // 1 px, flat: a census of 142 saved generations found 8% of a wide room overprinting long labels
  function nearMiss(w, room) { return overflow !== 'drop' && w <= room + NEAR_MISS_PX; }
  function anchorOf(node) {
    try {
      return node.getAttribute('text-anchor') || (typeof getComputedStyle === 'function' ? getComputedStyle(node).textAnchor : '');
    } catch (e) { return ''; }
  }
  function pastItsRect(node, w, passed) {
    try {
      var x = +node.getAttribute('x') || 0, y = +node.getAttribute('y') || 0, an = anchorOf(node);
      var x0 = an === 'middle' ? x - w / 2 : (an === 'end' ? x - w : x), sib = node.parentNode.childNodes;
      for (var q = 0; q < sib.length; q++) {
        if (String(sib[q].nodeName).toLowerCase() !== 'rect') continue;
        var g = function (a) { return +sib[q].getAttribute(a) || 0; }, rw = g('width');
        if (Math.abs(rw - passed) > 0.5 || x < g('x') - 1 || x > g('x') + rw + 1 || y < g('y') - 1 || y > g('y') + g('height') + 1) continue;
        if (x0 < g('x') - NEAR_MISS_PX || x0 + w > g('x') + rw + NEAR_MISS_PX) return true;
      }
    } catch (e) { /* no geometry here: the room decides */ }
    return false;
  }
  function fitsAsPassed(node, s, passed) {
    var w = measure(node, s), most = anchorOf(node) === 'middle' ? passed - 3
      : (s.length <= SHORT_KEEP ? Math.max(passed * 1.25, passed + NEAR_MISS_PX) : passed + NEAR_MISS_PX);
    return overflow !== 'drop' && opts.pad == null && passed > 0 && w <= most && !pastItsRect(node, w, passed);
  }
  function keepShort(s, w, room) { return overflow !== 'drop' && s.length <= SHORT_KEEP && w <= room * 1.5; }
  var sibs = Array.isArray(opts.distinctFrom) ? opts.distinctFrom : null;
  if (!sel || typeof sel.each !== 'function') return sel;
  var DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9\u0966-\u096F\u09E6-\u09EF\uFF10-\uFF19]/;
  var JOIN = /[.,'\u00A0\u202F\u2019\u066B\u066C]/;
  var GLUED = /[A-Za-z%\u2030]/;
  var LEAD = /[+\-\u2212$\u20AC\u00A3\u00A5\u20B9]/;
  function numberSafeCut(s, lo) {
    if (!(lo > 0) || lo >= s.length) return lo;
    var a = s.charAt(lo - 1), b = s.charAt(lo);
    var splits = DIGIT.test(a)
      ? (DIGIT.test(b) || GLUED.test(b) || (JOIN.test(b) && DIGIT.test(s.charAt(lo + 1))))
      : (lo >= 2 && JOIN.test(a) && DIGIT.test(s.charAt(lo - 2)) && DIGIT.test(b));
    if (!splits) return lo;
    var i = lo;
    while (i > 0 && (DIGIT.test(s.charAt(i - 1))
                     || (i >= 2 && JOIN.test(s.charAt(i - 1)) && DIGIT.test(s.charAt(i - 2))))) i--;
    while (i > 0 && LEAD.test(s.charAt(i - 1))) i--;
    while (i > 0 && /\s/.test(s.charAt(i - 1))) i--;
    return i;
  }
  var WORDY = /[\p{L}\p{M}\p{N}]/u, MARK = /\p{M}/u, NO_GAPS = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uff60]/, JOINED = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff]/;
  function inWord(s, i) {
    var a = s.charAt(i - 1), b = s.charAt(i), apos = /['\u2019]/;
    if (!a || !b || NO_GAPS.test(a) || NO_GAPS.test(b)) return false;
    if (apos.test(b)) return WORDY.test(a) && WORDY.test(s.charAt(i + 1));
    return WORDY.test(b) && (WORDY.test(a) || (apos.test(a) && WORDY.test(s.charAt(i - 2))));
  }
  function wordCut(s, lo) {
    if (!(lo > 0) || lo >= s.length) return lo;
    while (lo > 1 && MARK.test(s.charAt(lo))) lo--;            // a mark never leaves its letter
    var note = s.split(/\s+/).filter(function (w) { return WORDY.test(w); }).length >= 5, k = lo;
    if (JOINED.test(s.charAt(lo - 1)) && JOINED.test(s.charAt(lo)) && typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      note = note || s.length >= 24;
      k = 0;
      Array.from(new Intl.Segmenter('th', { granularity: 'word' }).segment(s)).forEach(function (w) { if (w.index <= lo) k = w.index; });
    } else while (k > 0 && inWord(s, k)) k--;
    if (!note) return lo;
    var strip = function () { while (k > 0 && /[\s,;:.([|\/&+=<>~\u00b1\u00d7\u2248\u00b7\u2022\u2013\u2014-]/.test(s.charAt(k - 1))) k--; };
    strip();
    k = numberSafeCut(s, k);
    var tail = /\s[^\s\d]*(\d[\d.,]*)[^\s\p{L}\d]*(?:\s[x\u00d7])?$/u.exec(s.slice(0, k));
    if (tail && !/^\d{4}$/.test(tail[1]) && tail.index >= 6) { k = tail.index; strip(); }
    if (!/\S/.test(s.slice(k, lo))) return lo;                // the cut stood in the gap after a word already
    return lo >= 16 && k >= 6 ? k : lo;
  }
  function fontSizeOf(node) {
    try {
      var a = parseFloat(node.getAttribute && node.getAttribute('font-size'));
      if (a > 0) return a;
      var s = node.style && node.style.fontSize ? parseFloat(node.style.fontSize) : NaN;
      if (s > 0) return s;
    } catch (e) { /* fall through */ }
    return fallbackFs;
  }
  function setFontSize(node, fs) {
    try { if (node.setAttribute) node.setAttribute('font-size', String(fs)); } catch (e) { /* detached */ }
  }
  function measure(node, txt) {
    try {
      if (typeof node.getComputedTextLength === 'function') {
        var w = node.getComputedTextLength();
        if (w > 0) return w;
      }
    } catch (e) { /* fall through */ }
    return String(txt).length * fontSizeOf(node) * 0.6;
  }
  function ownerSvg(node) {
    try {
      if (node.ownerSVGElement) return node.ownerSVGElement;
      for (var p = node.parentNode; p; p = p.parentNode) {
        if (p.nodeName && String(p.nodeName).toLowerCase() === 'svg') return p;
      }
    } catch (e) { /* detached */ }
    return null;
  }
  function shownText(node) {
    var kids = node && node.childNodes;
    if (!kids || !kids.length) return node.textContent == null ? '' : String(node.textContent);
    var s = '';
    for (var c = 0; c < kids.length; c++) {
      var k = kids[c];
      if (k.nodeType === 3) s += k.nodeValue;
      else if (k.nodeType === 1 && String(k.nodeName).toLowerCase() !== 'title') s += shownText(k);
    }
    return s;
  }
  function setShown(node, s) {
    var kids = node.childNodes, keep = [];
    if (kids && kids.length) {
      for (var c = 0; c < kids.length; c++) {
        if (kids[c].nodeType === 1 && String(kids[c].nodeName).toLowerCase() === 'title') keep.push(kids[c]);
      }
    }
    node.textContent = s;
    for (var q = 0; q < keep.length; q++) node.appendChild(keep[q]);
  }
  function hiddenIn(node, svg) {
    try {
      for (var p = node, hop = 0; p && hop < 64; p = p.parentNode, hop++) {
        if (p.getAttribute && (p.getAttribute('display') === 'none' || p.getAttribute('visibility') === 'hidden')) return true;
        if (p.style && (p.style.display === 'none' || p.style.visibility === 'hidden')) return true;
        if (p === svg) break;
      }
    } catch (e) { /* read as shown */ }
    return false;
  }
  function standsFor(en, name) {
    var v = String(en.visible).replace(/\u200f/g, '');
    if (!v || v === en.full || !en.ell || v.indexOf(en.ell) < 0) return false;
    var p = v.split(en.ell), a = p[0].replace(/\s+$/, ''), z = p[p.length - 1].replace(/^\s+/, '');
    return a.length + z.length <= name.length && name.slice(0, a.length) === a && endsWithText(name, z);
  }
  var RTL = /^[^A-Za-z]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
  function held(s, full, e) {
    if (!s || !e || s === full || !RTL.test(full)) return s;
    if (s.slice(0, e.length) === e) s = '\u200f' + s;
    return endsWithText(s, e) ? s + '\u200f' : s;
  }
  function fittedFrom(node) {
    return node.__llmFitFrom != null ? node.__llmFitFrom : node.__llmFullLabel;
  }
  function live(svg, en) {
    if (shownText(en.node) !== en.visible) return false;
    if (fittedFrom(en.node) != null && String(fittedFrom(en.node)) !== en.full) return false;
    try { if (typeof svg.contains === 'function' && !svg.contains(en.node)) return false; } catch (e) { /* keep */ }
    return true;
  }
  function endsWithText(s, t) { return s.length >= t.length && s.slice(s.length - t.length) === t; }
  function ending(en, others) {
    var f = en.full, n = en.node, E = en.ell;
    if (en.drop) return '';
    var fits = function (s) { setShown(n, s); return measure(n, s) <= en.room; };
    var t = -1;
    for (var s = f.length - 1; s >= 1 && t < 0; s--) {
      var tl = f.slice(s), alone = true;
      for (var o = 0; o < others.length && alone; o++) if (endsWithText(others[o], tl)) alone = false;
      if (alone) t = s;
    }
    if (t < 1) return bothEnds(en, others, fits);
    if (DIGIT.test(f.charAt(t)) && (DIGIT.test(f.charAt(t - 1)) || (t >= 2 && JOIN.test(f.charAt(t - 1)) && DIGIT.test(f.charAt(t - 2))))) {
      while (t > 0 && (DIGIT.test(f.charAt(t - 1)) || (t >= 2 && JOIN.test(f.charAt(t - 1)) && DIGIT.test(f.charAt(t - 2))))) t--;
    }
    if (t < 1) return bothEnds(en, others, fits);
    var ws = t;
    while (ws > 0 && !/\s/.test(f.charAt(ws - 1))) ws--;
    if (ws > 0 && ws < t && fits(E + f.slice(ws))) t = ws;
    else if (!fits(E + f.slice(t))) return bothEnds(en, others, fits);
    var tail = f.slice(t), lo = 0, hi = t - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (fits(f.slice(0, mid) + E + tail)) lo = mid; else hi = mid - 1;
    }
    var head = f.slice(0, numberSafeCut(f, lo)).replace(/\s+$/, '');
    if (head.length < 2) head = '';
    return head + E + tail;
  }
  var respoken = [];   // labels re-fitted because a sibling read the same: their full text is noted again below
  function bothEnds(en, others, fits) {
    var f = en.full, E = en.ell;
    for (var t = f.length - 1; t > 1; t--) {
      if (!/\s/.test(f.charAt(t - 1)) || /\s/.test(f.charAt(t))) continue;
      var tail = f.slice(t), need = 1;
      if (!fits(E + tail)) return '';
      for (var o = 0; o < others.length; o++) {
        if (!endsWithText(others[o], tail)) continue;
        var k = 0;
        while (k < f.length && k < others[o].length && f.charAt(k) === others[o].charAt(k)) k++;
        need = Math.max(need, k + 1);
      }
      while (need < t && numberSafeCut(f, need) !== need) need++;      // a start never ends inside a number
      if (need >= t - 1 || !fits(f.slice(0, need) + E + tail)) continue;
      var lo = need, hi = t - 1;
      while (lo < hi) {
        var mid = (lo + hi + 1) >> 1;
        if (fits(f.slice(0, mid) + E + tail)) lo = mid; else hi = mid - 1;
      }
      return f.slice(0, Math.max(need, numberSafeCut(f, lo))).replace(/\s+$/, '') + E + tail;
    }
    return '';
  }
  function distinguish(group, names, known) {
    var g, h, s, en, others;
    for (g = 0; g < group.length; g++) {
      en = group[g];
      others = names.filter(function (n) { return n !== en.full; });
      for (h = 0; h < group.length; h++) if (group[h].full !== en.full) others.push(group[h].full);
      try {
        s = ending(en, others);
        var said = { visible: s, full: en.full, ell: en.ell }, twice = function (n) { return n !== en.full && standsFor(said, n); };
        if (s && known.some(twice)) {
          s = ending(en, others.concat(known.filter(function (n) { return n !== en.full; })));
        }
      } catch (e) { s = ''; }
      setShown(en.node, held(s, en.full, en.ell));
      en.visible = shownText(en.node);
      respoken.push(en.node);
      en.told = true;
      en.gone = !en.visible;
    }
    for (g = 0; g < group.length; g++) {
      for (h = g + 1; h < group.length; h++) {
        var a = group[g], b = group[h];
        if (a.visible && asRead(a.visible) === asRead(b.visible) && a.full !== b.full) {
          setShown(a.node, ''); a.visible = ''; a.gone = true;
          setShown(b.node, ''); b.visible = ''; b.gone = true;
        }
      }
    }
  }
  function asRead(s) { return String(s).replace(/\u200f/g, '').replace(/\s+(?=(?:\u2026|\.{3})$)/, ''); }
  function clashes(reg, svg, en) {
    var group = [en], differ = false;
    group.names = [];
    if (hiddenIn(en.node, svg)) return null;
    for (var k = reg.length - 1; k >= 0; k--) {
      var o = reg[k];
      var alike = o !== en && asRead(o.visible) === asRead(en.visible);
      var left = !alike && o !== en && o.full !== en.full && ((o.gone && o.draw === reg.draw) || (en.told && o.told && o.visible)) && standsFor(en, o.full);
      if (!alike && !left) continue;
      if (!live(svg, o)) { reg.splice(k, 1); continue; }
      if (hiddenIn(o.node, svg)) continue;
      if (alike) group.push(o); else group.names.push(o.full);
      if (o.full !== en.full) differ = true;
    }
    return differ ? group : null;
  }
  function unmistakable(reg, svg, me, touched) {
    var plain = !me.told, fitsMe = reg.filter(function (o) { return o.told && !o.stuck && o.visible && o.full !== me.full && standsFor(o, me.full) && live(svg, o); });
    var all = null;
    function names() {
      if (!all) all = reg.filter(function (o) { return live(svg, o) && (o.visible ? !hiddenIn(o.node, svg) : o.draw === reg.draw); }).map(function (o) { return o.full; });
      return all;
    }
    function fitsTwo(en) {
      var one = function (o) { return o.full !== en.full && standsFor(en, o.full); };
      return en.visible && reg.some(one) && names().some(function (n) { return n !== en.full && standsFor(en, n); });
    }
    if (plain && fitsTwo(me)) { if (!fitsMe.length) recut(me); return; }
    touched.concat(fitsMe).forEach(function (en) { if (en.told && !en.stuck && fitsTwo(en)) recut(en); });
    function recut(en) {
      var others = names().filter(function (n) { return n !== en.full; }), was = en.visible;
      var fits = function (t) { setShown(en.node, t); return measure(en.node, t) <= en.room; };
      var alone = function (t) { return t && !others.some(function (n) { return standsFor({ visible: t, full: en.full, ell: en.ell }, n); }); };
      var s = en.drop ? '' : ending(en, others);
      if (!alone(s) && !en.drop) s = bothEnds(en, others, fits);
      if (!alone(s)) { setShown(en.node, was); en.stuck = true; return; }      // more names never make it easier: not tried again
      setShown(en.node, held(s, en.full, en.ell));
      respoken.push(en.node);
      en.visible = shownText(en.node);
      en.told = true;
    }
  }
  function settle(node, room) {
    var svg = ownerSvg(node);
    if (!svg) return;
    var reg = svg.__llmFitRegistry;
    if (!Array.isArray(reg)) { reg = []; svg.__llmFitRegistry = reg; }
    var k;
    for (k = reg.length - 1; k >= 0; k--) if (reg[k].node === node) {
      if (reg.last !== node && reg[k].draw === (reg.draw || 0)) reg.draw = (reg.draw || 0) + 1;
      reg.splice(k, 1);
    }
    reg.draw = reg.draw || 0;
    reg.last = node;
    if (reg.length >= (reg.sweepAt || 256)) {
      for (k = reg.length - 1; k >= 0; k--) if (!live(svg, reg[k])) reg.splice(k, 1);
      reg.sweepAt = Math.max(256, reg.length * 2);
    }
    var vis = shownText(node);
    if (!(room > 0) || !vis) return;
    var me = { node: node, full: fittedFrom(node) == null ? vis : String(fittedFrom(node)),
               visible: vis, room: room, ell: ell, drop: overflow === 'drop', draw: reg.draw };
    reg.push(me);
    var queue = [me], touched = [];
    for (var round = 0; queue.length && round < 32; round++) {
      var en = queue.shift();
      if (!en.visible) continue;
      var known = reg.filter(function (o) { return o.told && (o.visible || o.draw === reg.draw) && live(svg, o); }).map(function (o) { return o.full; });
      var group = clashes(reg, svg, en);
      if (!group) continue;
      distinguish(group, group.names, known);
      group.forEach(function (o) { if (touched.indexOf(o) < 0) touched.push(o); });
      for (var g = 0; g < group.length; g++) if (group[g].visible) queue.push(group[g]);
      reg.forEach(function (o) {
        if (o.told && o.visible && queue.indexOf(o) < 0 && group.some(function (x) { return x.full !== o.full && standsFor(o, x.full); }) && live(svg, o)) queue.push(o);
      });
    }
    if (me.visible) unmistakable(reg, svg, me, touched);
  }
  function fitOne(node, d, i) {
    var full, alts = [];
    if (opts.text != null) {
      try {
        full = typeof opts.text === 'function' ? opts.text.call(node, d, i) : opts.text;
      } catch (e) { full = ''; }
      if (Array.isArray(full)) { alts = full.slice(1); full = full[0]; }
      full = full == null ? '' : String(full);
      node.__llmFullLabel = full;
      node.textContent = full;              // authoritative: an EMPTY label must CLEAR the node,
      if (!full) return;                    // never leave the previous frame's text standing
    } else {
      full = node.__llmFullLabel;
      if (full == null) {
        full = node.textContent == null ? '' : String(node.textContent);
        node.__llmFullLabel = full;
      }
      if (!full) return;
    }
    node.__llmFitFrom = null;
    var fo = opts.forms;
    if (typeof fo === 'function') { try { fo = fo.call(node, d, i); } catch (e) { fo = null; } }
    if (fo != null) alts = alts.concat(Array.isArray(fo) ? fo : [fo]);
    var cands = [full];
    for (var ci = 0; ci < alts.length; ci++) {
      var alt = alts[ci] == null ? '' : String(alts[ci]);
      if (alt && cands.indexOf(alt) < 0) cands.push(alt);
    }
    var room;
    try {
      room = typeof widthAccessor === 'function'
        ? widthAccessor.call(node, d, i)
        : widthAccessor;
    } catch (e) { room = 0; }
    var passed = room == null ? 0 : +room;
    room = passed - pad * 2;
    if (!(room > 0) || room < minWidth) {
      if ((room > 0 || (opts.pad == null && passed > 0)) && opts.minWidth == null) {
        if (shrinkTo != null && node.__llmFullFontSize != null) setFontSize(node, node.__llmFullFontSize);
        node.textContent = full;
        var nw = measure(node, full);
        if (room > 0 && (nw <= room || nearMiss(nw, room))) return room;
        if (fitsAsPassed(node, full, passed)) return passed;
      }
      node.textContent = '';
      return room;
    }
    if (shrinkTo != null) {
      if (node.__llmFullFontSize == null) node.__llmFullFontSize = fontSizeOf(node);
      setFontSize(node, node.__llmFullFontSize);
    }
    node.textContent = full;
    var w = measure(node, full);
    if (w <= room) return room;                                // fits whole - done
    if (nearMiss(w, room)) return room;                        // a near miss is drawn whole
    var c;
    for (c = 1; c < cands.length; c++) {
      node.textContent = cands[c];
      if (measure(node, cands[c]) <= room) { node.__llmFitFrom = cands[c]; return room; }
    }
    if (shrinkTo != null && shrinkTo > 0) {
      for (c = 0; c < cands.length; c++) {
        setFontSize(node, node.__llmFullFontSize);
        node.textContent = cands[c];
        var cur = fontSizeOf(node), wc = measure(node, cands[c]);
        if (!(cur > shrinkTo)) break;
        var fs = Math.max(shrinkTo, Math.floor((cur * room / wc) * 2) / 2);
        for (; fs >= shrinkTo; fs -= 0.5) {
          setFontSize(node, fs);
          if (measure(node, cands[c]) <= room) { if (c) node.__llmFitFrom = cands[c]; return room; }
        }
        setFontSize(node, shrinkTo);
        if (measure(node, cands[c]) <= room) { if (c) node.__llmFitFrom = cands[c]; return room; }
      }
    }
    for (c = 0; c < cands.length; c++) {
      node.textContent = cands[c];
      if (fitsAsPassed(node, cands[c], passed)) { if (c) node.__llmFitFrom = cands[c]; return room; }
    }
    if (cands.length > 1) { full = cands[cands.length - 1]; node.__llmFitFrom = full; }
    node.textContent = full;
    if (overflow === 'drop') { node.textContent = ''; return room; }
    var lo = 0, hi = full.length;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      node.textContent = full.slice(0, mid) + ell;
      if (measure(node, node.textContent) <= room) lo = mid; else hi = mid - 1;
    }
    lo = numberSafeCut(full, lo);
    if (sibs) {
      var shared = 0;
      for (var si = 0; si < sibs.length; si++) {
        var o = sibs[si] == null ? '' : String(sibs[si]);
        if (o === full) continue;
        var k = 0;
        while (k < o.length && k < full.length && o.charAt(k) === full.charAt(k)) k++;
        if (k > shared) shared = k;
      }
      if (shared > 0 && lo <= shared) {
        var a = 1, b = full.length;
        while (a < b) {
          var m = (a + b) >> 1;
          node.textContent = ell + full.slice(m);
          if (measure(node, node.textContent) <= room) b = m; else a = m + 1;
        }
        var inNum = function (i) {
          return i > 0 && i < full.length && DIGIT.test(full.charAt(i))
            && (DIGIT.test(full.charAt(i - 1)) || (i >= 2 && JOIN.test(full.charAt(i - 1)) && DIGIT.test(full.charAt(i - 2))));
        };
        if (inNum(a)) {
          var t0 = a;
          while (t0 > 0 && (DIGIT.test(full.charAt(t0 - 1)) || (t0 >= 2 && JOIN.test(full.charAt(t0 - 1)) && DIGIT.test(full.charAt(t0 - 2))))) t0--;
          node.textContent = ell + full.slice(t0);
          a = measure(node, node.textContent) <= room ? t0 : full.length;
        }
        node.textContent = a < full.length ? held(ell + full.slice(a), full, ell) : (keepShort(full, w, room) ? full : '');
        return room;
      }
    }
    lo = wordCut(full, lo);
    node.textContent = lo > 0 ? held(full.slice(0, lo) + ell, full, ell) : (keepShort(full, w, room) ? full : '');
    return room;
  }
  var cuts = [];
  function noteCut(node) {
    node.__llmFitShown = shownText(node);
    var from = fittedFrom(node);
    if (node.__llmFitSaid != null || (node.__llmFitShown && from != null && node.__llmFitShown !== String(from))) cuts.push(node);
  }
  function speak(node) {
    try {
      var said = node.__llmFitSaid, had = node.getAttribute('aria-label'), from = fittedFrom(node), shown = shownText(node);
      if (had != null && had !== said) return;
      var own = node.hasAttribute('data-row-idx') || node.hasAttribute('tabindex') || /(^|\s)lch-control(\s|$)/.test(node.getAttribute('class') || '');
      var cut = !!shown && from != null && shown === node.__llmFitShown && shown !== String(from) && !node.hasAttribute('data-row-idx');
      if (node.__llmFitRole && (!cut || own)) { if (node.getAttribute('role') === 'img') node.removeAttribute('role'); node.__llmFitRole = false; }
      if (!cut) { if (said != null) { node.removeAttribute('aria-label'); node.__llmFitSaid = null; } return; }
      node.__llmFitSaid = String(node.__llmFullLabel);
      node.setAttribute('aria-label', node.__llmFitSaid);
      if (!own && !node.hasAttribute('role')) { node.setAttribute('role', 'img'); node.__llmFitRole = true; }
    } catch (e) { /* a name for a screen reader never costs the label */ }
  }
  sel.each(function (d, i) {
    var room = fitOne(this, d, i);
    try { settle(this, room); noteCut(this); respoken.forEach(noteCut); respoken.length = 0; } catch (e) { /* a failed sibling check leaves the fit as it stands */ }
  });
  if (cuts.length && typeof Promise === 'function') {
    var home = cuts[0].ownerDocument || {}, wait = home.__llmSpeakLater || (home.__llmSpeakLater = { jobs: [], most: 8, due: false });
    var run = function (j) { try { j.speak(j.node); } catch (e) { /* a name for a screen reader never costs the drawing */ } };
    cuts.forEach(function (node) { wait.jobs.push({ node: node, speak: speak }); });
    if (wait.jobs.length > wait.most) {
      wait.jobs = wait.jobs.filter(function (j) { if (j.node.isConnected !== false) return true; run(j); return false; });
      wait.most = Math.max(8, wait.jobs.length * 2);
    }
    if (!wait.due) { wait.due = true; Promise.resolve().then(function () { var all = wait.jobs; wait.jobs = []; wait.most = 8; wait.due = false; all.forEach(run); }); }
  }
  return sel;
};
d3.llmFoldNotes = function (svg, cfg) {
  var given = (cfg.notes || []).map(function (s) { return s && typeof s === 'object' ? s : { text: s }; }).filter(function (s) { return s.text != null && String(s.text) !== ''; });
  var notes = given.map(function (s) { return String(s.text); }), full = cfg.all ? cfg.all.map(String) : notes, plain = d3.llmFoldNotes.plain;
  var TYPE_FLOOR = 10, FS = Math.max(TYPE_FLOOR, +cfg.fontSize || TYPE_FLOOR), LINE = FS * 1.25, room = cfg.width, H = cfg.frame, fg = cfg.fill || 'currentColor';
  var page = cfg.background || '#fff', soft = d3.llmFade(fg, page, { opacity: 0.7 }), edge = d3.llmFade(fg, page, { opacity: 0.5, contrast: 3 });
  var box = cfg.container || svg.node().parentNode, marks = Math.max(1, cfg.marks || 0);
  var PAD = FS * 0.45, GAP = FS * 0.7;   // inside the button, and before it
  function measure(s) {
    var t = svg.append('text').attr('font-size', Math.max(TYPE_FLOOR, FS)).text(s), w = 0;
    try { w = t.node().getComputedTextLength(); } catch (e) { w = 0; }
    t.remove();
    if (w > 0) return w;
    var wide = (String(s).match(/[\u2e80-\uffdc]/g) || []).length;   // not laid out yet: 0.6 em a letter, a whole em for a Japanese one
    return ((String(s).length - wide) * 0.6 + wide) * FS;
  }
  function wrap(s, wide) { return d3.llmWrapLines(svg, s, wide, FS); }   // a Japanese, Chinese or Thai sentence breaks inside, not at its few spaces
  function moreText(count) { return d3.llmText('d3.flipcards.more', '+{count} more', { count: count }, count); }
  var wrapped = notes.map(function (s) { return wrap(s, room); });
  function lay(keep) {
    var lines = [].concat.apply([], wrapped.slice(0, keep)), left = d3.sum(given, function (n, i) { return i < keep ? +n.left || 0 : +n.count || 1; }), btn = null;
    if (left) {
      var text = moreText(left), w = measure(text) + PAD * 2;
      var at = measure(lines[lines.length - 1]) + GAP;
      if (at + w > room) { lines.push(''); at = 0; }   // no room beside the last words: a line of its own
      btn = { text: text, w: w, x: at };
    }
    return { lines: lines, btn: btn };
  }
  var band = function (L, rows) { return FS * 0.25 + Math.max(1, rows || L.lines.length) * LINE + (L.btn ? 4 : 2); };
  var only = cfg.atMost && !cfg.minPlot, kept = box.__lchNoteLines, held = cfg.lines || (!only && kept && kept.w === room && kept.h === H ? kept.lines : 0);
  var most = cfg.lines || Math.max(1, Math.min(cfg.atMost || Infinity, only ? Infinity : Math.floor((cfg.room - (cfg.minPlot || 0) - 4 - FS * 0.25) / LINE)));
  var keep = notes.length, L = lay(keep);
  function tight() {
    if (L.lines.length > most) return true;
    if (only) return false;
    if (held) return L.lines.length > held;
    return band(L) > H / 4 || cfg.room - band(L) < H * (keep > marks ? 0.5 : 0.4);
  }
  while (keep > 1 && tight()) L = lay(--keep);
  var rows = Math.max(1, held, Math.min(most, L.lines.length));
  box.__lchNoteLines = { w: room, h: H, lines: rows };
  var over = L.lines.length > most;   // even the first note is taller than its room: its last line is cut, clear of the button
  if (over && L.btn) L.btn.x = Math.max(0, room - L.btn.w);
  function draw(x, y) {
    d3.select(svg.node().ownerSVGElement || svg.node()).selectAll('.lch-notes-all').remove();   // left open from before a repaint
    var all = plain(full.join('\n')), owner = [], from = 0, g = svg.append('g').attr('class', 'lch-notes');
    wrapped.forEach(function (w, n) { w.forEach(function () { owner.push(given[n]); }); });
    L.lines.slice(0, most).forEach(function (line, k) {
      if (!line) return;
      var t = g.append('text').attr('class', ('lch-caption ' + (owner[k].cls || '')).trim()).attr('x', x).attr('y', y + FS + k * LINE).attr('font-size', Math.max(TYPE_FLOOR, FS))
        .attr('fill', fg).attr('fill-opacity', soft);
      if (k === most - 1 && over) {
        var left = L.btn ? Math.max(FS, L.btn.x - GAP) : room, rest = L.lines.slice(k).join(' ').trim(), cut = d3.llmWrapLines(svg, rest, left, FS, 1, true)[0];
        if (cut !== rest) t.text(cut);   // after a whole word
        else {   // one word wider than the room: cut inside it
          var letters = Array.from(rest), whole = !(measure(rest) > left);
          while (!whole && letters.length > 1 && measure(letters.join('') + '\u2026') > left) letters.pop();
          t.text(whole ? rest : letters.join('').trim() + '\u2026');
        }
      }
      else t.text(line);
      if (k && owner[k] !== owner[k - 1]) from = 0;
      from = d3.llmFoldNotes.swatches(t, owner[k].swatches, from, owner[k].cls);
      if (L.btn || t.text() !== line || all !== plain(notes.join('\n'))) t.append('title').text(all);
    });
    if (L.btn) button(g, x, y + FS + (Math.min(most, L.lines.length) - 1) * LINE, y + band(L, rows), L.btn);
  }
  function button(g, x, by, foot, B) {
    var panel = null, all = plain(full.join('\n')), btn = g.append('g').attr('class', 'lch-notes-more lch-control').attr('role', 'button').attr('aria-expanded', 'false')
      .attr('aria-label', B.text).attr('transform', 'translate(' + (x + B.x) + ',0)').style('cursor', 'pointer');
    var tint = d3.color(fg) && d3.color(page) ? d3.interpolateRgb(page, fg)(0.06) : page;
    btn.append('rect').attr('x', -GAP / 2).attr('y', Math.min(by - FS * 0.35 - 12, B.low || Infinity)).attr('width', B.w + GAP).attr('height', 24).attr('fill', 'transparent');
    btn.append('rect').attr('class', 'lch-notes-pill').attr('y', by - FS * 0.95).attr('width', B.w).attr('height', FS * 1.3).attr('rx', FS * 0.35)
      .attr('fill', tint).attr('stroke', fg).attr('stroke-opacity', edge);
    btn.append('text').attr('x', PAD).attr('y', by).attr('font-size', Math.max(TYPE_FLOOR, FS)).attr('fill', fg).attr('text-decoration', 'underline').text(B.text);
    function own(sel) { ['mousedown', 'touchstart', 'dblclick'].forEach(function (t) { sel.on(t + '.foldnotes', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); }); }); }
    own(btn);
    function close() {
      if (!panel) return;
      var held = active(), inside = held && panel.node().contains(held);
      panel.remove(); panel = null; btn.attr('aria-expanded', 'false'); d3.select(box).on('pointerdown.foldnotes', null);
      if (inside) focus(btn.node());   // the reader goes on from the button, not from the top of the page
    }
    function active() { return btn.node().ownerDocument.activeElement; }
    function focus(el) { if (el && el.focus) el.focus(); }
    function keys(sel, press) {
      sel.on('keydown.foldnotes', function (ev) {
        var go = press && (ev.key === 'Enter' || ev.key === ' ');
        if (!panel || !go && ev.key !== 'Escape') return;
        ev.preventDefault(); ev.stopPropagation();
        if (go) press(); else close();
      });
    }
    keys(btn, null);
    function open() {
      var px = cfg.panel ? cfg.panel.x : x, pw = cfg.panel ? cfg.panel.width : room, pad = FS * 0.45;
      var node = svg.node(), root = node.ownerSVGElement || node, sx = 0, sy = 0;
      for (var p = node; p && p !== root && p.getAttribute; p = p.parentNode) {
        var m = /translate\(\s*([-+\d.eE]+)(?:[\s,]+([-+\d.eE]+))?/.exec(p.getAttribute('transform') || '');
        if (m) { sx += +m[1]; sy += +(m[2] || 0); }
      }
      var most = H > 0 ? H - 2 - pad * 2 : Infinity, tall = function (lines) { return lines.reduce(function (sum, l) { return sum + LINE + l.gap; }, 0); };
      function paged(left) {   // whole notes on a page, and a note longer than a page over two
        var pages = [[]], used = 0;
        full.forEach(function (n, i) {
          var from = 0, words = wrap(n, pw - FS * 1.5), gap = used ? FS * 0.4 : 0;   // the lines have half a letter of room beside them, and the list no more
          if (used && used + gap + words.length * LINE > left && words.length * LINE <= left) { pages.push([]); used = 0; }
          words.forEach(function (s, k) {
            if (used && used + LINE > left) { pages.push([]); used = 0; }
            var g = used && !k ? gap : 0;
            pages[pages.length - 1].push({ s: s, gap: g, n: i, from: from });   // from: how many of the note's colors stand in the lines before
            from += (s.match(/\u2003/g) || []).length;
            used += LINE + g;
          });
        });
        return pages;
      }
      var FOOT = 24, pages = paged(Infinity);
      if (tall(pages[0]) > most) pages = paged(Math.max(LINE, most - FOOT));
      var many = pages.length > 1, h = pad * 2 + Math.max.apply(null, pages.map(tall)) + (many ? FOOT : 0), at = 0;
      var low = foot + sy, top = Math.max(1, Math.min(low - h, H > 0 ? H - 1 - h : Infinity)), x0 = px - pad, x1 = px + pw + pad;
      clear();
      h = Math.max(h, Math.min(low, H > 0 ? H - 1 : Infinity) - top);
      function clear() {
        var b = root.getBoundingClientRect ? root.getBoundingClientRect() : null, k = b && H > 0 ? b.height / H : 0;
        if (!k) return;
        var over = [].map.call(root.querySelectorAll('text'), function (t) {
          var r = t.closest('.lch-notes, .lch-notes-all') ? null : t.getBoundingClientRect();
          return r && r.height > 0 ? { l: (r.left - b.left) / k - sx, r: (r.right - b.left) / k - sx, t: (r.top - b.top) / k, b: (r.bottom - b.top) / k } : null;
        }).filter(Boolean);
        for (var n = 0; n < 4; n++) over.forEach(function (o) {
          if (o.r <= x0 || o.l >= x1 || o.b <= top || o.t >= low) return;
          if (o.t < top && o.t > 1 && o.b - o.t < LINE * 2) top = o.t - 1;
          if (o.l < x0) x0 = Math.max(1 - sx, o.l - 1);
          if (o.r > x1) x1 = Math.min(b.width / k - 1 - sx, o.r + 1);
        });
      }
      panel = d3.select(root).append('g').attr('class', 'lch-notes-all lch-control').attr('role', many ? 'group' : 'button').attr('transform', 'translate(' + sx + ',0)').style('cursor', many ? 'default' : 'pointer');
      panel.append('rect').attr('x', x0).attr('y', top).attr('width', x1 - x0).attr('height', h).attr('rx', FS * 0.4)
        .attr('fill', page).attr('stroke', fg);   // at full strength: the list opens over colored marks too, and a fade is worked out for the page alone
      var said = panel.append('g'), cross = FS * 0.35, cx = px + pw - FS * 0.4, cy = top + FS * 0.8, fy = top + h - pad / 2 - 12, back, next, count;
      function key(cls, name, x0, y0, path, act) {
        var g = many ? panel.append('g').attr('class', cls + ' lch-control').attr('role', 'button').attr('aria-label', name).style('cursor', 'pointer') : panel;
        if (many) g.append('rect').attr('x', x0 - 12).attr('y', y0 - 12).attr('width', 24).attr('height', 24).attr('fill', 'transparent');
        if (many && act !== close) g.append('rect').attr('x', x0 - 11).attr('y', y0 - 9).attr('width', 22).attr('height', 18).attr('rx', FS * 0.35).attr('fill', tint).attr('stroke', fg).attr('stroke-opacity', edge);
        g.append('path').attr('fill', 'none').attr('stroke', fg).attr('stroke-width', 1.5).attr('d', path);
        if (many) g.on('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); act(); });
        if (many && btn.attr('tabindex') !== null) keys(g.attr('tabindex', 0), act);
        return g;
      }
      key('lch-notes-close', d3.llmText('d3.grid.close', 'Close'), cx, cy, 'M' + (cx - cross) + ',' + (cy - cross) + 'L' + (cx + cross) + ',' + (cy + cross) + 'M' + (cx + cross) + ',' + (cy - cross) + 'L' + (cx - cross) + ',' + (cy + cross), close);
      if (many) {
        var last = pages.length + ' / ' + pages.length, w = measure(last), nx = px + pw - 12, bx = nx - 24 - w - GAP * 2, a = FS * 0.35;
        back = key('lch-notes-back', d3.llmText('d3.pager.previous_page', 'Previous page'), bx, fy, 'M' + (bx + a * 0.5) + ',' + (fy - a) + 'L' + (bx - a * 0.5) + ',' + fy + 'L' + (bx + a * 0.5) + ',' + (fy + a), function () { show(at - 1); });
        next = key('lch-notes-next', d3.llmText('d3.pager.next_page', 'Next page'), nx, fy, 'M' + (nx - a * 0.5) + ',' + (fy - a) + 'L' + (nx + a * 0.5) + ',' + fy + 'L' + (nx - a * 0.5) + ',' + (fy + a), function () { show(at + 1); });
        count = panel.append('text').attr('class', 'lch-notes-page').attr('x', (bx + nx) / 2).attr('y', fy + FS * 0.35).attr('text-anchor', 'middle').attr('font-size', Math.max(TYPE_FLOOR, FS)).attr('fill', fg);
      }
      function show(k) {
        at = k;
        panel.attr('aria-label', many ? (k + 1) + ' / ' + pages.length + ': ' + plain(pages[k].map(function (l) { return l.s; }).join(' ')) : d3.llmText('d3.grid.close', 'Close') + ': ' + all);
        said.selectAll('*').remove();
        var ly = top + pad;
        pages[k].forEach(function (l) {
          ly += l.gap;
          var t = said.append('text').attr('x', px).attr('y', ly + FS).attr('font-size', Math.max(TYPE_FLOOR, FS)).attr('fill', fg).text(l.s);
          d3.llmFoldNotes.swatches(t, (given[l.n] || {}).swatches, l.from);
          ly += LINE;
        });
        if (!many) return;
        count.text((k + 1) + ' / ' + pages.length);
        var held = active();
        back.attr('display', k ? null : 'none'); next.attr('display', k < pages.length - 1 ? null : 'none');
        if (held && (held === next.node() && k === pages.length - 1 || held === back.node() && !k)) focus((k ? back : next).node());
      }
      show(0);
      if (many && next.attr('tabindex') !== null && active() === btn.node()) focus(next.node());
      own(panel);
      panel.on('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (!many) close(); });
      btn.attr('aria-expanded', 'true');
      d3.select(box).on('pointerdown.foldnotes', function (ev) { var t = ev && ev.target; if (!(t && t.closest && t.closest('.lch-notes-all, .lch-notes-more'))) close(); });
    }
    btn.on('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); if (panel) close(); else open(); });
  }
  function more(count) {
    var B = { text: moreText(count), x: 0, low: H - 24 };   // on the chart's last line the finger's room stays inside the frame
    B.w = measure(B.text) + PAD * 2;
    return { width: B.w, draw: function (x, y) { button(svg.append('g').attr('class', 'lch-notes'), x, y, H, B); } };
  }
  return { height: band(L, rows), draw: draw, more: more, whole: !L.btn && !over, cut: over, fits: keep === notes.length && !over, first: Math.min(most, wrapped.length ? wrapped[0].length : 0), line: LINE };
};
d3.llmFoldNotes.plain = function (s) { return String(s).replace(/\u2003/g, ''); };
d3.llmFoldNotes.swatches = function (t, colors, from, cls) {
  if (!colors || !colors.length) return from;
  var node = t.node(), s = node.firstChild ? String(node.firstChild.data) : '', fs = parseFloat(t.attr('font-size')) || 10, side = Math.round(fs * 0.72), parent = d3.select(node.parentNode);
  for (var i = s.indexOf('\u2003'); i >= 0; i = s.indexOf('\u2003', i + 1)) {
    var x = NaN, color = colors[from++];
    try { x = node.getExtentOfChar(i).x; } catch (e) { /* not laid out yet: by the average letter */ }
    if (!isFinite(x)) x = +t.attr('x') + i * fs * 0.6;
    if (color) parent.append('rect').attr('class', ('lch-note-swatch ' + (cls || '')).trim()).attr('x', x + fs * 0.06).attr('y', +t.attr('y') - side + fs * 0.02).attr('width', side).attr('height', side)
      .attr('fill', color).attr('stroke', '#999').attr('stroke-width', 0.5).attr('pointer-events', 'none');
  }
  return from;
};
d3.llmDisplayName = function (name) {
  var s = name === null || name === undefined ? '' : String(name);
  if (!s || /\s/.test(s)) return s.trim();
  var t = s.replace(/[_]+/g, ' ');
  if (/^[a-z0-9]+(?:-+[a-z0-9]+)+$/.test(t)) t = t.replace(/-+/g, ' ');
  t = t.trim();
  if (t !== s) return t.charAt(0).toUpperCase() + t.slice(1);
  var parts = [];
  var whole = /(?:[kKMGT]W[hp]|k(?:W|VA?)(?![A-Z](?![a-z]))|[KMGT]Hz|kHz|[KMG]Pa|kPa|[KM]VA(?:r|h)|kVA(?:r|h)|KMh|[mM]mHg|mAh|dBm|kgCO2e?|[MG]tCO2e?|CO2eq?|[PS][ap]C?O2|FiO2|EtCO2|HbA1c|^pH|^eGFR|^mRNA|[A-Z]{2,12}(?:s|k|m|mn|bn))(?![a-z])/g;
  var plurals = /^(?:API|KPI|GUI|UI|AI|BI|ROI|RFI|EMI|PII|DNI|BMI|CLI|SKU|PLU|[CGN]PU|TPU|[DMW]AU|ICU|SBU|BU|ECU|MCU|TEU|MTU|RTU|BTU|EU|SLA|OLA|CTA|NDA|MBA|CPA|GPA|EPA|MSA|HOA|DMA|FBA|RMA|LTA|KRA|VISA|PTA|EA|PA|QA|TA|RIA|RA)s$/;
  var re = /[a-z][A-Z][a-z]+|[A-Z][a-z][A-Z](?![a-z]|[A-Z](?![a-z]))|[A-Z]+[0-9]+|[A-Z]+(?=[A-Z][a-z])|[A-Z]?[a-z]+|[A-Z]+|[0-9]+[A-Z](?![a-z0-9])|[0-9]+|[^A-Za-z0-9]+/g;
  var m;
  var keeps = /^(?:(?:offpe|pe|bre|le|spe|o)ak|(?:b|t|r|bl|fr)ank|(?:l|s|dr|th)ink|(?:tr|ch)unk|(?:p|b|r|st|tr|bl|cr|j|sn)ack|(?:d|ch|sp|n)eck|(?:cl|br|st|p|k|qu|tr|t)ick|(?:st|bl|cl|l|d|sh|r|s)ock|(?:tr|d|l)uck|(?:w|s|cr|gr)eek|(?:b|c|h|l)ook|(?:net|frame)?work|york|fork|(?:p|m|sp|sh|b|d)ark|(?:help)?desk|(?:d|r)isk|(?:t|m)ask|[tw]alk|bulk|(?:m|s)ilk|film|(?:b|t|st|str|cr|s|dr)eam|album|(?:f|al|ch)?arm|(?:r|b|bathr|bedr|classr|z)oom|(?:sys|i|s)tem|(?:plat|f|st)orm|(?:pro|dia)gram|term|(?:cl)?aim|(?:max|min)imum|medium|premium|sum|custom|bottom|atom|drum)$/i;
  function split(text) {
    re.lastIndex = 0;
    while ((m = re.exec(text)) !== null) {
      if (m[0] === '') { re.lastIndex++; continue; }
      parts.push(m[0]);
    }
  }
  var from = 0, w;
  while ((w = whole.exec(s)) !== null) {
    if (/^[A-Z]/.test(w[0]) && w.index > 0 && /[A-Z]/.test(s[w.index - 1])) { whole.lastIndex = w.index + 1; continue; }   // inside a longer acronym
    if (/[AIU]s$/.test(w[0]) && /[A-Z]/.test(s[whole.lastIndex] || '') && (!plurals.test(w[0]) || /[0-9]/.test(s[w.index - 1] || ''))) continue;
    if (/^[km]/.test(w[0]) && keeps.test((/[A-Z]?[a-z]*$/.exec(s.slice(from, w.index)) || [''])[0] + w[0].charAt(0))) { whole.lastIndex = w.index + 1; continue; }   // the word's own last letter
    split(s.slice(from, w.index)); parts.push(w[0]); from = w.index + w[0].length;
  }
  split(s.slice(from));
  if (parts.length < 2 || parts.join('') !== s) return s;
  var out = '';
  for (var i = 0; i < parts.length; i++) {
    var punct = /^[^A-Za-z0-9]+$/.test(parts[i]), prevPunct = i > 0 && /^[^A-Za-z0-9]+$/.test(parts[i - 1]);
    out += i === 0 || punct || prevPunct ? parts[i] : ' ' + parts[i];
  }
  return out.trim();
};
d3.llmThemeColors = function (options) {
  options = options || {};
  var pick = function (v, d) { return (typeof v === 'string' && v && v !== 'transparent') ? v : d; };
  var bg = pick(options.backgroundColor, pick(options.themeBg, '#ffffff'));
  var fg = pick(options.themeFg, '#252423');
  var hc = !!options.isHighContrast, highContrast = hc;
  var fallback = !(options.palette && options.palette.length);
  var pal = (options.palette && options.palette.length) ? options.palette.slice() : ['#4C78A8', '#e27500', '#54A24B', '#E45756', '#5a9f9a', '#B279A2', '#d3757f', '#9D755D'];
  var rgb = function (c) { var x = null; try { x = d3.rgb(c); } catch (e) { x = null; } return x && isFinite(x.r) ? x : d3.rgb(128, 128, 128); };
  var lum = function (c) {
    var r = rgb(c);
    var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r.r) + 0.7152 * f(r.g) + 0.0722 * f(r.b);
  };
  var contrast = function (a, b) { var x = lum(a) + 0.05, y = lum(b) + 0.05; return x > y ? x / y : y / x; };
  var legible = function (col, floor) {
    floor = floor || 3;
    var walk = function (step, plain) {
      var c = d3.lab(rgb(col)), i;
      var short = function () { return contrast(c.formatHex(), bg) < floor; };
      for (i = 0; i < 34 && short(); i++) c.l = Math.max(0, Math.min(100, c.l + step));
      for (i = 0; plain && i < 20 && short(); i++) { c.a *= 0.8; c.b *= 0.8; }
      return c.formatHex();
    };
    var step = lum(bg) > 0.18 ? -3 : 3;
    var tries = [[step, false], [-step, false], [step, true], [-step, true]], best = null;
    for (var k = 0; k < tries.length; k++) {
      var got = walk(tries[k][0], tries[k][1]);
      if (contrast(got, bg) >= floor) return got;
      if (best === null || contrast(got, bg) > contrast(best, bg)) best = got;
    }
    return best;
  };
  var good = hc ? pick(options.themeAccent, fg) : legible('#2e7d32');
  var bad = hc ? fg : legible('#c62828');
  var below = hc ? pick(options.themeAccent, fg) : legible(d3.interpolateRgb(bg, fg)(0.5));
  var slot = function (value, n) {
    var h = 2166136261, text = String(value);
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h % n;
  };
  var deltaE2000 = function (x, y) {
    var rad = Math.PI / 180, L1 = x.l, a1 = x.a, b1 = x.b, L2 = y.l, a2 = y.a, b2 = y.b;
    var C1 = Math.sqrt(a1 * a1 + b1 * b1), C2 = Math.sqrt(a2 * a2 + b2 * b2), Cm = (C1 + C2) / 2;
    var G = 0.5 * (1 - Math.sqrt(Math.pow(Cm, 7) / (Math.pow(Cm, 7) + Math.pow(25, 7))));
    var a1p = (1 + G) * a1, a2p = (1 + G) * a2;
    var C1p = Math.sqrt(a1p * a1p + b1 * b1), C2p = Math.sqrt(a2p * a2p + b2 * b2);
    var hp = function (bb, ap) { if (bb === 0 && ap === 0) return 0; var hh = Math.atan2(bb, ap) / rad; return hh < 0 ? hh + 360 : hh; };
    var h1p = hp(b1, a1p), h2p = hp(b2, a2p);
    var dLp = L2 - L1, dCp = C2p - C1p, dhp = 0;
    if (C1p * C2p !== 0) { dhp = h2p - h1p; if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360; }
    var dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(dhp * rad / 2);
    var Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2, hm = h1p + h2p;
    if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) > 180) hm += (hm < 360 ? 360 : -360); hm /= 2; }
    var T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
    var dTh = 30 * Math.exp(-Math.pow((hm - 275) / 25, 2));
    var Rc = 2 * Math.sqrt(Math.pow(Cmp, 7) / (Math.pow(Cmp, 7) + Math.pow(25, 7)));
    var Sl = 1 + 0.015 * Math.pow(Lm - 50, 2) / Math.sqrt(20 + Math.pow(Lm - 50, 2)), Sc = 1 + 0.045 * Cmp, Sh = 1 + 0.015 * Cmp * T;
    var Rt = -Math.sin(2 * dTh * rad) * Rc;
    var tl = dLp / Sl, tc = dCp / Sc, th = dHp / Sh;
    return Math.sqrt(tl * tl + tc * tc + th * th + Rt * tc * th);
  };
  var strong = function (col, from, strength, way, turn) {
    var h = d3.hcl(rgb(col)), hue = (isFinite(h.h) ? h.h : 0) + (turn || 0), own = isFinite(h.c) ? h.c : 0;
    var sat = d3.hsl(rgb(col)).s, plain = own < 4;   // white, grey and near-grey have no hue to strengthen
    var yellow = Math.max(0, Math.min(1, (40 - Math.abs(((hue % 360) + 360) % 360 - 92)) / 20));
    var gain = Math.max(0, Math.min(1, (own - 4) / (11 - 8 * yellow)));
    var most = own + (Math.max(own, 70) - own) * gain;
    var dir = way || (lum(bg) > 0.18 ? -1 : 1), L = from === undefined ? h.l : from, out = null;
    for (var i = 0; i < 101; i++) {
      var c = strength > 1 ? Math.max(own, 70 * Math.min(1, own / 4)) : most;
      out = d3.hcl(hue, c, L);
      while (c > 1 && (!out.displayable() || (!plain && c > own * (strength || 1) && d3.hsl(out).s > sat * (strength || 1) + 0.005))) { c -= 1; out = d3.hcl(hue, c, L); }
      if (contrast(out.formatHex(), bg) >= 3 || (dir < 0 ? L <= 0 : L >= 100)) break;
      L = Math.max(0, Math.min(100, L + dir));
    }
    return { hex: out.formatHex(), l: L, dir: dir };
  };
  var brand = null, brandOf = {};
  if (Array.isArray(options.brand) && options.brand.length) {
    var given = options.brand.map(function (c) { return rgb(c).formatHex(); });
    var placed = given.filter(function (c) { return contrast(c, bg) >= 3; }).map(function (c) { return d3.lab(c); });
    given.forEach(function (c) {
      if (brandOf[c]) return;
      if (contrast(c, bg) >= 3) { brandOf[c] = c; return; }
      var first = strong(c), best = first, bestGap = -1, pageL = d3.lab(rgb(bg)).l;
      var look = function (low, way, turn, strength) {
        for (var L = way === first.dir ? first.l : strong(c, pageL, strength, way).l; way < 0 ? L >= Math.min(low, first.l) : L <= 96; L += way * 2) {
          var s = strong(c, L, strength, way, turn), gap = Infinity;
          if (contrast(s.hex, bg) < 3) return false;
          for (var q = 0; q < placed.length; q++) gap = Math.min(gap, deltaE2000(d3.lab(s.hex), placed[q]));
          if (gap > bestGap) { best = s; bestGap = gap; }
          if (gap >= 8) return true;
        }
        return false;
      };
      look(40, first.dir, 0, 1) || look(40, first.dir, 0, 0.65) || [26, 8].some(function (low) {
        return [first.dir, -first.dir].some(function (way) {
          return [0, 8, -8].some(function (turn) {
            return look(low, way, turn, 1) || look(low, way, turn, 0.65);
          });
        });
      });
      if (bestGap < 5) [0, 8, -8].some(function (turn) { return look(26, first.dir, turn, 9) || look(26, -first.dir, turn, 9); });
      brandOf[c] = best.hex;
      placed.push(d3.lab(best.hex));
    });
    brand = given.map(function (c) { return brandOf[c]; });
    try { d3.__lchBrand = given.map(function (c, i) { return [c, brand[i]]; }).filter(function (p) { return p[0] === p[1] || deltaE2000(d3.lab(p[0]), d3.lab(p[1])) >= 3; }); } catch (e) { /* a frozen d3 */ }
    pal = brand.filter(function (c, i) { return brand.indexOf(c) === i; });
    fallback = false;
  }
  var brandLegible = function (c, floor) {
    var hx = rgb(c).formatHex(), got = brandOf[hx] || (contrast(hx, bg) >= 3 ? hx : strong(hx).hex);
    return contrast(got, bg) >= floor ? got : legible(got, floor);   // a word asks for more than a mark's 3
  };
  var order = null, pool = null, near = null, inUse = null;
  var brandLevels = function () {
    var edge = d3.lab(strong('#808080').hex).l, far = lum(bg) > 0.18 ? Math.max(12, edge - 34) : Math.min(92, edge + 34);
    return [0, 1, 2, 3].map(function (i) { return edge + (far - edge) * i / 3; });
  };
  var EXTRA_APART = 15, EXTRA_APART_CVD = 15, EXTRA_LEAST = 10, DEFAULT_SHARE = 0.5;
  var CVD = [[0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.011820, 0.042940, 0.968881],
             [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998]];
  var seenAs = function (c) {   // the colour as full sight, a deutan and a protan reader see it
    var x = rgb(c), li = [x.r, x.g, x.b].map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    var out = function (v) { v = Math.max(0, Math.min(1, v)); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); };
    return [d3.lab(x)].concat(CVD.map(function (m) {
      return d3.lab(d3.rgb(out(m[0] * li[0] + m[1] * li[1] + m[2] * li[2]), out(m[3] * li[0] + m[4] * li[1] + m[5] * li[2]), out(m[6] * li[0] + m[7] * li[1] + m[8] * li[2])));
    }));
  };
  var stages = null;
  var brandStages = function () {
    var own = pal.map(function (c) { return d3.hcl(rgb(c)); });
    var chroma = function (h) { return isFinite(h.c) ? h.c : 0; };
    var mid = function (list) { var a = list.slice().sort(function (x, y) { return x - y; }), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
    var hued = own.filter(function (h) { return chroma(h) >= 8; }), dark = lum(bg) <= 0.18;
    var usual = mid(own.map(chroma)), most = d3.max(own, chroma), usualL = mid(own.map(function (h) { return h.l; }));
    var edge = strong('#808080').l, far = dark ? 86 : 27, levels = [0, 1, 2, 3, 4, 5].map(function (i) { return edge + (far - edge) * i / 5; });
    var out = [];
    var stage = function (hues, ls, c, apart, limit, cvd) {
      var list = [], had = {};
      hues.forEach(function (h) {
        ls.forEach(function (L) {
          var q = d3.hcl(h, c, L);
          while (q.c > 1 && !q.displayable()) q.c -= 1;
          var hx = q.formatHex();
          if (had[hx] || contrast(hx, bg) < 3) return;
          had[hx] = 1;
          list.push({ hex: hx, seen: seenAs(hx) });
        });
      });
      out.push({ list: list, apart: apart, cvd: cvd || EXTRA_APART_CVD, left: limit || Infinity });
    };
    var circle = d3.range(0, 360, 20);
    if (!hued.length) {
      stage([0], levels, 0, EXTRA_APART, 2);
      ['#4C78A8', '#e27500', '#54A24B', '#E45756', '#5a9f9a', '#B279A2', '#d3757f', '#9D755D'].forEach(function (c) {
        var h = d3.hcl(c);
        stage([h.h], [h.l].concat(levels), h.c * DEFAULT_SHARE, EXTRA_APART, 1);
      });
      usual = most = 45 * DEFAULT_SHARE;   // nothing in a grey style is the loudest colour on the page
    } else {
      var hs = hued.map(function (h) { return h.h; }).sort(function (x, y) { return x - y; }), between = [];
      if (hs.length > 1) hs.forEach(function (h, i) {
        var gap = (i + 1 < hs.length ? hs[i + 1] : hs[0] + 360) - h;
        if (gap >= 20 && gap <= 120) [1 / 3, 1 / 2, 2 / 3].forEach(function (p) { between.push((h + gap * p) % 360); });
      });
      stage(between, [usualL, usualL - 8, usualL + 8], usual, EXTRA_APART);
      stage(hs, levels, usual, EXTRA_APART, hs.length === 1 ? 2 : 0);
      [30, 60, 90].forEach(function (off) {
        stage(hs.map(function (h) { return h + off; }).concat(hs.map(function (h) { return h - off + 360; })), [usualL].concat(levels), usual, EXTRA_APART);
      });
    }
    stage(circle, levels, usual, EXTRA_APART);
    stage(circle, levels, usual, EXTRA_APART, 0, EXTRA_LEAST);
    stage(circle, levels, most, EXTRA_APART, 0, EXTRA_LEAST);
    stage(circle, levels, most, EXTRA_LEAST, 0, EXTRA_LEAST);
    stage(circle, levels, most, EXTRA_LEAST, 0, 1);
    return out;
  };
  var brandExtra = function (used) {
    if (!stages) stages = brandStages();
    for (var s = 0; s < stages.length; s++) {
      var st = stages[s], best = null, gap = -1;
      if (st.left <= 0) continue;
      st.list.forEach(function (q) {
        if (!q.near) { q.near = [Infinity, Infinity, Infinity]; q.done = 0; }
        for (; q.done < used.length; q.done++) for (var v = 0; v < 3; v++) q.near[v] = Math.min(q.near[v], deltaE2000(q.seen[v], used[q.done][v]));
        var cvd = Math.min(q.near[1], q.near[2]);
        if (q.near[0] >= st.apart && cvd >= st.cvd && Math.min(q.near[0], cvd) > gap) { best = q; gap = Math.min(q.near[0], cvd); }
      });
      if (best) { st.left--; return best; }
    }
    return null;
  };
  if (!brand && !fallback && !hc) {
    var hexes = pal.map(function (c) { return rgb(c).formatHex(); }), moved = {};
    var used = hexes.filter(function (c) { return contrast(c, bg) >= 3; }).map(function (c) { var a = seenAs(c); return { was: a, now: a }; });
    hexes.filter(function (c, i) { return hexes.indexOf(c) === i && contrast(c, bg) < 3; }).sort(function (a, b) { return contrast(b, bg) - contrast(a, bg); }).forEach(function (c, i) {
      if (i >= 40) { moved[c] = legible(c); return; }
      var h = d3.hcl(c), way = lum(bg) > 0.18 ? -1 : 1, end = way < 0 ? 27 : 86, was = seenAs(c), best = -Infinity, got = null;
      if (!isFinite(h.h)) h.h = 0;
      if (!isFinite(h.c)) h.c = 0;
      for (var L = h.l; way < 0 ? L >= Math.min(end, h.l) : L <= Math.max(end, h.l); L += way) {
        var q = d3.hcl(h.h, h.c, L);
        while (q.c > 1 && !q.displayable()) q.c -= 1;
        var hx = q.formatHex();
        if (contrast(hx, bg) < 3) continue;
        var as = seenAs(hx), room = Infinity;   // how much of the distance it needs it has, 1 or more is enough
        for (var u = 0; u < used.length; u++) for (var v = 0; v < 3; v++) {
          var need = Math.min(v ? EXTRA_LEAST : EXTRA_APART, deltaE2000(was[v], used[u].was[v]));
          if (need > 0.5) room = Math.min(room, deltaE2000(as[v], used[u].now[v]) / need);
        }
        var worth = Math.min(room, 1) - deltaE2000(as[0], was[0]) / 70;
        if (worth > best) { best = worth; got = hx; }
      }
      moved[c] = got || legible(c);
      used.push({ was: was, now: seenAs(moved[c]) });
    });
    pal = pal.map(function (p, i) { return moved[hexes[i]] || p; });
  }
  var growOrder = function (count) {
    if (!order) {
      order = pal.map(function (c) { return rgb(c).formatHex(); });
      var taken = order.map(function (c) { return d3.lab(c); });
      var seenHex = {};
      order.forEach(function (c) { seenHex[c] = 1; });
      pool = [];
      inUse = order.map(seenAs);
      pal.forEach(function (c) {
        var h = d3.hcl(rgb(c));
        if (!isFinite(h.h)) h.h = 0;
        var chroma = Math.max(isFinite(h.c) ? h.c : 0, 35);
        (brand ? brandLevels() : highContrast || lum(bg) > 0.18 ? [h.l, 38, 52, 66] : [h.l, 52, 66, 80]).forEach(function (L) {
          for (var k = 1; k < 18; k++) {
            var cc = d3.hcl((h.h + k * 20) % 360, chroma, L);
            while (!cc.displayable() && cc.c > 20) cc.c -= 5;
            if (!cc.displayable()) continue;
            var hl = d3.hsl(cc).l;
            var hx = cc.formatHex();
            if ((!highContrast && contrast(hx, bg) < 3) || (!brand && !(hl > 0.15 && hl < 0.85))) continue;
            if (seenHex[hx]) continue;
            seenHex[hx] = 1;
            pool.push({ hex: hx, lab: d3.lab(hx) });
          }
        });
      });
      near = pool.map(function (q) {
        var m = Infinity;
        for (var t = 0; t < taken.length; t++) m = Math.min(m, deltaE2000(q.lab, taken[t]));
        return m;
      });
    }
    while (brand && order.length < count) {
      var made = brandExtra(inUse);
      if (!made) break;
      order.push(made.hex); inUse.push(made.seen);
      for (var r3 = 0; r3 < pool.length; r3++) near[r3] = Math.min(near[r3], deltaE2000(pool[r3].lab, made.seen[0]));
    }
    while (order.length < count && pool.length) {
      var best = 0;
      for (var q = 1; q < pool.length; q++) if (near[q] > near[best]) best = q;
      var picked = pool.splice(best, 1)[0];
      near.splice(best, 1);
      order.push(picked.hex); if (brand) inUse.push(seenAs(picked.hex));
      for (var r2 = 0; r2 < pool.length; r2++) near[r2] = Math.min(near[r2], deltaE2000(pool[r2].lab, picked.lab));
    }
    for (var round = 1; order.length < count && round < 40; round++) {
      for (var e = 0; e < pal.length && order.length < count; e++) {
        var hc = d3.hsl(pal[e]);
        if (!isFinite(hc.h)) hc.h = 0;
        var step = Math.ceil(round / 2) * 0.12 * (round % 2 ? 1 : -1);
        hc.l = Math.max(0.12, Math.min(0.88, hc.l + step));
        hc.h = (hc.h + round * 7) % 360;
        var cx = highContrast ? hc.formatHex() : legible(hc.formatHex());
        if (order.indexOf(cx) < 0) order.push(cx);
      }
    }
  };
  var extended = function (count) {
    if (pal.length >= count) return pal.slice();
    growOrder(count);
    return pal.slice().concat(order.slice(pal.length, count));
  };
  var memory = function () {
    var m = d3.__lchCategorySlots;
    if (!m || !Array.isArray(m.groups)) { m = { groups: [] }; try { d3.__lchCategorySlots = m; } catch (e) { /* a frozen d3: no memory */ } }
    return m;
  };
  var BAD = /\b(?:unhealthy|hazardous|critical|severe|poor|bad|worse|worst|fail|failed|failing|failure|error|danger|dangerous|unsafe|overdue|late|delayed|lost|churned|declined|rejected|denied|cancell?ed|defective|expired|blocked|breach(?:ed)?|fraud(?:ulent)?|unpaid|unfavou?rable|negative|at[ -]risk|high[ -]risk|past[ -]due|out[ -]of[ -]stock|off[ -]track|behind)\b/i;
  var GOOD = /\b(?:healthy|good|better|best|excellent|great|pass|passed|success|successful|safe|won|approved|paid|resolved|favou?rable|positive|low[ -]risk|on[ -]time|on[ -]track|in[ -]stock|ahead)\b/i;
  var stateOf = function (value) {
    var text = String(value).replace(/_/g, ' '), bad = BAD.test(text), good = GOOD.test(text);
    if (bad === good) return null;   // neither, or both ('Good to poor')
    return /\b(?:not|never|no longer)\b/i.test(text) ? (bad ? 'good' : 'bad') : (bad ? 'bad' : 'good');
  };
  var saysOtherwise = function (color, state) {
    var c = d3.hcl(rgb(color)), h = c.h;
    if (!(c.c > 20)) return false;
    return state === 'bad' ? h > 100 && h < 175 : c.c > 40 && (h < 42 || h > 350);
  };
  var categories = function (values) {
    var seen = {}, list = [];
    (values || []).forEach(function (v) { var k = v === null || v === undefined ? '' : String(v); if (!seen[k]) { seen[k] = 1; list.push(k); } });
    list.sort();
    var mem = memory(), group = null, best = 0;
    mem.groups.forEach(function (g) {
      var shared = 0;
      list.forEach(function (k) { if (Object.prototype.hasOwnProperty.call(g.slots, k)) shared++; });
      if (shared > best) { best = shared; group = g; }
    });
    if (!group) {
      group = { slots: {}, used: {}, size: 0 };
      mem.groups.push(group);
      if (mem.groups.length > 32) mem.groups.shift();
    }
    var fresh = list.filter(function (k) { return !Object.prototype.hasOwnProperty.call(group.slots, k); });
    var total = group.size + fresh.length;
    var cols = extended(Math.max(list.length, total));
    var fitMemo = {};
    var fit = function (c) { if (!fallback || contrast(c, bg) >= 3) return c; return fitMemo[c] || (fitMemo[c] = legible(c)); };
    var n = cols.length;
    fresh.forEach(function (k) {
      if (group.size >= 2000) return;   // a category this long is not a palette's job: past it, a value is placed but not remembered
      var i = 0, says = stateOf(k), first = -1;
      while (group.used[i] && i < n) i++;
      if (says) {   // the slots tried run a little past the palette, so a set that fills it still finds one
        first = i;
        for (var tries = 0; tries < 12 && (group.used[i] || saysOtherwise(cols[i], says)); tries++) { i++; if (i >= cols.length) cols = extended(i + 1); }
        if (group.used[i] || !cols[i] || saysOtherwise(cols[i], says)) i = first;
      }
      group.used[i] = 1;
      group.slots[k] = i;
      group.size++;
    });
    var map = {};
    list.forEach(function (k) {
      var i = Object.prototype.hasOwnProperty.call(group.slots, k) ? group.slots[k] : slot(k, n);
      if (i >= cols.length) cols = extended(i + 1);
      map[k] = fit(cols[i % cols.length]);
    });
    return function (v) {
      var k = v === null || v === undefined ? '' : String(v);
      return map[k] || fit(cols[slot(k, n)]);
    };
  };
  var series = function (n, own) {
    var few = own && own.length >= n && !brand && (fallback || pal.length < n), list = (few ? own : extended(n)).slice(0, n);
    for (var k = 0, got = list.length; got && list.length < n; k++) list.push(list[k]);   // a page that holds fewer distinct colours: they repeat
    return list.map(function (c) { return hc || contrast(c, bg) >= 3 ? c : brand ? brandLegible(c, 3) : legible(c); });
  };
  var scaleEnd = function (own) {
    if (brand) return series(1)[0];
    var c = fallback ? own || pal[0] : options.palette[0];
    return hc || contrast(c, bg) >= 3 ? c : legible(c);
  };
  var accent = function (own) {
    var c = options.themeAccent;
    return !c ? scaleEnd(own) : hc || contrast(c, bg) >= 3 ? c : brand ? brandLegible(c, 3) : legible(c);
  };
  return { series: series, scaleEnd: scaleEnd, accent: accent, bg: bg, fg: fg, good: good, bad: bad, above: fg, below: below, categories: categories, legible: function (c, floor) { floor = floor > 0 ? +floor : 3; return brand ? brandLegible(c, floor) : legible(c, floor); }, contrast: contrast, palette: pal, brand: brand };
};
function render(container, data, options) {
  const TYPE_FLOOR = 10;   // the minimum readable type, px: every font size below is Math.max(TYPE_FLOOR, ...)
  container.replaceChildren();
  var SPEND = 'MarketingSpend';        // ALLOCATOR MODEL directive: the spend measure
  var OUTCOME = 'Revenue';      // the outcome measure
  var CHANNEL = 'Region';      // the category of 2 to 8 values the budget is divided among
  var PERIOD = 'Year';       // the temporal column
  var GRAIN = 'year';  // the unit of one row: 'month', 'week' ...
  var MIN_ROWS = 8;      // the periods the rarest channel needs for a fit
  var NONNEG = true;    // true when the outcome is proven never negative
  var TOTAL_FROM = '';   // the bound What-If constant that owns the total, or ''
  var MEMBER = 'CountryCode';       // the column nested in the channel whose rows each curve rests on (the countries of a region), or ''
  var W = options.width, H = options.height;
  var FS = Math.max(TYPE_FLOOR, Math.min(14, Math.min(W, H) / 55));
  var SUB_FS = Math.max(TYPE_FLOOR, FS * 0.9), CAP_FS = Math.max(TYPE_FLOOR, FS * 0.8);
  var fg = options.themeFg || 'currentColor';
  var accent = options.themeAccent || fg;
  var loc = options.cultureCode || 'en-US';
  var svg = d3.select(container).append('svg').attr('width', W).attr('height', H);
  var NEEDS = 'Budget allocator needs a spend, an outcome, a channel of 2 to 8 values and a period.';
  function emptyFrame(msg) {
    svg.append('rect').attr('x', 0.5).attr('y', 0.5).attr('width', W - 1).attr('height', H - 1)
      .attr('fill', 'none').attr('stroke', fg).attr('stroke-opacity', 0.25);
    svg.append('text').attr('x', W / 2).attr('y', H / 2).attr('text-anchor', 'middle')
      .attr('font-size', FS).attr('fill', fg).text(msg);
  }
  var cols = data.columns || [], rows = data.rows || [];
  var idx = function (n) { return data.columns.findIndex(function (c) { return c.name === n; }); };
  var ciRow = idx('__rowIdx__');
  if (!SPEND || !OUTCOME || !CHANNEL || !PERIOD) {
    var found = { spend: '', outcome: '', channel: '', period: '' }, meas = [];
    cols.forEach(function (c) {
      if (c.name === '__rowIdx__' || c.name.indexOf('__geo') === 0) return;
      if (c.isMeasure) meas.push(c.name);
      else if (!found.period && (c.isTemporal || c.dataType === 'DateTime')) found.period = c.name;
      else if (!found.channel && !(c.distinctCount > 8)) found.channel = c.name;
    });
    found.spend = meas.filter(function (n) { return /spend|invest|outlay|cost/i.test(n); })[0] || meas[0] || '';
    found.outcome = meas.filter(function (n) { return n !== found.spend; })[0] || '';
    SPEND = SPEND || found.spend; OUTCOME = OUTCOME || found.outcome; CHANNEL = CHANNEL || found.channel; PERIOD = PERIOD || found.period;
  }
  if (idx(SPEND) < 0 || idx(OUTCOME) < 0 || idx(CHANNEL) < 0 || idx(PERIOD) < 0) throw new Error('INVALID:' + NEEDS);
  if (!rows.length) { emptyFrame(options.noDataText || d3.llmText('d3.allocatorlane.no_data', 'No data')); return; }
  var SPEND_W = d3.llmDisplayName(SPEND), OUTCOME_W = d3.llmDisplayName(OUTCOME), TOTAL_W = TOTAL_FROM ? d3.llmDisplayName(TOTAL_FROM) : '';
  var rowKey = function (pos) { var r = rows[pos]; return ciRow >= 0 && r && r[ciRow] !== undefined ? r[ciRow] : pos; };
  var nfInt = new Intl.NumberFormat(loc, { maximumFractionDigits: 0 });
  var nfOut = new Intl.NumberFormat(loc, { maximumSignificantDigits: 4 });
  var nfRatio = new Intl.NumberFormat(loc, { maximumFractionDigits: 1 });
  var SHORT = { notation: 'compact', maximumFractionDigits: 1, maximumSignificantDigits: 4, roundingPriority: 'lessPrecision', useGrouping: true };
  var nfCompact = new Intl.NumberFormat(loc, SHORT);
  var fmtSpend = function (v) { return nfInt.format(v); };
  var fmtOut = function (v) { return nfOut.format(v); };
  var signed = function (v) { return (v < 0 ? '-' : '+') + fmtOut(Math.abs(v)); };
  var tw = function (s, fs) { var t = String(s == null ? '' : s), em = 0; for (var i = 0; i < t.length; i++) em += /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/.test(t.charAt(i)) ? 1 : 0.6; return em * (+fs > 0 ? +fs : 10); };
  var clampTo = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
  var showPeriod = function (v) {
    var d = v instanceof Date ? v : (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}.*)?$/.test(v) ? new Date(v.length === 10 ? v + 'T00:00:00Z' : v) : null);
    if (!d || isNaN(+d)) return String(v);
    var how = GRAIN === 'year' ? { year: 'numeric' } : (GRAIN === 'month' || GRAIN === 'quarter' ? { year: 'numeric', month: 'short' } : { year: 'numeric', month: 'short', day: 'numeric' });
    how.timeZone = 'UTC';
    try { return new Intl.DateTimeFormat(loc, Object.assign({ timeZone: 'UTC' }, how)).format(d); } catch (eP) { return d.toISOString().slice(0, 10); }
  };
  var R = d3.llmResponseCurves(data, { spend: SPEND, outcome: OUTCOME, channel: CHANNEL, period: PERIOD, member: MEMBER,
    minRows: MIN_ROWS, nonNegative: NONNEG, bounds: 'observed', extend: 1.5, confidence: 0.9, container: container });
  var spendF = R.format(SPEND, loc), outF = R.format(OUTCOME, loc, { maximumSignificantDigits: 4 });
  var spendTick = R.format(SPEND, loc, SHORT);
  var outTick = R.format(OUTCOME, loc, SHORT);
  if (spendF) fmtSpend = spendF;
  if (outF) fmtOut = outF;
  var fit = R.fit(rows);
  var curves = fit.curves, N = curves.length;
  if (!N) { emptyFrame(options.noDataText || d3.llmText('d3.allocatorlane.no_data', 'No data')); return; }
  var divide = N >= 2;                       // one channel in view: its points and curve, and nothing to divide
  var conf = fit.confidence, confPct = Math.round(conf * 100) + '%';
  var onPage = d3.llmThemeColors(options);
  var channelColour = onPage.categories(curves.map(function (cv) { return cv.name; }));
  var chan = curves.map(function (cv, i) { return { cv: cv, i: i, name: cv.name, color: onPage.legible(channelColour(cv.name)) }; });
  var byName = {};
  chan.forEach(function (c) { byName[c.name] = c; });
  var viewPts = null;
  if (fit.stale) {
    var inView = d3.llmResponseCurves(data, { spend: SPEND, outcome: OUTCOME, channel: CHANNEL, period: PERIOD, member: MEMBER,
      minRows: 1, nonNegative: NONNEG, bounds: 'observed', extend: 1.5, confidence: 0.9 }).fit(rows);
    viewPts = {};
    inView.curves.forEach(function (cv) { viewPts[cv.name] = cv.points; });
  }
  var ptsOf = function (c) { return viewPts ? (viewPts[c.name] || []) : c.cv.points; };
  var tr = fit.totalRange;
  var curSpends = fit.current.spends, curTotal = 0;
  curSpends.forEach(function (s) { curTotal += s; });
  var total0 = clampTo(curTotal > 0 ? curTotal : (tr.lo + tr.hi) / 2, tr.lo, tr.hi);
  var paramVal = null, paramNote = '';
  var ciParam = TOTAL_FROM ? idx(TOTAL_FROM) : -1;
  if (ciParam >= 0) {
    var seen = [];
    rows.forEach(function (r) { var v = r[ciParam] == null || String(r[ciParam]).trim() === '' ? NaN : +r[ciParam]; if (isFinite(v) && seen.indexOf(v) < 0) seen.push(v); });
    if (seen.length === 1) paramVal = seen[0];
    else paramNote = d3.llmText('d3.allocatorlane.param_varies', '{name} no longer holds one value, so the strip sets the total', { name: TOTAL_W });
  }
  var ownsTotal = paramVal !== null;
  var uiState = options.uiState && typeof options.uiState === 'object' ? options.uiState : {};
  var uiKnobs = uiState.knobs && typeof uiState.knobs === 'object' ? uiState.knobs : {};
  if (!container.__lchKnobs || typeof container.__lchKnobs !== 'object') container.__lchKnobs = {};
  var bag = container.__lchKnobs;
  var copyLocks = function (l) { var o = {}; Object.keys(l).forEach(function (k) { o[k] = l[k]; }); return o; };
  function sanitizeLocks(raw, totalNow) {
    var out = {}, sum = 0;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    chan.forEach(function (c) {
      if (!Object.prototype.hasOwnProperty.call(raw, c.name)) return;
      var v = raw[c.name];
      if (typeof v !== 'number' || !isFinite(v) || v < c.cv.lo || v > c.cv.hi) return;
      out[c.name] = v; sum += v;
    });
    return sum > totalNow * (1 + 1e-9) ? {} : out;
  }
  var total = ownsTotal ? paramVal : total0;
  var locks = {};          // the reader's held channels; the restored ones are checked against the total the strip settles on, below
  bag.locks = {};
  var busy = false;        // RE-ENTRANCY GUARD: true while this code moves a control, so the control's own callback does nothing
  var dragging = null;     // the channel whose dot the reader is moving right now
  var PAD = FS * 0.8;
  var STRIP_Y = Math.max(FS * 1.5, 14);
  var RESET_TXT = d3.llmText('d3.allocatorlane.reset', 'reset');
  function pillTextW(t) { var pr = svg.append('text').attr('font-size', SUB_FS).attr('visibility', 'hidden').text(t), w = 0; try { w = pr.node().getComputedTextLength(); } catch (eW) { w = 0; } pr.remove(); return w > 0 ? w : String(t).length * SUB_FS * 0.6; }   // a pill measures its word: a translation is longer than the English
  var resetW = Math.max(20, FS * 3.2, pillTextW(RESET_TXT) + FS * 0.9), resetH = Math.max(20, FS * 2.0), resetLeft = W - PAD - resetW;
  var labelText = d3.llmText('d3.allocatorlane.total_label', 'total budget per {grain}', { grain: GRAIN });
  var STEP = Math.max(20, Math.round(FS * 1.5)), boxW = Math.max(FS * 5.5, Math.min(FS * 8, W * 0.14));
  var sliderX = PAD + tw(labelText, SUB_FS) + FS * 0.5 + STEP + FS * 0.6 + FS * 0.5;
  var sliderW = resetLeft - sliderX - STEP - FS * 1.6 - boxW - FS * 1.2;
  var narrow = divide && !ownsTotal && sliderW < FS * 6;
  var SLIDER_Y = STRIP_Y + (narrow ? Math.max(FS * 2.4, 24) : 0), labelRoom = resetLeft - PAD - boxW - FS * 1.8;
  var labelTop = narrow && pillTextW(labelText) > labelRoom;     // a long label has the first row to itself, and the box joins the slider
  if (narrow) { sliderX = PAD + STEP + FS * 0.6; sliderW = W - 2 * PAD - 2 * (STEP + FS * 0.6) - (labelTop ? boxW + FS : 0); }
  var READ_Y = SLIDER_Y + FS * 2.1;
  var READ_LINE = SUB_FS * 1.4;             // the three readouts are stacked: each one is a sentence with a number and its interval
  var multiples = N > 6 || (N > 1 && d3.max(curves, function (c) { return c.hi; }) / Math.max(1e-9, d3.min(curves, function (c) { return c.hi; })) > 20);
  var groupBy = {};
  curves.forEach(function (cv) {
    var key = cv.verdict;
    (groupBy[key] = groupBy[key] || []).push(cv);
  });
  var capParts = [];
  var say = function (rank, forms) { capParts.push({ rank: rank, forms: forms, at: 0 }); };   // a lower rank gives way first
  var byMember = !!fit.member;
  var MEMBER_W = byMember ? d3.llmDisplayName(fit.member) : '';
  var unitRows = byMember ? d3.llmText('d3.allocatorlane.unit_member_rows', '{member}-by-{grain} rows', { member: MEMBER_W, grain: GRAIN }) : d3.llmText('d3.allocatorlane.unit_grains', '{grain}s', { grain: GRAIN });
  var unitShort = byMember ? d3.llmText('d3.allocatorlane.unit_member_short', '{member}-{grain}s', { member: MEMBER_W, grain: GRAIN }) : d3.llmText('d3.allocatorlane.unit_grains', '{grain}s', { grain: GRAIN });
  var lastPeriod = showPeriod(fit.periods[fit.periods.length - 1]);
  var summed = chan.some(function (c) { return ptsOf(c).some(function (p) { return p.rows.length > 1; }); });
  var FIT = { outcome: OUTCOME_W, spend: SPEND_W, rarest: fit.rarest, unit: unitRows, short: unitShort, member: MEMBER_W, last: lastPeriod, grain: GRAIN };
  say(5, [byMember ? d3.llmText('d3.allocatorlane.fit_member', 'Fitted and estimated per channel: {outcome} = c + V x / (K + x) on {spend}, from {rarest} {unit} for the rarest channel, each {member} on its own baseline and straight trend with a response in proportion to its typical {outcome}, a channel\'s budget taken as split in proportion to its {member} typical spends, every curve read at {last} and each point that {grain}\'s total moved there by those trends; one row is one {grain} of one {member}.', FIT)
      : summed ? d3.llmText('d3.allocatorlane.fit_summed', 'Fitted and estimated per channel: {outcome} = c + V x / (K + x) on {spend}, from {rarest} {unit} for the rarest channel; one row is one {grain} of one channel, and rows finer than that were summed to it.', FIT)
      : d3.llmText('d3.allocatorlane.fit_rows', 'Fitted and estimated per channel: {outcome} = c + V x / (K + x) on {spend}, from {rarest} {unit} for the rarest channel; one row is one {grain} of one channel.', FIT),
    byMember ? d3.llmText('d3.allocatorlane.fit_member_mid', 'Fitted and estimated per channel: {outcome} = c + V x / (K + x) on {spend}, from {rarest} {unit} for the rarest channel; each {member} has its own baseline, straight trend and response in proportion to its size, every curve read at {last}.', FIT)
      : summed ? d3.llmText('d3.allocatorlane.fit_summed_mid', 'Fitted and estimated per channel: {outcome} = c + V x / (K + x) on {spend}, from {rarest} {unit} for the rarest channel; finer rows were summed to one {grain}.', FIT)
      : d3.llmText('d3.allocatorlane.fit_mid', 'Fitted and estimated per channel: {outcome} = c + V x / (K + x) on {spend}, from {rarest} {unit} for the rarest channel.', FIT),
    byMember ? d3.llmText('d3.allocatorlane.fit_member_short', 'Fitted and estimated per channel: {outcome} = c + V x / (K + x) on {spend}, from {rarest} {short} for the rarest channel, each {member} on its own trend.', FIT)
      : d3.llmText('d3.allocatorlane.fit_short', 'Fitted and estimated per channel: {outcome} = c + V x / (K + x) on {spend}, from {rarest} {short} for the rarest channel.', FIT)]);
  if (options.dataComplete === false) {
    var leftOut = options.rowsWithheld > 0 ? d3.llmText('d3.allocatorlane.left_out', ' ({count} left out)', { count: nfInt.format(options.rowsWithheld) }) : '';
    say(9, [d3.llmText('d3.allocatorlane.rows_cut', 'Rows were cut before they reached this chart{left_out}, so every fitted curve reflects only part of the {grain}s.', { left_out: leftOut, grain: GRAIN }),
      d3.llmText('d3.allocatorlane.rows_cut_short', 'Rows were cut before this chart{left_out}: the curves reflect part of the {grain}s.', { left_out: leftOut, grain: GRAIN })]);
  }
  if (fit.stale) say(9, [d3.llmText('d3.allocatorlane.stale', 'These curves are from the last complete set of rows: fewer than {floor} {unit} per channel are in view now.', { floor: fit.floor, unit: unitRows }),
    d3.llmText('d3.allocatorlane.stale_short', 'Curves from the last complete rows: under {floor} {unit} per channel in view.', { floor: fit.floor, unit: unitShort })]);
  else if (fit.belowFloor) say(9, [d3.llmText('d3.allocatorlane.below_floor', 'Fewer than {floor} {unit} for the rarest channel: every channel is read as a straight line.', { floor: fit.floor, unit: unitRows }),
    d3.llmText('d3.allocatorlane.below_floor_short', 'Under {floor} {unit} for the rarest channel: all read straight.', { floor: fit.floor, unit: unitShort })]);
  (fit.notes || []).forEach(function (n) { if (!fit.belowFloor || n.indexOf('fewer than') !== 0) say(8, [n + '.']); });
  if (fit.current.absent.length) say(7, [d3.llmText('d3.allocatorlane.absent', '{channels} had no spend in the latest {grain}, counted as 0 in the current split.', { channels: fit.current.absent.join(', '), grain: GRAIN }),
    d3.llmText('d3.allocatorlane.absent_short', '{channels}: no spend in the latest {grain}, counted as 0.', { channels: fit.current.absent.join(', '), grain: GRAIN })]);
  Object.keys(groupBy).forEach(function (verdict) {
    var members = groupBy[verdict];
    var text = members.map(function (c) { return c.name; }).join(', ') + ': ';
    var extras = [], extrasShort = [];
    members.forEach(function (c) {
      if (c.narrow && isFinite(c.span)) { extras.push(d3.llmText('d3.allocatorlane.narrow_span', '{name}\'s spend varied only {ratio}x, too narrow to see a curve', { name: c.name, ratio: nfRatio.format(c.span) })); extrasShort.push(d3.llmText('d3.allocatorlane.narrow_span_short', '{name} varied {ratio}x, too narrow', { name: c.name, ratio: nfRatio.format(c.span) })); }
      else if (c.narrow) { extras.push(d3.llmText('d3.allocatorlane.narrow', '{name}\'s spend barely varied, too narrow to see a curve', { name: c.name })); extrasShort.push(d3.llmText('d3.allocatorlane.narrow_short', '{name} barely varied', { name: c.name })); }
    });
    var paren = function (x) { return x.length ? ' (' + x.join('; ') + ')' : ''; };
    say(7, [text + verdict + paren(extras) + '.', text + verdict + paren(extrasShort) + '.', text + (members[0].curved ? d3.llmText('d3.allocatorlane.verdict_curved_short', 'diminishing returns') : d3.llmText('d3.allocatorlane.verdict_straight_short', 'straight')) + paren(extrasShort) + '.']);
  });
  curves.forEach(function (cv) {
    if (cv.confound) say(6, byMember
      ? [d3.llmText('d3.allocatorlane.confound_member', '{name} spend {direction} steadily over time in its {member}s\' own years, so its curve and their trends are hard to tell apart.', { name: cv.name, direction: cv.confound.direction === 'rose' ? d3.llmText('d3.allocatorlane.dir_rose', 'rose') : d3.llmText('d3.allocatorlane.dir_fell', 'fell'), member: MEMBER_W }),
        d3.llmText('d3.allocatorlane.confound_member_short', '{name} spend {direction} with its {member}s\' years: its curve and their trends are hard to tell apart.', { name: cv.name, direction: cv.confound.direction === 'rose' ? d3.llmText('d3.allocatorlane.dir_rose', 'rose') : d3.llmText('d3.allocatorlane.dir_fell', 'fell'), member: MEMBER_W })]
      : [d3.llmText('d3.allocatorlane.confound', '{name} spend {direction} steadily over time; its curve may reflect the trend rather than the spend.', { name: cv.name, direction: cv.confound.direction === 'rose' ? d3.llmText('d3.allocatorlane.dir_rose', 'rose') : d3.llmText('d3.allocatorlane.dir_fell', 'fell') }),
        d3.llmText('d3.allocatorlane.confound_short', '{name} spend {direction} over time: its curve may be the trend.', { name: cv.name, direction: cv.confound.direction === 'rose' ? d3.llmText('d3.allocatorlane.dir_rose', 'rose') : d3.llmText('d3.allocatorlane.dir_fell', 'fell') })]);
  });
  say(3, [d3.llmText('d3.allocatorlane.band', 'The band is the range of the average {outcome} at {conf}; a curve is dashed past the spend a channel has tried, and a split gives a channel that shows diminishing returns at most 1.5x the most it has spent (the dashed stretch, where the band widens); a straight channel stays within what it has spent.', { outcome: OUTCOME_W, conf: confPct }),
    d3.llmText('d3.allocatorlane.band_mid', 'The band is the average {outcome} at {conf}; dashed is past the spend tried, where a split goes up to 1.5x on a curve and never on a straight line.', { outcome: OUTCOME_W, conf: confPct }),
    d3.llmText('d3.allocatorlane.band_short', 'Band: {conf} range of the average {outcome}; dashed: untried spend, up to 1.5x on a curve.', { outcome: OUTCOME_W, conf: confPct })]);
  var ASSOC = { grain: GRAIN, member: MEMBER_W };
  say(4, [byMember ? d3.llmText('d3.allocatorlane.assoc_member', 'These are associations in past {grain}s: one {member} in one {grain} is one observation, and each {member}\'s trend is a straight line and seasonality is not modeled.', ASSOC)
      : d3.llmText('d3.allocatorlane.assoc', 'These are associations in past {grain}s: a {grain} is one observation, and trend and seasonality are not modeled.', ASSOC),
    byMember ? d3.llmText('d3.allocatorlane.assoc_member_mid', 'These are associations in past {grain}s; {member} trends are straight lines and seasonality is not modeled.', ASSOC)
      : d3.llmText('d3.allocatorlane.assoc_mid', 'These are associations in past {grain}s; trend and seasonality are not modeled.', ASSOC),
    byMember ? d3.llmText('d3.allocatorlane.assoc_member_short', 'These are associations in past {grain}s; no seasonality.', ASSOC)
      : d3.llmText('d3.allocatorlane.assoc_short', 'These are associations in past {grain}s; no trend or seasonality.', ASSOC)]);
  if (curves.some(function (cv) { return cv.isLine; })) say(2, [d3.llmText('d3.allocatorlane.straight', 'A channel that reads straight is drawn straight, so the solver gives it its whole observed range or nothing above its lowest spend.'),
    d3.llmText('d3.allocatorlane.straight_mid', 'A split gives a straight channel its whole observed range or its lowest spend.'), d3.llmText('d3.allocatorlane.straight_short', 'A split gives a straight channel all of its range or none.')]);
  var roleCols = [SPEND, OUTCOME, CHANNEL, PERIOD, TOTAL_FROM, MEMBER];
  var unusedCols = cols.filter(function (c) { return c.name !== '__rowIdx__' && c.name.indexOf('__geo') !== 0 && roleCols.indexOf(c.name) < 0; })
    .map(function (c) { return c.name; });
  if (unusedCols.length) say(8, [d3.llmText('d3.allocatorlane.not_used', 'Not used: {columns}.', { columns: unusedCols.map(function (n) { return d3.llmDisplayName(n); }).join(', ') })]);
  if (paramNote) say(9, [paramNote + '.']);
  var staticCaption = capParts.map(function (p) { return p.forms[0]; }).join(' ');
  var CAP_LINE = CAP_FS * 1.25, CAP_ROOM = W - 2 * PAD;
  var wordW = {}, spaceW = null;
  function capW(s) {
    var t = svg.append('text').attr('font-size', CAP_FS).text(s), n = t.node();
    var w = n && n.getComputedTextLength ? n.getComputedTextLength() : 0;
    t.remove();
    return w > 0 ? w : tw(s, CAP_FS);
  }
  function wrap(text, maxW) {
    if (spaceW === null) spaceW = Math.max(capW('x x') - 2 * capW('x'), CAP_FS * 0.2);
    var lines = [], line = '', lw = 0;
    String(text).split(/\s+/).filter(Boolean).forEach(function (w) {
      var ww = wordW[w] !== undefined ? wordW[w] : (wordW[w] = capW(w));
      if (!line) { line = w; lw = ww; }
      else if (lw + spaceW + ww > maxW * 0.98) { lines.push(line); line = w; lw = ww; }
      else { line += ' ' + w; lw += spaceW + ww; }
    });
    if (line) lines.push(line);
    return lines;
  }
  var capNow = function () { return capParts.map(function (p) { return p.forms[p.at]; }).join(' '); };
  function capFit(lines) {
    capParts.forEach(function (p) { p.at = 0; });
    var order = capParts.slice().sort(function (a, b) { return a.rank - b.rank; });
    var out = wrap(capNow(), CAP_ROOM);
    for (var lvl = 1; lvl <= 2 && out.length > lines; lvl++) {
      order.forEach(function (p) {
        if (out.length > lines && p.forms.length > lvl) { p.at = lvl; out = wrap(capNow(), CAP_ROOM); }
      });
    }
    return out;
  }
  function noteText(p, form) {
    var parts = [];
    if (p.clamped) parts.push(form ? d3.llmText('d3.allocatorlane.clamped_short', 'Total kept within the channels\' range: {lo} to {hi}.', { lo: fmtSpend(p.feasible.lo), hi: fmtSpend(p.feasible.hi) })
      : d3.llmText('d3.allocatorlane.clamped', 'The total was kept inside the range the channels have spent: {lo} to {hi}.', { lo: fmtSpend(p.feasible.lo), hi: fmtSpend(p.feasible.hi) }));
    p.notes.forEach(function (n) { if (n) parts.push(form && /^the rising channels are full/.test(n) ? d3.llmText('d3.allocatorlane.rising_full', 'Rising channels full: the rest went to the falling ones.') : n); });
    return parts.join(' ');
  }
  var hiAll = 0;
  curves.forEach(function (cv) { hiAll += cv.capHi || cv.hi; });
  var canFall = curves.some(function (cv) { return cv.isLine && !(cv.b > 0); });
  var noteLines = divide ? Math.max(1, wrap(noteText({ clamped: true, feasible: { lo: hiAll, hi: hiAll }, notes: canFall ? ['the rising channels are full'] : [] }, 1), CAP_ROOM).length) : 0;
  var prefLines = clampTo(Math.floor((H * 0.16) / CAP_LINE), 2, 6);   // the band the caption starts from: the plot is the chart
  var capShown = capFit(prefLines);
  var capCut = false;
  var MARG_H = divide ? Math.max(FS * 4.8, Math.min(H * 0.15, FS * 8)) : 0;
  var spendShort = spendTick || function (v) { return nfCompact.format(v); };
  function spendRange(lo, hi) { return ' (' + lo + ' \u2013 ' + hi + ')'; }
  var KEY_SW = FS * 1.2, KEY_GAP = FS * 1.1, KEY_LINE = SUB_FS * 1.45, keyCols = 1, keyRows = 1, keyCellW = W - 2 * PAD, keyForm = 0;
  if (divide && !multiples) {
    var keyAvail = W - 2 * PAD;
    var hiSum = 0;
    curves.forEach(function (cv) { hiSum += cv.hi; });
    var spendWide = Math.max(tw(spendShort(total), SUB_FS), tw(spendShort(hiSum * 1.5), SUB_FS));
    var keyNeed = d3.max(chan, function (c) { return KEY_SW + tw(c.name + ' ', SUB_FS) + spendWide; });
    var keyNeedRange = keyNeed + tw(d3.llmText('d3.allocatorlane.near_best', ' (near-best {lo} to {hi})', { lo: '', hi: '' }), SUB_FS) + 2 * spendWide;
    var colsFor = function (need) { return Math.min(N, Math.floor((keyAvail + KEY_GAP) / (need + KEY_GAP))); };
    var figWide = Math.max(spendWide, tw('00 000 000', SUB_FS)), rangeAny = keyNeed + figWide - spendWide + tw(spendRange('', ''), SUB_FS) + 2 * figWide;
    var needs = [Math.max(keyNeedRange, rangeAny), rangeAny, keyNeed];
    while (keyForm < 2 && colsFor(needs[keyForm]) < Math.ceil(N / 3)) keyForm++;
    keyCols = keyForm < 2 ? colsFor(needs[keyForm]) : Math.max(Math.ceil(N / 3), colsFor(keyNeed));
    keyCols = Math.max(1, Math.min(N, keyCols));
    keyRows = Math.ceil((N + (keyForm === 1 ? 1 : 0)) / keyCols);
    keyCellW = (keyAvail - KEY_GAP * (keyCols - 1)) / keyCols;
  }
  var legendRow = (divide && !multiples) ? FS * 1.7 + (keyRows - 1) * KEY_LINE : 0;
  var LEGEND_Y = READ_Y + 2 * READ_LINE + FS * 1.3;
  var PLOT_TOP = READ_Y + 2 * READ_LINE + FS * 0.9 + legendRow;
  var LANE = 5;
  var laneH = divide ? (multiples ? LANE : N * LANE) : 0;
  var AXIS_H = laneH + FS * 3.6;
  var spareLine = true;
  var panelRows = multiples ? Math.ceil(N / Math.min(N, Math.max(2, Math.round(Math.sqrt(N * (W - 2 * PAD)
    / Math.max(1, H - (capShown.length + noteLines) * CAP_LINE - MARG_H - PAD * 0.5 - PLOT_TOP - FS * 1.5)))))) : 1;
  var plotNeed = PLOT_TOP + (multiples ? FS * 1.5 + panelRows * (FS * 1.6 + FS * 1.5 + LANE + 2 + FS * 3) : FS * 6 + AXIS_H);
  var FOLD = null;
  function fold() {
    var firstOf = function (p) { return p.rank >= 9 ? 0 : 1; };
    capShown = [];
    if (H - PLOT_TOP - noteLines * CAP_LINE - CAP_LINE * 3 - PAD * 0.5 - MARG_H < (plotNeed - PLOT_TOP) + FS * 6) MARG_H = 0;
    FOLD = d3.llmFoldNotes(svg, { container: container, notes: capParts.slice().sort(function (a, b) { return firstOf(a) - firstOf(b); }).map(function (p) { return p.forms[Math.min(1, p.forms.length - 1)]; }),
      width: CAP_ROOM, room: H - PLOT_TOP - noteLines * CAP_LINE - MARG_H - PAD * 0.5, minPlot: plotNeed - PLOT_TOP, atMost: H < 360 ? 2 : 0, frame: H, fontSize: CAP_FS, fill: fg, background: options.themeBg || '#ffffff' });
  }
  if (divide && W < FS * 40) fold();
  var bottomFor = function () { return H - (capShown.length + noteLines) * CAP_LINE - (FOLD ? FOLD.height : 0) - MARG_H - PAD * 0.5; };
  var roomLines = function () { return Math.floor((H - MARG_H - PAD * 0.5 - plotNeed) / CAP_LINE) - noteLines; };
  var margWas = MARG_H;
  if (capShown.length > prefLines) {
    var capMin = capFit(0).length;                                       // the lines its shortest forms need
    if (capMin > roomLines() && MARG_H > FS * 4.8) MARG_H = FS * 4.8;    // the marginal strip gives up its slack, then itself
    if (capMin > roomLines()) MARG_H = 0;
    capShown = capFit(Math.max(prefLines, capMin));
  }
  if (bottomFor() < plotNeed) {
    spareLine = false;
    if (!FOLD) { MARG_H = margWas; fold(); spareLine = bottomFor() >= plotNeed; }   // no sentence is cut while the button can hold it
    if (!spareLine) noteLines = Math.min(noteLines, 1);
    while (bottomFor() < plotNeed && capShown.length > 1) { capShown = capShown.slice(0, capShown.length - 1); capCut = true; }
    if (bottomFor() < plotNeed) noteLines = 0;        // the note then speaks on the caption's last line while there is one
    if (bottomFor() < plotNeed) MARG_H = 0;
  } else if (!FOLD && H < 360 && capShown.length > 2 && bottomFor() >= plotNeed) { MARG_H = margWas; fold(); }   // room for the plot, and more than two lines on a small tile
  var CAP_H = (capShown.length + noteLines) * CAP_LINE;
  var PLOT_BOTTOM = bottomFor();
  var xMax = d3.max(curves, function (c) { return c.capHi || c.hi; }) * 1.06;
  var yLo = Infinity, yHi = -Infinity;
  chan.forEach(function (c) {
    ptsOf(c).forEach(function (pt) { yLo = Math.min(yLo, pt.y); yHi = Math.max(yHi, pt.y); });
    for (var s = 0; s <= 24; s++) {
      var a = R.at(c.i, c.cv.lo + (c.cv.hi - c.cv.lo) * s / 24);
      yLo = Math.min(yLo, a.lo); yHi = Math.max(yHi, a.hi);
    }
    var top = R.at(c.i, c.cv.capHi || c.cv.hi).mean;
    yLo = Math.min(yLo, top); yHi = Math.max(yHi, top);
  });
  yLo = NONNEG ? 0 : Math.min(yLo, 0);
  yHi = yLo + (yHi - yLo) * 1.06;
  if (!(yHi > yLo)) yHi = yLo + 1;
  if (!(xMax > 0)) xMax = 1;
  var panels = [];
  var Y_AXIS_W = FS * 4.6, PLOT_H = Math.max(FS * 6, PLOT_BOTTOM - PLOT_TOP - AXIS_H);
  var yTickText = function (v) { return outTick ? outTick(v) : nfCompact.format(v); };
  var yName = d3.llmText('d3.allocatorlane.per_grain', '{measure} per {grain}', { measure: OUTCOME_W, grain: GRAIN });
  var yFrom = PLOT_TOP - FS * 0.8, yTo = PLOT_TOP + PLOT_H + laneH + FS * 2.4, yNames = d3.llmWrapLines(svg, yName, yTo - yFrom, CAP_FS, 2);
  if (!multiples) Y_AXIS_W = Math.max(Y_AXIS_W, d3.max(d3.scaleLinear().domain([yLo, yHi]).ticks(Math.max(2, Math.floor(PLOT_H / (FS * 3)))), function (v) { return capW(yTickText(v)); }) + 12 + CAP_FS * (0.8 + (yNames.length - 1) * 1.2));
  if (!multiples) {
    panels.push({ x0: PAD + Y_AXIS_W, y0: PLOT_TOP, w: W - 2 * PAD - Y_AXIS_W, h: PLOT_H, idxs: chan.map(function (c) { return c.i; }) });
  } else {
    var areaW = W - 2 * PAD, areaH = PLOT_BOTTOM - PLOT_TOP - FS * 1.5;   // the last line is the shared axis title
    var pcols = Math.min(N, Math.max(2, Math.round(Math.sqrt(N * areaW / Math.max(1, areaH)))));
    var prows = Math.ceil(N / pcols);
    var gapX = FS * 0.8, titleBand = FS * 1.6, belowBand = FS * 1.5 + LANE + 2;
    var pw = (areaW - gapX * (pcols - 1)) / pcols, cellH = areaH / prows, ph = cellH - titleBand - belowBand;
    chan.forEach(function (c, k) {
      panels.push({ x0: PAD + (k % pcols) * (pw + gapX) + Y_AXIS_W * 0.55, y0: PLOT_TOP + Math.floor(k / pcols) * cellH + titleBand, w: pw - Y_AXIS_W * 0.55, h: Math.max(FS * 3, ph), idxs: [c.i] });
    });
  }
  var panelOf = {};
  panels.forEach(function (p) { p.idxs.forEach(function (i) { panelOf[i] = p; }); });
  var sx = function (p) { return d3.scaleLinear().domain([0, xMax]).range([0, p.w]); };
  var sy = function (p) { return d3.scaleLinear().domain([yLo, yHi]).range([p.h, 0]); };
  var panelYDomain = function () { return [yLo, yHi]; };
  panels.forEach(function (p) { p.sx = sx(p); p.sy = d3.scaleLinear().domain(panelYDomain(p)).range([p.h, 0]); });
  var X = function (i, v) { var p = panelOf[i]; return p.x0 + p.sx(v); };
  var Y = function (i, v) { var p = panelOf[i]; return p.y0 + p.sy(v); };
  var readouts = svg.append('g').attr('class', 'lch-readouts');   // under the controls: a - or + beside a readout keeps its whole press
  var strip = svg.append('g').attr('class', 'lch-knobs');
  var plot = svg.append('g').attr('class', 'lch-curves');
  var marginal = svg.append('g').attr('class', 'lch-marginal');
  var capG = svg.append('g').attr('class', 'lch-caption');
  var clipId = 'lch-clip-' + (container.__lchClipSeq = (container.__lchClipSeq || 0) + 1);
  var readoutText = [0, 1, 2].map(function (k) {
    return readouts.append('text').attr('class', 'lch-readout').attr('x', PAD).attr('y', READ_Y + k * READ_LINE).attr('font-size', SUB_FS).attr('fill', fg);
  });
  var readoutW = W - 2 * PAD;
  var keyText = {};
  if (divide && !multiples) {
    var keyFirst = keyForm === 1 ? 1 : 0;   // the cell the words of the bracketed numbers take
    if (keyFirst) d3.llmFitLabel(plot.append('text').attr('class', 'lch-key-words').attr('x', PAD).attr('y', LEGEND_Y).attr('font-size', SUB_FS).attr('fill', fg).attr('fill-opacity', d3.llmFade.text(fg, options, 0.75)), keyCellW,
      { pad: 0, overflow: 'drop', text: d3.llmText('d3.allocatorlane.near_best', ' (near-best {lo} to {hi})', { lo: '\u2026', hi: '\u2026' }).trim() });
    chan.forEach(function (c, i) {
      var rowsOf = [], k = i + keyFirst;
      ptsOf(c).forEach(function (p) { p.rows.forEach(function (pos) { rowsOf.push(rowKey(pos)); }); });
      var kx = PAD + (k % keyCols) * (keyCellW + KEY_GAP), ky = LEGEND_Y + Math.floor(k / keyCols) * KEY_LINE;
      var lg = plot.append('g').attr('class', 'lch-legend');
      lg.append('rect').attr('class', 'd3-legend-mark').attr('data-row-idx', rowsOf.join(',')).attr('data-channel', c.name).attr('aria-label', c.name)
        .attr('x', kx).attr('y', ky - FS * 0.8).attr('width', FS * 0.9).attr('height', FS * 0.9).attr('rx', 2).attr('fill', c.color);
      keyText[c.name] = lg.append('text').attr('class', 'lch-spend').attr('data-channel', c.name).attr('x', kx + KEY_SW).attr('y', ky)
        .attr('font-size', SUB_FS).attr('fill', fg).text(c.name);
      keyText[c.name].room = keyCellW - KEY_SW;
    });
  }
  function nameHeads(c) {
    var words = c.name.split(/\s+/), out = [];
    for (var n = words.length - 1; n >= 1; n--) {
      var head = words.slice(0, n).join(' ');
      if (/\w$/.test(head) && !chan.some(function (o) { return o !== c && o.name.indexOf(head) === 0; })) out.push(head + '\u2026');
    }
    return out;
  }
  function fitTitle(p, used) {
    p.titleForms.some(function (form) {
      d3.llmFitLabel(p.title, Math.max(0, p.titleRoom - used), { pad: 0, text: form, overflow: 'drop' });
      return p.title.text() !== '';
    });
    p.title.selectAll('title').remove();
    p.title.append('title').text(p.titleTip);
  }
  panels.forEach(function (p, k) {
    var g = plot.append('g').attr('class', 'lch-panel');
    g.append('clipPath').attr('id', clipId + '-' + k).append('rect').attr('x', p.x0).attr('y', p.y0).attr('width', p.w).attr('height', p.h);
    var xAxis = d3.axisBottom(p.sx).ticks(Math.max(2, Math.floor(p.w / (FS * 7)))).tickFormat(function (v) { return spendTick ? spendTick(v) : nfCompact.format(v); }).tickSizeOuter(0);
    var yAxis = d3.axisLeft(p.sy).ticks(Math.max(2, Math.floor(p.h / (FS * 3)))).tickFormat(yTickText).tickSizeOuter(0);
    var gx = g.append('g').attr('class', 'lch-axis lch-axis-x').attr('transform', 'translate(' + p.x0 + ',' + (p.y0 + p.h) + ')').call(xAxis);
    var gy = g.append('g').attr('class', 'lch-axis lch-axis-y').attr('transform', 'translate(' + p.x0 + ',' + p.y0 + ')').call(yAxis);
    [gx, gy].forEach(function (ga) {
      ga.selectAll('text').attr('font-size', CAP_FS).attr('fill', fg);
      ga.selectAll('path,line').attr('stroke', fg).attr('stroke-opacity', 0.5);
    });
    gx.selectAll('text').attr('y', laneH + 4 + CAP_FS * 0.9).attr('dy', null);
    gx.selectAll('.tick line').attr('y2', 3);
    if (k === 0) {
      g.append('text').attr('class', 'lch-axis-title').attr('x', multiples ? W / 2 : p.x0 + p.w / 2).attr('y', multiples ? PLOT_BOTTOM - FS * 0.35 : p.y0 + p.h + laneH + 6 + CAP_FS * 2.6)
        .attr('text-anchor', 'middle').attr('font-size', CAP_FS).attr('fill', fg).attr('fill-opacity', d3.llmFade.text(fg, options, 0.8))
        .text(multiples ? d3.llmText('d3.allocatorlane.x_title_vertical', '{spend} per {grain} (vertical: {outcome} per {grain})', { spend: SPEND_W, outcome: OUTCOME_W, grain: GRAIN })
          : d3.llmText('d3.allocatorlane.per_grain', '{measure} per {grain}', { measure: SPEND_W, grain: GRAIN }));
    }
    if (!multiples) {
      yNames.forEach(function (ln, i) {
        var yt = g.append('text').attr('class', 'lch-axis-title').attr('text-anchor', 'middle').attr('font-size', CAP_FS).attr('fill', fg).attr('fill-opacity', d3.llmFade.text(fg, options, 0.8)).text(ln);
        d3.llmFitLabel(yt, yTo - yFrom, { pad: 0, text: ln });
        var yHalf = Math.min(yTo - yFrom, capW(ln)) / 2;
        yt.attr('transform', 'translate(' + (PAD + CAP_FS * (0.6 + i * 1.2)) + ',' + Math.max(yFrom + yHalf, Math.min(yTo - yHalf, p.y0 + p.h / 2)) + ') rotate(-90)');
      });
    }
    if (multiples) {
      var c1 = chan[p.idxs[0]];
      var ptitle = g.append('text').attr('class', 'lch-panel-title').attr('x', p.x0).attr('y', p.y0 - FS * 0.45).attr('font-size', SUB_FS).attr('fill', c1.color)
        .attr('font-weight', 600);
      p.title = ptitle;
      p.titleForms = [c1.cv.curved ? c1.name : d3.llmText('d3.allocatorlane.title_straight', '{name} (straight)', { name: c1.name }), c1.name].concat(nameHeads(c1));
      p.titleTip = c1.cv.curved ? d3.llmText('d3.allocatorlane.tip_curved', '{name} (diminishing returns shown)', { name: c1.name }) : d3.llmText('d3.allocatorlane.tip_straight', '{name} (straight in this data)', { name: c1.name });
      p.titleRoom = Math.min(p.w + Y_AXIS_W * 0.4, W - PAD - p.x0);
      fitTitle(p, 0);
      keyText[c1.name] = g.append('text').attr('class', 'lch-spend').attr('data-channel', c1.name).attr('text-anchor', 'end')
        .attr('x', p.x0 + p.titleRoom).attr('y', p.y0 - FS * 0.45).attr('font-size', SUB_FS).attr('fill', fg);
      keyText[c1.name].panel = p;
    }
    var body = g.append('g').attr('clip-path', 'url(#' + clipId + '-' + k + ')');
    p.idxs.forEach(function (i) {
      var c = chan[i], cv = c.cv;
      var xs = [];
      var steps = 72;
      for (var s = 0; s <= steps; s++) xs.push(xMax * s / steps);
      var lineGen = d3.line().x(function (x) { return X(i, x); }).y(function (x) { return Y(i, R.at(i, x).mean); });
      var drawSeg = function (from, to, dashed) {
        if (!(to > from)) return;
        var pts = [from].concat(xs.filter(function (x) { return x > from && x < to; })).concat([to]);
        body.append('path').attr('class', 'lch-curve' + (dashed ? ' lch-curve-extrapolated' : ''))
          .attr('data-channel', c.name).attr('data-shape', cv.isLine ? 'line' : 'curve').attr('d', lineGen(pts))
          .attr('fill', 'none').attr('stroke', c.color).attr('stroke-width', dashed ? 1 : 2).attr('stroke-opacity', dashed ? 0.45 : 1)
          .attr('stroke-dasharray', dashed ? '4 3' : null);
      };
      var bandPts = [];
      for (var b = 0; b <= 48; b++) bandPts.push(cv.lo + (cv.hi - cv.lo) * b / 48);
      body.append('path').attr('class', 'lch-band').attr('data-channel', c.name)
        .attr('d', d3.area().x(function (x) { return X(i, x); }).y0(function (x) { return Y(i, R.at(i, x).lo); }).y1(function (x) { return Y(i, R.at(i, x).hi); })(bandPts))
        .attr('fill', c.color).attr('fill-opacity', 0.16).attr('stroke', 'none');
      drawSeg(0, cv.lo, true);
      drawSeg(cv.lo, cv.hi, false);
      drawSeg(cv.hi, xMax, true);
      ptsOf(c).forEach(function (pt) {
        var keys = pt.rows.map(rowKey);
        body.append('circle').attr('class', 'd3-mark').attr('data-row-idx', keys.join(',')).attr('data-channel', c.name)
          .attr('cx', X(i, pt.x)).attr('cy', Y(i, pt.y)).attr('r', Math.max(2.2, FS * 0.28))
          .attr('fill', c.color).attr('fill-opacity', 0.7)
          .append('title').text(pt.yObserved !== undefined && pt.yObserved !== pt.y
            ? d3.llmText('d3.allocatorlane.point_moved', '{name}, {period}: {spend} {spend_value}, {outcome} {outcome_value} ({moved} moved to the latest {grain} by its trends)', { name: c.name, period: showPeriod(pt.period), spend: SPEND_W, spend_value: fmtSpend(pt.x), outcome: OUTCOME_W, outcome_value: fmtOut(pt.yObserved), moved: fmtOut(pt.y), grain: GRAIN })
            : d3.llmText('d3.allocatorlane.point', '{name}, {period}: {spend} {spend_value}, {outcome} {outcome_value}', { name: c.name, period: showPeriod(pt.period), spend: SPEND_W, spend_value: fmtSpend(pt.x), outcome: OUTCOME_W, outcome_value: fmtOut(pt.yObserved !== undefined ? pt.yObserved : pt.y) }));
      });
      if (curSpends[i] > 0) {
        body.append('circle').attr('class', 'lch-current').attr('data-channel', c.name)
          .attr('cx', X(i, curSpends[i])).attr('cy', Y(i, R.at(i, curSpends[i]).mean)).attr('r', Math.max(4, FS * 0.5))
          .attr('fill', 'none').attr('stroke', c.color).attr('stroke-width', 1.8)
          .append('title').text(d3.llmText('d3.allocatorlane.current_spend', '{name} current spend {spend} ({period})', { name: c.name, spend: fmtSpend(curSpends[i]), period: showPeriod(fit.current.period) }));
      }
    });
    p.dyn = g.append('g').attr('class', 'lch-plot-live').attr('clip-path', 'url(#' + clipId + '-' + k + ')');   // tangents: redrawn per solve
    p.lanes = g.append('g').attr('class', 'lch-nearbest');                                                        // near-best bars: redrawn per solve
  });
  var dotLayer = svg.append('g').attr('class', 'lch-dots');
  var lockLayer = svg.append('g').attr('class', 'lch-locks');
  var plan = null, best = null, dotsBuilt = false;
  var dots = {};
  var placed = {};         // where the solver last put each dot: a commit that ends anywhere else moved it
  function persistLocks() {
    bag.locks = copyLocks(locks);
    if (typeof options.setUiState !== 'function') return;
    var live = container.__lchUiLiveOpts === options && container.__lchUiLiveSeed === options.uiState ? container.__lchUiLive : null;
    var base = live || uiState, next = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) next[k] = base[k];
    next.knobs = {};
    for (k in bag) if (Object.prototype.hasOwnProperty.call(bag, k)) next.knobs[k] = bag[k];
    container.__lchUiLive = next; container.__lchUiLiveOpts = options; container.__lchUiLiveSeed = options.uiState;
    try { options.setUiState(next); } catch (e) { /* persistence is advisory, never fatal */ }
  }
  function report(control, key, value) {
    if (typeof options.onControlChange !== 'function') return;
    try { options.onControlChange({ control: control, key: key, value: String(value) }); } catch (e) { /* telemetry is advisory, never fatal */ }
  }
  function unlock(name) {
    delete locks[name];
    persistLocks();
    report('lock', 'dot:' + name, 'released');
    solveAndPaint();
  }
  function solveAndPaint() {
    if (!divide) { paintReadouts(null, null, null); return; }
    plan = R.solve(total, locks);
    best = Object.keys(locks).length ? R.solve(total, {}) : plan;
    positionDots();
    paintLive();
    paintReadouts(plan, best, R.loss(curSpends, best.spends));
  }
  function positionDots() {
    if (!dotsBuilt) return;
    busy = true;
    try {
      chan.forEach(function (c) {
        var d = dots[c.name];
        if (!d || (dragging === c.name)) return;
        var dom = R.domainOf(c.i, total, locks);
        if (dom) d.domain(dom);
        var want = dom ? clampTo(plan.spends[c.i], dom[0], dom[1]) : plan.spends[c.i];
        d.set(want, false);
        placed[c.name] = d.value();
        d.refresh();
      });
    } finally { busy = false; }
  }
  function lockGlyph(c, cx, cy) {
    var g = lockLayer.append('g').attr('class', 'lch-lock lch-control').attr('data-channel', c.name).attr('cursor', 'pointer')
      .on('click', function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); unlock(c.name); });
    var s = Math.max(10, FS * 0.9);
    g.append('rect').attr('x', cx - 12).attr('y', cy - 12).attr('width', 24).attr('height', 24).attr('fill', 'transparent');
    g.append('path').attr('d', 'M' + (cx - s * 0.28) + ',' + (cy - s * 0.05) + ' v' + (-s * 0.25) + ' a' + (s * 0.28) + ',' + (s * 0.28) + ' 0 0 1 ' + (s * 0.56) + ',0 v' + (s * 0.25))
      .attr('fill', 'none').attr('stroke', fg).attr('stroke-width', 1.4);
    g.append('rect').attr('x', cx - s * 0.4).attr('y', cy - s * 0.05).attr('width', s * 0.8).attr('height', s * 0.6).attr('rx', 1.5).attr('fill', fg).attr('fill-opacity', 0.85);
    g.append('title').text(d3.llmText('d3.allocatorlane.held_tip', '{name} is held at {spend} - click to let the solver move it', { name: c.name, spend: fmtSpend(locks[c.name]) }));
  }
  function paintSpend(c, x, nb) {
    var t = keyText[c.name];
    if (!t) return;
    var s = spendShort(x), held = plan.binding[c.i] === 'locked';
    var range = nb && nb[1] - nb[0] >= 1e-6 ? d3.llmText('d3.allocatorlane.near_best', ' (near-best {lo} to {hi})', { lo: spendShort(nb[0]), hi: spendShort(nb[1]) }) : '';
    var bare = range ? spendRange(spendShort(nb[0]), spendShort(nb[1])) : '';
    var forms = [];
    if (t.panel) forms.push(s + range, s + bare, s);
    else {
      forms = [c.name + ' ' + s + range, c.name + ' ' + s + bare, c.name + ' ' + s].slice(keyForm);
      nameHeads(c).forEach(function (h) { forms.push(h + ' ' + s); });
      forms.push(s);
    }
    if (!t.panel) forms.some(function (f) { d3.llmFitLabel(t, t.room, { pad: 0, text: f, overflow: 'drop' }); return t.text() !== ''; });
    else {
      var p = t.panel, combos = [];
      forms.forEach(function (f) { p.titleForms.forEach(function (tf) { combos.push([tf, f]); }); });
      combos.push([p.titleForms[p.titleForms.length - 1], '']);
      combos.some(function (cb) {
        t.text(cb[1]);
        var used = cb[1] ? (t.node().getComputedTextLength ? t.node().getComputedTextLength() : tw(cb[1], SUB_FS)) + FS * 0.6 : 0;
        if (used > p.titleRoom) return false;
        d3.llmFitLabel(p.title, p.titleRoom - used, { pad: 0, text: cb[0], overflow: 'drop' });
        return p.title.text() !== '';
      });
      p.title.selectAll('title').remove();
      p.title.append('title').text(p.titleTip);
    }
    t.selectAll('title').remove();
    var who = held ? d3.llmText('d3.allocatorlane.name_held', '{name} (held)', { name: c.name }) : c.name;
    t.append('title').text(nb ? d3.llmText('d3.allocatorlane.spend_tip_range', '{name}: {spend} {value} per {grain}, near-best {lo} to {hi}', { name: who, spend: SPEND_W, value: fmtSpend(x), grain: GRAIN, lo: fmtSpend(nb[0]), hi: fmtSpend(nb[1]) })
      : d3.llmText('d3.allocatorlane.spend_tip', '{name}: {spend} {value} per {grain}', { name: who, spend: SPEND_W, value: fmtSpend(x), grain: GRAIN }));
  }
  function paintLive() {
    panels.forEach(function (p) { p.dyn.selectAll('*').remove(); p.lanes.selectAll('*').remove(); });
    lockLayer.selectAll('*').remove();
    marginal.selectAll('*').remove();
    var step = R.niceStep(plan.total);
    chan.forEach(function (c) {
      var i = c.i, p = panelOf[i], x = plan.spends[i];
      var a = R.at(i, x);
      var kx = p.w / xMax, ky = p.h / (yHi - yLo);
      var slope = -a.marginal * ky / kx;                 // pixel slope: the marginal in pixels per pixel
      var L = Math.min(p.w * 0.3, Math.max(p.h * 0.5, p.w * 0.12)), dx = L / Math.sqrt(1 + slope * slope);
      var px = X(i, x), py = Y(i, a.mean);
      p.dyn.append('line').attr('class', 'lch-tangent').attr('data-channel', c.name).attr('data-binding', plan.binding[i]).attr('data-marginal', a.marginal)
        .attr('x1', px - dx).attr('y1', py - slope * dx).attr('x2', px + dx).attr('y2', py + slope * dx)
        .attr('stroke', c.color).attr('stroke-width', 1.6).attr('stroke-dasharray', '7 3');
      var nb = R.nearBest(i, total, locks);
      if (nb) {
        var laneY = p.y0 + p.h + 2 + (multiples ? 0 : i * LANE);
        p.lanes.append('rect').attr('class', 'lch-nearbest-bar').attr('data-channel', c.name).attr('data-from', nb[0]).attr('data-to', nb[1])
          .attr('x', p.x0 + p.sx(nb[0])).attr('width', Math.max(2, p.sx(nb[1]) - p.sx(nb[0]))).attr('y', laneY).attr('height', LANE - 1)
          .attr('fill', c.color).attr('fill-opacity', 0.85)
          .append('title').text(nb[1] - nb[0] < 1e-6
            ? d3.llmText('d3.allocatorlane.near_best_bound', '{name} near-best range: {lo} to {hi} (held at a bound of its own range)', { name: c.name, lo: fmtSpend(nb[0]), hi: fmtSpend(nb[1]) })
            : d3.llmText('d3.allocatorlane.near_best_tip', '{name} near-best range: {lo} to {hi} (the loss stays inside its own interval)', { name: c.name, lo: fmtSpend(nb[0]), hi: fmtSpend(nb[1]) }));
      }
      if (plan.binding[i] === 'locked') lockGlyph(c, px + FS * 1.0, py - FS * 1.0);
      var dg = dots[c.name] && dots[c.name].g;
      if (dg) dg.attr('data-channel', c.name).attr('data-spend', x).attr('data-binding', plan.binding[i]).attr('data-mean', a.mean).attr('data-lo', a.lo).attr('data-hi', a.hi).attr('data-marginal', a.marginal);
      paintSpend(c, x, nb);
    });
    if (MARG_H > 0) {
    var mTop = PLOT_BOTTOM, mBottom = PLOT_BOTTOM + MARG_H;
    var mx0 = PAD + Y_AXIS_W * 0.4, mw = W - PAD - mx0, my0 = mTop + FS * 1.5, my1 = mBottom - FS * 1.4;
    var vals = chan.map(function (c) { return R.marginalAt(c.i, plan.spends[c.i], step); });
    var topVal = d3.max(vals.concat(plan.m != null ? [plan.m * step] : [])) || 1;
    var lowVal = Math.min(0, d3.min(vals));                    // a channel whose outcome falls with spend ticks below the zero line
    var ym = d3.scaleLinear().domain([lowVal, topVal * 1.12]).range([Math.max(my0 + FS * 0.5, my1), my0]);
    marginal.append('text').attr('class', 'lch-marginal-title').attr('x', mx0).attr('y', mTop + FS * 0.9).attr('font-size', CAP_FS).attr('fill', fg).attr('fill-opacity', d3.llmFade.text(fg, options, 0.85))
      .text(d3.llmText('d3.allocatorlane.marginal_title', 'the next {step} per {grain} buys ({outcome}):', { step: fmtSpend(step), grain: GRAIN, outcome: OUTCOME_W }));
    if (plan.m != null) {
      marginal.append('line').attr('class', 'lch-marginal-level').attr('data-value', plan.m * step).attr('x1', mx0).attr('x2', mx0 + mw).attr('y1', ym(plan.m * step)).attr('y2', ym(plan.m * step))
        .attr('stroke', fg).attr('stroke-width', 1).attr('stroke-opacity', 0.7).attr('stroke-dasharray', '2 2')
        .append('title').text(d3.llmText('d3.allocatorlane.marginal_level', 'the common marginal return of the channels the solver moves: {value}', { value: fmtOut(plan.m * step) }));
    }
    var slot = mw / N;
    var notes = { cap: d3.llmText('d3.allocatorlane.mark_cap', ' (cap)'), floor: d3.llmText('d3.allocatorlane.mark_floor', ' (floor)'), locked: d3.llmText('d3.allocatorlane.mark_locked', ' (locked)'), remainder: '', falling: d3.llmText('d3.allocatorlane.mark_falling', ' (falling)'), free: '' };
    var notesLong = { cap: d3.llmText('d3.allocatorlane.mark_cap_long', ' (at its cap)'), floor: d3.llmText('d3.allocatorlane.mark_floor_long', ' (at its floor)'), locked: d3.llmText('d3.allocatorlane.mark_locked', ' (locked)'), remainder: d3.llmText('d3.allocatorlane.mark_straight_long', ' (a straight channel)'), falling: d3.llmText('d3.allocatorlane.mark_falling_long', ' (outcome falls with spend, held at its floor)'), free: '' };
    chan.forEach(function (c) {
      var cx = mx0 + (c.i + 0.5) * slot, vy = ym(vals[c.i]);
      var tick = marginal.append('line').attr('class', 'lch-marginal-tick').attr('data-channel', c.name).attr('data-binding', plan.binding[c.i]).attr('data-value', vals[c.i])
        .attr('x1', cx - slot * 0.28).attr('x2', cx + slot * 0.28).attr('y1', vy).attr('y2', vy).attr('stroke', c.color).attr('stroke-width', 3);
      tick.append('title').text(d3.llmText('d3.allocatorlane.marginal_tick', '{name}: the next {step} buys {value}{note}', { name: c.name, step: fmtSpend(step), value: fmtOut(vals[c.i]), note: notesLong[plan.binding[c.i]] || '' }));
      var lab = marginal.append('text').attr('class', 'lch-marginal-label').attr('x', cx).attr('y', mBottom - 2).attr('text-anchor', 'middle')
        .attr('font-size', CAP_FS).attr('fill', fg);
      var forms = [c.name + ' ' + fmtOut(vals[c.i]) + (notes[plan.binding[c.i]] || ''), c.name + ' ' + fmtOut(vals[c.i]), fmtOut(vals[c.i])];
      for (var f = 0; f < forms.length; f++) {
        d3.llmFitLabel(lab, slot - 2, { pad: 0, text: forms[f], overflow: 'drop' });
        if (lab.text()) break;
      }
    });
    }
  }
  function paintReadouts(p, b, loss) {
    var unit = OUTCOME_W;
    function sumAt(spends) { var s = 0; chan.forEach(function (c) { s += R.at(c.i, spends[c.i]).mean; }); return s; }
    var curVal = sumAt(curSpends);
    var set = function (k, forms) {
      var t = readoutText[k];
      for (var f = 0; f < forms.length; f++) {
        d3.llmFitLabel(t, readoutW, { pad: 0, text: forms[f], overflow: 'drop' });
        if (t.text()) break;
      }
      t.selectAll('title').remove();
      if (t.text() !== forms[0]) t.append('title').text(forms[0]);
    };
    set(0, [d3.llmText('d3.allocatorlane.current_split', 'current split: {value} {unit}', { value: fmtOut(curVal), unit: unit }), d3.llmText('d3.allocatorlane.current_short', 'current {value}', { value: fmtOut(curVal) }), fmtOut(curVal)]);
    if (!p) { set(1, ['']); set(2, ['']); return; }
    var bestVal = sumAt(b.spends);
    var half = loss.t * loss.se;
    var bestForms = loss.within
      ? [d3.llmText('d3.allocatorlane.best_within', 'best split: {value} {unit} ({delta} vs current, within the fit\'s uncertainty)', { value: fmtOut(bestVal), unit: unit, delta: signed(loss.delta) }), d3.llmText('d3.allocatorlane.best_within_mid', 'best split: {value} (within the fit\'s uncertainty)', { value: fmtOut(bestVal) }), d3.llmText('d3.allocatorlane.best_short', 'best {value}', { value: fmtOut(bestVal) })]
      : [d3.llmText('d3.allocatorlane.best', 'best split: {value} {unit} ({delta} vs current, +/- {half} at {conf})', { value: fmtOut(bestVal), unit: unit, delta: signed(loss.delta), half: fmtOut(half), conf: confPct }), d3.llmText('d3.allocatorlane.best_mid', 'best split: {value} ({delta})', { value: fmtOut(bestVal), delta: signed(loss.delta) }), d3.llmText('d3.allocatorlane.best_short', 'best {value}', { value: fmtOut(bestVal) })];
    var past = chan.filter(function (c) { return b.beyond && b.beyond[c.i]; }).map(function (c) { return c.name; });
    if (past.length) bestForms[0] += d3.llmText('d3.allocatorlane.past_seen', '; {channels} past the spend this data has seen', { channels: past.join(', ') });
    set(1, bestForms);
    if (Object.keys(locks).length) {
      var yoursVal = sumAt(p.spends);
      var l2 = R.loss(p.spends, b.spends);
      var yForms = l2.within
        ? [d3.llmText('d3.allocatorlane.yours_within', 'your split: {value} {unit} ({delta} vs best, within the fit\'s uncertainty)', { value: fmtOut(yoursVal), unit: unit, delta: signed(-l2.delta) }), d3.llmText('d3.allocatorlane.yours_within_mid', 'your split: {value} (within the fit\'s uncertainty)', { value: fmtOut(yoursVal) }), d3.llmText('d3.allocatorlane.yours_short', 'yours {value}', { value: fmtOut(yoursVal) })]
        : [d3.llmText('d3.allocatorlane.yours', 'your split: {value} {unit} ({delta} vs best, {lo} to {hi} at {conf})', { value: fmtOut(yoursVal), unit: unit, delta: signed(-l2.delta), lo: signed(-l2.hi), hi: signed(-l2.lo), conf: confPct }), d3.llmText('d3.allocatorlane.yours_mid', 'your split: {value} ({delta})', { value: fmtOut(yoursVal), delta: signed(-l2.delta) }), d3.llmText('d3.allocatorlane.yours_short', 'yours {value}', { value: fmtOut(yoursVal) })];
      set(2, yForms);
    } else {
      set(2, [d3.llmText('d3.allocatorlane.yours_hint', 'your split: drag a dot to set a channel\'s spend'), d3.llmText('d3.allocatorlane.yours_hint_short', 'drag a dot to set a spend')]);
      readoutText[2].attr('fill-opacity', d3.llmFade.text(fg, options, 0.6));
    }
    if (Object.keys(locks).length) readoutText[2].attr('fill-opacity', 1);
    var nl = wrap(noteText(p, spareLine ? 0 : 1), CAP_ROOM);           // below the type's floor it starts short
    if (nl.length > noteLines) nl = wrap(noteText(p, 1), CAP_ROOM);
    capNotes.forEach(function (t, j) { t.text(nl[j] || ''); });
    if (noteLines && nl.length > noteLines) d3.llmFitLabel(capNotes[noteLines - 1], CAP_ROOM, { pad: 0, text: nl.slice(noteLines - 1).join(' ') });   // below the type's floor only
    if (!noteLines && capLast) d3.llmFitLabel(capLast, CAP_ROOM, { pad: 0, text: noteText(p, 1) || capLastText });
    capTitle.text(staticCaption + (noteText(p, 0) ? ' ' + noteText(p, 0) : ''));
  }
  var capTop = H - CAP_H + CAP_LINE * 0.8, capLast = null, capLastText = '';
  capShown.forEach(function (ln, k) {
    var shown = ln;
    if (k === capShown.length - 1 && capCut) {            // below the type's floor only: the cut line gives up words until its ellipsis fits too
      var kept = ln.split(' ');
      while (kept.length > 1 && wrap(kept.join(' ') + ' ...', CAP_ROOM).length > 1) kept.pop();
      shown = kept.join(' ') + ' ...';
    }
    capLast = capG.append('text').attr('class', 'lch-caption-line').attr('x', PAD).attr('y', capTop + k * CAP_LINE).attr('font-size', CAP_FS)
      .attr('fill', fg).attr('fill-opacity', d3.llmFade.text(fg, options, 0.8)).text(shown);
    capLastText = shown;
  });
  var capTitle = capG.append('title').text(staticCaption);
  if (FOLD) FOLD.draw(PAD, H - CAP_H - FOLD.height);
  var capNotes = [];
  for (var nj = 0; nj < noteLines; nj++) {
    capNotes.push(capG.append('text').attr('class', 'lch-caption-note').attr('x', PAD).attr('y', capTop + (capShown.length + nj) * CAP_LINE).attr('font-size', CAP_FS)
      .attr('fill', fg).attr('fill-opacity', d3.llmFade.text(fg, options, 0.8)));
  }
  if (!divide) {
    strip.append('text').attr('class', 'lch-note').attr('x', PAD).attr('y', STRIP_Y + FS * 0.35).attr('font-size', SUB_FS).attr('fill', fg)
      .text(d3.llmText('d3.allocatorlane.one_channel', 'one channel in view - nothing to divide; clear the selection to allocate'));
    paintReadouts(null, null, null);
    return;
  }
  var slider = null, entry = null;
  if (ownsTotal) {
    strip.append('text').attr('class', 'lch-total-owner').attr('x', PAD).attr('y', STRIP_Y + FS * 0.35).attr('font-size', SUB_FS).attr('fill', fg)
      .text(d3.llmText('d3.allocatorlane.total_from', 'total from {name}: {value} per {grain}', { name: TOTAL_W, value: fmtSpend(paramVal), grain: GRAIN }));
  } else {
    var step0 = R.niceStep(tr.hi);
    var onTotal = function (v, source) {
      if (busy) return;
      busy = true;
      try {
        if (source === 'slider' && entry) entry.set(v, false);
        if (source === 'entry' && slider) slider.set(clampTo(v, tr.lo, tr.hi), false);
      } finally { busy = false; }
      total = v;
      solveAndPaint();
    };
    slider = d3.llmSlider(strip, { container: container, options: options, key: 'total', domain: [tr.lo, tr.hi], step: step0, 'default': total0,
      x: sliderX, y: SLIDER_Y, width: sliderW, label: narrow ? '' : labelText, ariaLabel: labelText, labelRoom: sliderX - PAD - FS * 2.4, format: function () { return ''; }, fontSize: FS,
      onChange: function (v, phase) { if (phase !== 'init') onTotal(v, 'slider'); } });
    entry = d3.llmNumberEntry(strip, { container: container, options: options, key: 'total', 'default': total0, format: fmtSpend,
      min: tr.lo, max: tr.hi, allowEmpty: false,
      x: labelTop ? W - PAD - boxW : narrow ? PAD + pillTextW(labelText) + FS * 0.8 : Math.min(resetLeft - boxW - FS, (slider.bounds ? slider.bounds().right : sliderX + sliderW) + FS * 2.2),
      y: labelTop ? SLIDER_Y : STRIP_Y, width: boxW, fontSize: FS,
      onChange: function (v, phase) { if (phase !== 'init' && v !== null && v !== undefined) onTotal(+v, 'entry'); } });
    if (narrow) {
      var lt = strip.append('text').attr('class', 'lch-total-label').attr('x', PAD).attr('y', STRIP_Y + FS * 0.35).attr('font-size', SUB_FS).attr('fill', fg).text(labelText);
      d3.llmFitLabel(lt, labelTop ? resetLeft - PAD - FS : labelRoom, { pad: 0, text: labelText });
    }
    var typed = entry.value();
    total = (typeof typed === 'number' && isFinite(typed)) ? typed : slider.value();
  }
  var reset = strip.append('g').attr('class', 'lch-reset lch-control').attr('cursor', 'pointer')
    .on('click', function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      locks = {};
      busy = true;
      try {
        if (entry) entry.reset(false);
        if (slider) slider.set(total0, false);
      } finally { busy = false; }
      total = ownsTotal ? paramVal : total0;
      persistLocks();
      report('reset', 'allocator', 'reset');
      solveAndPaint();
    });
  d3.llmFade.outline(d3.llmFade.crisp(reset.append('rect'), resetLeft, STRIP_Y - resetH / 2, resetW, resetH), fg, options).attr('rx', 3);
  reset.append('text').attr('x', resetLeft + resetW / 2).attr('y', STRIP_Y + FS * 0.35).attr('text-anchor', 'middle')
    .attr('font-size', SUB_FS).attr('fill', fg).text(RESET_TXT);
  locks = sanitizeLocks(uiKnobs.locks, total);
  bag.locks = copyLocks(locks);
  chan.forEach(function (c) {
    if (!(c.cv.hi > c.cv.lo)) return;                      // a channel that always spent the same has nothing to drag
    var p = panelOf[c.i];
    var d = d3.llmSlider(dotLayer, { container: container, options: options, key: 'dot:' + c.name, label: c.name, handleOnly: true, domain: [c.cv.lo, c.cv.hi],
      position: function (v) { return [X(c.i, v), Y(c.i, R.at(c.i, v).mean)]; }, invert: function (px) { return p.sx.invert(px - p.x0); },
      fontSize: FS,
      onChange: function (v, phase) {
        if (phase === 'end') delete bag['dot:' + c.name];
        if (busy || phase === 'init') return;
        if (phase === 'drag') { dragging = c.name; locks[c.name] = v; solveAndPaint(); return; }
        var moved = dragging === c.name || (placed[c.name] !== undefined && Math.abs(v - placed[c.name]) > 1e-9 * Math.max(1, Math.abs(v)));
        if (phase === 'end' && moved) {
          dragging = null;
          locks[c.name] = v;
          bag.locks = copyLocks(locks);                    // the helper writes the whole bag right after this returns
          solveAndPaint();
        }
      } });
    if (!d.g) return;
    d.g.select('.llm-slider-handle circle').attr('fill', c.color);
    d.g.append('title').text(d3.llmText('d3.allocatorlane.dot_tip', '{name}: drag it, or use the arrow keys, to hold this channel at a spend and let the solver re-split the rest', { name: c.name }));
    dots[c.name] = d;
  });
  dotsBuilt = true;
  solveAndPaint();
}
// VIZTYPE:Budget allocator - a fitted diminishing-returns curve per channel, a total you set, and the split where each channel's next dollar earns the same, with the cost of any other split
