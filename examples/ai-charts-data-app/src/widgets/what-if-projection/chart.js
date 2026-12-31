// BIC generated chart — What-if projection [D3]
// host contract v1.24.0. A host implementing a DIFFERENT major
// version may not interoperate with this file's mark/slot grammar.
// Regenerate with the MCP generate_chart tool — hand edits are lost.
// THE WORDS A SHARED HELPER DRAWS, IN THE READER'S LANGUAGE.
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
d3.llmSegmented = function (svg, cfg) {
  var TYPE_FLOOR = 10;   // the minimum readable type, px
  cfg = cfg || {};
  var options = cfg.options || {}, container = cfg.container;
  var key = typeof cfg.key === 'string' && cfg.key ? cfg.key : 'segment';
  var onChange = typeof cfg.onChange === 'function' ? cfg.onChange : function () {};
  var offered = Array.isArray(cfg.choices) ? cfg.choices : [];
  var choices = offered.map(d3.llmSegmented.choice).filter(function (c) {
    return c && typeof c.value === 'string' && c.value !== '';
  });
  var noop = { value: function () { return null; }, set: function () {}, g: null,
               bounds: function () { return { left: 0, right: 0, width: 0, height: 0 }; } };
  if (!svg || choices.length < 2) {
    if (svg && offered.length >= 2 && typeof svg.attr === 'function') {
      var inert = svg.attr('data-llm-inert-control');
      svg.attr('data-llm-inert-control', (inert ? inert + ',' : '') + key);
    }
    return noop;
  }
  var fg = options.themeFg || '#252423', accent = options.themeAccent || fg;
  var page = d3.llmFade.page(options), edge = d3.llmFade.edge(accent, fg, page), line = d3.llmFade(fg, page, { opacity: 0.35, contrast: 3 });
  var fsz = Math.max(TYPE_FLOOR, +cfg.fontSize > 0 ? +cfg.fontSize
    : Math.min(14, Math.min(options.width || 600, options.height || 400) / 55));
  var geo = d3.llmSegmented.measure({ choices: choices, fontSize: fsz, label: cfg.label });
  var x = cfg.x != null ? +cfg.x : 0, y = cfg.y != null ? +cfg.y : 0;
  function isChoice(v) {
    if (typeof v !== 'string') return false;
    for (var i = 0; i < choices.length; i++) if (choices[i].value === v) return true;
    return false;
  }
  var fallback = isChoice(cfg['default']) ? cfg['default'] : choices[0].value;
  var bag = {};
  if (container) {
    if (!container.__lchSegments || typeof container.__lchSegments !== 'object') container.__lchSegments = {};
    bag = container.__lchSegments;
  }
  var ui = options.uiState && typeof options.uiState === 'object' ? options.uiState : {};
  var restoredBag = ui.segments && typeof ui.segments === 'object' ? ui.segments : null;
  var restored = restoredBag && Object.prototype.hasOwnProperty.call(restoredBag, key) ? restoredBag[key] : undefined;
  var cur = isChoice(restored) ? restored : fallback;
  var shown = bag && Object.prototype.hasOwnProperty.call(bag, key) ? bag[key] : undefined;
  var codeChange = isChoice(restored) && shown !== undefined && restored !== shown;
  var g = svg.append('g').attr('class', 'llm-segmented').attr('data-segment-key', key);
  var maxW = +cfg.maxWidth > 0 ? +cfg.maxWidth : (+options.width > 0 ? +options.width - x - 4 : Infinity);
  var lay = d3.llmSegmented.layout(geo, maxW);
  var left = x;
  if (cfg.label) {
    g.append('text').attr('class', 'llm-segmented-label')
      .attr('x', left).attr('y', y + fsz * 0.35).attr('font-size', Math.max(TYPE_FLOOR, fsz * 0.9))
      .attr('fill', fg).attr('fill-opacity', d3.llmFade(fg, page, { opacity: 0.75 })).text(String(cfg.label));
    left += geo.labelW;
  }
  var buttons = [];
  choices.forEach(function (c, i) {
    var w = geo.buttonW[i], rowY = y + lay.row[i] * (geo.height + geo.rowGap);
    left = x + lay.left[i];
    var b = g.append('g').attr('class', 'llm-segmented-button lch-control').attr('data-segment-value', c.value)
      .attr('cursor', 'pointer').attr('role', 'button')
      .attr('aria-label', (cfg.label ? String(cfg.label) + ': ' : '') + String(c.label == null ? c.value : c.label));
    b.append('rect').attr('class', 'llm-segmented-hit')
      .call(d3.llmFade.crisp, left, rowY - geo.height / 2, w, geo.height)
      .attr('rx', i === 0 || i === choices.length - 1 ? 3 : 0)
      .attr('stroke', fg).attr('stroke-opacity', line);
    b.append('text').attr('class', 'llm-segmented-text')
      .attr('x', left + w / 2).attr('y', rowY + fsz * 0.35).attr('text-anchor', 'middle')
      .attr('font-size', fsz).text(String(c.label == null ? c.value : c.label));
    if (geo.height < 24) b.append('rect').attr('class', 'llm-press').call(d3.llmFade.crisp, left, rowY - 12, w, 24).attr('fill', 'transparent');
    b.on('click', function (event) {
      if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
      setCur(c.value, 'click');
    });
    buttons.push({ value: c.value, g: b });
    left += w;
  });
  var chosen = g.append('rect').attr('class', 'llm-segmented-chosen').attr('fill', 'none').attr('stroke', edge).attr('stroke-width', 2)
    .attr('pointer-events', 'none');
  function paint() {
    buttons.forEach(function (bt) {
      var on = bt.value === cur;
      bt.g.attr('aria-pressed', on ? 'true' : 'false');
      var hit = bt.g.select('rect').attr('fill', on ? accent : 'transparent').attr('fill-opacity', on ? 0.18 : 0);
      if (on) ['x', 'y', 'width', 'height', 'rx'].forEach(function (k) { chosen.attr(k, hit.attr(k)); });
      bt.g.select('text').attr('fill', on ? d3.llmFade.ink(fg, d3.llmFade.over(accent, 0.18, page)) : fg).attr('font-weight', on ? 'bold' : 'normal');
    });
  }
  function persist() {
    bag[key] = cur;
    if (typeof options.setUiState !== 'function') return;
    var live = container && container.__lchUiLiveOpts === options && container.__lchUiLiveSeed === options.uiState
      ? container.__lchUiLive : null;
    var base = live || ui;
    var next = {}, k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) next[k] = base[k];
    next.segments = {};
    for (k in bag) if (Object.prototype.hasOwnProperty.call(bag, k)) next.segments[k] = bag[k];
    if (container) { container.__lchUiLive = next; container.__lchUiLiveOpts = options; container.__lchUiLiveSeed = options.uiState; }
    try { options.setUiState(next); } catch (e) { /* persistence is advisory, never fatal */ }
  }
  function report() {
    if (!options || typeof options.onControlChange !== 'function') return;
    try { options.onControlChange({ control: 'segmented', key: key, value: cur }); }
    catch (e) { /* telemetry is advisory, never fatal */ }
  }
  function setCur(v, phase) {
    if (!isChoice(v)) return;
    if (v === cur && phase !== 'init') return;         // re-clicking the active button does nothing
    cur = v;
    paint();
    if (phase === 'click') { persist(); report(); }
    onChange(cur, phase);
  }
  paint();
  bag[key] = cur;
  if (codeChange) persist();
  onChange(cur, 'init');
  return {
    value: function () { return cur; },
    g: g,
    set: function (v, fire) { setCur(v, fire === false ? 'init' : 'click'); },
    bounds: function () { return { left: x, right: x + lay.width, width: lay.width, height: lay.height }; }
  };
};
d3.llmSegmented.measure = function (cfg) {
  var TYPE_FLOOR = 10;   // the minimum readable type, px - the row draws no smaller, so it reserves no smaller
  cfg = cfg || {};
  var fsz = Math.max(TYPE_FLOOR, +cfg.fontSize > 0 ? +cfg.fontSize : 11);
  var choices = (Array.isArray(cfg.choices) ? cfg.choices : []).map(d3.llmSegmented.choice);
  var pad = fsz * 0.9;
  var buttonW = choices.map(function (c) {
    var t = String(c && (c.label == null ? c.value : c.label));
    return Math.max(24, Math.round(d3.llmTextRun(t, fsz, 0.6) + pad * 2));
  });
  var labelW = cfg.label ? Math.round(d3.llmTextRun(cfg.label, Math.max(TYPE_FLOOR, fsz * 0.9), 0.6) + fsz * 0.6) : 0;
  var width = labelW + buttonW.reduce(function (a, b) { return a + b; }, 0);
  var tall = Math.max(20, Math.round(fsz * 1.9));
  var geo = { width: width, height: tall, rowGap: Math.max(2, 24 - tall), buttonW: buttonW, labelW: labelW };
  if (!(+cfg.maxWidth > 0)) return geo;
  var lay = d3.llmSegmented.layout(geo, +cfg.maxWidth);
  return { width: lay.width, height: lay.height, buttonW: buttonW, labelW: labelW, rows: lay.rows };
};
d3.llmSegmented.layout = function (geo, maxW) {
  var start = geo.labelW, left = start, row = 0, lefts = [], rows = [], right = start;
  for (var i = 0; i < geo.buttonW.length; i++) {
    var w = geo.buttonW[i];
    if (left + w > maxW && left > start) { row++; left = start; }
    lefts.push(left); rows.push(row); left += w; if (left > right) right = left;
  }
  var n = row + 1;
  return { left: lefts, row: rows, width: right, height: n * geo.height + (n - 1) * geo.rowGap, rows: n };
};
d3.llmSegmented.choice = function (c) { return typeof c === 'string' ? { value: c, label: c } : c; };
d3.llmKeyframes = function (rows, opts) {
  opts = opts || {};
  var timeAcc = opts.time || function (r) { return r.TIME; };
  var ideal = Math.max(3, Math.min(300, Math.round(+opts.maxIdeal || 60)));
  var p2 = function (n) { return n < 10 ? '0' + n : '' + n; };
  var yrLike = function (v) { var n = +v; return isFinite(n) && n >= 1000 && n <= 9999 && Math.abs(n - Math.round(n)) < 1e-9; };
  var toDate = function (v) {
    if (v == null || v === '') return null;
    if (v instanceof Date) return isNaN(+v) ? null : v;
    if (yrLike(v)) return new Date(Date.UTC(+v, 0, 1));
    var d = new Date(v); return isNaN(+d) ? null : d;
  };
  var rowDate = rows.map(function (r) { return toDate(timeAcc(r)); });
  var GR = [
    ['day', function (d) { return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); }],
    ['week', function (d) { var t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), th = new Date(t + (3 - (d.getUTCDay() + 6) % 7) * 864e5), y = th.getUTCFullYear(); return y + '-W' + p2(Math.floor((+th - Date.UTC(y, 0, 1)) / 6048e5) + 1); }],   // ISO-8601 week: the year of its Thursday, so the week across New Year is ONE bucket
    ['month', function (d) { return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1); }],
    ['quarter', function (d) { return d.getUTCFullYear() + '-Q' + (Math.floor(d.getUTCMonth() / 3) + 1); }],
    ['year', function (d) { return '' + d.getUTCFullYear(); }],
    ['decade', function (d) { return (Math.floor(d.getUTCFullYear() / 10) * 10) + 's'; }]
  ];
  var bkeyOf;
  if (rowDate.filter(Boolean).length >= rows.length * 0.6) {
    var cn = GR.map(function (g) { return new Set(rowDate.filter(Boolean).map(g[1])).size; });
    var gi = GR.length - 1;
    for (var i = 0; i < GR.length; i++) { if (cn[i] > ideal) continue; if (i + 1 < GR.length && cn[i + 1] === cn[i]) continue; gi = i; break; }
    var fn = GR[gi][1];
    bkeyOf = function (r) { var d = toDate(timeAcc(r)); return d ? fn(d) : null; };
  } else {
    bkeyOf = function (r) { return timeAcc(r); };
  }
  var keys = Array.from(new Set(rows.map(bkeyOf).filter(function (v) { return v != null; })))
    .sort(function (a, b) { return (yrLike(a) && yrLike(b)) ? (+a - +b) : d3.ascending(String(a), String(b)); });
  var kIdx = new Map(keys.map(function (k, i) { return [k, i]; }));
  var m = (opts.aggregation || '').toLowerCase();
  var AGGLBL = { average: 'Average', median: 'Median', min: 'Min', max: 'Max',
                 count: 'Count', distinct: 'Distinct', sum: 'Total' };
  var mKey = AGGLBL[m] ? m : 'sum';
  var mLabel = d3.llmText('d3.keyframes.agg.' + mKey, AGGLBL[mKey]);
  var aggregate = function (a) {
    return !a.length ? null
      : m === 'average' ? d3.mean(a)
      : m === 'median' ? d3.median(a)
      : m === 'min' ? d3.min(a)
      : m === 'max' ? d3.max(a)
      : m === 'count' ? a.length
      : m === 'distinct' ? new Set(a).size
      : d3.sum(a);
  };
  var RATE_WORDS = 'rate ratio pct percent percentage rating share score index nps csat margin yield coverage utilization utilisation average avg mean median gpa percentile quantile efficiency accuracy probability occupancy bmi temperature temperatuur temperatur temperatura teplota lampotila homerseklet sicaklik density pressure humidity velocity latency throughput bandwidth iops ppm ppb dpmo bps capita'.split(' ');
  var RATE_SUFFIXES = 'pct percent percentage rate ratio rating share score index nps csat margin yield coverage utilization utilisation gpa percentile quantile bmi density pressure humidity velocity efficiency occupancy latency throughput bandwidth iops ppm ppb dpmo bps'.split(' ');
  var nameWords = function (name) {
    var s = String(name || '');
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (eN) { /* an engine without normalize reads the name as written */ }
    return s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').toLowerCase().split(/[^a-z]+/).filter(function (w) { return !!w; });
  };
  var isRate = function (col) {
    if (col == null) return false;
    var c = typeof col === 'string' ? { name: col } : col;
    var add = String(c.additivity || '').toLowerCase();
    if (add === 'intensive_rate') return true;
    if (add === 'part_of_whole' || add === 'additive') return false;   // measured additive: never a rate, whatever its name
    if (true === c.discourageAggregationAcrossGroups) return true;
    var fmt = typeof c.modelFormat === 'string' ? c.modelFormat.replace(/"[^"]*"/g, '').replace(/\\./g, '') : '';
    if (fmt.indexOf('%') !== -1) return true;
    var words = nameWords(c.name), joined = words.join('');
    if (words.some(function (w) { return RATE_WORDS.indexOf(w) !== -1; })) return true;
    return RATE_SUFFIXES.some(function (sfx) { return joined.length > sfx.length && joined.slice(-sfx.length) === sfx; });
  };
  var LEVEL_PHRASES = ['eom', 'eop', 'eoq', 'eoy', 'end of month', 'end of period', 'end of quarter', 'end of year', 'end of the month',
    'end of the period', 'month end', 'period end', 'quarter end', 'year end', 'at month end', 'month ending', 'period ending'];
  var LEVEL_STOCK_NOUNS = ['balance', 'balances', 'inventory', 'stock', 'headcount', 'cash', 'backlog', 'position', 'positions'];
  var LEVEL_MOVES = ('new hire hires hired joined joiners exit exits left leavers terminations terminated separations churned churn lost ' +
    'gained added adds canceled onboarded adjustment adjustments received receipts sold shrink writeoff write off turns turnover ' +
    'expansion contraction').split(' ').concat(['cancelled']);
  var isLevel = function (col) {
    if (col == null) return false;
    var c = typeof col === 'string' ? { name: col } : col;
    if (isRate(c)) return false;
    var phrase = ' ' + nameWords(c.name).join(' ') + ' ';
    var said = function (list) { return list.some(function (p) { return phrase.indexOf(' ' + p + ' ') !== -1; }); };
    if (said(['days', 'dias']) || said(LEVEL_MOVES)) return false;
    if (said(LEVEL_PHRASES)) return true;
    if (said(['closing', 'ending', 'opening', 'beginning'])) return said(LEVEL_STOCK_NOUNS);
    if (said(['avg', 'average', 'mean', 'median', 'total', 'change', 'delta', 'movement'])) return false;
    if (phrase === ' arr ') return true;
    return said(['balance', 'balances', 'on hand', 'onhand', 'inventory', 'stock on hand', 'stock level', 'in stock', 'headcount',
      'head count', 'fte', 'ftes', 'employees', 'employee count', 'workforce', 'staff count', 'active users', 'active customers',
      'active accounts', 'active members', 'active subscribers', 'subscribers', 'active subscriptions', 'active contracts',
      'active policies', 'active licenses', 'active ' + 'licences', 'active seats', 'mrr', 'monthly recurring revenue', 'annual recurring revenue', 'backlog', 'open positions', 'open roles']);
  };
  var KF_LVL_AGG_PREFIXES = ['sum of', 'count of', 'count distinct of', 'distinct count of',
  'somme de', 'suma de', 'soma de', 'summe von', 'som van', 'somma di', 'summa av', 'sum av', 'sum af', 'soucet z', 'suma z',
  'totaal van', 'total de', 'toplam', 'osszeg', 'nombre de', 'recuento de', 'contagem de', 'anzahl von', 'aantal van',
  'conteggio di', 'antal av', 'lukumaara', 'pocet z', 'sum pa', '\u0441\u0443\u043c\u043c\u0430',
  '\u043a\u043e\u043b\u0438\u0447\u0435\u0441\u0442\u0432\u043e', '\u0441\u0443\u043c\u0430',
  '\u043a\u0456\u043b\u044c\u043a\u0456\u0441\u0442\u044c', '\u03b1\u03b8\u03c1\u03bf\u03b9\u03c3\u03bc\u03b1',
  '\u03c0\u03bb\u03b7\u03b8\u03bf\u03c2'];
  var KF_LVL_STOCK_WHOLE = ['open', 'high', 'low', 'close', 'adj close', 'adjusted close'];
  var KF_LVL_PRICE = 'price prices precio precios prix preis preco precos prezzo prijs'.split(' ');
  var KF_LVL_SUM = 'total totals subtotal amt amount amounts'.split(' ');
  var KF_LVL_LEVEL = 'level levels nivel niveau'.split(' ');
  var KF_LVL_DAY = 'days dias'.split(' ');
  var KF_LVL_PER_CASE_DAY = 'to until till open hand lead stay transit stage since growing'.split(' ');
  var kfLevelTokens = function (name) {
    var s = String(name || '');
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (eN) { /* read as written */ }
    var low = s.replace(/^\s+/, '').replace(/\s+/g, ' ').toLowerCase(), best = '';
    KF_LVL_AGG_PREFIXES.forEach(function (p0) { var p = p0 + ' '; if (low.indexOf(p) === 0 && p.length > best.length) best = p; });
    if (best) s = s.replace(/^\s+/, '').replace(/\s+/g, ' ').slice(best.length);
    s = s.split('%').join(' pct ');
    s = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Za-z])([0-9])/g, '$1 $2').replace(/([0-9])([A-Za-z])/g, '$1 $2');
    var parts;
    try { parts = s.toLowerCase().split(new RegExp('[^\\p{L}\\p{N}]+', 'u')); }
    catch (eU) { parts = s.toLowerCase().split(/[^a-z0-9]+/); }
    return parts.filter(function (w) { return !!w; });
  };
  var kfLooksLevelNotSum = function (name) {
    var t = kfLevelTokens(name);
    if (!t.length) return false;
    var has = function (list) { return t.some(function (w) { return list.indexOf(w) >= 0; }); };
    if (KF_LVL_STOCK_WHOLE.indexOf(t.join(' ')) >= 0) return true;
    if (has(KF_LVL_PRICE) && !has(KF_LVL_SUM)) return true;
    if (t.indexOf('temp') >= 0 || has(KF_LVL_LEVEL)) return true;
    for (var i = 0; i + 1 < t.length; i++) if (t[i] === 'life' && t[i + 1] === 'expectancy') return true;
    return has(KF_LVL_DAY) && has(KF_LVL_PER_CASE_DAY);
  };
  var meanNotSum = function (col) {
    if (col == null) return false;
    if (isRate(col)) return true;
    var c = typeof col === 'string' ? { name: col } : col;
    var add = String(c.additivity || '').toLowerCase();
    if (/^(additive|part_of_whole)$/.test(add)) return false;   // measured additive: summed, whatever its name
    return kfLooksLevelNotSum(c.name);
  };
  var sums = mKey === 'sum' && m !== 'count' && m !== 'distinct';
  var meanOf = function (a) { return !a.length ? null : d3.mean(a); };
  var averaged = function (col) { return sums && meanNotSum(col); };
  var partial = { first: false, last: false }, grain = fn ? GR[gi][0] : null;
  if (fn && keys.length >= 4) {
    var stamps = keys.map(function () { return new Set(); });
    rowDate.forEach(function (d) { if (d && kIdx.has(fn(d))) stamps[kIdx.get(fn(d))].add(+d); });
    var stampN = stamps.map(function (s) { return s.size; });
    var cutShort = function (i) { var med = d3.median(stampN.filter(function (c, j) { return j !== i; })); return med > 1 && stampN[i] < med / 2; };
    partial.first = cutShort(0); partial.last = cutShort(keys.length - 1);
  }
  var isPartial = function (i) { return keys.length > 1 && ((i === 0 && partial.first) || (i === keys.length - 1 && partial.last)); };
  return {
    keys: keys,
    kIdx: kIdx,
    n: keys.length,
    frameOf: function (r) { var k = bkeyOf(r); return kIdx.has(k) ? kIdx.get(k) : null; },
    aggregate: aggregate,
    aggName: mLabel,
    aggMode: m,
    isRate: isRate,
    isLevel: isLevel,
    aggregateFor: function (col) { return averaged(col) ? meanOf : aggregate; },
    aggNameFor: function (col) { return averaged(col) ? d3.llmText('d3.keyframes.agg.average', AGGLBL.average) : mLabel; },
    accumulatesFor: function (col) { return !/^(average|median|min|max)$/.test(m) && !averaged(col); },
    grain: grain,
    partial: partial,
    isPartial: isPartial,
    latestComplete: keys.length - 1 - (keys.length > 1 && partial.last ? 1 : 0),
    firstComplete: !keys.length ? -1 : (keys.length > 1 && partial.first ? 1 : 0),
    partialTag: function (i) { return isPartial(i) ? ' (' + d3.llmText('d3.keyframes.partial', 'partial') + ')' : ''; }
  };
};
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
d3.llmTooltip = function (container, opts) {
  opts = opts || {};
  var gap = opts.gap == null ? 12 : opts.gap;    // distance from the cursor
  var edge = opts.edge == null ? 4 : opts.edge;  // minimum distance from the container edge
  var routed = false;                            // true while the HOST is showing our content
  var lastContent = '';                          // what to re-send if the host is driving
  var lastEv = null;                             // where the cursor last was, for a re-fit
  var host = (container && typeof container.node === 'function') ? container.node() : container;
  var noop = { show: function () { return this; }, move: function () { return this; }, hide: function () { return this; },
               html: function () { return this; }, text: function () { return this; }, node: null };
  if (!host || !host.appendChild) return noop;
  var mount = host;
  if (mount.tagName && String(mount.tagName).toLowerCase() === 'svg' && mount.parentNode) {
    mount = mount.parentNode;
  }
  if (!mount || !mount.appendChild) return noop;
  try {
    var pos = (typeof getComputedStyle === 'function') ? getComputedStyle(mount).position : '';
    if (!pos || pos === 'static') mount.style.position = 'relative';
  } catch (e) { /* jsdom / exec-gate: no layout engine, positioning is inert anyway */ }
  var tip = mount.__llmTip;
  if (!tip || tip.parentNode !== mount) {
    tip = document.createElement('div');
    tip.className = 'llm-tooltip';
    tip.style.position = 'absolute';
    tip.style.left = '0px';
    tip.style.top = '0px';
    tip.style.pointerEvents = 'none';
    tip.style.visibility = 'hidden';
    tip.style.zIndex = '20';
    tip.style.boxSizing = 'border-box';
    tip.style.whiteSpace = opts.wrap ? 'normal' : 'nowrap';
    tip.style.borderRadius = '4px';
    tip.style.padding = '6px 9px';
    tip.style.boxShadow = '0 2px 6px rgba(0,0,0,0.22)';
    tip.style.fontSize = '12px';
    mount.appendChild(tip);
    mount.__llmTip = tip;
    dress();
  }
  function dress() {
    var on = pageIsDark() ? { background: 'rgba(43,42,41,0.97)', border: '1px solid rgba(255,255,255,0.35)', color: '#f3f2f1' }
      : { background: 'rgba(255,255,255,0.97)', border: '1px solid rgba(0,0,0,0.28)', color: '#222' }, was = tip.__llmDress || {}, now = {};
    Object.keys(on).forEach(function (k) {
      if (tip.style[k] === (was[k] || '')) { tip.style[k] = on[k]; now[k] = tip.style[k]; } else now[k] = was[k];
    });
    tip.__llmDress = now;
  }
  function lightness(c) {   // 0 black to 1 white, the way contrast is reckoned; null where it is no color or is see-through
    var v = null;
    try { v = c && d3.color ? d3.color(c) : null; } catch (e) { v = null; }
    if (!v) return null;
    v = v.rgb();
    if (!(v.opacity > 0.5)) return null;
    var f = function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(v.r) + 0.7152 * f(v.g) + 0.0722 * f(v.b);
  }
  function vote(l) { return l > 0.4 ? 1 : l < 0.18 ? -1 : 0; }   // a word reads on white up to 0.18; #808080 is picked on either page and says nothing
  function prose() {   // a table's words are HTML. One on a fill of its own says nothing about the page
    var walk = document.createTreeWalker(mount, 4, null), node, sum = 0, n = 0, seen = 0;
    while (n < 24 && seen < 200 && (node = walk.nextNode())) {   // a table of thousands of filled cells isn't read to its end
      var e = node.parentNode;
      if (!String(node.data).trim()) continue;
      seen++;
      if (tip.contains(e) || !e.closest || e.closest('svg, style, script, button, input, select, .lch-control')) continue;
      for (var p = e; p && p !== mount && lightness(getComputedStyle(p).backgroundColor) === null;) p = p.parentNode;
      var l = p === mount ? lightness(getComputedStyle(e).color) : null;
      if (l === null) continue;
      n++;
      sum += vote(l);
    }
    return sum;
  }
  function pageIsDark() {
    try {
      var ink = function (sel) {   // the words' own verdict: above 0 on a dark page, below 0 on a light one
        var all = mount.querySelectorAll(sel), sum = 0, n = 0;
        for (var i = 0; i < all.length && n < 24; i++) {
          if (all[i].closest('[data-row-idx], .d3-mark, .lch-control')) continue;
          var c = getComputedStyle(all[i]).fill || '';
          for (var p = all[i]; !c && p && p !== mount; p = p.parentNode) c = (p.getAttribute && p.getAttribute('fill')) || '';
          var l = lightness(c);
          if (l === null) continue;
          n++;
          sum += vote(l);
        }
        return sum;
      };
      var said = ink('svg .tick text, svg [class*="axis"] text, svg text[class*="axis"], svg [class*="caption"] text, svg text[class*="caption"], svg text[class*="title"]');
      for (var n = mount; !said && n && n.nodeType === 1; n = n.parentNode) {
        var l = lightness(getComputedStyle(n).backgroundColor);
        if (l !== null) said = l < 0.18 ? 1 : -1;
      }
      return (said || ink('svg text') || prose()) > 0;
    } catch (e) { return false; }   // no layout engine: the light panel
  }
  function hostTip() {
    try {
      var n = mount, guard = 0;
      while (n && guard++ < 8) {
        if (n.__lchHostTip && typeof n.__lchHostTip.show === 'function') return n.__lchHostTip;
        n = n.parentNode;
      }
    } catch (e) { /* detached node / cross-document parent */ }
    return null;
  }
  function metrics() {
    var w = 0, h = 0, cw = 0, ch = 0;
    try {
      var r = mount.getBoundingClientRect();
      cw = r.width; ch = r.height;
    } catch (e) { /* fall through to the client* fallbacks */ }
    if (!cw) cw = mount.clientWidth || 0;
    if (!ch) ch = mount.clientHeight || 0;
    w = tip.offsetWidth || 0;
    h = tip.offsetHeight || 0;
    return { w: w, h: h, cw: cw, ch: ch };
  }
  function local(ev) {
    var x = 0, y = 0;
    try {
      var r = mount.getBoundingClientRect();
      if (ev && ev.clientX != null) { x = ev.clientX - r.left; y = ev.clientY - r.top; }
    } catch (e) {
      if (ev && ev.clientX != null) { x = ev.clientX; y = ev.clientY; }
    }
    return { x: x, y: y };
  }
  function place(ev) {
    var m = metrics();
    if (!m.cw || !m.ch) return;              // no layout to clamp against (exec gate)
    var p = local(ev);
    var left = p.x + gap;
    if (left + m.w > m.cw - edge) left = p.x - gap - m.w;
    if (left < edge) left = edge;
    if (left + m.w > m.cw - edge) left = Math.max(edge, m.cw - m.w - edge);
    var top = p.y + gap;
    if (top + m.h > m.ch - edge) top = p.y - gap - m.h;
    if (top < edge) top = edge;
    if (top + m.h > m.ch - edge) top = Math.max(edge, m.ch - m.h - edge);
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
  }
  function looksLikeEvent(x) {
    return !!x && typeof x === 'object' && !Array.isArray(x)
      && (typeof x.clientX === 'number' || typeof x.type === 'string' || ('target' in x));
  }
  function setContent(content, asText) {
    if (Array.isArray(content)) content = content.map(function (x) { return x == null ? '' : String(x); }).join(asText ? ' ' : '<br/>');
    lastContent = content == null ? '' : String(content);
    if (!asText && typeof content === 'string' && content.indexOf('<') >= 0) tip.innerHTML = lastContent;
    else tip.textContent = lastContent;
  }
  function setAndRefit(self, content, asText) {
    setContent(content, asText);
    if (routed) {
      var hbSet = hostTip();
      if (hbSet && hbSet.show(lastContent, lastEv) === true) return self;
      routed = false;                          // the host let go: the tooltip is still on screen, so draw ours
      return self.show(null, lastEv);
    }
    if (tip.style.visibility === 'visible') return self.show(null, lastEv);
    return self;
  }
  return {
    node: tip,
    html: function (content) { return arguments.length ? setAndRefit(this, content, false) : lastContent; },
    text: function (content) { return arguments.length ? setAndRefit(this, content, true) : (tip.textContent || ''); },
    show: function (content, ev) {
      if (looksLikeEvent(content) && !looksLikeEvent(ev)) { var swapped = content; content = ev; ev = swapped; }
      if (ev) lastEv = ev;
      if (content != null) setContent(content, false);
      if (tip.style.visibility !== 'visible') dress();   // the page may have changed since
      tip.style.maxWidth = 'none';
      tip.style.visibility = 'visible';      // measurable BEFORE placing
      var m = metrics();
      if (m.ch && m.h + (2 * edge) > m.ch) {
        var hbShow = hostTip();
        if (hbShow && hbShow.show(lastContent, ev) === true) {
          routed = true;
          tip.style.visibility = 'hidden';
          return this;
        }
      }
      routed = false;
      if (m.cw) tip.style.maxWidth = Math.max(80, m.cw - (2 * edge)) + 'px';
      place(ev);
      return this;
    },
    move: function (ev) {
      if (ev) lastEv = ev;
      if (routed) { var hbMove = hostTip(); if (hbMove) hbMove.move(ev); return this; }
      if (tip.style.visibility === 'visible') place(ev);
      return this;
    },
    hide: function () {
      if (routed) { var hbHide = hostTip(); if (hbHide) hbHide.hide(); routed = false; }
      tip.style.visibility = 'hidden';
      return this;
    }
  };
};
d3.llmGrowthRate = function (cfg) {
  cfg = cfg || {};
  var A = cfg.values || [], T = cfg.dates || [], grain = String(cfg.grain || '');
  var a0 = cfg.from > 0 ? cfg.from : 0, aN = cfg.to >= 0 && cfg.to < A.length ? cfg.to : A.length - 1;
  var pct = cfg.pct || function (r) { return (r * 100).toFixed(1) + '%'; };
  var num = cfg.num || String, label = cfg.label || function (d) { return d instanceof Date ? d.toISOString().slice(0, 10) : String(d); };
  var asked = cfg.start === 'trend' || cfg.start === 'last' ? cfg.start : 'auto';
  var i, ratios = [];
  var season = grain === 'month' ? 12 : grain === 'quarter' ? 4 : grain === 'week' ? 52 : 0;
  var place = function (d) {
    return grain === 'week' ? Math.round(+d / 6048e5) : d.getUTCFullYear() * season + Math.floor(d.getUTCMonth() / (12 / season));
  };
  var seasonal = season > 0 && aN - a0 + 1 >= 2 * season;
  for (i = a0 + 1; seasonal && i <= aN; i++) if (place(T[i]) - place(T[i - 1]) !== 1) seasonal = false;
  var away = function (d) {
    return season ? place(d) : grain === 'day' ? Math.round((d - T[a0]) / 864e5) : grain === 'year' ? d.getUTCFullYear() : grain === 'decade' ? Math.floor(d.getUTCFullYear() / 10) : NaN;
  };
  var pos = T.map(function (d) { return d instanceof Date ? away(d) - away(T[a0]) : NaN; });
  for (i = a0 + 1; i <= aN; i++) if (!(pos[i] > pos[i - 1])) { pos = null; break; }
  var LONG = { day: 864e5, week: 6048e5, month: 2629746e3, quarter: 7889238e3, year: 31556952e3, decade: 31556952e4 }[grain], near = false;
  if (!pos && LONG && T.every(function (d) { return d instanceof Date && isFinite(+d); })) {
    for (i = a0 + 1; i <= aN; i++) if (T[i] - T[i - 1] < 0.9 * LONG) near = true;
    if (near) pos = T.map(function (d) { return (d - T[a0]) / LONG; });
  }
  var x = function (k) { return pos && k >= 0 && k < pos.length && isFinite(pos[k]) ? pos[k] : pos ? pos[aN] + k - aN : k - a0; };
  var yearRate = null, rate = 0;
  if (seasonal) {
    var first = d3.sum(A.slice(aN - 2 * season + 1, aN - season + 1)), last = d3.sum(A.slice(aN - season + 1, aN + 1));
    if (first > 0 && last > 0) yearRate = last / first - 1;
    else seasonal = false;
  }
  if (seasonal) rate = Math.pow(1 + yearRate, 1 / season) - 1;
  else if (A[a0] > 0 && A[aN] > 0) rate = Math.pow(A[aN] / A[a0], 1 / Math.max(1, x(aN))) - 1;
  else {
    for (i = a0 + 1; i <= aN; i++) if (A[i - 1] > 0 && A[i] > 0) ratios.push(Math.pow(A[i] / A[i - 1], 1 / (x(i) - x(i - 1))));
    rate = ratios.length ? d3.mean(ratios) - 1 : 0;
    if (near && ratios.length) {   // two dates a day apart say little about a month: the growth of all steps over all their time
      var grown = 0, passed = 0;
      for (i = a0 + 1; i <= aN; i++) if (A[i - 1] > 0 && A[i] > 0) { grown += Math.log(A[i] / A[i - 1]); passed += x(i) - x(i - 1); }
      rate = Math.exp(grown / Math.max(1, passed)) - 1;
    }
  }
  var n = aN - a0 + 1, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (i = a0; i <= aN; i++) { var u = x(i); sx += u; sy += A[i]; sxx += u * u; sxy += u * A[i]; }
  var den = n * sxx - sx * sx, slope = n > 1 && den !== 0 ? (n * sxy - sx * sy) / den : 0, cut = n > 0 ? (sy - slope * sx) / n : 0;
  var at = function (k) { return cut + slope * x(k); };
  var res = 0, tot = 0, mean = n > 0 ? sy / n : 0;
  for (i = a0; i <= aN; i++) { res += Math.pow(A[i] - at(i), 2); tot += Math.pow(A[i] - mean, 2); }
  var r2 = tot > 0 ? 1 - res / tot : 1, sd = n > 2 ? Math.sqrt(res / (n - 2)) : 0;
  var noisy = n >= 6 && r2 < 0.5 && at(aN) > 0 && sd >= 0.05 * at(aN);
  var start = asked !== 'auto' ? asked : (noisy && !seasonal ? 'trend' : 'last');
  if (start === 'trend' && !(at(aN) > 0) && A[aN] > 0) start = 'last';   // a line falling through zero is no start
  var base = A[aN];
  if (start === 'trend') {
    seasonal = false;
    base = at(aN);
    rate = at(a0) > 0 && base > 0 ? Math.pow(base / at(a0), 1 / Math.max(1, x(aN))) - 1 : (base !== 0 ? slope / Math.abs(base) : 0);
  }
  if (!isFinite(rate)) rate = 0;
  var note = '';
  if (start === 'trend') {
    var say = { grain: grain, start: num(base), last: num(A[aN]) };
    note = asked === 'trend'
      ? d3.llmText('d3.projection.trend_start_asked', 'the projection starts from the trend line ({start}), not the last {grain} ({last}), at the rate of the trend line', say)
      : d3.llmText('d3.projection.trend_start', 'the {grain}s swing around their trend, so the projection starts from the trend line ({start}), not the last {grain} ({last}), at the rate of the trend line', say);
  } else if (seasonal) {
    note = d3.llmText('d3.projection.rate_note_yoy', 'default {rate} a year: the {season} {grain}s to {last} against the {season} to {first}, compounded',
      { rate: pct(yearRate), season: season, grain: grain, last: label(T[aN]), first: label(T[aN - season]) });
  } else if (grain === 'week' || grain === 'month' || grain === 'quarter' || grain === 'day') {
    note = d3.llmText('d3.projection.rate_note_short', 'under two years of {grain}s in a row: the default rate runs first to last {grain}, so a seasonal swing counts as growth', { grain: grain });
  }
  var reach = function (h, most, least) {
    var span = T.length > 1 ? (+T[aN] - +T[a0]) / Math.max(1, aN - a0) / 315576e5 : 0;   // a period's length, in years
    var P = season || (grain === 'day' ? 365 : grain === 'year' ? 1 : grain === 'decade' ? 0.1 : span > 0 ? 1 / span : 1);
    var per = function (y) { return P === 1 ? y : Math.pow(1 + y, 1 / P) - 1; };   // a change a year, as its change a period
    var peak = d3.max(A, function (v) { return Math.abs(v); }) || 0, g = Math.abs(rate), up = rate > 0;
    var room = function (k) { return base ? Math.max(0, Math.pow(1.85 * peak / Math.abs(base), 1 / k) - 1) : 1; };
    var top = per(1), low = per(-0.5);
    h = Math.max(1, Math.round(h) || 1);
    most = Math.max(h, Math.round(most) || h);
    least = Math.max(1, Math.min(h, Math.max(4, Math.round(least) || 1)));
    h = Math.max(h, Math.min(most, Math.ceil(Math.log(1.25) / Math.log(1 + top) - 1e-9)));
    var floor = function (k) { return Math.min(top, Math.max(Math.pow(1.25, 1 / k) - 1, per(0.1))); };
    var wide = function (k) { return Math.min(Math.max(floor(k), 2 * g), Math.max(top - rate, g), Math.max(rate - low, g), Math.max(0.01, 0.95 + rate)); };
    while (h > least && room(h) < rate + 0.8 * wide(h)) h--;
    var d = Math.min(wide(h), Math.max(room(h) - rate, g / 2)), fanLo = rate - d, fanHi = rate + d;
    var hi = Math.max(fanHi, up && g > top ? Math.min(1, 3 * g) : Math.min(top, 3 * g), floor(h));
    var lo = Math.min(fanLo, !up && g > -low ? Math.max(-0.5, -3 * g) : Math.max(low, -3 * g), -Math.min(floor(h), -low));
    return { h: h, lo: lo, hi: hi, step: hi - lo < 0.02 ? 0.0001 : 0.001, fanLo: fanLo, fanHi: fanHi, room: room(h) };
  };
  return { rate: rate, yearRate: seasonal ? yearRate : null, season: season, seasonal: seasonal, start: start, base: base, at: at, note: note, reach: reach };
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
d3.llmPeriodGrid = function (data, opts) {
  opts = opts || {};
  var cols = (data && data.columns) || [], rows = (data && data.rows) || [];
  var idx = function (n) { for (var k = 0; k < cols.length; k++) if (cols[k] && cols[k].name === n) return k; return -1; };
  var ti = opts.time ? idx(opts.time) : -1;
  if (ti < 0) for (var a = 0; a < cols.length && ti < 0; a++) if (cols[a] && (cols[a].isTemporal || cols[a].dataType === 'DateTime')) ti = a;
  var isInt = function (c) { return c && /^(int|integer|int64|int32|whole number)$/i.test(String(c.dataType || '')); };
  var counts = Array.isArray(opts.counts) ? opts.counts.slice()
    : cols.filter(function (c) { return c && c.isMeasure && isInt(c) && String(c.name).indexOf('__') !== 0; }).map(function (c) { return c.name; });
  var name = function (n) { return d3.llmDisplayName(String(n).replace(/^sum of (?=\S)/i, '')); };
  var reader = d3.llmText._lang && !/^en\b/i.test(d3.llmText._lang) ? d3.llmText._lang : null, first = function (tag) { return String(tag).toLowerCase().split(/[-_]/)[0]; };
  if (opts.culture && (opts.exact === true || first(opts.culture) === first(reader || 'en'))) try { reader = Intl.getCanonicalLocales(String(opts.culture).replace(/_/g, '-'))[0] || reader; } catch (e) { /* not a culture: the language's own way */ }
  var fmtN = function (v) {
    try { return new Intl.NumberFormat(reader || 'en-US', Math.abs(v) < 10 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: 0 }).format(v); }
    catch (e) { return String(Math.round(v)); }
  };
  var fmtD = function (d) { try { return d.toLocaleDateString(reader || 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC', calendar: 'gregory' }); } catch (e) { return d.toISOString().slice(0, 10); } };
  var stamped = [], undated = 0;
  var measured = cols.map(function (c, k) { return c && c.isMeasure && k !== ti && String(c.name).indexOf('__') !== 0 ? k : -1; }).filter(function (k) { return k >= 0; });
  var holds = function (r) { return !measured.length || measured.some(function (k) { return r[k] != null && String(r[k]).trim() !== ''; }); };
  rows.forEach(function (r, i) { var c = ti >= 0 ? r[ti] : null, d = c == null || String(c).trim() === '' ? null : new Date(c); if (d && !isNaN(d.getTime())) stamped.push({ t: d, i: i }); else if (ti >= 0 && holds(r)) undated++; });
  stamped.sort(function (x, y) { return x.t - y.t; });
  var DAY = 864e5, t0 = stamped.length ? +stamped[0].t : 0;
  var oneClock = stamped.every(function (p) { var o = (p.t - t0) % DAY; return Math.min(o, DAY - o) <= 36e5; });
  var dayOf = function (d) { return oneClock ? Math.round(t0 / DAY) + Math.round((d - t0) / DAY) : Math.floor(d / DAY); };
  var cal = function (d) { return oneClock ? new Date(dayOf(d) * DAY) : d; };
  var monthOf = function (d) { d = cal(d); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
  var lastDay = function (y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); };
  var onEnds = stamped.every(function (p) { var d = cal(p.t); return d.getUTCDate() === lastDay(d.getUTCFullYear(), d.getUTCMonth()); });
  var monthsOn = function (d, k) {
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + k, end = lastDay(y, m), t = new Date(+d);
    t.setUTCFullYear(y, m, onEnds ? end : Math.min(d.getUTCDate(), end));
    return t;
  };
  var at = [], days = [];
  stamped.forEach(function (p) { var k = dayOf(p.t); if (!days.length || days[days.length - 1] !== k) { days.push(k); at.push(p.t); } });
  var gaps = days.slice(1).map(function (d, k) { return d - days[k]; }), sorted = gaps.slice().sort(function (x, y) { return x - y; });
  var med = sorted.length ? sorted[sorted.length >> 1] : 0, grain = stamped.length && +stamped[stamped.length - 1].t > t0 ? 'day' : null;
  var slots = null, week0 = 0, every = 1, own = false, bare = 0;
  if (grain && gaps.length) {
    var months = at.map(monthOf);
    var fixed = onEnds || at.every(function (d) { return cal(d).getUTCDate() === cal(at[0]).getUTCDate(); });
    var apart = function (m) {
      return months.every(function (q, k) {
        return !k || (Math.floor(q / m) > Math.floor(months[k - 1] / m) && (m === 1 || (q - months[0]) % m === 0 || (!fixed && gaps[k - 1] >= 22 * m)));
      });
    };
    var wd = [0, 0, 0, 0, 0, 0, 0], mod = function (d) { return ((d % 7) + 7) % 7; };
    days.forEach(function (d) { wd[mod(d)]++; });
    var usual = wd.indexOf(Math.max.apply(null, wd));
    var evenly = function (list) {
      var one = list[1] - list[0];
      return list.length >= 3 && one > 1 && list.every(function (x, k) { return !k || x - list[k - 1] === one; }) ? one : 1;
    };
    every = evenly(days);
    var inMonth = at.map(function (d) { d = cal(d); var q = d.getUTCDate(); return [Math.ceil(q / 7), lastDay(d.getUTCFullYear(), d.getUTCMonth()) - q < 7]; });
    var weekly = days.length >= 4 && wd[usual] === days.length && !inMonth.every(function (q) { return q[0] === inMonth[0][0]; }) && !inMonth.every(function (q) { return q[1]; });
    if (med >= 20 && !weekly && apart(1)) {
      var size = apart(12) ? 12 : apart(3) ? 3 : 1;
      grain = size === 12 ? 'year' : size === 3 ? 'quarter' : 'month';
      every = evenly(months.map(function (q) { return Math.floor(q / size); }));
    } else if (wd[usual] >= 0.75 * days.length && sorted[0] >= 28) {
      own = true; grain = med < 45 ? 'month' : med < 135 ? 'quarter' : 'year';
    }
    else if (wd[usual] >= 0.75 * days.length) {
      grain = 'week'; slots = {}; week0 = days.filter(function (d) { return mod(d) === usual; })[0];
      var taken = {}, before = -Infinity;
      days.forEach(function (d) { if (mod(d) === usual) taken[(d - week0) / 7] = true; });
      days.forEach(function (d) {
        var w = (d - week0) / 7, lo = Math.floor(w), hi = Math.ceil(w);
        var its = !taken[lo] && !taken[hi] ? Math.round(w) : !taken[hi] ? hi : lo;
        before = slots[d] = Math.max(before, its); taken[before] = true;
      });
      every = days.reduce(function (g, d) { for (var a = g, b = slots[d] - slots[days[0]]; b; ) { var c = a % b; a = b; b = c; } return a; }, 0) || 1;
    } else if (med >= 10 && every === 1) grain = 'month';
    if (grain === 'day' && every === 1 && days[days.length - 1] - days[0] > Math.max(5000, 4 * days.length)) { if (apart(1)) grain = 'month'; else own = true; }
  }
  var size0 = { month: 1, quarter: 3, year: 12 }[grain], unit = function (d) { return Math.floor(monthOf(d) / size0); };
  var keyOf = function (d) {
    return own ? days.indexOf(dayOf(d)) : grain === 'day' ? (dayOf(d) - days[0]) / every
      : grain === 'week' ? (slots[dayOf(d)] - slots[days[0]]) / every : (unit(d) - unit(at[0])) / every;
  };
  var step = function (d, k) {
    return grain === 'day' ? d3.utcDay.offset(d, every * k) : grain === 'week' ? d3.utcDay.offset(d, 7 * every * k) : monthsOn(d, size0 * every * k);
  };
  var periods = [], filled = 0;
  if (!grain) { if (stamped.length) periods.push({ t: stamped[0].t, i: stamped[0].i, rows: stamped.map(function (p) { return p.i; }), filled: false }); }
  else {
    var held = {}, keys = [];
    stamped.forEach(function (p) { var k = keyOf(p.t); if (!held[k]) { held[k] = { t: p.t, i: p.i, rows: [], filled: false }; keys.push(k); } held[k].rows.push(p.i); });
    var from = grain === 'week' ? at[days.indexOf(week0)] : stamped[0].t, zero = keyOf(from), base = cal(from), end = keys[keys.length - 1];
    if (own || end - keys[0] >= 20000) {
      periods = keys.map(function (k) { return held[k]; });
      bare = !own ? end + 1 - keys.length : grain === 'day' ? days[days.length - 1] - days[0] + 1 - days.length : 0;
    } else for (var n = keys[0]; n <= end; n++) {
      if (held[n]) periods.push(held[n]);
      else { periods.push({ t: new Date(+step(base, n - zero) + (from - base)), i: -1, rows: [], filled: true }); filled++; }
    }
  }
  var rateLike = function (c) {
    return c.additivity === 'intensive_rate' || c.additivity === 'part_of_whole'
      || (c.additivity !== 'additive' && /(^|[^a-z])(avg|average|mean|median|rate|ratio|pct|percent|percentage|share|score)([^a-z]|$)|%/i.test(name(c.name)));
  };
  var numsOf = function (p, mi) {
    var out = [];
    for (var q = 0; q < p.rows.length; q++) {
      var x = rows[p.rows[q]][mi];
      if (x !== null && x !== undefined && x !== '' && isFinite(+x)) out.push(+x);
    }
    return out;
  };
  var allSame = function (list) { return list.every(function (x) { return x === list[0]; }); };
  var repeats = {}, repeated = function (measure, mi) {
    if (!(measure in repeats)) {
      var several = 0;
      repeats[measure] = periods.every(function (p) { var v = p.filled ? [] : numsOf(p, mi); if (v.length > 1) several++; return allSame(v); }) && several > 1;
    }
    return repeats[measure];
  };
  var severalRows = [];
  var value = function (p, measure) {
    var mi = idx(measure);
    if (!p || mi < 0) return null;
    if (p.filled) return counts.indexOf(measure) >= 0 ? 0 : null;
    var nums = numsOf(p, mi);
    if (!nums.length) return null;
    if (nums.length === 1) return nums[0];
    if (counts.indexOf(measure) >= 0 || (Array.isArray(opts.sums) && opts.sums.indexOf(measure) >= 0)) return nums.reduce(function (a, b) { return a + b; }, 0);
    if (allSame(nums) && (rateLike(cols[mi]) || repeated(measure, mi))) return nums[0];
    if (d3.llmPeriodGrid.asTotals === true) return nums.reduce(function (a, b) { return a + b; }, 0);
    if (severalRows.indexOf(measure) < 0) {
      severalRows.push(measure);
      var stamps = {}, shared = p.rows.some(function (ri) { var k = +new Date(rows[ri][ti]); if (stamps[k]) return true; stamps[k] = 1; return false; });
      var listed = d3.llmPeriodGrid.refused = d3.llmPeriodGrid.refused || [], timeName = String(cols[ti].name);
      var same = listed.filter(function (x) { return x.measure === String(measure) && x.time === timeName; })[0];
      if (same) same.shared = same.shared || shared; else listed.push({ measure: String(measure), time: timeName, shared: shared });
      notes.push(grain ? d3.llmText('d3.periodgrid.several', '{measure} has several rows in a {grain}, so no single value is shown there', { measure: name(measure), grain: grain })
        : d3.llmText('d3.periodgrid.several_one', '{measure} has several rows in one period, so no single value is shown there', { measure: name(measure) }));
    }
    return undefined;   // not null: null is 0 in arithmetic, and a chart would print a made-up 0
  };
  var notes = bare ? [d3.llmText('d3.periodgrid.empty', '{count} {grain}s have no rows', { count: fmtN(bare), grain: grain }, bare)] : [];
  if (filled > 0) {
    var measures = cols.filter(function (c) { return c && c.isMeasure && String(c.name).indexOf('__') !== 0; }).map(function (c) { return c.name; });
    var asZero = measures.filter(function (m) { return counts.indexOf(m) >= 0; }).map(name);
    var asGap = measures.filter(function (m) { return counts.indexOf(m) < 0; }).map(name);
    var none = filled === 1 ? '{count} {grain} has no rows' : '{count} {grain}s have no rows', one = asZero.length === 1;
    var said = { count: fmtN(filled), grain: grain, zero: asZero.join(', '), gap: asGap.join(', ') };
    notes.push(!asZero.length && !asGap.length ? d3.llmText('d3.periodgrid.empty', none, said, filled)
      : !asZero.length ? d3.llmText('d3.periodgrid.empty_gap', none + ': {gap} as a gap', said, filled)
      : !asGap.length ? (one ? d3.llmText('d3.periodgrid.empty_zero', none + ': {zero} is drawn as 0 there', said, filled)
        : d3.llmText('d3.periodgrid.empty_zeros', none + ': {zero} are drawn as 0 there', said, filled))
      : one ? d3.llmText('d3.periodgrid.empty_zero_gap', none + ': {zero} is drawn as 0 there, {gap} as a gap', said, filled)
        : d3.llmText('d3.periodgrid.empty_zeros_gap', none + ': {zero} are drawn as 0 there, {gap} as a gap', said, filled));
  }
  var partial = { first: false, last: false };
  var real = periods.filter(function (p) { return !p.filled; });
  var present = function (list) { return (list || []).filter(function (m) { return idx(m) >= 0; }); };
  var countNames = present(counts);
  var edges = opts.edges === true || opts.edges === 'both' ? ['first', 'last'] : opts.edges === 'first' || opts.edges === 'last' ? [opts.edges] : [];
  var edgeNames = Array.isArray(opts.sums) && present(opts.sums).length ? present(opts.sums) : countNames.length ? countNames
    : cols.filter(function (c) { return c && c.isMeasure && String(c.name).indexOf('__') !== 0 && !rateLike(c); }).map(function (c) { return c.name; });
  var total = function (p, m) {
    var mi = idx(m), s = 0, any = false;
    p.rows.forEach(function (ri) { var x = rows[ri][mi]; if (x !== null && x !== undefined && x !== '' && isFinite(+x)) { s += +x; any = true; } });
    return any ? s : null;
  };
  var wholeDays = grain === 'day' && stamped.every(function (p) { return (p.t - stamped[0].t) % DAY === 0; });
  if (real.length >= 4 && !wholeDays) {
    [['first', real[0], real.slice(1)], ['last', real[real.length - 1], real.slice(0, -1).reverse()]].forEach(function (e) {
      var which = e[0], p = e[1], rest = e[2], says = [], tested = edges.indexOf(which) >= 0 ? edgeNames : countNames;
      tested = tested.filter(function (m) { var v0 = total(p, m); return rest.some(function (q) { var v = total(q, m); return v != null && v !== v0; }); });
      var cut = tested.length > 0 && tested.every(function (m) {
        var near = rest.map(function (q) { return total(q, m); }).filter(function (v) { return v != null; });   // nearest first
        if (near.length < 3) return false;
        var others = near.slice().sort(function (x, y) { return x - y; });
        var typical = others[others.length >> 1], v = total(p, m);
        if (v == null || !(typical > 0) || !(v < typical / 2) || !(v < near[0] / 2)) return false;
        says.push(d3.llmText('d3.periodgrid.held', '{value} {measure} against a typical {typical}', { value: fmtN(v), measure: name(m), typical: fmtN(typical) }));
        return true;
      });
      if (!cut) return;
      partial[which] = true;
      p.partial = true;
      var held = says.reduce(function (a, b) { return d3.llmText('d3.periodgrid.and', '{a} and {b}', { a: a, b: b }); });
      var end = { grain: grain || 'period', date: fmtD(p.t), held: held };
      notes.push(which === 'first' ? d3.llmText('d3.periodgrid.partial_first', 'the first {grain} ({date}) holds {held} - it may be a partial {grain}', end)
        : d3.llmText('d3.periodgrid.partial_last', 'the last {grain} ({date}) holds {held} - it may be a partial {grain}', end));
    });
  }
  if (undated) notes.push(d3.llmText('d3.periodgrid.undated', undated === 1 ? '{count} row without a date is left out' : '{count} rows without a date are left out', { count: fmtN(undated) }, undated));
  var periodOf = function (d) { return d && d.p && typeof d.p === 'object' && 't' in d.p ? d.p : d; };
  var isPartial = function (x) {
    if (x instanceof Date || typeof x === 'number') {
      var tx = +x;
      for (var q = 0; q < periods.length; q++) if (+periods[q].t === tx) return !!periods[q].partial;
      return false;
    }
    var p = periodOf(x);
    return !!(p && p.partial);
  };
  var complete = periods.filter(function (p) { return !p.partial; });
  var partialTag = function (x) { return isPartial(x) ? ' ' + d3.llmText('d3.periodgrid.partial_tag', '(partial {grain})', { grain: grain || 'period' }) : ''; };
  var markPartial = function (sel, pOf) {
    if (!sel || typeof sel.each !== 'function') return sel;
    var of = typeof pOf === 'function' ? pOf : periodOf;
    sel.each(function (d) {
      if (!isPartial(of(d))) return;
      var el = d3.select(this), tag = String(this.tagName || '').toLowerCase();
      el.classed('llm-period-partial', true);
      if (tag === 'text' || tag === 'tspan') { el.attr('font-style', 'italic'); return; }
      var fill = el.attr('fill'), stroke = el.attr('stroke');
      if ((!stroke || stroke === 'none') && fill && fill !== 'none') el.attr('stroke', fill);
      if (!(+el.attr('stroke-width') > 0)) el.attr('stroke-width', 1.5);
      el.attr('stroke-dasharray', '3 2');
      if (fill && fill !== 'none') {
        var fo = el.attr('fill-opacity');
        el.attr('fill-opacity', (fo == null || fo === '' || !isFinite(+fo) ? 1 : +fo) * 0.35);
      }
    });
    return sel;
  };
  periods.forEach(function (q) { q.date = q.t; q.start = q.t; q.key = q.t; });
  return {
    grain: grain, periods: periods, value: value, filled: filled, undated: undated, notes: notes, counts: counts, partial: partial,
    severalRows: severalRows, complete: complete, latestComplete: complete.length ? complete[complete.length - 1] : null,
    firstComplete: complete.length ? complete[0] : null, isPartial: isPartial, partialTag: partialTag, markPartial: markPartial
  };
};
d3.llmPeriodGrain = function (dates) {
  var grid = d3.llmPeriodGrid;      // the answer is the one the grid gives as G.grain
  return grid({ columns: [{ name: 'when', isTemporal: true }], rows: (dates || []).map(function (t) { return [t == null ? null : new Date(t)]; }) }, { time: 'when' }).grain;
};
d3.llmThinPeriods = function (periods, opts) {
  opts = opts || {};
  var list = Array.isArray(periods) ? periods : [];
  var count = typeof opts.count === 'function' ? opts.count
    : function (p) { return p && p.n !== undefined ? p.n : p && p.rows ? p.rows.length : 0; };
  var value = typeof opts.value === 'function' ? opts.value : function (p) { return p ? p.v : null; };
  var N = list.map(function (p) { var c = +count(p); return isFinite(c) && c > 0 ? c : 0; });
  var V = list.map(function (p, i) {
    if (!N[i]) return null;
    var v = value(p);
    return v === null || v === undefined || v === '' || !isFinite(+v) ? null : +v;
  });
  var held = N.filter(function (c) { return c > 0; }).sort(function (a, b) { return a - b; });
  var usual = held.length >= 4 ? held[held.length >> 1] : 0;
  var thinAt = N.map(function (c) { return c > 0 && ((usual >= 5 && c * 5 <= usual) || (usual >= 6 && c <= 2)); });
  var drawn = [], most = 0, thins = 0;
  V.forEach(function (v, i) { if (v !== null) drawn.push(i); });
  thinAt.forEach(function (t, i) { if (t) { thins++; most = Math.max(most, N[i]); } });
  var solid = drawn.filter(function (i) { return !thinAt[i]; });
  var best = function (sign) {
    var at = -1;
    solid.forEach(function (i) { if (at < 0 || sign * V[i] > sign * V[at]) at = i; });
    return at < 0 ? null : list[at];
  };
  var runs = [], steps = [], open = null;
  V.forEach(function (v, i) {
    if (v === null) { open = null; return; }
    if (i > 0 && V[i - 1] !== null && (thinAt[i] || thinAt[i - 1])) steps.push([list[i - 1], list[i]]);
    if (thinAt[i]) { open = null; return; }
    if (!open) { open = []; runs.push(open); }
    open.push(list[i]);
  });
  var head = 0, tail = 0;
  while (head < drawn.length && thinAt[drawn[head]]) head++;
  while (tail < drawn.length - head && thinAt[drawn[drawn.length - 1 - tail]]) tail++;
  var isThin = function (d) {
    var i = list.indexOf(d);
    if (i < 0 && d && typeof d === 'object' && d.p) i = list.indexOf(d.p);
    return i >= 0 && thinAt[i];
  };
  var unit = String(opts.unit || 'period');
  var notes = [];
  if (thins === 1) notes.push(d3.llmText('d3.thin_periods.one', '1 {grain} holds {rows} of a usual {usual} rows: drawn hollow',
    { grain: unit, rows: most, usual: usual }));
  else if (thins > 1) notes.push(d3.llmText('d3.thin_periods.many', '{count} {grain}s hold at most {rows} of a usual {usual} rows each: drawn hollow',
    { count: thins, grain: unit, rows: most, usual: usual }, thins));
  var mark = function (sel, periodOf) {
    if (!sel || typeof sel.each !== 'function') return sel;
    sel.each(function (d) {
      if (!isThin(typeof periodOf === 'function' ? periodOf(d) : d)) return;
      var el = d3.select(this), fill = el.attr('fill'), stroke = el.attr('stroke');
      el.classed('llm-period-thin', true);
      if ((!stroke || stroke === 'none') && fill && fill !== 'none') el.attr('stroke', fill);
      if (!(+el.attr('stroke-width') > 0)) el.attr('stroke-width', 1.5);
      el.attr('fill', 'none').style('pointer-events', 'all');   // a hollow point is still clicked inside
    });
    return sel;
  };
  return {
    usual: usual, isThin: isThin, any: thins > 0, highest: best(1), lowest: best(-1),
    first: solid.length ? list[solid[0]] : null, last: solid.length ? list[solid[solid.length - 1]] : null,
    runs: runs, steps: steps, head: head, tail: tail, notes: notes, mark: mark
  };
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
  var PARAM_NAME = '';      // KNOB PARAMETER directive's column, or '' when none resolved
  var TARGET_NAME = 'RevenueTarget';     // REFERENCE SCALE directive's reference column, or ''
  var NAMED_DATE = '';
  var START = 'auto';
  var W = options.width, H = options.height;
  var FS = Math.max(TYPE_FLOOR, Math.min(14, Math.min(W, H) / 55));
  var SUB_FS = Math.max(TYPE_FLOOR, FS * 0.9), SMALL_FS = Math.max(TYPE_FLOOR, FS * 0.85);
  var CAP_FS = Math.max(TYPE_FLOOR, FS * 0.8), NOTE_FS = Math.max(TYPE_FLOOR, FS * 0.78);
  var fg = options.themeFg || 'currentColor';
  var accent = options.themeAccent || fg;
  var BG = options.themeBg || options.backgroundColor || '#ffffff';   // a hollow point covers the lines behind it
  var pal = [d3.llmThemeColors(options).scaleEnd()];
  var loc = options.cultureCode || 'en-US';
  var nf = new Intl.NumberFormat(loc, { notation: 'compact', maximumSignificantDigits: 3 });
  var rateDigits = 1;   // two where the rates themselves are small: a day's
  var pf = function (r, digits) {
    return (r >= 0 ? '+' : '-') + new Intl.NumberFormat(loc, { maximumFractionDigits: digits || rateDigits }).format(Math.abs(r) * 100) + '%';
  };
  var svg = d3.select(container).append('svg').attr('width', W).attr('height', H);
  var NEEDS = 'What-if projection requires a date axis with at least 6 periods and one measure.';
  function emptyFrame(msg) {
    svg.append('rect').attr('x', 0.5).attr('y', 0.5).attr('width', W - 1).attr('height', H - 1)
      .attr('fill', 'none').attr('stroke', fg).attr('stroke-opacity', 0.25);
    svg.append('text').attr('x', W / 2).attr('y', H / 2).attr('text-anchor', 'middle')
      .attr('font-size', FS).attr('fill', fg).text(msg);
  }
  var cols = data.columns || [], rows = data.rows || [];
  var idx = function (n) { return data.columns.findIndex(function (c) { return c.name === n; }); };
  var ciRow = idx('__rowIdx__');
  var ciTime = -1, ciCat = -1, meas = [];
  cols.forEach(function (c, i) {
    if (c.name === '__rowIdx__' || c.name.indexOf('__geo') === 0) return;
    if (c.isMeasure) { meas.push(i); return; }
    if (ciTime < 0 && (c.isTemporal || c.dataType === 'DateTime')) { ciTime = i; return; }
    if (ciCat < 0) ciCat = i;
  });
  var ciParam = PARAM_NAME ? idx(PARAM_NAME) : -1;
  var ciTarget = TARGET_NAME ? idx(TARGET_NAME) : -1;
  var ciVal = -1;
  for (var mi = 0; mi < meas.length; mi++) {
    if (meas[mi] !== ciParam && meas[mi] !== ciTarget) { ciVal = meas[mi]; break; }
  }
  if (ciTime < 0 || ciVal < 0) throw new Error('INVALID:' + NEEDS);
  if (!rows.length) { emptyFrame(options.noDataText || d3.llmText('d3.projection.no_data', 'No data')); return; }
  var noValue = function (v) { return v == null || String(v).trim() === ''; };
  var asDate = function (v) { return (v instanceof Date) ? v : new Date(noValue(v) ? NaN : v); };
  var num = function (v) { var n = noValue(v) ? NaN : +v; return isFinite(n) ? n : null; };
  var paramVal = null, paramNote = '';
  if (ciParam >= 0) {
    var seen = [];
    rows.forEach(function (r) { var v = num(r[ciParam]); if (v !== null && seen.indexOf(v) < 0) seen.push(v); });
    if (seen.length === 1) paramVal = seen[0];
    else paramNote = d3.llmText('d3.projection.param_varies', '{name} no longer holds one value, so the slider sets the rate', { name: PARAM_NAME });
  }
  var catVals = [];
  if (ciCat >= 0) {
    rows.forEach(function (r) { var k = String(r[ciCat]); if (catVals.indexOf(k) < 0) catVals.push(k); });
    if (catVals.length > 4) { ciCat = -1; catVals = []; }
  }
  var aggMode = String(options.aggregation || '').toLowerCase();
  var intensive = aggMode === 'average' || aggMode === 'avg' || aggMode === 'mean' || aggMode === 'median';
  var combine = function (vals) {
    if (!vals.length) return null;
    if (aggMode === 'average' || aggMode === 'avg' || aggMode === 'mean') return d3.mean(vals);
    if (aggMode === 'median') return d3.median(vals);
    if (aggMode === 'min') return d3.min(vals);
    if (aggMode === 'max') return d3.max(vals);
    if (aggMode === 'count') return vals.length;
    if (aggMode === 'distinct') return new Set(vals).size;
    return d3.sum(vals);
  };
  var stamps = [];
  var undated = 0;
  rows.forEach(function (r) { var d = asDate(r[ciTime]); if (!isNaN(+d)) stamps.push(+d); else if (num(r[ciVal]) !== null) undated++; });
  if (!stamps.length) { emptyFrame(d3.llmText('d3.projection.needs', NEEDS)); return; }
  var distinctStamps = stamps.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
  var kf = null, grainName;
  if (distinctStamps.length > 200) {
    kf = d3.llmKeyframes(rows, { time: function (r) { return r[ciTime]; }, maxIdeal: 200, aggregation: options.aggregation });
    grainName = grainOfKey(kf.keys[0]);
  } else {
    grainName = inferGrain(distinctStamps);
  }
  function grainOfKey(k) {
    k = String(k);
    if (/^\d{4}-\d{2}-\d{2}$/.test(k)) return 'day';
    if (/^\d{4}-W\d{2}$/.test(k)) return 'week';
    if (/^\d{4}-\d{2}$/.test(k)) return 'month';
    if (/^\d{4}-Q\d$/.test(k)) return 'quarter';
    if (/^\d{4}$/.test(k)) return 'year';
    if (/^\d{4}s$/.test(k)) return 'decade';
    return 'period';
  }
  function dateOfKey(k) {
    k = String(k); var y = +k.slice(0, 4);
    if (/^\d{4}-\d{2}-\d{2}$/.test(k)) return new Date(Date.UTC(y, +k.slice(5, 7) - 1, +k.slice(8, 10)));
    if (/^\d{4}-W\d{2}$/.test(k)) { var j4 = Date.UTC(y, 0, 4); return new Date(j4 - ((new Date(j4).getUTCDay() + 6) % 7) * 864e5 + (+k.slice(6, 8) - 1) * 6048e5); }   // an ISO week's Monday, as d3.llmKeyframes keys it
    if (/^\d{4}-\d{2}$/.test(k)) return new Date(Date.UTC(y, +k.slice(5, 7) - 1, 1));
    if (/^\d{4}-Q\d$/.test(k)) return new Date(Date.UTC(y, (+k.slice(6, 7) - 1) * 3, 1));
    return new Date(Date.UTC(y, 0, 1));
  }
  function inferGrain(sorted) {
    var g = d3.llmPeriodGrain(sorted) || 'period';
    return g === 'day' && shortestStep(sorted) > 5.5 * 864e5 ? 'week' : g;
  }
  function shortestStep(sorted) { return d3.min(d3.pairs(sorted), function (p) { return p[1] - p[0]; }) || 0; }
  function stepDate(from, k) {
    var d = new Date(+from);
    if (grainName === 'day') return d3.utcDay.offset(d, k);
    if (grainName === 'week') return d3.utcWeek.offset(d, k);
    if (grainName === 'month' || grainName === 'quarter') {
      var ahead = d.getUTCMonth() + (grainName === 'month' ? k : k * 3), y = d.getUTCFullYear();
      d.setUTCFullYear(y, ahead, Math.min(d.getUTCDate(), new Date(Date.UTC(y, ahead + 1, 0)).getUTCDate()));
      return d;
    }
    if (grainName === 'year') return d3.utcYear.offset(d, k);
    if (grainName === 'decade') return d3.utcYear.offset(d, k * 10);
    var step = distinctStamps.length > 1 ? (distinctStamps[distinctStamps.length - 1] - distinctStamps[0]) / (distinctStamps.length - 1) : 86400000;
    return new Date(+from + step * k);
  }
  var labelOf = function (d) {
    if (grainName === 'decade') return (Math.floor(d.getUTCFullYear() / 10) * 10) + 's';
    if (grainName === 'year') return String(d.getUTCFullYear());
    if (grainName === 'quarter') return d.getUTCFullYear() + '-Q' + (Math.floor(d.getUTCMonth() / 3) + 1);
    if (grainName === 'month') return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
    return d.toISOString().slice(0, 10);
  };
  var sayWhen = function (d) {
    if (grainName !== 'month' && grainName !== 'day' && grainName !== 'week') return labelOf(d);
    var how = grainName === 'month' ? { year: 'numeric', month: 'short' } : { year: 'numeric', month: 'short', day: 'numeric' };
    how.timeZone = 'UTC';
    try { return new Intl.DateTimeFormat(loc, Object.assign({ timeZone: 'UTC' }, how)).format(d); } catch (eS) { return labelOf(d); }
  };
  var periodKey = kf
    ? function (r) { return kf.frameOf(r); }
    : function (r) { var d = asDate(r[ciTime]); return isNaN(+d) ? null : +d; };
  var periodWhen = kf
    ? function (k) { return dateOfKey(kf.keys[k]); }
    : function (k) { return new Date(k); };
  var byPeriod = new Map();
  rows.forEach(function (r, ri) {
    var key = periodKey(r); if (key === null || key === undefined) return;
    var v = num(r[ciVal]); if (v === null) return;
    if (!byPeriod.has(key)) byPeriod.set(key, { when: periodWhen(key), vals: [], idx: [], stamps: new Set() });
    var slot = byPeriod.get(key);
    slot.vals.push(v);
    slot.stamps.add(+asDate(r[ciTime]));
    slot.idx.push(ciRow >= 0 ? r[ciRow] : ri);
  });
  var periods = Array.from(byPeriod.values()).sort(function (a, b) { return +a.when - +b.when; });
  var T = periods.map(function (p) { return p.when; });
  var A = periods.map(function (p) { return combine(p.vals); });
  var n = A.length;
  if (n < 6) { emptyFrame(d3.llmText('d3.projection.needs', NEEDS)); return; }
  var fill = periods.map(function (p) { return kf ? p.stamps.size : p.vals.length; });
  var mid = fill.slice(1, n - 1).sort(function (a, b) { return a - b; });
  var fullSize = mid.length ? mid[Math.floor(mid.length / 2)] : 0;
  var partialLast = fullSize >= 2 && fill[n - 1] < fullSize * 0.8;
  var partialFirst = fullSize >= 2 && fill[0] < fullSize * 0.8;
  var rowsOf = function (p) { return p.vals.length; };
  var thin = intensive ? d3.llmThinPeriods(periods, { count: rowsOf, value: function () { return 0; }, unit: grainName }) : null;
  var asideLast = Math.max(partialLast ? 1 : 0, thin ? thin.tail : 0), asideFirst = Math.max(partialFirst ? 1 : 0, thin ? thin.head : 0);
  if (n - asideLast - asideFirst < 5) { asideLast = 0; asideFirst = 0; }
  partialLast = asideLast > 0; partialFirst = asideFirst > 0;
  var aN = n - 1 - asideLast, a0 = asideFirst;   // the anchor, and where the history's rate starts
  var setAside = function (when) { return +when > +T[aN] || +when < +T[a0]; };
  var thinAt = {}, thinMid = 0, thinMost = 0;
  if (thin) periods.forEach(function (p, i) {
    if (!thin.isThin(p)) return;
    thinAt[+p.when] = true;
    if (i >= a0 && i <= aN) { thinMid++; thinMost = Math.max(thinMost, rowsOf(p)); }
  });
  var isHollow = function (d) { return setAside(d.when) || thinAt[+d.when] === true; };
  var series = [];
  if (ciCat >= 0) {
    var catColour = d3.llmThemeColors(options).categories(catVals);   // by value, never by position
    catVals.forEach(function (cv, si) {
      var pts = [];
      periods.forEach(function (p, pi) {
        var vals = [], ids = [];
        rows.forEach(function (r, ri) {
          if (String(r[ciCat]) !== cv) return;
          var k = periodKey(r); if (k === null || k === undefined || +periodWhen(k) !== +p.when) return;
          var v = num(r[ciVal]); if (v === null) return;
          vals.push(v); ids.push(ciRow >= 0 ? r[ciRow] : ri);
        });
        if (vals.length) pts.push({ when: p.when, v: combine(vals), idx: ids });
      });
      if (pts.length) series.push({ name: cv, color: catColour(cv), pts: pts });
    });
  } else {
    series.push({
      name: cols[ciVal].name, color: pal[0],
      pts: periods.map(function (p) { return { when: p.when, v: combine(p.vals), idx: p.idx }; }),
    });
  }
  var totalLine = null;
  if (ciCat >= 0 && series.length > 1) {
    totalLine = {
      name: !intensive ? d3.llmText('d3.keyframes.agg.sum', 'Total')
        : aggMode === 'median' ? d3.llmText('d3.keyframes.agg.median', 'Median') : d3.llmText('d3.keyframes.agg.average', 'Average'),
      pts: periods.map(function (p, pi) { return { when: p.when, v: A[pi] }; }),
    };
  }
  var targetVal = null, targetAsOf = '';
  if (ciTarget >= 0) {
    var tvals = [];
    rows.forEach(function (r) { var v = num(r[ciTarget]); if (v !== null) tvals.push(v); });
    var uniq = tvals.filter(function (v, i, a) { return a.indexOf(v) === i; });
    if (uniq.length === 1) targetVal = uniq[0];
    else if (tvals.length) {
      var lastWhen = +T[n - 1], lastVals = [];
      rows.forEach(function (r) { if (+asDate(r[ciTime]) === lastWhen) { var v = num(r[ciTarget]); if (v !== null) lastVals.push(v); } });
      if (lastVals.length) { targetVal = combine(lastVals); targetAsOf = d3.llmText('d3.projection.as_of', ' as of {date}', { date: labelOf(T[n - 1]) }); }
    }
  }
  var gr = d3.llmGrowthRate({ values: A, dates: T, grain: grainName, from: a0, to: aN, start: START, pct: pf, num: function (v) { return nf.format(v); }, label: labelOf });
  var g = gr.rate, seasonal = gr.seasonal, SEASON = gr.season, base = gr.base, fitAt = gr.at, startMode = gr.start, rateNote = gr.note;
  svg.attr('data-projection-start', startMode);
  var basis = 'last';
  function valueAt(r, k) {
    if (!seasonal || basis !== 'seasonal') return base * Math.pow(1 + r, k);
    return A[aN - SEASON + ((k - 1) % SEASON) + 1] * Math.pow(1 + r, SEASON * Math.ceil(k / SEASON));
  }
  var hMax = Math.max(2, Math.min(60, 2 * n));
  var hMin = 1;
  while (hMin < hMax - 1 && +stepDate(T[aN], hMin) < +T[n - 1]) hMin++;
  var most = aN;
  while (most > hMin && +stepDate(T[aN], most) - +T[aN] > 1.02 * (+T[aN] - +T[0])) most--;
  var far = gr.reach(Math.max(hMin, Math.min(12, most)), most, hMin), lo = far.lo, hi = far.hi, rateStep = far.step;
  rateDigits = rateStep < 0.001 ? 2 : 1;
  lo = g - Math.round((g - lo) / rateStep) * rateStep;
  var pastCross = null, atTarget = false;
  if (targetVal !== null) {
    var sideOf = function (v) { return v > targetVal ? 1 : (v < targetVal ? -1 : 0); };
    var nowSide = sideOf(A[aN]);
    if (nowSide === 0) atTarget = true;
    else {
      var lastOther = -1;
      for (var hk = 0; hk < aN; hk++) if (A[hk] !== null && sideOf(A[hk]) !== nowSide) lastOther = hk;
      if (lastOther >= 0) pastCross = { when: T[lastOther + 1], v: A[lastOther + 1] };
    }
  }
  function project(r, Hh) {
    var pts = [], flatPts = [];
    for (var k = 1; k <= Hh; k++) {
      pts.push({ k: k, when: stepDate(T[aN], k), v: valueAt(r, k) });
      flatPts.push({ when: stepDate(T[aN], k), v: valueAt(0, k) });
    }
    var cross = null;
    if (targetVal !== null && pts.length && !pastCross && !atTarget) {
      var up = targetVal > base;
      for (var j = 0; j < pts.length; j++) {
        if (up ? pts[j].v >= targetVal : pts[j].v <= targetVal) { cross = pts[j]; break; }
      }
    }
    return { pts: pts, end: pts.length ? pts[pts.length - 1].v : base, flat: flatPts.length ? flatPts[flatPts.length - 1].v : base, flatPts: flatPts, cross: cross };
  }
  var named = null;
  if (NAMED_DATE) {
    var nd = asDate(NAMED_DATE);
    if (!isNaN(nd.getTime())) {
      var kN = 0;
      while (kN < 600 && stepDate(T[aN], kN + 1) <= nd) kN++;
      if (kN > 0) named = { k: kN, when: stepDate(T[aN], kN) };
      else {
        var hN = -1;
        for (var q = 0; q < n; q++) if (T[q] <= nd && A[q] !== null) hN = q;
        if (hN >= 0) named = { k: 0, when: T[hN], v: A[hN] };
      }
    }
  }
  var namedValue = function (r) { return !named ? null : (named.k === 0 ? named.v : valueAt(r, named.k)); };
  var knobRows = seasonal ? 3 : 2;   // the basis toggle's row, only where a seasonal projection is possible
  var STRIP_Y = FS * 1.6;
  var STRIP_H = knobRows * FS * 2.6 + FS * 1.2;
  var mL = FS * 4.2, basisChoices = [
    { value: 'last', label: d3.llmText('d3.projection.basis_last', 'From the last {grain}', { grain: grainName }) },
    { value: 'seasonal', label: d3.llmText('d3.projection.basis_seasonal', 'Same {grain} last year', { grain: grainName }) }];
  if (seasonal) {
    var basisSize = d3.llmSegmented.measure({ choices: basisChoices, fontSize: FS, maxWidth: W - mL - 4 });
    STRIP_H += (basisSize.rows - 1) * (basisSize.height + 2) / basisSize.rows;
  }
  var READ_Y = STRIP_Y + STRIP_H;
  var READ_H = FS * 2.7 + CAP_FS * 0.55 + 2;
  var targetForms = TARGET_NAME ? [TARGET_NAME + targetAsOf, TARGET_NAME, d3.llmText('d3.projection.target_as_of', 'target{as_of}', { as_of: targetAsOf }), d3.llmText('d3.projection.target', 'target')] : [];
  var targetNeed = 0;
  if (TARGET_NAME) {
    var tProbe = svg.append('text').attr('font-size', NOTE_FS).text(targetForms[0]);
    try { targetNeed = tProbe.node().getComputedTextLength(); } catch (e) { targetNeed = 0; }
    if (!(targetNeed > 0)) targetNeed = d3.llmSlider.textWidth(targetForms[0], NOTE_FS);
    tProbe.remove();
  }
  var AXIS_BAND = 9 + CAP_FS * 1.3;
  var mB;
  var mR = TARGET_NAME ? Math.max(FS * 7.5, Math.min(W * 0.25, targetNeed + FS * 0.8)) : FS * 2.5;
  var plotY = READ_Y + READ_H;
  var caps = [];
  if (kf) caps.push(intensive ? d3.llmText('d3.projection.bucketed_avg', '{rows} rows bucketed to {periods} {grain} averages', { rows: stamps.length, periods: periods.length, grain: grainName })
    : d3.llmText('d3.projection.bucketed_total', '{rows} rows bucketed to {periods} {grain} totals', { rows: stamps.length, periods: periods.length, grain: grainName }));
  if (ciCat >= 0 && series.length > 1) caps.push(intensive ? d3.llmText('d3.projection.readouts_avg', 'readouts are the per-{grain} average across {count} series', { grain: grainName, count: series.length })
    : d3.llmText('d3.projection.readouts_total', 'readouts are the per-{grain} total across {count} series', { grain: grainName, count: series.length }));
  if (undated) caps.push(d3.llmText('d3.periodgrid.undated', undated === 1 ? '{count} row without a date is left out' : '{count} rows without a date are left out', { count: new Intl.NumberFormat(loc).format(undated) }, undated));
  if (paramNote) caps.push(paramNote);
  else if (rateNote) caps.push(rateNote);
  if (asideLast > 1) caps.push(d3.llmText('d3.projection.thin_last', 'the last {count} {grain}s with rows hold at most {fill} each, against a usual {full} - projected from {anchor}', { count: asideLast, grain: grainName, fill: d3.max(periods.slice(aN + 1), function (p) { return p.vals.length; }), full: thin.usual, anchor: labelOf(T[aN]) }, asideLast));
  else if (partialLast) caps.push(kf ? d3.llmText('d3.projection.partial_last_dates', 'the last {grain} ({date}) holds {fill} of about {full} dates - projected from {anchor}', { grain: grainName, date: labelOf(T[n - 1]), fill: fill[n - 1], full: fullSize, anchor: labelOf(T[aN]) })
    : d3.llmText('d3.projection.partial_last_rows', 'the last {grain} ({date}) holds {fill} of about {full} rows - projected from {anchor}', { grain: grainName, date: labelOf(T[n - 1]), fill: fill[n - 1], full: fullSize, anchor: labelOf(T[aN]) }));
  if (asideFirst > 1) caps.push(d3.llmText('d3.projection.thin_first', 'the first {count} {grain}s with rows hold at most {fill} each, against a usual {full} - the historical rate starts after them', { count: asideFirst, grain: grainName, fill: d3.max(periods.slice(0, a0), function (p) { return p.vals.length; }), full: thin.usual }, asideFirst));
  else if (partialFirst) caps.push(kf ? d3.llmText('d3.projection.partial_first_dates', 'the first {grain} holds {fill} of about {full} dates - the historical rate starts after it', { grain: grainName, fill: fill[0], full: fullSize })
    : d3.llmText('d3.projection.partial_first_rows', 'the first {grain} holds {fill} of about {full} rows - the historical rate starts after it', { grain: grainName, fill: fill[0], full: fullSize }));
  if (thinMid) caps.push(asideLast || asideFirst
    ? (thinMid === 1 ? d3.llmText('d3.thin_periods.other_one', '1 other {grain} holds {rows} of a usual {usual} rows: drawn hollow', { grain: grainName, rows: thinMost, usual: thin.usual })
      : d3.llmText('d3.thin_periods.other_many', '{count} other {grain}s hold at most {rows} of a usual {usual} rows each: drawn hollow', { count: thinMid, grain: grainName, rows: thinMost, usual: thin.usual }, thinMid))
    : thin.notes[0]);
  var nWarn = (partialLast ? 1 : 0) + (partialFirst ? 1 : 0) + (thinMid ? 1 : 0);
  if (nWarn) caps = caps.slice(caps.length - nWarn).concat(caps.slice(0, caps.length - nWarn));
  var hasLegend = ciCat >= 0 && series.length > 1, LEG_BAND = hasLegend ? FS * 1.8 : 0;   // the legend's own line, under the notes
  var capNotes = d3.llmFoldNotes(svg, { container: container, notes: caps, marks: nWarn, width: W - mL - FS * 0.5, room: H - plotY - AXIS_BAND - LEG_BAND,
    frame: H, minPlot: FS * 6, fontSize: CAP_FS, fill: fg, background: BG });
  mB = AXIS_BAND + LEG_BAND + capNotes.height;
  var plotH = Math.max(FS * 6, H - plotY - mB);
  var plotW = Math.max(FS * 8, W - mL - mR);
  var strip = svg.append('g').attr('class', 'lch-knobs');
  var readG = svg.append('g').attr('class', 'lch-readouts');
  var plot = svg.append('g').attr('transform', 'translate(' + mL + ',' + plotY + ')');
  var rate = paramVal !== null ? paramVal : g;
  var horizon = paramVal === null ? far.h : Math.max(hMin, Math.min(12, n));
  hMax = Math.max(hMax, Math.min(2 * horizon, 2 * n));
  var horizonShort = false;   // the readout's words, or its count alone when the strip has no room for them (set below, by measurement)
  var horizonFmt = function (v) { v = Math.round(v); return horizonShort ? String(v) : d3.llmText('d3.projection.periods', v === 1 ? '{count} {grain}' : '{count} {grain}s', { count: v, grain: grainName }, v); };
  var histWord = 'historical: ';
  var rateFmt = function (v) { return histWord && Math.abs(v - g) < rateStep / 2 ? d3.llmText('d3.projection.historical_rate', 'historical: {rate}', { rate: pf(v) }) : pf(v); };
  var rateLabel = d3.llmText('d3.projection.growth_per', 'growth per {grain}', { grain: grainName });
  var tw = d3.llmSlider.textWidth;
  var labelW = Math.max(tw(rateLabel, SUB_FS), tw(d3.llmText('d3.projection.horizon', 'horizon'), SUB_FS));
  var stepperW = Math.max(20, Math.round(FS * 1.5)) + FS * 1.1;            // a [-] or [+] box and its gaps
  var RESET_TXT = d3.llmText('d3.projection.reset', 'reset');
function pillTextW(t) { var pr = svg.append('text').attr('font-size', SMALL_FS).attr('visibility', 'hidden').text(t), w = 0; try { w = pr.node().getComputedTextLength(); } catch (eW) { w = 0; } pr.remove(); return w > 0 ? w : String(t).length * SMALL_FS * 0.6; }   // a pill measures its word: a translation is longer than the English
var resetW = Math.max(20, FS * 3.2, pillTextW(RESET_TXT) + FS * 0.2), resetH = Math.max(20, FS * 2.2);
  var resetLeft = W - FS * 0.6 - resetW;                                   // the pill sits top-right
  var kx = mL + labelW + stepperW;
  var readoutW = Math.max(tw(rateFmt(g), SUB_FS), tw(horizonFmt(hMax), SUB_FS));
  if (resetLeft - FS - readoutW - stepperW - kx < FS * 5) {                // no room for the word beside a floor-width track
    histWord = '';
    readoutW = Math.max(tw(rateFmt(g), SUB_FS), tw(horizonFmt(hMax), SUB_FS));
  }
  var rateReadW = paramVal === null ? tw(rateFmt(g), SUB_FS) : 0;
  var kwFloor = kx + FS * 5 + stepperW + rateReadW + FS * 0.5 > resetLeft ? FS * 3 : FS * 5;
  var kw = Math.max(kwFloor, Math.min(FS * 14, plotW * 0.42, resetLeft - FS - readoutW - stepperW - kx));
  if (kx + kw + stepperW + tw(horizonFmt(hMax), SUB_FS) > W - FS * 0.6) horizonShort = true;
  var ky = STRIP_Y + FS * 0.9;
  var sRate = null;
  if (paramVal === null) {
    sRate = d3.llmSlider(svg, {
      container: container, options: options, key: 'rate', domain: [lo, hi], step: rateStep,
      'default': g, x: kx, y: ky, width: kw, fontSize: FS, label: rateLabel, labelRoom: labelW + FS * 0.5,
      format: rateFmt,
      onChange: function (v, phase) { rate = v; if (phase !== 'init') repaint(); },
    });
  } else {
    strip.append('text').attr('class', 'lch-param').attr('x', mL).attr('y', ky + FS * 0.35)
      .attr('font-size', SUB_FS).attr('fill', fg)
      .text(d3.llmText('d3.projection.rate_from', 'rate from {name}: {rate}', { name: PARAM_NAME, rate: pf(paramVal) }));
  }
  var sHor = d3.llmSlider(svg, {
    container: container, options: options, key: 'horizon', domain: [hMin, hMax], step: 1,
    'default': horizon, x: kx, y: ky + FS * 2.6, width: kw,
    fontSize: FS, label: d3.llmText('d3.projection.horizon', 'horizon'), labelRoom: labelW + FS * 0.5, format: horizonFmt,
    onChange: function (v, phase) { horizon = Math.round(v); if (phase !== 'init') repaint(); },
  });
  if (seasonal) {
    d3.llmSegmented(svg, {
      container: container, options: options, key: 'basis', 'default': 'last',
      choices: basisChoices,
      x: mL, y: ky + FS * 5.2, fontSize: FS,
      onChange: function (v, phase) { basis = v === 'seasonal' ? 'seasonal' : 'last'; if (phase !== 'init') repaint(); },
    });
  }
  var resetY = ky;
  var reset = svg.append('g').attr('class', 'lch-reset lch-control').attr('aria-label', RESET_TXT).attr('cursor', 'pointer')
    .on('click', function () { if (sRate) sRate.reset(); sHor.reset(); });
  d3.llmFade.outline(d3.llmFade.crisp(reset.append('rect'), resetLeft, resetY - resetH / 2, resetW, resetH), fg, options).attr('rx', 3);
  reset.append('text').attr('x', resetLeft + resetW / 2).attr('y', resetY + FS * 0.35).attr('text-anchor', 'middle')
    .attr('font-size', SMALL_FS).attr('fill', fg).text(RESET_TXT);
  var tileW = plotW / 3, tileLabels = [];
  function tile(i, label) {
    var gg = readG.append('g').attr('transform', 'translate(' + (mL + i * tileW) + ',' + (READ_Y + FS * 1.1) + ')');
    tileLabels[i] = gg.append('text').attr('font-size', NOTE_FS).attr('fill', fg).attr('fill-opacity', d3.llmFade.text(fg, options, 0.7)).text(label);
    return gg.append('text').attr('y', FS * 1.25).attr('font-size', FS * 1.05).attr('fill', fg);
  }
  var GRAIN_SHORT = { day: 'd', week: 'wk', month: 'mo', quarter: 'qtr', year: 'yr', decade: 'decades' };
  function fitTile(t, forms) {
    t.selectAll('title').remove();
    for (var k = 0; k < forms.length; k++) {
      d3.llmFitLabel(t, tileW - FS * 0.5, { pad: 0, text: forms[k], overflow: 'drop' });
      if (t.text()) break;
    }
    if (!t.text()) d3.llmFitLabel(t, tileW - FS * 0.5, { pad: 0, text: forms[forms.length - 1], shrinkTo: TYPE_FLOOR, overflow: 'drop' });
    if (t.text() !== forms[0]) t.append('title').text(forms[0]);
  }
  var tileEnd = tile(0, named ? (named.k === 0 ? d3.llmText('d3.projection.date_actual', '{date} (actual)', { date: labelOf(named.when) }) : labelOf(named.when)) : d3.llmText('d3.projection.end_value', 'end value'));
  var tileFlat = tile(1, d3.llmText('d3.projection.vs_flat', 'vs flat'));
  function targetLabel(n) {
    var s = String(n == null ? '' : n).normalize('NFD').split('').filter(function (ch) { var c = ch.charCodeAt(0); return c < 0x300 || c > 0x36f; }).join('');
    var words = s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').toLowerCase().split(/[^a-z]+/);
    var said = words.some(function (w) { return /^(target|goal|quota|budget|plan)s?$/.test(w); })
      || /(target|goal|quota|budget|plan)s?$/.test(s.toLowerCase().replace(/[^a-z]+/g, ''));
    return said ? n : d3.llmText('d3.projection.target_named', 'target {name}', { name: n });
  }
  var tileTarget = tile(2, targetVal === null ? d3.llmText('d3.projection.target', 'target') : targetLabel(TARGET_NAME));
  var x = d3.scaleUtc().range([0, plotW]);
  var y = d3.scaleLinear().range([plotH, 0]);
  var xAxisG = plot.append('g').attr('class', 'lch-x').attr('color', fg).attr('transform', 'translate(0,' + plotH + ')');
  var yAxisG = plot.append('g').attr('class', 'lch-y').attr('color', fg);
  var flatPath = plot.append('path').attr('class', 'lch-flat').attr('fill', 'none')
    .attr('stroke', fg).attr('stroke-opacity', 0.28).attr('stroke-width', 1).attr('stroke-dasharray', '2 3');
  var targetG = plot.append('g').attr('class', 'lch-target');
  var actualG = plot.append('g').attr('class', 'lch-actual');
  var trendPath = startMode === 'trend' ? plot.append('path').attr('class', 'lch-trend').attr('fill', 'none')
    .attr('stroke', fg).attr('stroke-opacity', 0.55).attr('stroke-width', 1.5).attr('stroke-dasharray', '6 3') : null;
  if (trendPath) trendPath.append('title').text(d3.llmText('d3.projection.trend_line', 'trend line'));
  var projPath = plot.append('path').attr('class', 'lch-proj').attr('fill', 'none')
    .attr('stroke', totalLine ? fg : series[0].color).attr('stroke-opacity', 0.6).attr('stroke-width', 2)
    .attr('stroke-dasharray', '5 4');
  var crossMark = plot.append('circle').attr('class', 'lch-cross').attr('r', 0).attr('fill', 'none')
    .attr('stroke', accent).attr('stroke-width', 2);
  var projLabel = plot.append('text').attr('class', 'lch-proj-label')
    .attr('font-size', SMALL_FS).attr('fill', fg).attr('fill-opacity', d3.llmFade.text(fg, options, 0.85));
  capNotes.draw(mL, plotY + plotH + AXIS_BAND);
  var line = d3.line().x(function (d) { return x(d.when); }).y(function (d) { return y(d.v); });
  var ownStep = kf ? 0 : shortestStep(distinctStamps);
  var historyLine = function (pts) {
    var gappy = grainName === 'week' || grainName === 'month' || grainName === 'quarter' || grainName === 'year' || grainName === 'decade';
    var out = [];
    pts.forEach(function (d, i) {
      if (gappy && i > 0) {
        var prev = +pts[i - 1].when, next = +stepDate(pts[i - 1].when, 1);
        if (+d.when > prev + 1.5 * Math.max(next - prev, ownStep)) out.push({ when: d.when, v: null });
      }
      out.push(d);
    });
    return d3.line().defined(function (d) { return d.v !== null && d.v !== undefined; })
      .x(function (d) { return x(d.when); }).y(function (d) { return y(d.v); })(out);
  };
  var tip = options.allowTooltips === false ? null : d3.llmTooltip(container);
  var totalPath = totalLine ? actualG.append('path').attr('class', 'lch-total').attr('fill', 'none').attr('stroke', fg)
    .attr('stroke-opacity', 0.5).attr('stroke-width', 2.5) : null;
  var overG = plot.append('g').attr('class', 'lch-points');
  series.forEach(function (s) {
    var sg = actualG.append('g');
    s.path = sg.append('path').attr('fill', 'none').attr('stroke', s.color).attr('stroke-width', 2);
    var og = overG.append('g');
    s.partPath = og.append('path').attr('fill', 'none').attr('stroke', s.color)
      .attr('stroke-width', 1).attr('stroke-dasharray', '1.5 2.5');
    s.dots = og.append('g');
  });
  function drawMarks() {
    var showDots = periods.length <= 120;
    var hollowR = Math.max(2, FS * 0.24);
    var spaced = function (pts) {
      var out = [], room = 2 * hollowR + 2.5;
      pts.forEach(function (d, i) {
        var clear = !out.length || x(d.when) - x(out[out.length - 1].when) >= room;
        if (!clear && i === pts.length - 1 && out.length > 1) { out.pop(); clear = true; }
        if (clear) out.push(d);
      });
      return out;
    };
    if (totalPath) totalPath.attr('d', historyLine(totalLine.pts.filter(function (d) {
      return !setAside(d.when);
    })));
    series.forEach(function (s) {
      var isPartial = function (d) { return setAside(d.when); };
      var fullPts = s.pts.filter(function (d) { return !isPartial(d); });
      s.path.attr('d', historyLine(fullPts));
      var edges = [];
      for (var ei = 1; ei < s.pts.length; ei++) if (isPartial(s.pts[ei - 1]) || isPartial(s.pts[ei])) edges.push([s.pts[ei - 1], s.pts[ei]]);
      s.partPath.attr('d', edges.map(function (e) { return historyLine(e) || ''; }).join(''));
      var sel = s.dots.selectAll('circle').data(showDots ? s.pts : spaced(s.pts.filter(isHollow)));
      sel.exit().remove();
      var ent = sel.enter().append('circle').attr('class', 'd3-mark');
      ent.merge(sel)
        .attr('class', 'd3-mark').attr('r', function (d) { return isHollow(d) ? hollowR : Math.max(2, FS * 0.28); })
        .attr('cx', function (d) { return x(d.when); })
        .attr('cy', function (d) { return y(d.v); })
        .attr('fill', function (d) { return isHollow(d) ? BG : s.color; })
        .attr('stroke', s.color).attr('stroke-width', function (d) { return isHollow(d) ? 1.5 : 0; })
        .style('pointer-events', 'all')
        .attr('data-row-idx', function (d) { return d.idx.join(','); })
        .attr('aria-label', function (d) { return s.name + ' ' + sayWhen(d.when) + ': ' + nf.format(d.v); })
        .style('cursor', 'pointer')
        .on('mouseover', function (e, d) { if (tip) tip.show(s.name + ' ' + labelOf(d.when) + ': ' + nf.format(d.v), e); })
        .on('mousemove', function (e) { if (tip) tip.move(e); })
        .on('mouseout', function () { if (tip) tip.hide(); });
      s.path.attr('class', showDots ? null : 'd3-mark').attr('aria-label', showDots ? null : s.name)
        .attr('data-row-idx', showDots ? null : s.pts.reduce(function (acc, p) { return acc.concat(p.idx); }, []).join(','));
    });
  }
  if (hasLegend) {
    var legend = svg.append('g').attr('class', 'lch-legend');
    var slots = series.length + (totalLine ? 1 : 0);
    series.forEach(function (s, i) {
      var lx = mL + i * (plotW / slots);
      var lg = legend.append('g').attr('transform', 'translate(' + lx + ',' + (H - FS * 0.9) + ')');
      lg.append('rect').attr('class', 'd3-legend-mark').attr('width', FS * 0.8).attr('height', FS * 0.8)
        .attr('y', -FS * 0.7).attr('fill', s.color).style('cursor', 'pointer').attr('aria-label', s.name)
        .attr('data-row-idx', s.pts.reduce(function (acc, p) { return acc.concat(p.idx); }, []).join(','));
      lg.append('text').attr('x', FS * 1.1).attr('font-size', CAP_FS).attr('fill', fg).text(s.name);
    });
    if (totalLine) {
      var tg = legend.append('g').attr('transform', 'translate(' + (mL + series.length * (plotW / slots)) + ',' + (H - FS * 0.9) + ')');
      tg.append('rect').attr('width', FS * 0.8).attr('height', FS * 0.3).attr('y', -FS * 0.45).attr('fill', fg).attr('fill-opacity', 0.5);
      tg.append('text').attr('x', FS * 1.1).attr('font-size', CAP_FS).attr('fill', fg).text(totalLine.name);
    }
  }
  function placeProjLabel(p, lastActual, projForms, projFull) {
    var px0 = x(lastActual) + FS * 0.4;
    projLabel.selectAll('title').remove();
    projLabel.attr('text-anchor', 'start').attr('x', px0).attr('y', Math.max(FS, y(p.end) - FS * 0.8));
    for (var pfI = 0; pfI < projForms.length; pfI++) {
      d3.llmFitLabel(projLabel, W - mL - FS * 0.3 - px0, { pad: 0, text: projForms[pfI], overflow: 'drop' });
      if (projLabel.text()) break;
    }
    if (projLabel.text() && projLabel.text() !== projFull) projLabel.append('title').text(projFull);
    function clearLabelY(lx0, lx1, baseY, fs, polys) {
      var top = Infinity, bot = -Infinity;
      polys.forEach(function (pts) {
        for (var si = 0; si + 1 < pts.length; si++) {
          var a = pts[si], b = pts[si + 1]; if (b[0] < a[0]) { var t0 = a; a = b; b = t0; }
          if (b[0] < lx0 || a[0] > lx1) continue;
          [Math.max(lx0, a[0]), Math.min(lx1, b[0])].forEach(function (xx) {
            var yy = b[0] === a[0] ? a[1] : a[1] + (b[1] - a[1]) * (xx - a[0]) / (b[0] - a[0]);
            if (isFinite(yy)) { top = Math.min(top, yy, b[0] === a[0] ? b[1] : yy); bot = Math.max(bot, yy, b[0] === a[0] ? b[1] : yy); }
          });
        }
      });
      if (!isFinite(top)) return baseY;
      var gap = fs * 0.4, boxTop = baseY - fs * 1.05, boxBot = baseY + fs * 0.35;
      if (boxBot < top - gap || boxTop > bot + gap) return baseY;
      var above = top - gap - fs * 0.35;
      if (above - fs * 1.05 >= 0) return above;
      var below = bot + gap + fs * 1.05;
      if (below + fs * 0.35 + 2 > plotH) return null;   // the whole box ends above the axis, not only its baseline
      return below <= plotH ? below : null;   // no clear row at this span: the caller tries a shorter or another true placement
    }
    var baseLY = +projLabel.attr('y'), clearY = null;
    if (projForms.length) {
      var plM = 0; try { plM = projLabel.node().getComputedTextLength(); } catch (eM) { plM = 0; }
      var plW = plM > 0 ? plM : tw(projLabel.text(), SMALL_FS);
      var plPolys = [[], [{ when: lastActual, v: base }].concat(p.pts).map(function (q) { return [x(q.when), y(q.v)]; })];
      for (var hk = 0; hk < T.length; hk++) if (A[hk] !== null && A[hk] !== undefined && isFinite(A[hk])) plPolys[0].push([x(T[hk]), y(A[hk])]);
      if (projLabel.text()) clearY = clearLabelY(px0 - FS * 0.5, px0 + plW + FS * 0.5, baseLY, SMALL_FS, plPolys);
      if (clearY !== null) projLabel.attr('y', clearY);
      else {
        var endAt = px0 - FS * 0.8, done = false;
        for (var pfK = 0; pfK < projForms.length && !done; pfK++) {
          var atEnd = projForms[pfK] + ' \u2192';
          projLabel.selectAll('title').remove(); projLabel.text(atEnd);
          var fw = 0; try { fw = projLabel.node().getComputedTextLength(); } catch (eW) { fw = 0; }
          if (!(fw > 0)) fw = tw(atEnd, SMALL_FS);
          if (endAt - fw < 0) continue;
          var ky = clearLabelY(endAt - fw - FS * 0.5, endAt + FS * 0.5, baseLY, SMALL_FS, plPolys);
          if (ky !== null) {
            projLabel.selectAll('title').remove();
            projLabel.attr('text-anchor', 'end').attr('x', endAt).attr('y', ky).text(atEnd);
            if (projForms[pfK] !== projFull) projLabel.append('title').text(projFull);
            done = true;
          }
        }
        if (!done) { projPath.selectAll('title').remove(); projPath.append('title').text(projFull); projLabel.selectAll('title').remove(); projLabel.text(''); }
      }
    }
  }
  function repaint() {
    var p = project(rate, horizon);
    var lastActual = T[aN];   // the anchor: the last FULL period
    var lastProj = p.pts.length ? p.pts[p.pts.length - 1].when : lastActual;
    x.domain([T[0], +T[n - 1] > +lastProj ? T[n - 1] : lastProj]);   // the periods set aside can run past a short projection
    var ys = [];
    series.forEach(function (s) { s.pts.forEach(function (q) { if (q.v !== null) ys.push(q.v); }); });
    if (totalLine) totalLine.pts.forEach(function (q) { if (q.v !== null) ys.push(q.v); });
    p.pts.forEach(function (q) { ys.push(q.v); });
    if (trendPath) ys.push(fitAt(a0), base);
    if (targetVal !== null) ys.push(targetVal);
    var yMin = Math.min.apply(null, ys), yMax = Math.max.apply(null, ys);
    if (yMin === yMax) { yMin -= 1; yMax += 1; }
    var padY = (yMax - yMin) * 0.08;
    y.domain([Math.min(0, yMin - padY), yMax + padY]);
    var xCount = Math.max(2, Math.floor(plotW / (FS * 6)));
    for (; xCount > 2; xCount--) {
      var xTicks = x.ticks(xCount), xFmt = x.tickFormat(xCount);
      var xWidest = d3.max(xTicks, function (t) { return tw(xFmt(t), CAP_FS); }) || 0;
      if (xTicks.length <= 1 || (xWidest + CAP_FS) * xTicks.length <= plotW) break;
    }
    xAxisG.call(d3.axisBottom(x).ticks(xCount).tickSizeOuter(0))
      .attr('font-size', CAP_FS);
    yAxisG.call(d3.axisLeft(y).ticks(Math.max(2, Math.floor(plotH / (FS * 3)))).tickFormat(function (v) { return nf.format(v); }).tickSizeOuter(0))
      .attr('font-size', CAP_FS);
    drawMarks();
    projPath.attr('d', line([{ when: lastActual, v: base }].concat(p.pts)));
    if (trendPath) trendPath.attr('d', line([{ when: T[a0], v: fitAt(a0) }, { when: lastActual, v: base }]));
    flatPath.attr('d', line([{ when: lastActual, v: base }].concat(p.flatPts.length ? p.flatPts : [{ when: lastProj, v: base }])));
    var projFull = paramVal !== null
      ? d3.llmText('d3.projection.proj_param', 'projected - assumes {rate} per {grain}, rate from {name}', { rate: pf(rate), grain: grainName, name: PARAM_NAME })
      : Math.abs(rate - g) < rateStep / 2   // nobody has moved the knob: the rate is the history's, and the note below says how it was taken
      ? d3.llmText('d3.projection.proj', 'projected - assumes {rate} per {grain}', { rate: pf(rate), grain: grainName })
      : d3.llmText('d3.projection.proj_reader', 'projected - assumes {rate} per {grain}, set by reader', { rate: pf(rate), grain: grainName });
    var seasonalNow = paramVal === null && seasonal && basis === 'seasonal', yRate = pf(Math.pow(1 + rate, SEASON) - 1, 1);
    if (seasonalNow)
      projFull = d3.llmText('d3.projection.proj_seasonal', 'projected - assumes {rate} a year, each {grain} from the same {grain} last year', { rate: yRate, grain: grainName });
    var projForms = seasonalNow ? [projFull, d3.llmText('d3.projection.proj_seasonal_short', '{rate} a year, same {grain} last year', { rate: yRate, grain: grainName }),
      d3.llmText('d3.projection.proj_seasonal_rate', '{rate} a year', { rate: yRate })] : [projFull, d3.llmText('d3.projection.proj', 'projected - assumes {rate} per {grain}', { rate: pf(rate), grain: grainName }), d3.llmText('d3.projection.proj_assumes', 'assumes {rate} per {grain}', { rate: pf(rate), grain: grainName }),
      d3.llmText('d3.projection.proj_rate', '{rate} per {grain}', { rate: pf(rate), grain: grainName })];
    placeProjLabel(p, lastActual, projForms, projFull);
    targetG.selectAll('*').remove();
    if (targetVal !== null) {
      targetG.append('line').attr('x1', 0).attr('x2', plotW).attr('y1', y(targetVal)).attr('y2', y(targetVal))
        .attr('stroke', fg).attr('stroke-opacity', 0.55).attr('stroke-dasharray', '4 3');
      var tLab = targetG.append('text').attr('x', plotW + FS * 0.4).attr('y', y(targetVal) + FS * 0.32)
        .attr('font-size', NOTE_FS).attr('fill', fg);
      for (var tfI = 0; tfI < targetForms.length; tfI++) {
        d3.llmFitLabel(tLab, mR - FS * 0.6, { pad: 0, text: targetForms[tfI], overflow: 'drop' });
        if (tLab.text()) break;
      }
      if (tLab.text() !== targetForms[0]) tLab.append('title').text(targetForms[0]);
    }
    var shown = named ? namedValue(rate) : p.end;
    fitTile(tileEnd, [nf.format(shown)]);
    if (named && named.k > horizon) {
      var nLab = labelOf(named.when), nForms = [d3.llmText('d3.projection.past_horizon_span', '{date}, past the horizon ({span})', { date: nLab, span: horizonFmt(horizon) }), d3.llmText('d3.projection.past_horizon', '{date}, past the horizon', { date: nLab })];
      tileLabels[0].selectAll('title').remove();
      for (var nfI = 0; nfI < nForms.length; nfI++) {
        d3.llmFitLabel(tileLabels[0], tileW - FS * 0.5, { pad: 0, text: nForms[nfI], overflow: 'drop' });
        if (tileLabels[0].text()) break;
      }
      if (!tileLabels[0].text()) tileLabels[0].text(nLab + ' *');
      if (tileLabels[0].text() !== nForms[0]) tileLabels[0].append('title').text(nForms[0]);
    } else if (named) tileLabels[0].text(named.k === 0 ? d3.llmText('d3.projection.date_actual', '{date} (actual)', { date: labelOf(named.when) }) : labelOf(named.when));
    var flatRef = named ? (named.k === 0 ? A[aN] : valueAt(0, named.k)) : p.flat;
    fitTile(tileFlat, [flatRef === 0 ? d3.llmText('d3.projection.n_a', 'n/a') : pf((shown - flatRef) / Math.abs(flatRef), 1)]);
    if (targetVal === null) fitTile(tileTarget, [d3.llmText('d3.projection.no_target', 'no target given'), d3.llmText('d3.projection.none_given', 'none given'), d3.llmText('d3.projection.none', 'none')]);
    else if (atTarget) { fitTile(tileTarget, [d3.llmText('d3.projection.at_target_now', 'at target now'), d3.llmText('d3.projection.at_target', 'at target')]); crossMark.attr('r', 0); }
    else if (pastCross) {
      fitTile(tileTarget, [d3.llmText('d3.projection.crossed_in', 'crossed in {date}', { date: labelOf(pastCross.when) }), d3.llmText('d3.projection.crossed', 'crossed {date}', { date: labelOf(pastCross.when) }), labelOf(pastCross.when)]);
      crossMark.attr('cx', x(pastCross.when)).attr('cy', y(pastCross.v)).attr('r', Math.max(3, FS * 0.4));
    }
    else if (p.cross) {
      fitTile(tileTarget, [d3.llmText('d3.projection.reaches_in', 'reaches in {date}', { date: labelOf(p.cross.when) }), d3.llmText('d3.projection.in_date', 'in {date}', { date: labelOf(p.cross.when) }), labelOf(p.cross.when)]);
      crossMark.attr('cx', x(p.cross.when)).attr('cy', y(p.cross.v)).attr('r', Math.max(3, FS * 0.4));
    } else {
      fitTile(tileTarget, [d3.llmText('d3.projection.not_within', horizon === 1 ? 'not within {count} {grain}' : 'not within {count} {grain}s', { count: horizon, grain: grainName }, horizon), d3.llmText('d3.projection.not_within_short', 'not within {count} {grain_short}', { count: horizon, grain_short: GRAIN_SHORT[grainName] || grainName }), d3.llmText('d3.projection.not_in_view', 'not in view'), d3.llmText('d3.projection.not_yet', 'not yet')]);
      crossMark.attr('r', 0);
    }
    if (!p.cross && !pastCross) crossMark.attr('r', 0);
  }
  repaint();
}
// VIZTYPE:What-if projection - a dated measure extended by compound growth at a reader-set rate over a reader-set horizon, with end value and target-crossing readouts
