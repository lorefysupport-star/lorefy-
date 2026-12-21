(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LorefyInterfacePreferences = api;
})(typeof window !== 'undefined' ? window : this, function (root) {
  'use strict';
  var MOTION_KEY = 'lorefy.ui.motion.v1', HAPTICS_KEY = 'lorefy.ui.haptics.v1';
  function hapticsOn() { try { return root.localStorage.getItem(HAPTICS_KEY) !== 'off'; } catch (error) { return true; } }
  function getMotion(storage) {
    try { return (storage || root.localStorage).getItem(MOTION_KEY) === 'reduced' ? 'reduced' : 'system'; }
    catch (error) { return 'system'; }
  }
  function applyMotion() {
    if (root.document) root.document.documentElement.setAttribute('data-lorefy-motion', getMotion());
  }
  function setMotion(value, storage) {
    var mode = value === 'reduced' ? 'reduced' : 'system';
    try { (storage || root.localStorage).setItem(MOTION_KEY, mode); }
    catch (error) { return false; }
    applyMotion();
    if (root.dispatchEvent && root.CustomEvent) root.dispatchEvent(new root.CustomEvent('lorefy:motion-change'));
    return true;
  }
  function reduceMotion(storage, systemReduced) {
    if (systemReduced === undefined) systemReduced = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    return getMotion(storage) === 'reduced' || !!systemReduced;
  }
  function scrollBehavior() { return reduceMotion() ? 'auto' : 'smooth'; }
  applyMotion();
  if (root.addEventListener) root.addEventListener('storage', function (event) {
    if (event.key === MOTION_KEY) applyMotion();
  });

  root.LorefyDeleteDialog = function DeleteDialog(p) {
    const R=root.React, h=R.createElement, dialog=R.useRef(null), started=R.useRef(false);
    const [state,setState]=R.useState('ready');
    const t=(ar,en)=>p.language==='en'?en:ar;
    const busy=state==='pending';
    R.useEffect(()=>{
      const node=dialog.current;
      node.showModal();
      return ()=>node.close();
    },[]);
    async function submit(){
      if(started.current)return;
      started.current=true;
      setState('pending');
      try { await p.remove(); }
      catch(error){
        started.current=false;
        setState(['LOREFY_REAUTH_REQUIRED','LOREFY_SESSION_INVALID'].includes(error?.code)?'reauth':'failed');
      }
    }
    return h('dialog',{ref:dialog,className:'lf-delete-dialog',dir:p.language==='en'?'ltr':'rtl',
      'aria-labelledby':'lf-delete-title','aria-describedby':'lf-delete-impact','data-no-translate':'1',
      onCancel:event=>{event.preventDefault();if(!busy)p.cancel();}},
      h('h2',{id:'lf-delete-title'},t('حذف الحساب نهائيًا؟','Permanently delete account?')),
      p.username && h('bdi',{dir:'ltr'},'@'+p.username),
      h('p',{id:'lf-delete-impact'},p.demo
        ? t('هذا حساب تجريبي. سيُمسح التقدم المحلي فقط.','This is a demo account. Only local progress will be cleared.')
        : t('ستفقد ملفك ومكتبتك وتقدّمك ومراجعاتك ومنشوراتك وصورك. لا يمكن التراجع عن الحذف.',
            'Your profile, library, reading progress, reviews, posts and images will be removed. This cannot be undone.')),
      busy && h('p',{role:'status'},t('جارٍ حذف الحساب…','Deleting account…')),
      state==='reauth' && h('p',{role:'alert'},t('سجّل الدخول مجددًا، ثم ارجع إلى الإعدادات وأكّد الحذف.','Sign in again, then return to Settings to confirm deletion.')),
      state==='failed' && h('p',{role:'alert'},t('تعذّر تأكيد الحذف. تحقّق من اتصالك وحاول مجددًا.','Could not confirm deletion. Check your connection and try again.')),
      h('button',{type:'button',disabled:busy,onClick:p.cancel},state==='reauth'?t('إغلاق','Close'):t('إلغاء','Cancel')),
      state!=='reauth' && h('button',{type:'button',className:'lf-delete-confirm',disabled:busy,onClick:submit},
        state==='failed'?t('إعادة المحاولة','Try again'):t('حذف الحساب','Delete account')));
  };

  root.LorefyInterfaceSettings = function InterfaceSettings(p) {
    var R = root.React, h = R.createElement, english = p.language === 'en';
    var text = function (ar, en) { return english ? en : ar; };
    var views = root.LorefyLibraryView;
    var openState = R.useState(!!p.embedded), open = openState[0], setOpen = openState[1];
    var layoutState = R.useState(views.savedMode(root.localStorage)), layout = layoutState[0], setLayout = layoutState[1];
    var motionState = R.useState(getMotion()), motion = motionState[0], updateMotion = motionState[1];
    var hapticsState = R.useState(hapticsOn()), haptics = hapticsState[0], updateHaptics = hapticsState[1];
    var soundsState = R.useState(root.LorefySound ? root.LorefySound.on() : false), sounds = soundsState[0], updateSounds = soundsState[1];
    var errorState = R.useState(''), error = errorState[0], setError = errorState[1];
    var design=root.LorefyDesignSystem, current=design.customSettings(p.appearance);
    // Inside Edit profile the choices preview at once, but only Save keeps them: any other close restores the start.
    var start = R.useRef({appearance:p.appearance, layout:layout, motion:motion, haptics:haptics, sounds:sounds});
    var keep = R.useRef(p.keep); keep.current = p.keep;
    R.useEffect(function () {
      if (!p.keep) return;
      return function () {
        if (keep.current()) return;
        var was = start.current;
        views.setMode(was.layout); setMotion(was.motion);
        try { root.localStorage.setItem(HAPTICS_KEY, was.haptics ? 'on' : 'off'); } catch (e) {}
        if (root.LorefySound) root.LorefySound.setOn(was.sounds);
        if (design.saveMode(was.appearance, root.localStorage)) p.onAppearance(was.appearance);
      };
    }, []);
    var colorState=R.useState(current.color),color=colorState[0],setColor=colorState[1];
    var baseState=R.useState(current.base),base=baseState[0],setBase=baseState[1];
    var draftMode=design.customMode(color.trim(),base);
    var host = R.useRef(null), close = R.useRef(null), colorInput = R.useRef(null);
    var icon = function (name, size) { return root.NenIcons && h(root.NenIcons[name], {size:size || 18, 'aria-hidden':true}); };
    var options = views.options(p.language);
    var title = text('المظهر والتخصيص', 'Appearance & personalization');
    var themeLabels = {light:text('فاتح','Light'),dark:text('داكن','Dark')};
    var themeNames = {classic:text('كلاسيكي','Classic'),teal:text('نعناعي','Mint'),violet:text('لافندر','Lavender'),blue:text('سماوي','Sky'),orange:text('مشمشي','Apricot'),pink:text('وردي','Rose'),ruby:text('ياقوت','Ruby'),
      coral:text('مرجان','Coral'),
      honey:text('عسل','Honey'),
      olive:text('زيتون','Olive'),
      pine:text('صنوبر','Pine'),
      lagoon:text('فيروز','Lagoon'),
      indigo:text('نيلي','Indigo'),
      mocha:text('موكا','Mocha'),
      slate:text('صخر','Slate'),custom:text('مخصص','Custom')};
    var activeTheme = design.isPreset(p.appearance) ? design.presetName(p.appearance) : design.isCustom(p.appearance) ? 'custom' : 'classic';
    var activeBase = design.baseMode(p.appearance) === 'light' ? 'light' : 'dark';
    var themeCards = [{id:'classic',ramp:['#1C1825','#6031BF','#9572DA','#CEB5FF','#EDE4FF','#F8F8FA']}].concat(design.themes());
    var fail = function () { setError(text('تعذر حفظ الاختيار. حاول مجددًا.', 'Could not save your choice. Try again.')); };
    function chooseAppearance(mode){
      if(!design.saveMode(mode,root.localStorage))return fail();
      setError('');p.onAppearance(mode);
    }
    function chooseTheme(id){ chooseAppearance(id==='classic' ? activeBase : id+'-'+activeBase); }
    function chooseBase(value){ chooseAppearance(design.withBase(p.appearance,value)); }
    function applyColor(){
      if(!draftMode)return setError(text('أدخل لونًا صحيحًا مثل #12ABEF.','Enter a valid color such as #12ABEF.'));
      if(colorInput.current)colorInput.current.focus();
      chooseAppearance(draftMode);
    }
    function chooseLayout(mode) {
      if (!views.setMode(mode)) return fail();
      setLayout(mode); setError('');
    }
    function chooseMotion(mode) {
      if (!setMotion(mode)) return fail();
      updateMotion(mode); setError('');
    }
    function chooseHaptics(on) {
      try { root.localStorage.setItem(HAPTICS_KEY, on ? 'on' : 'off'); } catch (e) { return fail(); }
      updateHaptics(on); setError('');
    }
    function chooseSounds(on) {
      if (!root.LorefySound.setOn(on)) return fail();
      updateSounds(on); setError(''); if (on) root.LorefySound.play('done');
    }
    function reset() {
      var layoutSaved = views.setMode('grid'), motionSaved = setMotion('system');
      chooseHaptics(true);
      if (root.LorefySound && !sounds) chooseSounds(true);
      setLayout(views.savedMode(root.localStorage)); updateMotion(getMotion());
      if (!layoutSaved || !motionSaved) return fail();
      chooseAppearance('dark');
    }
    R.useEffect(function(){
      var settings=design.customSettings(p.appearance);
      if(design.isCustom(p.appearance))setColor(settings.color);
      setBase(settings.base);
    },[p.appearance]);
    R.useEffect(function () {
      function changed() { setLayout(views.savedMode(root.localStorage)); updateMotion(getMotion()); }
      root.addEventListener('lorefy:library-view-change', changed);
      root.addEventListener('lorefy:motion-change', changed);
      root.addEventListener('storage', changed);
      return function () {
        root.removeEventListener('lorefy:library-view-change', changed);
        root.removeEventListener('lorefy:motion-change', changed);
        root.removeEventListener('storage', changed);
      };
    }, []);
    R.useEffect(function () {
      if (p.embedded || !open || !host.current) return;
      var previous = root.document.activeElement, overlay = host.current.parentElement;
      var background = Array.from(overlay.parentElement.children).filter(function (node) { return node !== overlay; }).map(function (node) {
        var saved = {node:node,inert:node.inert}; node.inert = true; return saved;
      });
      close.current && close.current.focus();
      function keyboard(event) {
        if (event.key === 'Escape') setOpen(false);
        if (event.key !== 'Tab') return;
        var nodes = Array.from(host.current.querySelectorAll('button,input,select,[tabindex="0"]')).filter(function (node) { return !node.disabled && node.getClientRects().length; });
        var first = nodes[0], last = nodes[nodes.length - 1];
        if (event.shiftKey && root.document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && root.document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      root.document.addEventListener('keydown', keyboard);
      return function () {
        root.document.removeEventListener('keydown', keyboard);
        background.forEach(function (saved) { saved.node.inert = saved.inert; });
        if (previous && previous.isConnected) previous.focus();
      };
    }, [open]);

    var selected = options.find(function (option) { return option.mode === layout; });
    var entry = h('button', {className:'lf-interface-entry',type:'button',onClick:function () { if(p.onCustomize)p.onCustomize();else setOpen(true); },'aria-haspopup':'dialog'},
      icon('SlidersHorizontal',20), h('span',null,h('strong',null,title),h('small',null,(themeNames[activeTheme] + ' · ' + themeLabels[activeBase]) + ' · ' + selected.label)),icon(english ? 'ChevronRight' : 'ChevronLeft',18));
    var entries = h(R.Fragment,null,entry,root.LorefyProfileShop && h(root.LorefyProfileShop.Entry,{language:p.language}));
    if (!open) return entries;

    var hasFavorites = p.favoriteBooks && p.favoriteBooks.length > 0;
    var books = (hasFavorites ? p.favoriteBooks : p.books || []).slice(0,views.favoriteLimit(layout));
    var scene = h('section',{className:'lf-interface-preview','aria-label':text('معاينة عرض البروفايل','Profile shelf preview')},
      h('div',{className:'lf-interface-preview-head'},h('strong',null,hasFavorites?text('مفضلاتك','Your favorites'):text('أغلفة تجريبية','Sample covers')),h('span',null,text('معاينة','Preview'))),
      h('div',{className:'lf-interface-preview-books'+(layout==='showcase'?' is-showcase-view':''),'data-mode':layout},books.map(function (book,index) {
        return h('div',{key:book.id,className:'lf-interface-preview-book'+(layout==='showcase'?' lf-showcase-book':''),title:book.title,
          'data-showcase-position':layout==='showcase'?views.showcasePlacement(index).position:undefined,
          style:{'--spine-height':views.spineHeight(book.title) + 'px','--showcase-row':'1'}},
          h('img',{src:book.cover,alt:'',className:layout==='showcase'?'lf-showcase-cover':undefined,decoding:'async',onError:function (event) {
            if (!book.fallback || event.currentTarget.getAttribute('src') === book.fallback) return;
            event.currentTarget.src = book.fallback;
          }}),layout==='showcase'?h('span',{className:'lf-showcase-caption','data-no-translate':'1'},h('span',{className:'lf-showcase-rank','aria-hidden':true},index+1),h('span',{className:'lf-showcase-title',dir:'auto'},book.title)):h('span',{dir:'auto'},book.title));
      })));
    var content = h('div',{className:'lf-interface-body'},scene,h('section',{className:'lf-interface-section','aria-labelledby':'lf-interface-layout-title'},
            h('h3',{id:'lf-interface-layout-title'},text('طريقة عرض المفضلة','Favorites display')),
            h('div',{className:'lf-interface-layouts',role:'group','aria-label':text('عرض البروفايل','Profile shelf')},options.map(function (option) {
              return h('button',{key:option.mode,type:'button','data-layout':option.mode,'aria-pressed':layout===option.mode,onClick:function () { chooseLayout(option.mode); }},
                icon({grid:'LayoutGrid',spines:'LibraryBig',showcase:'GalleryHorizontalEnd',shelf:'List',flow:'GalleryHorizontal',stack:'Layers',mosaic:'LayoutDashboard',podium:'Trophy',prints:'Images',index:'ListOrdered'}[option.mode],20),option.label);
            }))),
          h('small',{className:'lf-portrait-hint'},text('يتغيّر عرض المفضلة فورًا. اضغط حفظ لاعتماد تخطيط الملف.','Shelf changes apply immediately. Save to apply your profile layout.')),
          p.extra || null,
          h('section',{className:'lf-interface-section lf-theme-studio','aria-labelledby':'lf-interface-theme-title'},
            h('div',{className:'lf-theme-head'},
              h('h3',{id:'lf-interface-theme-title'},text('ثيم التطبيق','App theme')),
              h('div',{className:'lf-theme-mode',role:'group','aria-label':text('الوضع','Mode')},['light','dark'].map(function (value) {
                return h('button',{key:value,type:'button','aria-label':themeLabels[value],'aria-pressed':activeBase===value,onClick:function () { chooseBase(value); }},
                  icon(value==='dark'?'Moon':'Sun',16),h('span',null,themeLabels[value]));
              }))),
            // Each card is the theme's own tonal ramp as stacked capsules.
            h('div',{className:'lf-theme-grid lf-appearance-options',role:'group','aria-label':text('ثيم التطبيق','App theme')},themeCards.map(function (theme) {
              var on = activeTheme===theme.id;
              var sample = design.palette(theme.id==='classic' ? activeBase : theme.id+'-'+activeBase);
              var steps = activeBase==='dark' ? [sample.text,sample.sub,sample.accent,sample.field,sample.card,sample.bg] : theme.ramp;
              return h('button',{key:theme.id,type:'button','data-theme':theme.id,style:{'--sample-bg':sample.bg,'--sample-ink':sample.text,'--sample-accent':sample.accent,'--sample-on':sample.onAccent},'aria-pressed':on,'aria-label':themeNames[theme.id],onClick:function () { chooseTheme(theme.id); }},
                h('span',{className:'lf-theme-ramp','aria-hidden':true},steps.map(function (color,index) { return h('i',{key:index,style:{background:color}}); })),
                h('span',{className:'lf-theme-name'},themeNames[theme.id]),
                on && h('span',{className:'lf-theme-check','aria-hidden':true},icon('Check',13)));
            })),
            h('details',{className:'lf-theme-custom',open:activeTheme==='custom'},
            h('summary',null,icon('Palette',17),h('span',null,text('لونك الخاص','Your own color'))),
            h('fieldset',{className:'lf-interface-custom'},
              h('legend',null,text('لونك الخاص','Custom color')),
              h('div',{className:'lf-interface-color-row'},
                h('label',{className:'lf-interface-color-field'},h('span',null,text('اللون','Color')),
                h('input',{type:'color','aria-label':text('اختر لون الثيم','Choose theme color'),value:design.customSettings(draftMode || p.appearance).color,
                  onInput:function(event){setColor(event.currentTarget.value);setError('');},
                  onChange:function(event){setColor(event.target.value);setError('');}})),
                h('label',{className:'lf-interface-color-field'},h('span',null,text('كود اللون','Hex color')),
                h('input',{type:'text',ref:colorInput,dir:'ltr',spellCheck:false,autoComplete:'off',maxLength:7,'aria-label':text('كود اللون','Hex color'),
                  'aria-describedby':error?'lf-interface-color-error':undefined,
                  value:color,'aria-invalid':!draftMode,onChange:function(event){setColor(event.target.value);setError('');},
                  onBlur:function(){if(!draftMode)setError(text('أدخل لونًا صحيحًا مثل #12ABEF.','Enter a valid color such as #12ABEF.'));}}))),
              error && !draftMode && h('p',{className:'lf-interface-error',role:'alert',id:'lf-interface-color-error'},error),
              h('div',{className:'lf-interface-color-swatches',role:'group','aria-label':text('ألوان مقترحة','Suggested colors')},
                ['#3687bb','#18a985','#df7134','#c45087','#775ac8','#b4b64a'].map(function(value){return h('button',{key:value,type:'button',
                  style:{'--color-swatch':value},'aria-label':text('لون ','Color ')+value,'aria-pressed':color.toLowerCase()===value,
                  onClick:function(){setColor(value);setError('');}},color.toLowerCase()===value&&icon('Check',16));})),
              h('div',{className:'lf-interface-color-base',role:'group','aria-label':text('خلفية اللون المخصص','Custom color background')},['light','dark'].map(function(value){
                return h('button',{key:value,type:'button','aria-label':text(value==='dark'?'خلفية داكنة':'خلفية فاتحة',value==='dark'?'Dark background':'Light background'),
                  'aria-pressed':base===value,onClick:function(){setBase(value);}},icon(value==='dark'?'Moon':'Sun',17),themeLabels[value]);})),
              h('button',{type:'button',className:'lf-interface-color-apply','data-custom-apply':true,disabled:!draftMode || p.appearance===draftMode,
                onClick:applyColor},icon('Check',18),text(p.appearance===draftMode?'مطبّق':'تطبيق اللون',p.appearance===draftMode?'Applied':'Apply color'))))),

          h('section',{className:'lf-interface-section lf-interface-motion'},
            h('span',null,text('تقليل الحركة','Reduce motion')),
            h('button',{type:'button',role:'switch','aria-label':text('تقليل الحركة','Reduce motion'),'aria-checked':motion==='reduced',onClick:function () { chooseMotion(motion==='reduced' ? 'system' : 'reduced'); }},h('span',{'aria-hidden':true}))),
          root.LorefySound && h('section',{className:'lf-interface-section lf-interface-motion'},
            h('span',null,text('أصوات التطبيق','App sounds')),
            h('button',{type:'button',role:'switch','aria-label':text('أصوات التطبيق','App sounds'),'aria-checked':sounds,onClick:function () { chooseSounds(!sounds); }},h('span',{'aria-hidden':true}))),
          // Only the phone apps can vibrate.
          root.Capacitor?.isNativePlatform?.() && h('section',{className:'lf-interface-section lf-interface-motion'},
            h('span',null,text('الاهتزاز عند اللمس','Haptic feedback')),
            h('button',{type:'button',role:'switch','aria-label':text('الاهتزاز عند اللمس','Haptic feedback'),'aria-checked':haptics,onClick:function () { chooseHaptics(!haptics); }},h('span',{'aria-hidden':true}))),
          error && draftMode && h('p',{className:'lf-interface-error',role:'alert',id:'lf-interface-color-error'},error));
    if(p.embedded)return content;
    var panel = h('div',{className:'lf-interface-overlay','data-no-translate':'1',dir:english ? 'ltr' : 'rtl'},
      h('section',{className:'lf-interface-panel',role:'dialog','aria-modal':true,'aria-labelledby':'lf-interface-title',ref:host},
        h('header',{className:'lf-interface-header'},
          h('button',{type:'button',ref:close,'aria-label':text('رجوع إلى الإعدادات','Back to settings'),title:text('رجوع إلى الإعدادات','Back to settings'),onClick:function () { setOpen(false); }},icon(english ? 'ChevronLeft' : 'ChevronRight',22)),
          h('h2',{id:'lf-interface-title'},title),
          h('button',{type:'button','aria-label':text('استعادة المظهر الافتراضي','Reset appearance'),title:text('استعادة المظهر الافتراضي','Reset appearance'),onClick:reset},icon('RotateCcw',19))),
        content));
    return h(R.Fragment,null,entries,root.ReactDOM.createPortal(panel,root.document.querySelector('.lf-app')));
  };
  return Object.freeze({getMotion:getMotion,setMotion:setMotion,reduceMotion:reduceMotion,scrollBehavior:scrollBehavior});
});

if(typeof window!=='undefined')window.LorefyCustomizeCamera=function(){var h=React.createElement,paths=window.lucide.icons.Camera[2];return h('span',{className:'lf-customize-camera-glyph'},h('svg',{width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},paths.map(function(p,i){return h(p[0],Object.assign({key:i},p[1]));})),window.NenIcons&&window.NenIcons.Plus&&h(window.NenIcons.Plus,{size:10,'aria-hidden':true}));};
