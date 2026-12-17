(function (global) {
  "use strict";

  var doc = global.document;
  if (!doc || global.LorefyShareStudio) return;

  var scheduled = false;

  function ratingFeather() {
    var nodes = global.lucide.icons.Feather[2];
    var svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ['viewBox', 'fill', 'stroke', 'stroke-width'].forEach(function (key, index) {
      svg.setAttribute(key, ['0 0 24 24', 'currentColor', 'currentColor', '1.8'][index]);
    });
    svg.setAttribute('width', '16'); svg.setAttribute('height', '16'); svg.setAttribute('aria-hidden', 'true');
    nodes.forEach(function (node) {
      var child = doc.createElementNS('http://www.w3.org/2000/svg', node[0]);
      Object.keys(node[1]).forEach(function (key) { child.setAttribute(key, node[1][key]); }); svg.appendChild(child);
    });
    svg.style.color = 'var(--ui-rating)';
    svg.style.background = 'var(--ui-surface)';
    svg.style.borderRadius = '4px';
    svg.children[1].style.stroke = 'color-mix(in srgb,currentColor 30%,var(--ui-bg))';
    return svg;
  }
  function sanitizeUrl() {
    var url = new URL(global.location.href);
    url.searchParams.delete("fresh");
    return url.href;
  }

  function sourceToFile(src, name) {
    return fetch(src).then(function (response) { return response.blob(); }).then(function (blob) {
      return new File([blob], name || "lorefy-story.png", { type: blob.type || "image/png" });
    });
  }

  function fileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || "")); };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function isNativeRuntime() {
    var capacitor = global.Capacitor;
    try {
      return !!(capacitor && (
        (typeof capacitor.isNativePlatform === "function" && capacitor.isNativePlatform()) ||
        (typeof capacitor.getPlatform === "function" && capacitor.getPlatform() !== "web")
      ));
    } catch (error) {
      return false;
    }
  }

  function getCapacitorPlugin(name) {
    var capacitor = global.Capacitor;
    if (!capacitor || !name) return null;
    try {
      if (capacitor.Plugins && capacitor.Plugins[name]) return capacitor.Plugins[name];
      if (typeof capacitor.getPlugin === "function") return capacitor.getPlugin(name);
    } catch (error) {}
    return null;
  }

  function nativeMediaProxySource(src) {
    var value = String(src || "").trim();
    if (!/^https:\/\//i.test(value)) return value;
    if (global.LorefyDataProxy && typeof global.LorefyDataProxy.mediaUrl === "function") {
      var gateway = global.LorefyDataProxy.mediaUrl(value);
      if (gateway !== value) return gateway;
    }
    var release = global.LOREFY_RELEASE || {};
    var supabase = (release.supabase && release.supabase.url) || (global.LOREFY_SUPABASE && global.LOREFY_SUPABASE.url) || "";
    if (!/^https:\/\//i.test(String(supabase))) return value;
    return String(supabase).replace(/\/+$/, "") + "/functions/v1/lorefy-public/media?url=" + encodeURIComponent(value);
  }

  function mediaProxySource(src) {
    var value = String(src || "").trim();
    if (!/^https:\/\//i.test(value) || isNativeRuntime()) return value;
    if (global.LorefyDataProxy && typeof global.LorefyDataProxy.mediaUrl === "function") {
      return global.LorefyDataProxy.mediaUrl(value);
    }
    return "/api/media?url=" + encodeURIComponent(value);
  }

  function shareSourceCandidates(src) {
    var value = String(src || "").trim();
    if (!value) return [];
    try {
      var safeMedia = global.LorefyRightsSafeMedia;
      if (safeMedia && typeof safeMedia.enabled === "function" && safeMedia.enabled() &&
          typeof safeMedia.isAllowedUrl === "function" && !safeMedia.isAllowedUrl(value)) return [];
    } catch (error) {}
    if (/^(data:|blob:)/i.test(value)) return [value];
    try {
      var parsed = new URL(value, global.location.href);
      if (parsed.pathname === "/api/media" || /\/functions\/v1\/lorefy-public\/media$/i.test(parsed.pathname)) {
        var original = parsed.searchParams.get("url") || "";
        if (!original) return [value];
        return isNativeRuntime()
          ? [nativeMediaProxySource(original), original]
          : [mediaProxySource(original), original];
      }
    } catch (error) {}
    if (/^https:\/\//i.test(value)) {
      return Array.from(new Set(isNativeRuntime() ? [nativeMediaProxySource(value), value] : [mediaProxySource(value), value]));
    }
    return [value];
  }

  function characterShareItems(selected, cast, imageOf) {
    cast = Array.isArray(cast) ? cast : [];
    return (selected || []).map(function (character) {
      var name = String(character && character.name || "").trim();
      var image = imageOf(character) || "";
      if (!image) {
        var match = cast.find(function (row) {
          return character && row && String(character.id || "") === String(row.id || "") && !!character.id;
        }) || cast.find(function (row) {
          return row && name && String(row.name || "").trim().toLowerCase() === name.toLowerCase();
        });
        if (match) image = imageOf(match) || "";
      }
      return { name: name, img: image };
    });
  }

  function loadImage(src) {
    var candidates = shareSourceCandidates(src);
    return new Promise(function (resolve) {
      var index = 0;
      var seen = {};
      function next() {
        var candidate = candidates[index++];
        if (!candidate) return resolve(null);
        if (seen[candidate]) return next();
        seen[candidate] = true;
        var image = new Image();
        var settled = false;
        var finish = function (value) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (value) resolve(value);
          else next();
        };
        var timer = setTimeout(function () { finish(null); }, 12000);
        if (!/^(data:|blob:)/i.test(candidate)) image.crossOrigin = "anonymous";
        image.onload = function () { finish(image); };
        image.onerror = function () { finish(null); };
        image.src = candidate;
      }
      next();
    });
  }

  function cardTitle(card) {
    var preferred = card.querySelector(".lf-work-share-card-new h3, .lf-cb-poster h3, .lf-pref-share-sheet-head strong, h2, h3");
    if (preferred && preferred.textContent.trim()) return preferred.textContent.trim();
    var text = card.textContent.replace(/\s+/g, " ").trim();
    return text.split(/مشاركة|حفظ|نسخ/).filter(Boolean)[0] || "رف Lorefy";
  }

  function shareText(card) {
    var title = cardTitle(card);
    return title + " — من رفّي على Lorefy\n#Lorefy";
  }

  function findWorkRating(original) {
    var ownText = original ? original.textContent.replace(/\s+/g, " ") : "";
    var beforeOwn = ownText.match(/([0-5](?:\.[0-9]{1,2})?)\s*\/\s*5\s*(?:تقييمي الشخصي|تقييمي|تقييمك)/);
    if (beforeOwn) return beforeOwn[1];
    var explicit = ownText.match(/(?:تقييمي|تقييمك|التقييم)\s*([0-5](?:\.[0-9]{1,2})?)/);
    if (explicit) return explicit[1];
    var candidates = Array.prototype.slice.call(doc.querySelectorAll(".lf-detail-page *")).filter(function (node) {
      return node.childElementCount === 0 && /^[0-5](?:\.[0-9]{1,2})$/.test(node.textContent.trim());
    }).map(function (node) { return node.textContent.trim(); });
    return candidates[0] || "—";
  }

  function collectImages(card) {
    var seen = {};
    var preferred = card.querySelectorAll(".lf-work-share-cover img");
    if (!preferred.length) preferred = card.querySelectorAll(".lf-cb-poster-tile img");
    var images = preferred.length ? preferred : card.querySelectorAll("img");
    return Array.prototype.slice.call(images).map(function (img) { return img.getAttribute("data-share-src") || img.currentSrc || img.src || ""; }).filter(function (src) {
      if (!src || seen[src]) return false;
      seen[src] = true;
      return true;
    }).slice(0, 10);
  }

  function collectLabels(card, count) {
    var exact = card.querySelectorAll(".lf-cb-poster-name, .lf-pref-slot-cover + strong");
    var nodes = exact.length ? exact : card.querySelectorAll("h3, [style*='font-weight: 900']");
    var labels = Array.prototype.slice.call(nodes)
      .map(function (node) { return node.textContent.replace(/\s+/g, " ").trim(); })
      .filter(Boolean);
    return Array.from({ length: count }).map(function (_, index) { return labels[index] || (index === 0 ? cardTitle(card) : "Lorefy"); });
  }

  function imageSource(image) {
    return image && (image.getAttribute("data-share-src") || image.currentSrc || image.src) || "";
  }

  function collectShelfItems(card) {
    var rows = Array.prototype.slice.call(card.querySelectorAll(".lf-cb-poster-tile, .lf-share-studio-source"));
    if (rows.length) {
      return rows.slice(0, 10).map(function (row) {
        var image = row.querySelector("img");
        var label = row.querySelector(".lf-cb-poster-name");
        return {
          src: row.getAttribute?.("data-share-src") || imageSource(image),
          rank: Number(row.getAttribute?.("data-share-rank") || row.querySelector("b")?.textContent) || undefined,
          label: label ? label.textContent.replace(/\s+/g, " ").trim() : ""
        };
      });
    }
    var images = collectImages(card);
    var labels = collectLabels(card, images.length);
    return images.map(function (src, index) { return { src: src, label: labels[index] || "" }; });
  }


  function buildPrintFile(model, template, name) {
    var composer = global.LorefyShareComposer;
    if (!composer) return Promise.reject(new Error('Share renderer unavailable'));
    return composer.buildFile(model, { template: template, format: 'story' }, loadImage, name);
  }

  function buildShelfStoryFile(card) {
    var kind = card.getAttribute('data-lf-share-kind');
    var subject = 'works';
    if (card.querySelector('.lf-cb-poster-tile') || kind === 'ranking' || kind === 'top-characters') {
      subject = 'characters';
      kind = kind === 'top-characters' ? 'top' : 'ranking';
    } else if (card.querySelector('.lf-community-review-share-preview')) kind = 'review';
    else if (card.querySelector('.lf-work-share-card-new')) kind = 'work';
    else kind = 'list';

    var title = cardTitle(card);
    function caption(selector) { return card.querySelector(selector)?.textContent.trim() || ''; }
    var profile = {name:caption('.lf-work-share-user strong'),handle:caption('.lf-work-share-user small'),
      avatar:imageSource(card.querySelector('.lf-work-share-user img'))};
    if (kind !== 'review' && !profile.name && !profile.handle && !profile.avatar && global.LorefyShareComposer?.currentProfile) {
      profile = global.LorefyShareComposer.currentProfile();
    }
    var rows = collectShelfItems(card).filter(function (item) { return item.src || item.label; });
    var input = {kind:kind,subject:subject,title:title,subtitle:caption('.lf-share-source-subtitle'),profile:profile,items:rows.map(function (item) {
      return {name:item.label,image:item.src,rank:item.rank};
    })};
    if (kind === 'work' || kind === 'review') {
      input.items = [{name:title,image:card.querySelector('.lf-work-share-cover')?.getAttribute('data-share-src') || imageSource(card.querySelector('.lf-work-share-cover img'))}];
      var rating = caption('.lf-work-share-rating span');
      input.rating = rating ? Number(rating) : null;
      var copy = caption('.lf-work-share-card-new p');
      if (kind === 'review') input.text = copy;
      else input.subtitle = copy;
    }
    var template = kind === 'review' ? 'ticket' : kind === 'list' ? 'shelf' : 'poster';
    return buildPrintFile(input, template, 'lorefy-story.png');
  }

  function buildCommunityPostFile(post) {
    var attachment = post.attachment || {}, top = post.kind === 'top';
    var subject = top ? attachment.subject || 'characters' : 'works';
    return buildPrintFile({
      kind:top ? 'top' : 'list', subject:subject, title:attachment.title,
      text:attachment.spoilerBody === true ? '' : post.body, profile:post.profile,
      items:Array.isArray(attachment.items) ? attachment.items.slice(0,10) : []
    }, 'poster', 'lorefy-community.png');
  }

  function previewFile(card) {
    var prepared = card.querySelector(".lf-pref-share-image-preview[src], .lf-character-story-preview[src]");
    if (prepared && prepared.src) return sourceToFile(prepared.src, "lorefy-story.png").catch(function () { return buildShelfStoryFile(card); });
    return buildShelfStoryFile(card);
  }

  function freshStoryFile(card) {
    return previewFile(card).then(function (file) {
      card.__lfStoryFile = Promise.resolve(file);
      return file;
    });
  }

  function downloadFile(file) {
    var url = URL.createObjectURL(file);
    var link = doc.createElement("a");
    link.href = url;
    link.download = file.name || "lorefy-story.png";
    doc.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1600);
  }

  function nativeFileName(file) {
    var raw = String((file && file.name) || "lorefy-story.png").replace(/[^a-z0-9._-]+/gi, "-");
    return "Lorefy/" + Date.now() + "-" + (raw || "share.png");
  }

  async function persistNativeShareFile(file, temporary) {
    var filesystem = getCapacitorPlugin("Filesystem");
    if (!isNativeRuntime() || !filesystem || !file) return null;
    var dataUrl = await fileToDataUrl(file);
    var base64 = String(dataUrl).split(",")[1] || "";
    if (!base64) throw new Error("share-image-empty");
    return filesystem.writeFile({
      path: nativeFileName(file),
      data: base64,
      directory: temporary && global.Capacitor?.getPlatform?.() === "android" ? "CACHE" : "DOCUMENTS",
      recursive: true
    });
  }

  async function saveNativeShareFile(file) {
    var saved = await persistNativeShareFile(file);
    if (saved && saved.uri) return saved.uri;
    if (file) downloadFile(file);
    return "";
  }

  async function nativeFileShare(file, title, text) {
    var nativeShare = getCapacitorPlugin("Share");
    if (isNativeRuntime() && nativeShare && nativeShare.share && file) {
      var saved = await persistNativeShareFile(file, true);
      if (!saved || !saved.uri) throw new Error("share-image-file-unavailable");
      try {
        await nativeShare.share({
          title: title,
          text: text,
          files: [saved.uri],
          dialogTitle: globalThis.document?.documentElement?.lang === "en" ? "Share from Lorefy" : "مشاركة من Lorefy"
        });
      } catch (error) {
        // Capacitor Android rejects a dismissed chooser with a plain Error.
        if (/^Share cancel(l)?ed$/i.test(error?.message)) {
          throw Object.assign(new Error(error.message), { name: "AbortError" });
        }
        throw error;
      }
      return true;
    }
    if (navigator.share && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ title: title, text: text, files: [file] });
      return true;
    }
    if (navigator.share && !file) {
      await navigator.share({ title: title, text: text, url: sanitizeUrl() });
      return true;
    }
    if (file) downloadFile(file);
    return false;
  }

  function icon(platform) {
    if (platform === "instagram") return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';
    if (platform === "x") return '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z"/></svg>';
    if (platform === "whatsapp") return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.1A8 8 0 1 1 20 11.5Z"/><path d="M8.6 8.3c.8 3.1 2.5 4.8 5.6 5.7"/></svg>';
    if (platform === "telegram") return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>';
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
  }

  function platformButton(platform, label) {
    return '<button type="button" class="lf-share-platform" data-platform="' + platform + '"><span class="lf-share-platform-icon">' + icon(platform) + '</span><small>' + label + '</small></button>';
  }

  var INSTAGRAM_PLATFORM_SELECTOR = '[data-platform="instagram"]';

  async function handlePlatform(card, platform, status) {
    var text = shareText(card);
    var title = cardTitle(card);
    status.textContent = platform === "instagram" ? "اختر Instagram ثم قصتك من نافذة المشاركة." : "جاري تجهيز الصورة للمشاركة…";
    try {
      var file = await freshStoryFile(card);
      var shared = await nativeFileShare(file, title, text);
      status.textContent = shared ? "الصورة جاهزة للمشاركة." : "تم تنزيل الصورة. يمكنك إرفاقها في منشورك.";
    } catch (error) {
      if (error && error.name === "AbortError") status.textContent = "تم إلغاء المشاركة.";
      else if (error && error.code === "LOREFY_SHARE_MEDIA_UNAVAILABLE") status.textContent = error.message;
      else status.textContent = "تعذرت المشاركة. يمكنك إعادة المحاولة أو حفظ الصورة.";
    }
  }

  function addPlatformRail(card, beforeNode) {
    if (!card || card.querySelector(":scope > .lf-share-studio-platforms")) return;
    var section = doc.createElement("section");
    section.className = "lf-share-studio-platforms";
    section.innerHTML = '<strong>شارك إلى</strong><div class="lf-share-platform-row">' +
      platformButton("instagram", "ستوري") +
      platformButton("x", "X") +
      platformButton("whatsapp", "واتساب") +
      platformButton("telegram", "تيليجرام") +
      platformButton("more", "المزيد") +
      '</div><button type="button" class="lf-share-save-image">حفظ الصورة</button><p class="lf-share-studio-status" aria-live="polite"></p>';
    card.insertBefore(section, beforeNode || null);
    var status = section.querySelector(".lf-share-studio-status");
    var post=doc.createElement('button');
    post.type='button';post.className='lf-share-to-lorefy';
    post.textContent=doc.documentElement.lang==='en'?'Post on Lorefy':'غرّد في لورفاي';
    section.insertBefore(post,status);
    post.addEventListener('click',async function(){
      var owner=global.LorefyBackend?.user?.id;
      function valid(){return card.isConnected&&owner===global.LorefyBackend?.user?.id;}
      post.disabled=true;
      try{
        var file=await freshStoryFile(card);
        if(valid())await global.LorefyCommunity.composeImage(file,cardTitle(card),valid,false,post);
      }catch(_){status.textContent=doc.documentElement.lang==='en'?'Could not attach the picture':'تعذر إرفاق الصورة';}
      finally{post.disabled=false;}
    });
    section.addEventListener("click", function (event) {
      var save = event.target.closest(".lf-share-save-image");
      if (save) {
        save.disabled = true;
        status.textContent = "جارٍ حفظ الصورة…";
        return freshStoryFile(card).then(function (file) {
          if (!file) throw new Error("share-image-empty");
          return saveNativeShareFile(file);
        }).then(function () {
          status.textContent = isNativeRuntime() ? "حُفظت الصورة في ملفات Lorefy." : "تم تنزيل الصورة.";
        }).catch(function () {
          status.textContent = "تعذر حفظ الصورة. أعد المحاولة.";
        }).finally(function () { save.disabled = false; });
        return;
      }
      var button = event.target.closest(".lf-share-platform");
      if (!button) return;
      handlePlatform(card, button.getAttribute("data-platform"), status);
    });
    var instagramButton = section.querySelector(INSTAGRAM_PLATFORM_SELECTOR);
    if (instagramButton) instagramButton.title = "مشاركة الصورة إلى ستوري Instagram";
  }

  function enhanceProfile() {
    var page = doc.querySelector(".lf-profile-page");
    if (!page) return;
    page.classList.add("lf-profile-merged");
    // The favorites editor owns slot actions and keyboard semantics.
  }

  function enhancePreferenceShare() {
    Array.prototype.forEach.call(doc.querySelectorAll(".lf-pref-share-sheet-card"), function (card) {
      card.classList.add("lf-share-studio-card");
      addPlatformRail(card, card.querySelector(".lf-pref-share-sheet-actions"));
    });
  }

  function enhanceCharacterShare() {
    Array.prototype.forEach.call(doc.querySelectorAll(".lf-cb-share-card"), function (card) {
      card.classList.add("lf-share-studio-card");
      addPlatformRail(card, card.querySelector(".lf-cb-share-actions"));
      var preview = card.querySelector(".lf-cb-share-preview");
      var poster = preview && preview.querySelector(".lf-cb-poster");
      if (!preview || !poster) return;
      var signature = Array.prototype.map.call(poster.querySelectorAll("img"), function (image) { return image.getAttribute("data-share-src") || image.currentSrc || image.src; }).join("|");
      if (card.__lfCharacterPreviewSignature === signature && preview.querySelector(".lf-character-story-preview")) return;
      card.__lfCharacterPreviewSignature = signature;
      clearTimeout(card.__lfCharacterPreviewTimer);
      card.__lfCharacterPreviewTimer = setTimeout(function () {
        var loading = preview.querySelector(".lf-character-story-loading");
        if (!loading) {
          loading = doc.createElement("div");
          loading.className = "lf-character-story-loading";
          loading.textContent = "جاري تجهيز صور الشخصيات…";
          preview.appendChild(loading);
        }
        card.__lfStoryFile = null;
        buildShelfStoryFile(card).then(function (file) {
          card.__lfStoryFile = Promise.resolve(file);
          return fileToDataUrl(file);
        }).then(function (url) {
          var image = preview.querySelector(".lf-character-story-preview");
          if (!image) {
            image = doc.createElement("img");
            image.className = "lf-character-story-preview";
            image.alt = "صورة قائمة الشخصيات للمشاركة";
            preview.appendChild(image);
          }
          image.src = url;
          poster.classList.add("is-story-source-hidden");
          loading.remove();
        }).catch(function () { loading.textContent = "تعذر تجهيز بعض الصور. حاول مرة أخرى."; });
      }, 1200);
    });
  }

  function enhanceReviewShare() {
    Array.prototype.forEach.call(doc.querySelectorAll(".lf-review-share-sheet-card"), function (card) {
      card.classList.add("lf-share-studio-card");
      addPlatformRail(card);
    });
  }

  function enhanceWorkShare() {
    Array.prototype.forEach.call(doc.querySelectorAll(".nc-fade"), function (fade) {
      if (fade.classList.contains("lf-work-share-sheet")) return;
      var text = fade.textContent.replace(/\s+/g, " ");
      if (text.indexOf("مشاركة العمل") < 0 || text.indexOf("نسخ الرابط") < 0) return;
      fade.classList.add("lf-work-share-sheet");
      var card = fade.querySelector(":scope > .nc-sheet");
      if (!card) return;
      card.classList.add("lf-share-studio-card");
      var children = card.children;
      if (children[2]) {
        var original = children[2];
        var lines = original.innerText.split("\n").map(function (line) { return line.trim(); }).filter(Boolean);
        var images = original.querySelectorAll("img");
        original.classList.add("lf-work-share-preview", "lf-work-share-original");
        var cover = images[1] || images[0];
        var avatar = images[2] || null;
        var type = lines[0] || "عمل";
        var title = lines[1] || "من رف Lorefy";
        var meta = lines[2] || "";
        var handle = lines.filter(function (line) { return line.charAt(0) === "@"; })[0] || "@lorefy_reader";
        var handleIndex = lines.indexOf(handle);
        var accountName = handleIndex > 0 ? lines[handleIndex - 1] : "قارئ Lorefy";
        var rating = findWorkRating(original);
        var preview = doc.createElement("article");
        preview.className = "lf-work-share-card-new lf-share-shelf-preview";
        preview.innerHTML = '<header><strong>LOREFY</strong><span>من رف القارئ</span></header><div class="lf-work-share-cover"></div><div class="lf-work-share-shelf" aria-hidden="true"></div><span class="lf-work-share-type"></span><h3></h3><p></p><div class="lf-work-share-user"><span class="lf-work-share-avatar"></span><span class="lf-work-share-user-copy"><strong></strong><small></small></span><b class="lf-work-share-rating"><i></i><span></span></b></div><footer><span>اكتشف · قيّم · شارك</span><b>#Lorefy</b></footer>';
        if (cover) {
          var cleanCover = doc.createElement("img");
          cleanCover.src = cover.currentSrc || cover.src;
          cleanCover.alt = title;
          cleanCover.referrerPolicy = "no-referrer";
          preview.querySelector(".lf-work-share-cover").appendChild(cleanCover);
        }
        preview.querySelector(".lf-work-share-type").textContent = type;
        preview.querySelector("h3").textContent = title;
        preview.querySelector("p").textContent = meta;
        if (avatar) {
          var avatarImage = doc.createElement("img");
          avatarImage.src = avatar.currentSrc || avatar.src;
          avatarImage.alt = accountName;
          preview.querySelector(".lf-work-share-avatar").appendChild(avatarImage);
        }
        preview.querySelector(".lf-work-share-user-copy strong").textContent = accountName;
        preview.querySelector(".lf-work-share-user-copy small").textContent = handle;
        preview.querySelector(".lf-work-share-rating span").textContent = rating;
        preview.querySelector(".lf-work-share-rating i").replaceChildren(ratingFeather());
        card.insertBefore(preview, original.nextSibling);
      }
      addPlatformRail(card, card.lastElementChild);
    });
  }

  function scan() {
    scheduled = false;
    enhanceProfile();
    enhancePreferenceShare();
    enhanceCharacterShare();
    enhanceReviewShare();
    enhanceWorkShare();
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    (global.requestAnimationFrame || global.setTimeout)(scan);
  }

  var observer = new MutationObserver(schedule);
  observer.observe(doc.getElementById("screen") || doc.body, { childList: true, subtree: true });
  global.addEventListener("popstate", schedule);
  global.addEventListener("hashchange", schedule);
  global.LorefyShareStudio = {
    loadImage: loadImage,
    scan: scan,
    collectShelfItems: collectShelfItems,
    imageSources: shareSourceCandidates,
    characterShareItems: characterShareItems,
    buildShelfStoryFile: buildShelfStoryFile,
    buildCommunityPostFile: buildCommunityPostFile,
    nativeFileShare: nativeFileShare,
    saveFile: saveNativeShareFile
  };
  schedule();
})(window);
