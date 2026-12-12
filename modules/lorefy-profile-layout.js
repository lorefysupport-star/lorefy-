(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LorefyProfileLayout = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  // Each style borrows the geometry of a base layout; newer styles only restyle that base.
  const LAYOUTS = [
    {value:'normal', base:'normal', ar:'عادي', en:'Normal'},
    {value:'immersive', base:'immersive', ar:'بانورامي', en:'Panoramic'},
    {value:'reader', base:'reader', ar:'القارئ', en:'Reader'},
    {value:'card', base:'normal', ar:'بطاقة', en:'Card'},
    {value:'cinema', base:'immersive', ar:'سينمائي', en:'Cinema'},
    {value:'minimal', base:'normal', ar:'بسيط', en:'Minimal'},
    {value:'halo', base:'normal', ar:'هالة', en:'Halo'},
    {value:'signature', base:'normal', ar:'توقيع', en:'Signature'},
    {value:'folio', base:'normal', ar:'غلاف', en:'Folio'}
  ];
  const find = value => LAYOUTS.find(layout => layout.value === value) || LAYOUTS[0];
  const normalize = value => find(value).value;
  const base = value => find(value).base;
  const attrs = value => ({'data-profile-layout':base(value), 'data-profile-style':normalize(value)});
  const forProfile = profile => normalize(profile && profile.profile_layout);
  const options = lang => LAYOUTS.map(layout => ({value:layout.value, label:lang === 'en' ? layout.en : layout.ar}));
  function Picker(props) {
    const h = root.React.createElement;
    const en = props.lang === 'en';
    return h('fieldset', {className:'lf-profile-layout-picker', disabled:!!props.disabled, 'data-no-translate':'1'},
      h('legend', null, en ? 'Profile layout' : '\u0648\u0627\u062c\u0647\u0629 \u0627\u0644\u0628\u0631\u0648\u0641\u0627\u064a\u0644'),
      h('div', {className:'lf-profile-layout-options'}, options(props.lang).map(option =>
        h('label', {key:option.value, className:'lf-profile-layout-option', 'data-layout-option':option.value},
          h('input', {type:'radio', name:'profile-layout', value:option.value, checked:normalize(props.value) === option.value,
            onChange:() => props.onChange(option.value)}),
          h('span', {className:'lf-profile-layout-mini', 'data-mini-layout':option.value, 'aria-hidden':true},
            props.banner && h('img', {className:'lf-layout-mini-banner', src:props.banner, alt:'', decoding:'async'}),
            h('span', {className:'lf-layout-mini-avatar'}, props.avatar && h('img', {src:props.avatar, alt:'', decoding:'async'})),
            h('i', {className:'lf-layout-mini-name'}), h('i', {className:'lf-layout-mini-stats'})),
          h('strong', null, option.label)))));
  }
  return {normalize, base, attrs, forProfile, options, Picker};
});
