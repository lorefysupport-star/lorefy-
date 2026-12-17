const SUPPORT_EMAIL = "lorefysupport@gmail.com";
// Links point at whichever project serves this page (Singapore or Mumbai during the region move).
const baseUrl = (Deno.env.get("SUPABASE_URL") || "https://qsroxmltioxqozmykens.supabase.co") + "/functions/v1/lorefy-public";
const IMAGE_HOSTS = new Set([
  "s3.anilist.co", "s4.anilist.co", "cdn.myanimelist.net", "myanimelist.net", "media.kitsu.app",
  "covers.openlibrary.org", "images.ranobedb.org", "uploads.mangadex.org", "books.google.com",
  "books.googleusercontent.com", "lh3.googleusercontent.com", "m.media-amazon.com",
  "images-na.ssl-images-amazon.com", "commons.wikimedia.org", "upload.wikimedia.org",
  "images.weserv.nl", "wsrv.nl", "archive.org", "royalroadcdn.com"
]);
const MAX_MEDIA_BYTES = 8 * 1024 * 1024;
const MAX_CATALOG_BYTES = 4 * 1024 * 1024;
const CATALOG_TARGETS: Record<string, string> = {
  "catalog-mangadex": "https://api.mangadex.org/manga",
  "catalog-mangadex-covers": "https://api.mangadex.org/cover",
  "catalog-openlibrary": "https://openlibrary.org/search.json",
  "catalog-openlibrary-editions": "https://openlibrary.org/works",
  "catalog-googlebooks": "https://www.googleapis.com/books/v1/volumes",
  "catalog-jikan": "https://api.tenrai.org/v1",
  "catalog-anilist": "https://graphql.anilist.co",
  "catalog-wikipedia": "https://en.wikipedia.org/w/api.php",
  "catalog-wikidata": "https://www.wikidata.org/w/api.php",
  "catalog-commons": "https://commons.wikimedia.org/w/api.php",
  "catalog-dc-fandom": "https://dc.fandom.com/api.php",
  "catalog-marvel-fandom": "https://marvel.fandom.com/api.php"
};

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,HEAD,OPTIONS",
    "Access-Control-Allow-Headers": "authorization,apikey,content-type,accept",
    "Vary": "Origin",
    "Cache-Control": "no-store",
    "Access-Control-Expose-Headers": "Retry-After, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset"
  };
}

async function catalogBytes(response: Response): Promise<Uint8Array> {
  function tooLarge(): never { throw new Error("Catalog response too large"); }
  if (Number(response.headers.get("content-length")) > MAX_CATALOG_BYTES) {
    if (response.body) void response.body.cancel().catch(function(){});
    return tooLarge();
  }
  if (!response.body) return new Uint8Array();
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > MAX_CATALOG_BYTES) {
        void reader.cancel().catch(function(){});
        return tooLarge();
      }
      chunks.push(chunk.value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}

async function catalogProxy(request: Request, provider: string, url: URL) {
  const targetBase = CATALOG_TARGETS[provider];
  if (!targetBase) return new Response("Not Found", { status: 404, headers: corsHeaders() });
  const allowPost = provider === "catalog-anilist";
  if (!(request.method === "GET" || request.method === "HEAD" || (allowPost && request.method === "POST"))) {
    return new Response("Method Not Allowed", { status: 405, headers: corsHeaders() });
  }
  let body: string | undefined;
  if (request.method === "POST") {
    body = await request.text();
    if (new TextEncoder().encode(body).byteLength > 256 * 1024) {
      return new Response("Payload Too Large", { status: 413, headers: corsHeaders() });
    }
  }
  try {
    let target = targetBase;
    if (provider === "catalog-anilist") {
      target = targetBase;
    } else if (provider === "catalog-jikan") {
      const safePath = String(url.searchParams.get("path") || "").replace(/^\/+/, "");
      if (!/^(?:manga(?:\/\d+(?:\/(?:characters|pictures))?)?|characters(?:\/\d+\/pictures)?)$/.test(safePath)) {
        return new Response("Invalid catalog path", { status: 400, headers: corsHeaders() });
      }
      const search = new URLSearchParams(url.search);
      search.delete("path");
      target = targetBase + "/" + safePath + (search.toString() ? "?" + search.toString() : "");
    } else if (provider === "catalog-mangadex" && url.searchParams.has("feed")) {
      // New-chapter checks: feed=<manga uuid> reads that manga's chapter feed; the path is never free-form.
      const mangaId = String(url.searchParams.get("feed") || "").toLowerCase();
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(mangaId)) return new Response("Invalid manga id", { status: 400, headers: corsHeaders() });
      const search = new URLSearchParams(url.search);
      search.delete("feed");
      target = targetBase + "/" + mangaId + "/feed" + (search.toString() ? "?" + search.toString() : "");
    } else if (provider === "catalog-openlibrary-editions") {
      const workId = String(url.searchParams.get("work") || "").toUpperCase();
      if (!/^OL\d+W$/.test(workId)) return new Response("Invalid work id", { status: 400, headers: corsHeaders() });
      const search = new URLSearchParams(url.search);
      search.delete("work");
      target = targetBase + "/" + workId + "/editions.json" + (search.toString() ? "?" + search.toString() : "");
    } else if (provider === "catalog-dc-fandom" || provider === "catalog-marvel-fandom") {
      const action = String(url.searchParams.get("action") || "");
      const prop = String(url.searchParams.get("prop") || "");
      const generator = String(url.searchParams.get("generator") || "");
      const allowedProps = new Set(["pageimages", "images", "imageinfo"]);
      if (action !== "query" || !allowedProps.has(prop) || (generator && generator !== "search")) {
        return new Response("Invalid Fandom query", { status: 400, headers: corsHeaders() });
      }
      if (String(url.searchParams.get("titles") || "").length > 1800 ||
          String(url.searchParams.get("gsrsearch") || "").length > 120 ||
          !/^\d*$/.test(String(url.searchParams.get("pageids") || ""))) {
        return new Response("Invalid Fandom query", { status: 400, headers: corsHeaders() });
      }
      const search = new URLSearchParams(url.search);
      search.delete("origin");
      search.set("format", "json");
      target = targetBase + "?" + search.toString();
    } else {
      target = targetBase + (url.search || "");
    }
    const headers: Record<string, string> = { "Accept": "application/json" };
    if (body) headers["Content-Type"] = "application/json";
    // Open Library accepts the platform default but rejects this service's
    // explicit User-Agent on its editions endpoint. Keep the identity header
    // for the other catalog providers while allowing verified book editions.
    if (provider !== "catalog-openlibrary" && provider !== "catalog-openlibrary-editions") {
      headers["User-Agent"] = "Lorefy/1.0 (lorefysupport@gmail.com)";
    }
    const upstream = await fetch(target, {
      method: request.method === "HEAD" ? "GET" : request.method,
      headers,
      body,
      signal: AbortSignal.timeout(10000)
    });
    let bytes: Uint8Array;
    try { bytes = await catalogBytes(upstream); }
    catch (error) {
      if (error instanceof Error && error.message === "Catalog response too large") return new Response("Response Too Large", { status: 413, headers: corsHeaders() });
      throw error;
    }
    const retryHeaders: Record<string, string> = {};
    for (const name of ["Retry-After", "X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Reset"]) {
      const value = upstream.headers.get(name);
      if (value && value.length <= 128) retryHeaders[name] = value;
    }
    return new Response(request.method === "HEAD" || [204, 205, 304].includes(upstream.status) ? null : bytes, {
      status: upstream.status,
      headers: {
        ...corsHeaders(),
        "Content-Type": upstream.headers.get("content-type") || "application/json; charset=utf-8",
        ...retryHeaders,
        "Cache-Control": upstream.ok ? "public, max-age=300" : "no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (_) {
    return new Response("Catalog source unavailable", { status: 502, headers: corsHeaders() });
  }
}

function approvedImageUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();
  const hostnameAllowed = IMAGE_HOSTS.has(host) || host.endsWith(".archive.org") || host.endsWith(".wikimedia.org") ||
      host.endsWith(".fandom.com") || host.endsWith(".wikia.nocookie.net");
    if (url.protocol !== "https:" || !hostnameAllowed) return null;
    return url;
  } catch (_) {
    return null;
  }
}

// Open Library takes 1-3 seconds for every cover. A public image cache is asked for the same cover at
// the same time and the first good answer wins, so a cover anyone has opened before arrives at once.
async function fetchImage(target: URL): Promise<Response> {
  const original = fetch(target, { redirect: "follow" });
  if (target.hostname !== "covers.openlibrary.org") return original;
  const cached = fetch(`https://wsrv.nl/?url=${encodeURIComponent(target.href)}&output=webp&q=85&maxage=1y`);
  const good = (response: Response) => response.ok ? response : Promise.reject(new Error("image " + response.status));
  const winner = await Promise.any([original.then(good), cached.then(good)]);
  // The slower answer is dropped, but only once it arrives: the cache needs that request to keep the cover.
  const finish = Promise.allSettled([original, cached]).then((answers) => {
    for (const answer of answers) if (answer.status === "fulfilled" && answer.value !== winner) answer.value.body?.cancel().catch(() => {});
  });
  (globalThis as { EdgeRuntime?: { waitUntil(work: Promise<unknown>): void } }).EdgeRuntime?.waitUntil(finish);
  return winner;
}

async function mediaProxy(request: Request, rawUrl: string) {
  const target = approvedImageUrl(rawUrl);
  if (!target) return new Response("Invalid image source", { status: 400 });
  let upstream: Response;
  try {
    upstream = await fetchImage(target);
  } catch (_) {
    return new Response("Image source unavailable", { status: 502 });
  }
  if (!upstream.ok || !approvedImageUrl(upstream.url)) return new Response("Image source unavailable", { status: 502 });
  // Royal Road labels its JPEG covers "image/jpg".
  const contentType = String(upstream.headers.get("content-type") || "").toLowerCase().split(";")[0].trim().replace(/^image\/jpg$/, "image/jpeg");
  const length = Number(upstream.headers.get("content-length") || 0);
  if (!/^image\/(?:avif|jpeg|png|webp|gif)$/.test(contentType) || (length && length > MAX_MEDIA_BYTES)) {
    return new Response("Unsupported image", { status: 415 });
  }
  const body = request.method === "HEAD" ? null : await upstream.arrayBuffer();
  if (body && body.byteLength > MAX_MEDIA_BYTES) return new Response("Image too large", { status: 413 });
  return new Response(body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=2592000, stale-while-revalidate=604800",
      "Access-Control-Allow-Origin": "*",
      "X-Content-Type-Options": "nosniff",
      "Vary": "Origin"
    }
  });
}

const page = (title: string, body: string) => `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${title} - Lorefy</title>
<style>:root{color-scheme:light dark;--bg:#f5f5f7;--surface:#fff;--text:#1d1d1f;--muted:#666;--line:#ddd;--accent:#7227d8}@media(prefers-color-scheme:dark){:root{--bg:#09080d;--surface:#15131a;--text:#f5f5f7;--muted:#aaa4b3;--line:#312e38;--accent:#bd83ff}}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,sans-serif}.shell{width:min(100%,760px);min-height:100vh;margin:auto;padding:38px 24px 70px;background:var(--surface)}header{display:flex;align-items:center;justify-content:space-between;padding-bottom:24px;border-bottom:1px solid var(--line)}header strong{font-size:18px;letter-spacing:2px}.mark{width:42px;height:42px;display:grid;place-items:center;border-radius:13px;background:#251036;color:#c694ff;font-size:24px}h1{font-size:clamp(30px,8vw,44px);margin:34px 0 8px}h2{font-size:19px;margin:0 0 9px}p,li{color:var(--muted);font-size:15px;line-height:1.9}section{padding:23px 0;border-top:1px solid var(--line)}a{color:var(--accent);font-weight:700}.nav{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}.nav a{display:inline-block;padding:10px 14px;border:1px solid var(--line);border-radius:10px;text-decoration:none}</style></head>
<body><main class="shell"><header><strong>LOREFY</strong><span class="mark">✦</span></header>${body}<nav class="nav"><a href="${baseUrl}/privacy">الخصوصية</a><a href="${baseUrl}/support">الدعم</a><a href="${baseUrl}/terms">الشروط</a><a href="${baseUrl}/community-guidelines">المجتمع</a></nav></main></body></html>`;

const pages: Record<string, string> = {
  "/": page("Lorefy", `<h1>مكتبتك. قصصك. عالمك.</h1><p>نظّم قراءاتك، قيّم الأعمال والشخصيات، وأنشئ قوائمك وشارك مراجعاتك في Lorefy.</p><section><h2>الدعم</h2><p><a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p></section>`),
  "/privacy": page("سياسة الخصوصية", `<h1>سياسة الخصوصية</h1><p>آخر تحديث في 15 ديسمبر 2026</p><section><h2>البيانات</h2><p>تنشئ حسابك باستخدام Google أو Apple. إذا كان لديك حساب مجهّز بكلمة مرور، يعالج Supabase بيانات دخولك بالبريد للتحقق منها. نعالج معرّف الحساب والبريد والاسم والصورة التي يوفرها مزود الدخول، إضافة إلى المكتبة وتقدم القراءة والتقييمات والمراجعات والقوائم والتفضيلات والصور التي ترفعها.</p></section><section><h2>الاستخدام والمشاركة</h2><p>نستخدم البيانات لتسجيل الدخول والمزامنة والبحث والمجتمع ومنع الإساءة. تعالج Supabase الحساب والمزامنة والتخزين، ويعالج Google أو Apple تسجيل الدخول. لا نبيع بياناتك، ولا نطلب إذن التتبع من iOS، ولا نشارك مكتبتك أو محتوى حسابك مع المعلنين.</p></section><section><h2>الإعلانات</h2><p>يمكنك اختيار مشاهدة فيديو من Google AdMob مقابل الحبر. يطلب إصدار iOS رقم 41 إعلانات غير مخصّصة. قد تعالج Google عنوان الشبكة والموقع التقريبي ومعرّفات الجهاز وبيانات الإعلان والتفاعل والأداء والأعطال لعرض الإعلانات وقياسها ومنع الاحتيال، وفق <a href="https://policies.google.com/privacy">سياسة خصوصية Google</a>. لا يطلب التطبيق إذن التتبع من iOS. نرسل إلى Google معرّف حساب لورفاي للتحقق من استحقاق المكافأة عبر الخادم. اختيار إعلان غير مخصّص لا يوقف معالجة هذه البيانات. في المناطق التي تشترط الموافقة، مثل الاتحاد الأوروبي والمملكة المتحدة، يعرض التطبيق نموذج موافقة Google قبل أي إعلان، ويمكنك تغيير اختيارك من الإعدادات.</p></section><section><h2>الإشعارات والمشتريات</h2><p>إذا سمحت بالإشعارات نحفظ رمز جهازك ونستخدمه مع خدمة إشعارات Apple، ونحذفه عند إيقاف الإشعارات أو تسجيل الخروج أو حذف الحساب. إذا توفّرت مشتريات مدفوعة على iOS فتتم عبر Apple ولا نرى بيانات الدفع؛ نتحقق من إثبات Apple الموقّع ونحفظ ما اشتريته ورصيد الحبر.</p></section><section><h2>المحتوى العام</h2><p>قد تظهر المراجعات والتعليقات والصور التي تنشرها للمستخدمين الآخرين. يمكنك حذف محتواك والإبلاغ والحظر والكتم.</p></section><section><h2>الحفظ والحذف</h2><p>نحتفظ بالبيانات ما دام الحساب قائماً. يمكنك حذف الحساب من داخل التطبيق؛ يحذف المسار حسابك وملفاتك الخاصة وبيانات المزامنة ونطلب إلغاء تفويض Apple عند توفر رمز الإلغاء للحساب المرتبط.</p></section><section><h2>التواصل</h2><p>لطلب الوصول أو التصحيح أو الحذف: <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>.</p></section>`),
  "/support": page("الدعم", `<h1>دعم Lorefy</h1><section><h2>تواصل معنا</h2><p>أرسل وصف المشكلة وإصدار التطبيق ونوع الجهاز إلى <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>. لا ترسل كلمة المرور أو رمز التحقق.</p></section><section id="report-ad"><h2>الإبلاغ عن إعلان غير مناسب</h2><p>اذكر اسم المعلن ووقت العرض وسبب البلاغ. يمكنك إرفاق لقطة بعد إخفاء أي معلومات شخصية.</p><p lang="en" dir="ltr">Report an inappropriate ad. Include the advertiser, time and reason. Remove personal details from screenshots.</p><p><a href="mailto:lorefysupport@gmail.com?subject=Lorefy%20ad%20report">lorefysupport@gmail.com</a></p></section><section id="catalog-rights">
        <h2>مصادر الفهرس وحقوق المحتوى</h2>
        <p>للإبلاغ عن نص أو صورة، أرسل اسم العمل، وموضع المادة، ورابط الأصل إن وجد، وصفتك بالنسبة للحقوق. لا ترسل وثائق هوية أو كلمات مرور.</p>
        <p lang="en" dir="ltr"><strong>Catalog sources and rights</strong><br>To report text or artwork, include the title, where it appears, the original link if available and your relationship to the rights holder. Do not send IDs or passwords.</p>
        <p><a dir="ltr" href="mailto:lorefysupport@gmail.com?subject=Lorefy%20content%20rights">lorefysupport@gmail.com</a></p>
        <details>
          <summary>عرض المصادر · <span lang="en">View sources</span></summary>
          <p>قد نختصر النصوص أو نترجمها ونوحّد حقول الفهرس. ترخيص البيانات لا يشمل بالضرورة الصور. تبقى الحقوق لأصحابها.</p>
          <p lang="en" dir="ltr">We may shorten or translate text and standardize records. Artwork may have separate rights. Credits do not imply endorsement.</p>
          <ul>
            <li><a href="https://openlibrary.org/">Open Library</a> · <a href="https://books.google.com/">Google Books</a> · <a href="https://bookbrainz.org/licensing">BookBrainz</a> · <a href="https://ranobedb.org/database-dumps">RanobeDB</a> (<a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a> · <a href="https://opendatacommons.org/licenses/dbcl/1-0/">DbCL</a>)</li>
            <li><a href="https://anilist.co/">AniList</a> · <a href="https://mangadex.org/">MangaDex</a> · <a href="https://www.mangaupdates.com/">MangaUpdates</a> · <a href="https://myanimelist.net/">MyAnimeList</a> · <a href="https://tenrai.org/">Tenrai</a> · <a href="https://kitsu.io/">Kitsu</a></li>
            <li><a href="https://www.comics.org/">Grand Comics Database</a> · <a href="https://www.wikipedia.org/">Wikipedia</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>) · <a href="https://www.wikidata.org/wiki/Wikidata:Licensing">Wikidata</a> (CC0) · <a href="https://commons.wikimedia.org/">Wikimedia Commons</a> · <a href="https://www.fandom.com/">Fandom</a></li>
            <li><a href="https://www.viz.com/">VIZ Media</a> · <a href="https://www.webnovel.com/">Webnovel</a> · <a href="https://library.alistiqlal.edu.ps/book-22595-25.html">مكتبة جامعة الاستقلال</a></li>
            <li><a href="https://www.hindawi.org/">مؤسسة هنداوي</a> · <a href="https://www.safahat.org/">صفحات</a> · <a href="https://sis.gov.eg/">الهيئة العامة للاستعلامات</a> · <a href="https://openiti.org/">OpenITI</a> · <a href="https://github.com/kitab-project-org/kitab_metadata_for_DLME">KITAB</a> (<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>)</li>
          </ul>
        </details>
      </section><section><h2>الحساب والحذف</h2><p>استخدم طريقة الدخول الأصلية لحسابك. لحذف الحساب افتح الإعدادات ← الخصوصية والبيانات ← حذف الحساب.</p></section><section><h2>محتوى مسيء</h2><p>استخدم الإبلاغ من قائمة المراجعة أو التعليق، ثم اكتم المستخدم أو احظره عند الحاجة. نعالج المخاطر المباشرة بأولوية.</p></section>`),
  "/terms": page("شروط الاستخدام", `<h1>شروط الاستخدام</h1><p>آخر تحديث: 15 ديسمبر 2026</p><section><h2>الخدمة والحساب</h2><p>Lorefy لتنظيم القراءات والتقييمات والقوائم والمراجعات. يجب استخدام حساب Google أو Apple صالح وأنت مسؤول عن نشاط حسابك.</p></section><section><h2>المحتوى والحقوق</h2><p>تظل حقوق الأعمال والأغلفة والصور لأصحابها. لا تنشر مادة لا تملك حق استخدامها، وقد نحذف المحتوى المخالف عند تلقي بلاغ صحيح.</p></section><section><h2>السلوك</h2><p>يمنع التحرش والتهديد والكراهية والمحتوى الجنسي الصريح وانتحال الهوية والرسائل المزعجة وانتهاك الخصوصية أو الملكية الفكرية.</p></section><section><h2>التواصل</h2><p><a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p></section>`),
  "/community-guidelines": page("إرشادات المجتمع", `<h1>إرشادات المجتمع</h1><section><h2>الممنوع</h2><p>التحرش والتهديد والكراهية والتنمر والمحتوى الجنسي الصريح واستغلال القاصرين وانتحال الهوية وكشف المعلومات الشخصية والرسائل المزعجة وانتهاك الحقوق.</p></section><section><h2>الحرق</h2><p>استخدم علامة الحرق قبل ذكر الأحداث المهمة.</p></section><section><h2>الإبلاغ والحظر</h2><p>يمكن الإبلاغ عن أي مراجعة أو تعليق. استخدم الكتم لإخفاء المحتوى أو الحظر لإخفائه ومنع التفاعل. يراجع فريق Lorefy البلاغات ويتخذ الإجراء المناسب.</p></section><section><h2>التواصل</h2><p><a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p></section>`)
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders() });
  const url = new URL(request.url);
  const segments = url.pathname.split("/").filter(Boolean);
  const lastSegment = segments.at(-1) || "";
  if (lastSegment.startsWith("catalog-")) return catalogProxy(request, lastSegment, url);
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method Not Allowed", { status: 405, headers: corsHeaders() });
  if (lastSegment === "media") return mediaProxy(request, url.searchParams.get("url") || "");
  const functionPath = lastSegment === "lorefy-public" ? "/" : `/${lastSegment}`;
  const content = pages[functionPath];
  if (!content) return new Response("Not Found", { status: 404 });
  return new Response(request.method === "HEAD" ? null : content, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    }
  });
});
