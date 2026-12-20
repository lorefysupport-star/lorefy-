/* The visitor profile owns its remote snapshot; only the comparison uses the viewer's in-memory collection. */
(function (root) {
  'use strict';
  const React = root.React, h = React.createElement;
  const LIBRARY_BATCH = 42, CONNECTION_BATCH = 50;
  const icon = (name, size = 20) => root.NenIcons[name] ? h(root.NenIcons[name], { size, 'aria-hidden':true }) : null;
  const safeImage = value => /^(https?:|data:image\/)/i.test(String(value || '')) ? value : '';
  const socialUrl = (kind, value) => {
    if (!value) return '';
    if (/^https?:\/\//i.test(value)) return value;
    const bases = { instagram:'https://instagram.com/', tiktok:'https://tiktok.com/@', twitter:'https://x.com/', youtube:'https://youtube.com/@', telegram:'https://t.me/' };
    return bases[kind] ? bases[kind] + encodeURIComponent(String(value).replace(/^@/, '')) : '';
  };
  const reviewRow = row => {
    const author = row.profile || {}, reactions = row.reactions || {}, mine = reactions.mine || {};
    return { id:row.id, userId:row.user_id, user:author.name || author.username, un:author.username,
      av:author.avatar, mid:row.work_id, r:row.rating == null ? null : Number(row.rating) || 0, txt:row.body || '',
      rec:row.recommend === true, recVal:row.recommend === true ? 'yes' : row.recommend === false ? 'no' : null,
      imgs:row.images || [], ts:Date.parse(row.created_at), likes:Number(reactions.heart) || 0,
      likeCount:Number(reactions.like) || 0, myHeart:mine.heart === true, myLike:mine.like === true,
      dislikeCount:Number(reactions.dislike) || 0, myDislike:mine.dislike === true,
      comments:(row.comments || []).length, spoiler:!!row.spoiler, is_public:row.is_public };
  };

  root.LorefyPublicProfile = function PublicProfile(props) {
    const initial = props.profile || {};
    const [snapshot, setSnapshot] = React.useState(initial);
    const [reviews, setReviews] = React.useState(props.reviews || []);
    const [error, setError] = React.useState('');
    const [busy, setBusy] = React.useState(false);
    const [followError, setFollowError] = React.useState('');
    const [connections, setConnections] = React.useState(null);
    const [tasteOpen,setTasteOpen] = React.useState(false);
    const [libraryOpen, setLibraryOpen] = React.useState(false);
    const [libraryFilter,setLibraryFilter] = React.useState('all');
    const [libraryQuery, setLibraryQuery] = React.useState('');
    const [libraryLimit, setLibraryLimit] = React.useState(LIBRARY_BATCH);
    const [catalogRevision, setCatalogRevision] = React.useState(0);
    const collectionCache = React.useRef(null);
    const [attempt, setAttempt] = React.useState(0);
    const [request, setRequest] = React.useState({ id:null, attempt:0, status:'loading' });
    const backend = root.LorefyBackend;
    const lifecycle = React.useRef(null);
    const modalHost = React.useRef(null);
    const librarySearch = React.useRef(null);
    const viewer = backend?.user?.id || null;
    const isCurrent = scope => !!scope && scope.active && lifecycle.current === scope &&
      scope.backend === root.LorefyBackend && scope.viewer === (root.LorefyBackend?.user?.id || null);
    const preview = root.LorefyPreviewReaders && root.LorefyPreviewReaders.isActive();
    const remote = !!backend && (backend.mode === 'live' || !!preview);
    const currentRequest = request.id === initial.id && request.attempt === attempt && request.viewer === viewer && request.backend === backend;
    const loading = remote && (!currentRequest || request.status === 'loading');
    const candidate = snapshot.id === initial.id ? snapshot : initial;
    const ready = (!remote || currentRequest && request.status === 'ready') && (!candidate.is_private || candidate.id === viewer);
    const profile = ready ? candidate : {id:initial.id};
    const ownReviews = ready ? reviews.filter(review => review.userId === profile.id && review.is_public !== false && !review.is_deleted && !review.private) : [];
    const loadingLabel = root.document?.documentElement?.lang === 'en' ? 'Loading...' : 'جارٍ التحميل...';
    const en = root.document?.documentElement?.lang === 'en';
    const workCount = n => en ? n + (n === 1 ? ' work' : ' works') : n + (n >= 3 && n <= 10 ? ' أعمال' : ' عمل');
    const moreLabel = en ? 'Show more' : 'عرض المزيد';
    React.useEffect(() => {
      if (!root.addEventListener) return;
      const invalidate = () => setCatalogRevision(value => value + 1);
      root.addEventListener('lorefy:catalog-ingested', invalidate);
      root.addEventListener('lorefy:chapter-metadata', invalidate);
      return () => {
        root.removeEventListener('lorefy:catalog-ingested', invalidate);
        root.removeEventListener('lorefy:chapter-metadata', invalidate);
      };
    }, []);
    const modalKind = !ready ? null : tasteOpen ? "taste" : libraryOpen ? 'library' : connections?.id === profile.id ? connections.kind : null;
    React.useEffect(() => {
      const host = modalHost.current, doc = root.document;
      if (!modalKind || !host || !doc) return;
      const opener = doc.activeElement, isolated = [];
      let node = host;
      // Keep the background inert only for this dialog's lifetime, including nested containers.
      while (node && node !== doc.body && node.parentElement) {
        Array.from(node.parentElement.children).forEach(sibling => {
          if (sibling !== node) { isolated.push([sibling, sibling.inert]); sibling.inert = true; }
        });
        node = node.parentElement;
      }
      function keydown(event) {
        if (event.defaultPrevented) return;
        if (event.key === 'Escape') {
          event.preventDefault(); event.stopPropagation(); closeConnections(); setTasteOpen(false); setLibraryOpen(false); return;
        }
        if (event.key !== 'Tab') return;
        const controls = Array.from(host.querySelectorAll('button,input,textarea,select,a[href],[tabindex="0"]'))
          .filter(control => !control.disabled && control.tabIndex >= 0 && control.getClientRects().length);
        const first = controls[0], last = controls[controls.length - 1];
        if (!first) return;
        if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && doc.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      host.addEventListener('keydown', keydown);
      host.querySelector('header button')?.focus({preventScroll:true});
      return () => {
        host.removeEventListener('keydown', keydown);
        isolated.forEach(([element, inert]) => { element.inert = inert; });
        if (opener?.isConnected) opener.focus({preventScroll:true});
      };
    }, [modalKind, initial.id, backend, viewer]);
    React.useEffect(() => {
      if (!root.document) return;
      const page = root.document.querySelector('.lf-reader-full');
      if (!page) return;
      if (!ready) { delete page.__lorefyProfileSnapshot; return; }
      page.__lorefyProfileSnapshot = {...profile, publicReviews:ownReviews};
      root.dispatchEvent(new root.CustomEvent('lorefy:profile-snapshot', {detail:{profile:page.__lorefyProfileSnapshot}}));
    }, [candidate, ready, reviews]);

    React.useEffect(() => {
      const scope = {active:true, backend, viewer, following:false, followRevision:0, connection:null};
      lifecycle.current = scope;
      setBusy(false); setConnections(null);
      return () => { scope.active = false; if (lifecycle.current === scope) lifecycle.current = null; };
    }, [initial.id, attempt, backend, viewer]);

    function showVerifiedReviews(rows) {
      const visible = rows.filter(row => row.user_id === initial.id && !row.is_deleted && !row.private && row.is_public !== false);
      setReviews(visible.map(reviewRow));
      initial.acceptReviews?.(visible);
    }

    React.useEffect(() => {
      let active = true;
      const scope = lifecycle.current;
      const current = () => active && isCurrent(scope) && !scope.refreshed;
      setSnapshot(initial); setReviews(remote ? [] : props.reviews || []); setConnections(null); setTasteOpen(false); setLibraryOpen(false); setLibraryQuery(''); setLibraryLimit(LIBRARY_BATCH); setError(''); setFollowError('');
      if (!remote) return;
      setRequest({ id:initial.id, viewer, backend, attempt, status:'loading' });
      // A cached signature or a fast list response may precede the base promise. Keep patches
      // local to this visit until privacy is verified; never reapply them over a newer refresh.
      let verified = false, pendingRows = null;
      const early = {};
      const onMedia = patch => {
        if (!current()) return;
        if (!verified) { Object.assign(early, patch); return; }
        setSnapshot(value => current() && value.id === initial.id ? { ...value, ...patch } : value);
      };
      function receiveReviews(rows) {
        if (!current()) return;
        if (!verified) { pendingRows = rows; return; }
        showVerifiedReviews(rows);
      }
      backend.getPublicProfile(initial.id, { onMedia, onDetails:onMedia }).then(value => {
        if (!current()) return;
        if (!value || value.id !== initial.id || (value.is_private && viewer !== initial.id)) {
          setSnapshot({ id:initial.id }); setError('هذا الحساب غير متاح.');
          setRequest({ id:initial.id, viewer, backend, attempt, status:'failed' }); return;
        }
        verified = true;
        setSnapshot({avatar:initial.avatar || initial.av || '', ...value, ...early});
        setRequest({ id:initial.id, viewer, backend, attempt, status:'ready' });
        if (pendingRows) { receiveReviews(pendingRows); pendingRows = null; }
      }).catch(() => {
        if (!current()) return;
        setError('تعذر تحميل الحساب. حاول مجدداً.');
        setRequest({ id:initial.id, viewer, backend, attempt, status:'failed' });
      });
      const collection = preview ? Promise.resolve((props.reviews || []).filter(row => row.userId === initial.id)) : null;
      if (preview) collection.then(rows => { if (current()) setReviews(rows); });
      else backend.listReviewCollection({ userId:initial.id }).then(receiveReviews)
        .catch(() => { if (current()) setError(previous => previous || 'تعذر تحميل بعض معلومات الحساب. حاول مجدداً.'); });
      return () => { active = false; };
    }, [initial.id, attempt, remote, backend, viewer]);

    React.useEffect(() => {
      if (!remote || !root.LorefyPageRefresh) return;
      let mounted = true;
      const owner = backend.user && backend.user.id;
      const scope = lifecycle.current;
      const stop = root.LorefyPageRefresh.register('profile-visitor', async context => {
        const revision = scope.followRevision;
        const current = () => mounted && isCurrent(scope) && !scope.following && scope.followRevision === revision && ready && context.active() && backend === root.LorefyBackend
          && owner === (backend.user && backend.user.id);
        if (!current()) return false;
        const [value, rows] = await Promise.all([backend.getPublicProfile(initial.id),
          preview ? Promise.resolve(props.reviews || []) : backend.listReviewCollection({userId:initial.id})]);
        if (!current()) return false;
        scope.refreshed = true;
        if (!value || value.id !== initial.id || (value.is_private && viewer !== initial.id)) {
          setRequest({ id:initial.id, viewer, backend, attempt, status:'failed'});
          setError(en ? 'Profile unavailable.' : 'هذا الحساب غير متاح.');
          return false;
        }
        setSnapshot(value); setError('');
        if (preview) setReviews(rows);
        else showVerifiedReviews(rows);
        return true;
      });
      return () => { mounted = false; stop(); };
    }, [initial.id, remote, ready, backend, viewer]);

    const username = profile.username || profile.un || '';
    const avatar = safeImage(profile.avatar || profile.av);
    const banner = safeImage(profile.banner);
    const appearance = root.LorefyPublicAppearance ? root.LorefyPublicAppearance.normalize(profile) : {library_view:'grid',banner_position:50};
    const ownerStyle = root.LorefyPublicAppearance ? root.LorefyPublicAppearance.style(profile) : {};
    const viewerStyle = root.LorefyPublicAppearance?.viewerStyle?.(profile);
    const reviewsStyle = viewerStyle ? Object.assign(viewerStyle, {background:'var(--ui-bg)', borderRadius:16, padding:'4px 12px'}) : undefined;
    const spine = appearance.library_view === 'spines';
    const showcase = appearance.library_view === 'showcase';
    // Flow, Stack and Mosaic: lorefy-library-view.js finishes these containers (cover tint, tilt).
    const tileView = ['flow','stack','mosaic'].includes(appearance.library_view) ? ' is-' + appearance.library_view + '-view' : '';
    React.useEffect(() => {
      if (!root.document) return;
      const page=root.document.querySelector('.lf-reader-full');
      if(page)page.scrollTop=0;
    },[profile.id,ready]);
    React.useEffect(() => {
      if (!root.document) return;
      // The shared navigation is outside the profile DOM; theme it only while visiting.
      const nav=root.document.querySelector('.lf-bottom-nav');
      if(!nav)return;
      const previous={};
      Object.entries(ownerStyle).forEach(([key,value])=>{previous[key]=nav.style.getPropertyValue(key);nav.style.setProperty(key,value);});
      return ()=>Object.entries(previous).forEach(([key,value])=>value?nav.style.setProperty(key,value):nav.style.removeProperty(key));
    },[profile.id,profile.theme,ready]);

    const favoriteLimit = root.LorefyLibraryView?.favoriteLimit(appearance.library_view) ?? (showcase ? 3 : spine ? 7 : 4);
    // Another reader's works may not be in this device's catalog yet: fetch them, catalog-ingested then redraws.
    const wantedWorks = ready ? (profile.favorite_work_ids || []).slice(0, favoriteLimit).concat(libraryOpen ? Object.keys(profile.library_entries || {}) : []).map(String).join(',') : '';
    React.useEffect(() => {
      const loader = root.LorefyCatalogLoader;
      if (wantedWorks && loader?.loadWorks) Promise.resolve(loader.loadWorks(wantedWorks.split(','))).catch(() => {});
    }, [wantedWorks]);
    // Follow and dialog state must not rescan a reader's entire library.
    const canCompare = ready && !profile.is_private && !!(viewer || preview) && viewer !== profile.id &&
      !!root.LorefyProductCore?.tasteMatch;
    const collectionKeys = [props.viewerLibrary, props.viewerFavorites, canCompare, viewer, profile.id, profile.library_entries, profile.favorite_work_ids, profile.progress_by_id,
      profile.own_reviews, profile.favorite_type, favoriteLimit, props.workById, catalogRevision];
    if (!collectionCache.current || collectionKeys.some((value, index) => value !== collectionCache.current.keys[index])) {
      const works = (profile.favorite_work_ids || []).slice(0, favoriteLimit).map(props.workById).filter(Boolean);
      const library = Object.keys(profile.library_entries || {}).map(props.workById).filter(Boolean);
      const counts = {};
      library.concat(works).forEach(work => { if (work.type) counts[work.type] = (counts[work.type] || 0) + 1; });
      const favoriteType = root.LorefyPublicAppearance ? root.LorefyPublicAppearance.favoriteType(profile, props.workById) || '—'
        : Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || '—';
      const mine = {library:props.viewerLibrary || {}, favorites:props.viewerFavorites || []};
      const match = canCompare ? root.LorefyProductCore.tasteMatch(mine, {
        library:profile.library_entries, favorites:profile.favorite_work_ids
      }, props.workById) : null;
      const myIds = new Set([...Object.keys(mine.library), ...mine.favorites.map(String)]);
      const shared = match?.shared.map(props.workById).filter(Boolean) || [];
      const hasNew = library.some(work => !myIds.has(String(work.id)));
      collectionCache.current = { keys:collectionKeys, works, library, favoriteType, match, myIds, shared, hasNew };
    }
    const {works, library, favoriteType} = collectionCache.current;
    const characters = (profile.favorite_character_ids || []).filter(Boolean).slice(0, 4);
    const {match, shared, hasNew, myIds} = collectionCache.current;
    const librarySource = libraryFilter === 'shared' ? shared : library;
    const query = libraryQuery.trim().toLocaleLowerCase();
    const libraryRows = !libraryOpen ? library : librarySource.filter(work => {
      const id = String(work.id);
      if (libraryFilter === 'new' && myIds.has(id)) return false;
      return !query || [work.title, work.author, work.type].some(value => String(value || '').toLocaleLowerCase().includes(query));
    });
    const favoriteTypeLabel = {Manga:'مانجا',Manhwa:'مانهوا',Manhua:'مانها',Comics:'كوميكس',Book:'كتاب',Novel:'رواية','Light Novel':'لايت نوفل','Web Novel':'ويب نوفل'}[favoriteType] || favoriteType;

    async function follow() {
      const scope = lifecycle.current;
      if (busy || !ready || !isCurrent(scope) || scope.following) return;
      scope.following = true; scope.followRevision++;
      setBusy(true); setFollowError('');
      const id = profile.id, following = !profile.is_following;
      try {
        if (!backend?.toggleProfileFollow) throw new Error('Follow unavailable');
        const saved = await backend.toggleProfileFollow(id, following);
        if (!isCurrent(scope)) return;
        if (saved !== following) throw new Error('Follow not confirmed');
        setSnapshot(current => isCurrent(scope) && current.id === id ? { ...current, is_following:following,
          follower_count:Math.max(0, (Number(current.follower_count) || 0) + Number(following) - Number(!!current.is_following)) } : current);
        if (root.dispatchEvent && root.CustomEvent) root.dispatchEvent(new root.CustomEvent('lorefy:profile-follow-changed', { detail:{ profileId:id, following } }));
      } catch (_) { if (isCurrent(scope)) setFollowError(en ? 'Could not update follow status. Try again.' : 'تعذّر تحديث المتابعة. حاول مرة أخرى.'); }
      finally { if (isCurrent(scope)) { scope.following = false; setBusy(false); } }
    }
    function closeConnections() {
      if (lifecycle.current) lifecycle.current.connection = null;
      setConnections(null);
    }
    async function openConnections(kind, append = false) {
      const scope = lifecycle.current;
      if (!ready || !isCurrent(scope) || scope.connection?.loading && scope.connection.kind === kind) return;
      const id = profile.id;
      const previous = append && scope.connection?.kind === kind ? scope.connection : null;
      if (append && (!previous || !previous.more)) return;
      const token = {kind, loading:true, rows:previous?.rows || [], offset:previous?.offset || 0, more:true};
      scope.connection = token;
      const currentRequest = () => isCurrent(scope) && scope.connection === token;
      setLibraryOpen(false);
      setConnections({ id, ...token });
      try {
        const rows = await backend[kind === 'followers' ? 'listProfileFollowers' : 'listProfileFollowing'](id, CONNECTION_BATCH, token.offset);
        if (!currentRequest()) return;
        token.loading = false;
        token.offset += rows.length;
        token.more = rows.length === CONNECTION_BATCH;
        token.rows = Array.from(new Map(token.rows.concat(rows).map(reader => [reader.id, reader])).values());
        setConnections(current => currentRequest() && current && current.id === id && current.kind === kind ? { id, ...token } : current);
      } catch (_) {
        if (!currentRequest()) return;
        token.loading = false;
        setConnections(current => currentRequest() && current && current.id === id && current.kind === kind ? { id, ...token, error:true } : current);
      }
    }
    const image = (src, name, hero = false) => src ? h('img', { src, alt:name || '', loading:hero ? 'eager' : 'lazy', decoding:'async', onError:props.onImageError }) : h('span', { className:'lf-reader-image-placeholder' }, String(name || '').slice(0, 1));
    const ownerCover = work => {
      const custom = (profile.custom_work_covers || {})[work.id];
      const source = custom || (root.LorefyCoverAPI && root.LorefyCoverAPI.primary ? root.LorefyCoverAPI.primary(work) : work.cover || work.sourceCoverUrl || work.sourceCover || work.coverImage || work.image || work.img || '');
      return safeImage(root.LorefyCoverAPI && root.LorefyCoverAPI.displayUrl ? root.LorefyCoverAPI.displayUrl(source) : source);
    };
    const favoriteView = ['podium','prints','index'].includes(appearance.library_view) ? ' is-' + appearance.library_view + '-view' : tileView;
    const spineHeight = work => root.LorefyLibraryView ? root.LorefyLibraryView.spineHeight(work.title) : 188;
    const profileSpineHeight = work => root.LorefyLibraryView && root.LorefyLibraryView.profileSpineHeight ? root.LorefyLibraryView.profileSpineHeight(work.title) : 188;
    const spineCover = work => h('span', {className:'lf-library-cover'}, image(ownerCover(work),work.title), h('span',{className:'lf-library-spine-title','data-no-translate':true,dir:'auto'},work.title));
    const workCard = (work, extra, asSpine=spine) => {
      const card=h('button', { key:work.id, type:'button', className:'lf-reader-cover is-work', style:asSpine ? {'--spine-height':profileSpineHeight(work)+'px'} : undefined, onClick:() => props.onWork(work), 'aria-label':(root.document.documentElement.lang==='en'?'Open ':'فتح ') + work.title, ...(extra || {}) }, asSpine ? spineCover(work) : image(ownerCover(work), work.title), !asSpine && h('span',{className:'lf-reader-layout-cover-title','data-no-translate':'1',dir:'auto',title:work.title},work.title));
      return root.LorefyLibraryMedia ? root.LorefyLibraryMedia.card(card,{lang:root.document.documentElement.lang,src:ownerCover(work),workId:work.id,title:work.title,fit:asSpine?'cover':'contain'}) : card;
    };
    const characterWork = ref => {
      const character = ref && (ref.character || ref) || {};
      const workId = ref && (ref.workId || ref.work_id) || character.workId || character.work_id || character.mediaId || character.media_id;
      return workId ? props.workById(workId) : null;
    };
    const characterCard = (ref, index) => {
      const character = ref.character || ref;
      const name = character.name || character.latin || 'شخصية';
      const linkedWork = characterWork(ref);
      const portraitMap = profile.custom_character_images || {};
      const keys = [character.id, character.key, ref.characterKey, String(character.latin || character.name || '').trim().toLowerCase().replace(/\s+/g, '-').replace(/[^\w\u0600-\u06FF-]/g, '')];
      const characterKey = keys.find(key => key != null && portraitMap[String(key)]);
      const portrait = portraitMap[String(characterKey)] || character.image || character.img || character.cover;
      return h('button', {
        key:index,
        type:'button',
        className:'lf-reader-cover is-character',
        'data-character-card':true,
        disabled:!linkedWork,
        onClick:linkedWork ? () => props.onWork(linkedWork) : undefined,
        'aria-label':linkedWork ? 'فتح عمل ' + name : name
      }, h('span', { className:'lf-reader-character-image' }, image(safeImage(portrait), name)), h('strong', {dir:'auto','data-no-translate':'1',title:name}, name));
    };
    function shelf(kind, items) {
      if (!items.length) return null;
      return h('section', { className:'lf-reader-shelf', 'data-profile-shelf':kind, 'aria-label':kind === 'works' ? 'الأعمال المفضلة' : 'الشخصيات المفضلة' },
        h('header', { className:'lf-reader-shelf-head' }, h('h2', null, kind === 'works' ? 'الأعمال المفضلة' : 'الشخصيات المفضلة')),
        h('div', { className:'lf-reader-shelf-rail' + (kind==='works' && spine ? ' is-spine-view' : kind==='works' && showcase ? ' is-showcase-view' : kind==='works' && appearance.library_view==='shelf' ? ' is-favorite-list' : kind==='works' ? favoriteView : ''),
          'data-library-view':kind==='works' ? appearance.library_view : undefined,
          style:kind==='works' && spine ? {'--profile-spine-count':Math.min(items.length,7)} : undefined }, ...items)
      );
    }
    // The owner's Top authors (projected by get_public_profile_top_authors); hidden when there are none.
    function authorsShelf() {
      const pages = root.LorefyAuthorPage, rows = Array.isArray(profile.profile_top_authors) ? profile.profile_top_authors.slice(0, 4) : [];
      if (!pages || !rows.length) return null;
      const title = en ? 'Top authors' : 'المؤلفون المفضلون';
      return h('section', { className:'lf-reader-shelf lf-reader-top-authors', 'data-profile-shelf':'authors', 'aria-label':title },
        h('header', { className:'lf-reader-shelf-head' }, h('h2', null, title)),
        h('div', { className:'lf-profile-top-authors-row' }, ...rows.map(author => {
          const name = pages.displayName(author.name), score = Math.max(0, Math.min(5, Number(author.score) || 0));
          return h('button', { key:author.key, type:'button', className:'lf-profile-top-author', onClick:() => pages.open(author.name),
            'aria-label':name + (score ? '، ' + (en ? score + ' of 5' : score + ' من 5') : '') },
            h('span', { className:'lf-author-portrait', 'aria-hidden':true },
              h('span', { className:'lf-author-initials' }, pages.initials(name)),
              safeImage(author.image) && h('img', { src:safeImage(author.image), alt:'', loading:'lazy', decoding:'async' })),
            h('strong', { dir:'auto', 'data-no-translate':'1' }, name),
            score > 0 && h('span', { className:'lf-profile-top-author-score', 'aria-hidden':true }, ...Array.from({ length:score }, (_, i) => h(root.NenIcons.Feather, { key:i, size:12, 'aria-hidden':true }))));
        })));
    }
    const tasteTitle = en ? 'Taste match' : 'التوافق بينكما';
    function tasteDialog() {
      const close = () => setTasteOpen(false);
      const genreLabel = root.LorefyExploreStudio?.genreLabel;
      const genre = match.genre && (genreLabel?.(match.genre, en ? 'en' : 'ar') || match.genre);
      const subtitle = match.shared.length
        ? (en ? match.shared.length + (match.shared.length === 1 ? ' shared title' : ' shared titles') :
          match.shared.length === 1 ? 'عمل مشترك' : match.shared.length === 2 ? 'عملان مشتركان' :
          match.shared.length + (match.shared.length <= 10 ? ' أعمال مشتركة' : ' عملًا مشتركًا'))
        : (en ? 'No shared titles yet' : 'لا أعمال مشتركة حتى الآن');
      function breakdown(label, value) {
        return h('div', {className:'lf-pair-breakdown'},
          h('span', null, label), h('meter', {min:0, max:100, value, 'aria-label':label}),
          h('bdi', {dir:'ltr'}, value + '%'));
      }
      const detail = match.genreScore === null
        ? (en ? 'Based on shared titles. Too few titles have genre data.' : 'حسبنا النسبة من الأعمال المشتركة لقلّة بيانات التصنيفات.')
        : (en ? '55% shared titles and 45% genre similarity.' : 'الأعمال المشتركة لها وزن 55% وتشابه التصنيفات 45%.');
      return h('div', {className:'lf-reader-modal',role:'dialog',ref:modalHost,'aria-modal':true,
        'aria-label':tasteTitle,'data-no-translate':'1',onClick:close},
        h('section',{className:'lf-pair-sheet',onClick:event=>event.stopPropagation()},
          h('header',null,
            h('div',null,h('h2',null,tasteTitle,' ',h('bdi',{dir:'ltr'},match.score+'%')),
              h('p',null,subtitle,genre && ' · ',genre && h('bdi',null,genre))),
            h('button',{type:'button','aria-label':en?'Close':'إغلاق',onClick:close},icon('X'))),
        h('div', {className:'lf-pair-body'},
          breakdown(en ? 'Title overlap' : 'تشابه الأعمال', match.workScore),
          match.genreScore !== null && breakdown(en ? 'Genre similarity' : 'تشابه التصنيفات', match.genreScore),
          h('p', null, detail, ' ', en ? 'Compared ' + match.mine + ' of yours and ' + match.theirs + ' of theirs.' :
            'شملت المقارنة ' + match.mine + ' من أعمالك و' + match.theirs + ' من أعمال ' + (profile.name || username) + '.'),
          h('p',null,en ? 'Planned and dropped titles only count if favorited.' : 'نستبعد الرغبات والأعمال المتروكة إلا إذا كانت ضمن المفضلة.'),
          shared.length > 0 && h('div', {className:'lf-pair-books'}, ...shared.slice(0, 10).map(work =>
            h('button', {key:work.id, type:'button', 'aria-label':work.title, onClick:() => props.onWork(work)},
              h('span',{className:'lf-pair-cover','aria-hidden':true},ownerCover(work) ? image(ownerCover(work), '') : icon('BookOpen',24)), h('span', {dir:'auto'}, work.title)))),
          shared.length > 10 && h('button', {type:'button', className:'lf-pair-all', onClick:() => {close();showLibrary('shared');}},
            en ? 'See shared library titles' : 'عرض المشترك في المكتبة'))));
    }
    function showLibrary(filter) {
      if (!ready) return;
      closeConnections();
      setLibraryFilter(filter);
      setLibraryQuery('');
      setLibraryLimit(LIBRARY_BATCH);
      setLibraryOpen(true);
    }
    function libraryCard(work, preview) {
      const status = (profile.library_entries || {})[work.id] || '';
      const card=h('button', {
        key:work.id,
        type:'button',
        className:'lf-reader-library-card' + (spine ? ' lf-library-card' : ''),
        style:spine ? {'--spine-height':spineHeight(work)+'px'} : undefined,
        'data-library-preview':preview || undefined,
        onClick:() => { setLibraryOpen(false); props.onWork(work); },
        'aria-label':(root.document.documentElement.lang==='en'?'Open ':'فتح ') + work.title
      }, spine ? spineCover(work) : h('span', { className:'lf-reader-library-cover' }, image(ownerCover(work), work.title)), h('span', { className:'lf-reader-library-copy' + (spine ? ' lf-library-copy' : '') }, h('strong', {dir:'auto',title:work.title,'data-no-translate':'1'}, work.title), status && h('small', null, root.LorefyI18n.readingStatusLabel(status, root.document.documentElement.lang))));
      return root.LorefyLibraryMedia ? root.LorefyLibraryMedia.card(card,{lang:root.document.documentElement.lang,src:ownerCover(work),workId:work.id,title:work.title,fit:spine?'cover':'contain'}) : card;
    }
    const compose=root.LorefyReaderLayout?.composePublic || (page=>page);
    const decoration=root.LorefyProfileShop ? root.LorefyProfileShop.normalizeDecoration(profile.profile_decoration) : {};
    const back=h('button', { type:'button', className:'lf-reader-back', onClick:props.onBack, 'aria-label':root.document?.documentElement?.lang === 'en' ? 'Back' : 'رجوع' }, icon(root.document?.documentElement?.lang === 'en' ? 'ChevronLeft' : 'ChevronRight'));
    // The fixed decorative frame has room for controls above its scrolling artwork.
    const pinned=decoration.page && h('div',{className:'lf-reader-pinned-actions',key:'visitor-actions'},back);
    return compose(h('div', { key:initial.id + ':' + ready, className:'lf-public-profile-page lf-profile-page lf-reader-full', 'data-visitor-ready':ready,'data-profile-renderer':'full', 'aria-busy':loading,
      style:ownerStyle, 'data-owner-theme':appearance.theme, 'data-owner-library-view':appearance.library_view,
      'data-profile-decoration':JSON.stringify(decoration),
      ...(root.LorefyProfileLayout ? root.LorefyProfileLayout.attrs(root.LorefyProfileLayout.forProfile(profile)) : {'data-profile-layout':profile.profile_layout === 'immersive' ? 'immersive' : 'normal'}), 'data-lf-public-profile-id':profile.id },
      pinned,
      h('div', { className:'lf-reader-banner',style:{'--owner-banner-position':appearance.banner_position+'%'} }, image(banner, '', true),
        !pinned && back),
      h('div', { className:'lf-reader-surface' },
        h('div', { className:'lf-reader-identity' },
          h('div', { className:'lf-reader-avatar' }, image(avatar, profile.name || username, true)),
          h('h1', null, h('span', {className:'lf-reader-display-name',dir:'auto',title:profile.name || username}, profile.name || username)), h('p', { className:'lf-reader-handle', dir:'ltr' }, '@' + username),
          profile.bio && h('p', { className:'lf-reader-bio', dir:'auto' }, profile.bio),
          h('div',{className:'lf-visit-actions'},
            h('div', { className:'lf-reader-social-summary', 'aria-label':'إحصاءات التواصل' },
              h('button', { type:'button', className:'lf-reader-connection', 'data-connection':'following', disabled:!ready, onClick:() => openConnections('following') }, h('strong', null, ready ? Number(profile.following_count) || 0 : '—'), h('span', null, en ? 'Following' : 'يتابع')),
              h('span', { className:'lf-reader-social-divider', 'aria-hidden':true }),
              h('button', { type:'button', className:'lf-reader-connection', 'data-connection':'followers', disabled:!ready, onClick:() => openConnections('followers') }, h('strong', null, ready ? Number(profile.follower_count) || 0 : '—'), h('span', null, en ? 'Followers' : 'متابع'))),
            h('div', { className:'lf-reader-primary-actions' },
              h('button', { type:'button', className:'lf-reader-follow' + (ready && profile.is_following ? ' is-following' : ''), 'data-follow-action':true, onClick:follow, disabled:!ready, 'aria-disabled':busy || undefined, 'aria-busy':busy, 'aria-pressed':ready ? !!profile.is_following : undefined },
                h('span', {className:'lf-reader-follow-symbol','aria-hidden':true}, icon(ready && profile.is_following ? 'UserCheck' : 'UserPlus', 17)),
                h('span', null, profile.is_following && ready ? (en ? 'Following' : 'متابَع') : (en ? 'Follow' : 'متابعة'))),
              match && h('button',{type:'button',className:'lf-pair','data-taste-score':match.score,
                'aria-label':tasteTitle+' '+match.score+'%', 'aria-haspopup':'dialog',
                onClick:()=>setTasteOpen(true),style:{'--score':match.score+'%'}},
                h('bdi',{dir:'ltr'},match.score+'%'))),
            h('div', { className:'lf-reader-socials', 'aria-label':'روابط التواصل' },
                ...Object.entries(profile.social_links || {}).map(([kind, value]) => {
                  const href = socialUrl(kind, value);
                  return href ? h('a', { key:kind, href, target:'_blank', rel:'noopener noreferrer', 'aria-label':kind, title:kind },
                    props.socialGlyph ? h(props.socialGlyph, { k:kind, size:19 }) : icon('Globe')) : null;
                })),
              followError && h('p', {role:'alert', className:'lf-reader-follow-error'}, followError)),
          loading && h('p', { role:'status', className:'lf-reader-loading' }, loadingLabel),
          error && h('div', { role:'alert', className:'lf-reader-error' }, error, h('button', { type:'button', onClick:() => setAttempt(attempt + 1) }, en ? 'Try again' : 'إعادة المحاولة')),
          h('div', { className:'lf-reader-metrics' }, ...[
            ['MessageCircle', profile.review_count == null ? ownReviews.length : Number(profile.review_count) || 0, 'مراجعة'],
            ['MessagesSquare', profile.profile_details_pending ? '—' : Number(profile.post_count) || 0, 'منشور'],
            ['BookMarked', Number(profile.completed_count) || 0, 'مكتملة'],
            ['BookOpen', Number(profile.total_chapters) || 0, 'فصل'],
            ['Clock', Number(profile.read_hours) || 0, 'ساعات تقديرية'],
            ['Heart', favoriteTypeLabel, 'النوع المفضل']
          ].map(([symbol, value, label]) => {
            const isPosts = symbol === 'MessagesSquare';
            return h(isPosts ? 'button' : 'div', {
              key:symbol,
              type:isPosts ? 'button' : undefined,
              disabled:isPosts ? !ready : undefined,
              'data-profile-stat':symbol,
              'data-favorite-type':symbol === 'Heart' ? true : undefined,
              'aria-label':isPosts ? 'عرض منشورات القارئ' : undefined,
              onClick:isPosts ? () => {
                if (props.onPosts) props.onPosts(profile);
                else if (root.LorefyProfileSections) root.dispatchEvent(new root.CustomEvent('lorefy:open-profile-section', {detail:{tab:'posts'}}));
                else root.dispatchEvent(new root.CustomEvent('lorefy:open-reader-posts', { detail:profile }));
              } : undefined
            }, icon(symbol), h('strong', null, ready ? value : '—'), h('span', null, label));
          }))),
        ready && !profile.profile_details_pending && !works.length && !characters.length && !profile.profile_top_authors?.length && !library.length &&
          h('p',{className:'lf-reader-empty','data-visitor-shelf-empty':'overview'},en ? 'No public picks yet.' : 'لم يشارك هذا القارئ أعمالًا بعد.'),
        shelf('works', works.map(work => workCard(work))),
        shelf('characters', characters.map(characterCard)),
        authorsShelf(),
        library.length > 0 && h('section', { className:'lf-reader-shelf lf-reader-library-preview', 'aria-label':'المكتبة' },
          h('header', { className:'lf-reader-shelf-head' }, h('h2', null, 'المكتبة'), h('button', { type:'button', className:'lf-reader-view-all', 'data-library-view-all':true, disabled:!ready, onClick:() => showLibrary('all') }, 'عرض الكل', h('span', null, library.length), icon(root.document?.documentElement?.lang === 'en' ? 'ChevronRight' : 'ChevronLeft', 15))),
          h('div', { className:'lf-reader-library-grid' + (spine ? ' lf-library-grid is-spine-view' : showcase ? ' is-showcase-view' : appearance.library_view==='shelf' ? ' is-owner-list' : tileView), 'data-library-view':appearance.library_view }, ...library.slice(0, tileView ? 5 : 4).map(work => libraryCard(work, true)))),
        h('section', { className:'lf-public-profile-reviews', style:reviewsStyle }, h('h2', null, 'المراجعات'), ownReviews.length ? ownReviews.map(props.renderReview) : ready && h('p', { className:'lf-reader-empty' }, 'لا مراجعات بعد'))),
      match && tasteOpen && tasteDialog(),
      ready && libraryOpen && h('div', { className:'lf-reader-modal', ref:modalHost, role:'dialog', 'aria-modal':true, 'aria-label':en ? 'Reader library' : 'مكتبة القارئ', onClick:() => setLibraryOpen(false) },
        h('section', { className:'lf-reader-library-dialog', onClick:event => event.stopPropagation() },
          h('header', null, h('div', null, h('h2', null, en ? 'Library' : 'المكتبة'), h('p', null, workCount(library.length))), h('button', { type:'button', onClick:() => setLibraryOpen(false), 'aria-label':en ? 'Close' : 'إغلاق' }, icon('X'))),
          h('label', {className:'lf-reader-library-search'}, icon('Search',18), h('input', {ref:librarySearch,type:'search',value:libraryQuery,'data-profile-library-search':true,
            'aria-label':en ? 'Search this library' : 'ابحث في مكتبة القارئ',placeholder:en ? 'Title or author' : 'اسم العمل أو المؤلف',
            onChange:event => {setLibraryQuery(event.target.value);setLibraryLimit(LIBRARY_BATCH);}})),
          canCompare && (shared.length > 0 || hasNew) && h('div',{className:'lf-visit-filters'},
            ...[['all',en?'All':'الكل'],['shared',en?'Shared':'المشترك'],['new',en?'New to you':'جديد عليك']]
              .filter(([key]) => key === 'all' || (key === 'shared' ? shared.length > 0 : hasNew))
              .map(([key,label]) => h('button',{key,type:'button','aria-pressed':libraryFilter===key,onClick:()=>{
                setLibraryFilter(key);setLibraryLimit(LIBRARY_BATCH);
              }},label))),
          h('p', {className:'lf-reader-result-count',role:'status','aria-live':'polite'}, workCount(libraryRows.length)),
          h('div', { className:'lf-reader-library-grid is-full' + (spine ? ' lf-library-grid is-spine-view' : showcase ? ' is-showcase-view' : appearance.library_view==='shelf' ? ' is-owner-list' : tileView), 'data-library-view':appearance.library_view }, ...libraryRows.slice(0,libraryLimit).map(work => libraryCard(work, false))),
          !libraryRows.length && h('div',{className:'lf-reader-empty'},h('p',null,en ? 'No matching works. Try another title or author.' : 'لا أعمال مطابقة. جرّب عنوانًا أو مؤلفًا آخر.'),h('button',{type:'button','data-profile-library-clear':true,onClick:()=>{setLibraryFilter('all');setLibraryQuery('');setLibraryLimit(LIBRARY_BATCH);librarySearch.current.focus();}},en ? 'Clear search' : 'مسح البحث')),
          libraryRows.length > libraryLimit && h('button',{type:'button',className:'lf-reader-load-more','data-profile-library-more':true,onClick:()=>setLibraryLimit(value=>value+LIBRARY_BATCH)},moreLabel))),
      ready && connections && connections.id === profile.id && h('div', { className:'lf-reader-modal', ref:modalHost, role:'dialog', 'aria-modal':true, 'aria-label':connections.kind === 'followers' ? (en ? 'Followers' : 'المتابعون') : (en ? 'Following' : 'يتابع'), onClick:event => { if (event.target === event.currentTarget) closeConnections(); } },
        h('section', null, h('header', null, h('h2', null, connections.kind === 'followers' ? (en ? 'Followers' : 'المتابعون') : (en ? 'Following' : 'يتابع')), h('button', { type:'button', onClick:closeConnections, 'aria-label':en ? 'Close' : 'إغلاق' }, icon('X'))),
          ...connections.rows.map(reader => h('button', {
            key:reader.id, type:'button', className:'lf-reader-connection-row', onClick:() => { closeConnections(); root.dispatchEvent(new root.CustomEvent('lorefy:open-reader-profile', { detail:reader })); }
          }, root.LorefyUserExperience?.ConnectionIdentity
            ? h(root.LorefyUserExperience.ConnectionIdentity,{src:safeImage(reader.avatar),name:reader.name,username:reader.username})
            : (reader.name || reader.username), icon(en?'ChevronRight':'ChevronLeft',16))),
          connections.loading && h('p', {role:'status'}, loadingLabel),
          connections.error ? h('button', { type:'button',className:'lf-reader-load-more', onClick:() => openConnections(connections.kind,connections.rows.length>0) }, en ? 'Try again' : 'إعادة المحاولة')
            : connections.more && h('button', {type:'button',className:'lf-reader-load-more','data-profile-connections-more':true,disabled:connections.loading,onClick:()=>openConnections(connections.kind,true)},moreLabel),
          !connections.loading && !connections.error && !connections.rows.length && h('p',{className:'lf-profile-connection-empty'},
            connections.kind === 'followers' ? (en ? 'No followers yet.' : 'لا يوجد متابعون بعد.') : (en ? 'Not following anyone yet.' : 'لا يتابع أي قارئ بعد.'))))
    ),{lang:root.document?.documentElement?.lang,onBack:props.onBack});
  };
})(window);
