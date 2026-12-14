/* Reading types picked at sign-up shape what the app suggests: about 9 in 10 suggested works,
   new releases and trending titles are of those types; one in ten keeps some variety. */
(function (root) {
  "use strict";
  // Sign-up keys that differ from catalog type names.
  var ALIASES = { "مانهوا صيني": "مانها", "مانهوا صينية": "مانها", "روايات": "رواية" };

  function types(formats) {
    return new Set((Array.isArray(formats) ? formats : []).map(function (type) { return ALIASES[type] || type; }).filter(Boolean));
  }

  function saved() {
    try {
      var value = JSON.parse(root.localStorage.getItem("lorefy.user.preferences.v2") || "null");
      return types(value && value.formats);
    } catch (_) { return new Set(); }
  }

  // Keeps the given order inside each group; one other work after every nine picked ones.
  function mix(items, typeOf, picked, limit) {
    var wanted = picked instanceof Set ? picked : types(picked);
    if (!wanted.size) return limit ? items.slice(0, limit) : items.slice();
    var mine = [], other = [];
    items.forEach(function (item) { (wanted.has(typeOf(item)) ? mine : other).push(item); });
    if (!mine.length) return limit ? items.slice(0, limit) : items.slice();
    var out = [], m = 0, o = 0, max = limit || items.length;
    while (out.length < max && m < mine.length) {
      out.push(mine[m++]);
      // Others never pass a tenth of the list.
      if (o < other.length && (o + 1) * 10 <= out.length + 1) out.push(other[o++]);
    }
    // Too few works of the picked types: fill the rest rather than show a short list.
    while (out.length < max && o < other.length) out.push(other[o++]);
    return out.slice(0, max);
  }

  root.LorefyTasteMix = { types: types, saved: saved, mix: mix };
})(typeof window !== "undefined" ? window : globalThis);
