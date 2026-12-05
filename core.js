function daysBetween(a, b) { var f = function (s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); return Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000; }; return Math.round(f(b) - f(a)); }
function check(profile, c) {
  var r = { id: c.id || c.type, type: c.type, optional: !!c.optional, pass: false, gap: '', detail: '' };
  if (c.type === 'min_turnover') { r.pass = profile.turnover >= c.value; r.detail = 'Needs ' + c.value + ', has ' + profile.turnover + '.'; r.gap = r.pass ? '' : 'short by ' + Math.round((c.value - profile.turnover) * 100) / 100; }
  else if (c.type === 'min_years') { r.pass = profile.years >= c.value; r.detail = 'Needs ' + c.value + ' years, has ' + profile.years + '.'; r.gap = r.pass ? '' : 'short by ' + (c.value - profile.years) + ' year(s)'; }
  else if (c.type === 'cert') { var has = (profile.certs || []).map(function (x) { return x.toLowerCase(); }).indexOf(String(c.value).toLowerCase()) > -1; r.pass = has; r.detail = 'Needs ' + c.value + '.'; r.gap = has ? '' : 'missing ' + c.value; }
  else if (c.type === 'similar_projects') { var n = (profile.projects || []).filter(function (p) { return p.value >= (c.minValue || 0); }).length; r.pass = n >= c.count; r.detail = 'Needs ' + c.count + ' similar project(s) of at least ' + (c.minValue || 0) + ', has ' + n + '.'; r.gap = r.pass ? '' : 'short by ' + (c.count - n) + ' project(s)'; }
  else if (c.type === 'msme') { r.pass = !!profile.msme; r.detail = 'MSME registration ' + (profile.msme ? 'held' : 'not held') + '.'; r.gap = r.pass ? '' : 'no MSME registration'; }
  else { r.detail = 'Unknown criterion type "' + c.type + '".'; r.gap = 'cannot check'; }
  return r;
}
function evaluate(profile, tender) {
  var rs = (tender.criteria || []).map(function (c) { return check(profile, c); });
  var blockers = rs.filter(function (r) { return !r.pass && !r.optional; });
  var days = tender.deadline && tender.today ? daysBetween(tender.today, tender.deadline) : null;
  var decision = days != null && days < 0 ? 'NO-GO (deadline passed)' : blockers.length ? 'NO-GO' : (days != null && days <= 3 ? 'GO, but tight' : 'GO');
  return { results: rs, blockers: blockers, days: days, decision: decision, met: rs.filter(function (r) { return r.pass; }).length };
}
function run(inputs) {
  var p, t; try { p = JSON.parse(inputs[0]); t = JSON.parse(inputs[1]); } catch (e) { return { error: 'Both inputs must be valid JSON: ' + e.message }; }
  if (!Array.isArray(t.criteria) || !t.criteria.length) return { error: 'The tender needs a criteria list.' };
  var e = evaluate(p, t);
  return {
    stats: [['decision', e.decision], ['criteria met', e.met + ' of ' + e.results.length], ['blocking gaps', e.blockers.length], ['days to deadline', e.days == null ? '-' : e.days]],
    table: { head: ['Criterion', 'Result', 'Detail', 'Gap'], rows: e.results.map(function (r) { return [r.id + (r.optional ? ' (optional)' : ''), r.pass ? 'met' : 'NOT MET', r.detail, r.gap]; }) },
    items: e.blockers.map(function (b) { return { sev: 'high', title: 'Blocks the bid: ' + b.id, text: b.gap + '. ' + b.detail }; })
  };
}
var SAMPLE_INPUTS = [
  JSON.stringify({ name: 'Acme Infra Pvt Ltd', turnover: 8.5, years: 6, certs: ['ISO 9001'], msme: true, projects: [{ name: 'Depot works', value: 2.4 }, { name: 'Road repair', value: 1.1 }] }, null, 1),
  JSON.stringify({ title: 'Municipal drainage works', today: '2026-12-02', deadline: '2026-12-20', estimatedValue: 12, criteria: [
    { id: 'turnover', type: 'min_turnover', value: 10 }, { id: 'experience', type: 'min_years', value: 5 }, { id: 'iso', type: 'cert', value: 'ISO 9001' },
    { id: 'similar works', type: 'similar_projects', count: 2, minValue: 2 }, { id: 'msme preference', type: 'msme', optional: true }
  ] }, null, 1)
];
