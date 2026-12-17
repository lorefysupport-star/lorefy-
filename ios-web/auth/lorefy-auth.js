(function(d){"use strict";const{useDeferredValue:ee,useEffect:q,useMemo:re,useState:f}=React,J="lorefy.user.preferences.v2",te="lorefy.user.preferences.v1",_="lorefy.identity.v1",$="lorefy.onboarding.draft.v2",Z="lorefy.ui.lang.v1",ge="#9742eb",me="#6420bd",ne=[["\u0645\u0627\u0646\u062C\u0627","\u0645\u0627\u0646\u062C\u0627","Manga"],["\u0645\u0627\u0646\u0647\u0648\u0627","\u0645\u0627\u0646\u0647\u0648\u0627","Manhwa"],["\u0645\u0627\u0646\u0647\u0648\u0627 \u0635\u064A\u0646\u064A","\u0645\u0627\u0646\u0647\u0648\u0627 \u0635\u064A\u0646\u064A\u0629","Manhua"],["\u0648\u064A\u0628 \u0646\u0648\u0641\u0644","\u0648\u064A\u0628 \u0646\u0648\u0641\u0644","Web novels"],["\u0631\u0648\u0627\u064A\u0629","\u0631\u0648\u0627\u064A\u0627\u062A","Novels"],["\u0644\u0627\u064A\u062A \u0646\u0648\u0641\u0644","\u0631\u0648\u0627\u064A\u0627\u062A \u062E\u0641\u064A\u0641\u0629","Light novels"],["\u0643\u062A\u0627\u0628","\u0643\u062A\u0628","Books"],["\u0643\u0648\u0645\u064A\u0643\u0633","\u0643\u0648\u0645\u064A\u0643\u0633","Comics"]],ae=[["\u0631\u0648\u0645\u0627\u0646\u0633\u064A","\u0631\u0648\u0645\u0627\u0646\u0633\u064A","Romance","linear-gradient(135deg,#e46ed2,#c63f99)"],["\u0623\u0643\u0634\u0646","\u0623\u0643\u0634\u0646","Action","linear-gradient(135deg,#ff4779,#9139d7)"],["\u0625\u064A\u0633\u064A\u0643\u0627\u064A","\u0625\u064A\u0633\u064A\u0643\u0627\u064A","Isekai","linear-gradient(135deg,#4eb7d1,#2da6b8)"],["\u062E\u064A\u0627\u0644","\u0641\u0627\u0646\u062A\u0627\u0632\u064A\u0627","Fantasy","linear-gradient(135deg,#a445e5,#7020bd)"],["\u062E\u064A\u0627\u0644 \u0639\u0644\u0645\u064A","\u062E\u064A\u0627\u0644 \u0639\u0644\u0645\u064A","Sci-fi","linear-gradient(135deg,#3ccbc2,#31a9ca)"],["\u0625\u062B\u0627\u0631\u0629","\u0625\u062B\u0627\u0631\u0629","Thriller","linear-gradient(135deg,#ff9d2e,#ff594d)"],["\u0643\u0648\u0645\u064A\u062F\u064A","\u0643\u0648\u0645\u064A\u062F\u064A","Comedy","linear-gradient(135deg,#ffd019,#ffad24)"],["\u0631\u0639\u0628","\u0631\u0639\u0628","Horror","linear-gradient(135deg,#77718d,#63269d)"],["\u0645\u063a\u0627\u0645\u0631\u0629","\u0645\u063a\u0627\u0645\u0631\u0629","Adventure"],["\u063a\u0645\u0648\u0636","\u063a\u0645\u0648\u0636","Mystery"],["\u062f\u0631\u0627\u0645\u0627","\u062f\u0631\u0627\u0645\u0627","Drama"],["\u062a\u0627\u0631\u064a\u062e\u064a","\u062e\u064a\u0627\u0644 \u062a\u0627\u0631\u064a\u062e\u064a","Historical"],["\u062a\u0627\u0631\u064a\u062e","\u062a\u0627\u0631\u064a\u062e","History"],["\u062a\u0637\u0648\u064a\u0631 \u0627\u0644\u0630\u0627\u062a","\u062a\u0637\u0648\u064a\u0631 \u0627\u0644\u0630\u0627\u062a","Self-help"],["\u0633\u064a\u0631\u0629 \u0630\u0627\u062a\u064a\u0629","\u0633\u064a\u0631 \u0648\u062a\u0631\u0627\u062c\u0645","Biography"],["\u0641\u0644\u0633\u0641\u0629","\u0641\u0644\u0633\u0641\u0629","Philosophy"],["\u063a\u064a\u0631 \u062e\u064a\u0627\u0644\u064a","\u0643\u062a\u0628 \u063a\u064a\u0631 \u062e\u064a\u0627\u0644\u064a\u0629","Nonfiction"],["\u0646\u0641\u0633\u064a","\u0646\u0641\u0633\u064a","Psychological"]],A={ar:{direction:"rtl",lang:"EN",back:"\u0631\u062C\u0648\u0639",continue:"\u0645\u062A\u0627\u0628\u0639\u0629",done:"افتح مكتبتي",welcomeTitle:"\u0645\u0643\u062A\u0628\u062A\u0643. \u0642\u0635\u0635\u0643. \u0639\u0627\u0644\u0645\u0643.",welcomeBody:"\u062A\u062A\u0628\u0651\u0639 \u0627\u0644\u0645\u0627\u0646\u062C\u0627 \u0648\u0627\u0644\u0645\u0627\u0646\u0647\u0648\u0627 \u0648\u0627\u0644\u0631\u0648\u0627\u064A\u0627\u062A \u0641\u064A \u0645\u0643\u0627\u0646 \u0648\u0627\u062D\u062F \u2014 \u0645\u0639 \u0645\u0632\u0627\u0645\u0646\u0629 \u0633\u062D\u0627\u0628\u064A\u0629 \u0648\u0625\u062D\u0635\u0627\u0626\u064A\u0627\u062A \u062D\u064A\u0651\u0629.",google:"\u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0628\u0627\u0633\u062A\u062E\u062F\u0627\u0645 Google",apple:"\u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0628\u0627\u0633\u062A\u062E\u062F\u0627\u0645 Apple",email:"\u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0628\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A",legal:"\u0628\u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0641\u0623\u0646\u062A \u062A\u0648\u0627\u0641\u0642 \u0639\u0644\u0649 \u0627\u0644\u0634\u0631\u0648\u0637 \u0648\u0633\u064A\u0627\u0633\u0629 \u0627\u0644\u062E\u0635\u0648\u0635\u064A\u0629",hello:"\u0623\u0647\u0644\u0627\u064B \u0628\u0643 \u0641\u064A Lorefy",accountBody:"\u0623\u0646\u0634\u0626 \u062D\u0633\u0627\u0628\u0643 \u0641\u064A \u062B\u0648\u0627\u0646\u064D\u060C \u0648\u062A\u0646\u062A\u0642\u0644 \u0645\u0643\u062A\u0628\u062A\u0643 \u0645\u0639\u0643 \u0639\u0644\u0649 \u0643\u0644 \u0623\u062C\u0647\u0632\u062A\u0643.",signup:"\u062D\u0633\u0627\u0628 \u062C\u062F\u064A\u062F",signin:"\u062A\u0633\u062C\u064A\u0644 \u062F\u062E\u0648\u0644",name:"\u0627\u0644\u0627\u0633\u0645",username:"\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645",mail:"\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A",password:"\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631",namePlaceholder:"\u0633\u0627\u0631\u0629 \u0627\u0644\u0639\u062A\u064A\u0628\u064A",usernamePlaceholder:"sara_reads",mailPlaceholder:"name@example.com",passwordPlaceholder:"8 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644",create:"\u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062D\u0633\u0627\u0628",login:"\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644",completeAccount:"\u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u062D\u0633\u0627\u0628",wait:"\u0644\u062D\u0638\u0629...",verifyTitle:"\u062A\u062D\u0642\u0651\u0642 \u0645\u0646 \u0628\u0631\u064A\u062F\u0643",verifyBody:"\u0623\u0631\u0633\u0644\u0646\u0627 \u0631\u0627\u0628\u0637 \u0627\u0644\u062A\u0623\u0643\u064A\u062F \u0625\u0644\u0649",verified:"\u0623\u0643\u0651\u062F\u062A \u0628\u0631\u064A\u062F\u064A \u2014 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644",forgotPassword:"\u0646\u0633\u064A\u062A \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631\u061F",resetTitle:"\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631",resetBody:"\u0623\u062F\u062E\u0644 \u0628\u0631\u064A\u062F \u062D\u0633\u0627\u0628\u0643 \u0648\u0633\u0646\u0631\u0633\u0644 \u0644\u0643 \u0631\u0627\u0628\u0637\u064B\u0627 \u0622\u0645\u0646\u064B\u0627 \u0644\u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u062C\u062F\u064A\u062F\u0629.",sendReset:"\u0625\u0631\u0633\u0627\u0644 \u0631\u0627\u0628\u0637 \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629",resetSentTitle:"\u0627\u0641\u062A\u062D \u0628\u0631\u064A\u062F\u0643",resetSentBody:"\u0623\u0631\u0633\u0644\u0646\u0627 \u0631\u0627\u0628\u0637 \u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0625\u0644\u0649",backToLogin:"\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644",newPassword:"\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629",updatePassword:"\u062A\u062D\u062F\u064A\u062B \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631",formatsTitle:"وش تحب تقرأ؟",formatsBody:"اختر نوعًا واحدًا أو أكثر لنبدأ بتخصيص اقتراحاتك.",genresTitle:"وش يشدّك أكثر؟",genresBody:"اختر 3 تصنيفات على الأقل.",worksTitle:"وش أعمالك المفضّلة؟",worksBody:"اختر من 3 إلى 6 أعمال. تقدر تبحث في كل الأنواع.",search:"ابحث باسم العمل أو المؤلف",readyTitle:"مكتبتك جاهزة",readyBody:"بنقترح لك أعمالًا تناسب ذوقك. تقدر تغيّر اختياراتك من الإعدادات.",prepare:"\u062C\u0647\u0651\u0632 \u0645\u0643\u062A\u0628\u062A\u064A",minFormats:"\u0627\u062E\u062A\u0631 \u0646\u0648\u0639 \u0642\u0631\u0627\u0621\u0629 \u0648\u0627\u062D\u062F\u064B\u0627 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.",minGenres:"\u0627\u062E\u062A\u0631 3 \u0623\u062C\u0648\u0627\u0621 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.",minWorks:"\u0627\u062E\u062A\u0631 3 \u0623\u0639\u0645\u0627\u0644 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.",badEmail:"\u0623\u062F\u062E\u0644 \u0628\u0631\u064A\u062F\u064B\u0627 \u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A\u064B\u0627 \u0635\u062D\u064A\u062D\u064B\u0627.",badPassword:"\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 8 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.",badName:"\u0623\u062F\u062E\u0644 \u0627\u0633\u0645\u064B\u0627 \u0645\u0646 \u062D\u0631\u0641\u064A\u0646 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.",badUsername:"\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 3-24 \u062D\u0631\u0641\u064B\u0627 \u0625\u0646\u062C\u0644\u064A\u0632\u064A\u064B\u0627 \u0623\u0648 \u0631\u0642\u0645\u064B\u0627 \u0623\u0648 _.",usernameTaken:"\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0627\u0644\u0641\u0639\u0644.",genericError:"\u062A\u0639\u0630\u0651\u0631 \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u0639\u0645\u0644\u064A\u0629. \u062D\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062E\u0631\u0649.",editTitle:"\u062A\u0641\u0636\u064A\u0644\u0627\u062A\u064A",savePrefs:"\u062D\u0641\u0638 \u0627\u0644\u062A\u0641\u0636\u064A\u0644\u0627\u062A",step:"\u0627\u0644\u062E\u0637\u0648\u0629",maxWorks:"اخترت 6 أعمال. احذف واحدًا لإضافة غيره.",picks:"\u0627\u062E\u062A\u064A\u0627\u0631\u0627\u062A\u0643",noResults:"\u0644\u0627 \u062A\u0648\u062C\u062F \u0646\u062A\u0627\u0626\u062C. \u062C\u0631\u0651\u0628 \u0627\u0633\u0645\u064B\u0627 \u0622\u062E\u0631.",fiction:"\u0642\u0635\u0635 \u0648\u062E\u064A\u0627\u0644",nonfiction:"\u0645\u0639\u0631\u0641\u0629 \u0648\u0648\u0627\u0642\u0639",clear:"\u0645\u0633\u062D",remove:"\u0625\u0632\u0627\u0644\u0629",recoveryBody:"\u0627\u062E\u062A\u0631 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u062C\u062F\u064A\u062F\u0629 \u0644\u062D\u0633\u0627\u0628\u0643\u060C \u062B\u0645 \u062A\u0627\u0628\u0639 \u0627\u0644\u0642\u0631\u0627\u0621\u0629 \u0645\u0646 \u062D\u064A\u062B \u062A\u0648\u0642\u0641\u062A."},en:{direction:"ltr",lang:"\u0639",back:"Back",continue:"Continue",done:"Open my library",welcomeTitle:"Your library. Your stories. Your world.",welcomeBody:"Track manga, manhwa and novels in one place, with cloud sync and live reading stats.",google:"Continue with Google",apple:"Continue with Apple",email:"Continue with email",legal:"By continuing, you agree to the Terms and Privacy Policy",hello:"Welcome to Lorefy",accountBody:"Create your account in seconds and keep your library on every device.",signup:"New account",signin:"Sign in",name:"Name",username:"Username",mail:"Email",password:"Password",namePlaceholder:"Sara Alotaibi",usernamePlaceholder:"sara_reads",mailPlaceholder:"name@example.com",passwordPlaceholder:"At least 8 characters",create:"Create account",login:"Sign in",completeAccount:"Complete account",wait:"Please wait...",verifyTitle:"Check your email",verifyBody:"We sent a confirmation link to",verified:"I confirmed my email \u2014 sign in",forgotPassword:"Forgot password?",resetTitle:"Reset your password",resetBody:"Enter your account email and we will send a secure password reset link.",sendReset:"Send reset link",resetSentTitle:"Check your email",resetSentBody:"We sent a password reset link to",backToLogin:"Back to sign in",newPassword:"New password",updatePassword:"Update password",formatsTitle:"What do you read?",formatsBody:"Pick one or more formats to shape your recommendations.",genresTitle:"What draws you in?",genresBody:"Choose at least 3 genres.",worksTitle:"Which titles do you love?",worksBody:"Pick 3 to 6 titles. Search across all formats.",search:"Search by title or author",readyTitle:"Your library is ready",readyBody:"Your picks will guide your recommendations. You can change them in Settings.",prepare:"Build my library",minFormats:"Choose at least one format.",minGenres:"Choose at least 3 genres.",minWorks:"Choose at least 3 works.",badEmail:"Enter a valid email address.",badPassword:"Password must be at least 8 characters.",badName:"Enter a name with at least 2 characters.",badUsername:"Username must be 3-24 letters, numbers or underscores.",usernameTaken:"This username is already in use.",genericError:"Could not complete the request. Try again.",editTitle:"My preferences",savePrefs:"Save preferences",step:"Step",maxWorks:"You picked 6 titles. Remove one to add another.",picks:"Your picks",noResults:"No results. Try another title.",fiction:"Fiction",nonfiction:"Nonfiction",clear:"Clear",remove:"Remove",recoveryBody:"Choose a new password for your account, then pick up where you left off."}};function S(e,n){try{const i=JSON.parse(localStorage.getItem(e)||"null");return i??n}catch{return n}}function R(e,n){try{localStorage.setItem(e,JSON.stringify(n))}catch{}}function H(){try{const e=localStorage.getItem(Z);if(!e)return"ar";try{return JSON.parse(e)==="en"?"en":"ar"}catch{return e==="en"?"en":"ar"}}catch{return"ar"}}function O(e){return String(e||"").replace(/^@/,"").trim().toLowerCase()}function oe(e){return/^[a-z0-9_]{3,24}$/.test(O(e))}function j(e,n){return e.includes(n)?e.filter(i=>i!==n):e.concat(n)}function ie(e){return e&&(e.sourceCoverUrl||e.cover||e.banner||"")}function se(e,n){const i=[n==="ar"?e.ar:e.title,e.title,e.ar,e.english,e.en,...(Array.isArray(e.alternateTitles)?e.alternateTitles:[])];return i.find(c=>typeof c==="string"&&/[A-Za-z\u00c0-\u024f\u0600-\u06ff]/.test(c)&&!/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/.test(c))||""}function F(){const e=S(J,null);if(e)return e;const n=S(te,{});return{version:2,formats:n.formats||[],genres:n.genres||[],seedWorkIds:[],discovery:n.discovery||[],onboardingVersion:0}}function K(e){const n=String(e||"L");let i=0;for(let t=0;t<n.length;t++)i=i*31+n.charCodeAt(t)>>>0;const c=i%360,g=Array.from(n.trim())[0]?.toUpperCase().replace(/&/g,"&amp;").replace(/</g,"&lt;")||"L",r=`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><defs><linearGradient id="g"><stop stop-color="hsl(${c},72%,60%)"/><stop offset="1" stop-color="hsl(${(c+45)%360},68%,38%)"/></linearGradient></defs><rect width="160" height="160" rx="80" fill="url(#g)"/><text x="80" y="86" text-anchor="middle" dominant-baseline="middle" font-family="Arial" font-size="72" font-weight="700" fill="white">${g}</text></svg>`;return"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(r)}function E({name:e,size:n=20}){return React.createElement("svg",{width:n,height:n,viewBox:"0 0 24 24",fill:e==="spark"?"currentColor":"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true"},{spark:React.createElement(React.Fragment,null,React.createElement("path",{d:"M12 2c.5 5.2 4.3 9 9.5 9.5C16.3 12 12.5 15.8 12 21c-.5-5.2-4.3-9-9.5-9.5C7.7 11 11.5 7.2 12 2Z"}),React.createElement("path",{d:"M19 2c.15 1.5 1.35 2.7 2.85 2.85C20.35 5 19.15 6.2 19 7.7 18.85 6.2 17.65 5 16.15 4.85 17.65 4.7 18.85 3.5 19 2Z"})),check:React.createElement("path",{d:"m5 12 4 4L19 6"}),eye:React.createElement(React.Fragment,null,React.createElement("path",{d:"M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"}),React.createElement("circle",{cx:"12",cy:"12",r:"2.5"}))}[e])}function Q(){return React.createElement("style",null,`
      dialog.lf-apple-removed{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(340px,90vw);max-height:85vh;overflow:auto;border:1px solid var(--ui-line,#8883);border-radius:26px;padding:22px;background:var(--ui-surface,#fff);color:var(--ui-ink,#171521);text-align:start;font-family:inherit}
      dialog.lf-apple-removed::backdrop{background:#0008}
      dialog.lf-apple-removed h2{font-size:20px;line-height:1.45;margin:0}
      dialog.lf-apple-removed p{font-size:16px;line-height:1.65;margin:12px 0 18px}
      dialog.lf-apple-removed button{font:inherit;font-weight:600;background:var(--ui-ink,#171521);color:var(--ui-surface,#fff);border:none;border-radius:24px;width:100%;min-height:48px;cursor:pointer}
      .lf-auth{position:absolute;inset:0;overflow:hidden;background:#f8f7fc;color:#171521;font-family:var(--ui-font)}
      .lf-auth *{box-sizing:border-box}.lf-auth button,.lf-auth input{font:inherit}.lf-page{height:100%;display:flex;flex-direction:column;padding:calc(var(--nc-top) + 18px) 24px calc(var(--nc-bottom) + 18px);position:relative;z-index:1}
      .lf-glow{display:none}
      .lf-btn{width:100%;min-height:54px;border:0;border-radius:14px;padding:13px 16px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px}.lf-btn:disabled{opacity:.45;cursor:default}
      .lf-primary{color:#fff;background:#8a2be2;box-shadow:0 8px 20px rgba(76,32,115,.16)}.lf-white{color:#171521;background:#fff;border:1px solid #e9e6ef}.lf-ghost{color:#5f596b;background:#fff;border:1px solid #e9e6ef}
      .lf-label{display:block;color:#777181;font-size:11px;font-weight:700;margin:0 4px 7px}.lf-field{width:100%;height:54px;border-radius:12px;border:1px solid #e9e6ef;background:#fff;color:#171521;padding:0 15px;outline:none}.lf-field:focus{border-color:#8a2be2;box-shadow:0 0 0 3px rgba(138,43,226,.11)}
      .lf-tabs{display:grid;grid-template-columns:1fr 1fr;background:#f0edf5;padding:4px;border-radius:12px;margin:20px 0}.lf-tab{border:0;border-radius:9px;padding:10px;background:transparent;color:#8e8898;font-weight:700;cursor:pointer}.lf-tab.on{background:#fff;color:#171521;box-shadow:0 2px 8px rgba(35,25,52,.07)}
      .lf-back{width:40px;height:40px;border-radius:12px;border:1px solid #e9e6ef;background:#fff;color:#171521;display:grid;place-items:center;cursor:pointer}
      .lf-title{font-size:25px;line-height:1.35;font-weight:900;margin:0 0 8px;letter-spacing:-.025em}.lf-sub{font-size:14px;line-height:1.75;color:#918b9b;margin:0}.lf-chip-wrap{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}.lf-chip{border:1px solid #e9e6ef;background:#fff;color:#696273;border-radius:12px;padding:11px 16px;font-weight:700;cursor:pointer}.lf-chip.on{border-color:#8a2be2;background:rgba(138,43,226,.1);color:#8a2be2;box-shadow:none}
      
      .lf-work-search{height:48px;border:1px solid #e9e6ef;border-radius:12px;background:#fff;display:flex;align-items:center;gap:9px;padding:0 13px;margin:14px 0;color:#8e8898}.lf-work-search input{flex:1;min-width:0;border:0;background:none;outline:none;color:#171521}.lf-work-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;overflow:auto;padding:2px 1px 90px}.lf-work{aspect-ratio:.72;border-radius:12px;border:1px solid #e9e6ef;overflow:hidden;position:relative;background:#f0edf5;cursor:pointer;padding:0}.lf-work img{width:100%;height:100%;object-fit:cover}.lf-work-title{position:absolute;inset:auto 0 0;padding:32px 7px 8px;color:#fff;font-size:10px;font-weight:800;text-align:center;background:linear-gradient(transparent,rgba(0,0,0,.82))}.lf-work.on{outline:2px solid #8a2be2}.lf-error{color:#d93645;font-size:12px;line-height:1.5;margin:8px 2px 0}.lf-lang{position:absolute;top:calc(var(--nc-top) + 16px);inset-inline-end:20px;border:1px solid #e9e6ef;background:#fff;color:#171521;border-radius:11px;padding:7px 10px;cursor:pointer;z-index:3}
      @media (min-width:700px){.lf-page{max-width:430px;margin:auto}}
      @media (max-height:690px){.lf-page{padding-top:calc(var(--nc-top) + 8px)}.lf-title{font-size:22px}.lf-chip-wrap{margin-top:13px}}
    `)}function Y({children:e,disabled:n,onClick:i,className:c=""}){return React.createElement("button",{type:"button",className:`lf-btn lf-primary ${c}`,disabled:n,onClick:i},e)}function le({lang:e,onChange:n}){return React.createElement("button",{type:"button",className:"lf-lang",onClick:n,"aria-label":e==="ar"?"EN · English":"ع · العربية"},d.NenIcons?React.createElement(d.NenIcons.Globe,{size:16}):null,A[e].lang)}
function ce({compact=false,lang="en"}){
  return React.createElement("div",{className:"lf-identity"+(compact?" is-small":""),role:"img","aria-label":lang==="ar"?"لورفاي":"Lorefy",dir:lang==="ar"?"rtl":"ltr"},
    React.createElement("span",{className:"lf-identity-mark"}),
    React.createElement("span",{className:"lf-identity-name"}))
}
function AppleDeletionNotice({lang}){
  const el=React.createElement,ar=lang==="ar";
  const [visible,show]=f(false);
  q(()=>{
    try{
      if(d.sessionStorage.getItem("lorefy.deletedApple.v1")!=="1")return;
      d.sessionStorage.removeItem("lorefy.deletedApple.v1");
      show(true);
    }catch(_){}
  },[]);
  if(!visible)return null;
  return el("dialog",{className:"lf-apple-removed",dir:ar?"rtl":"ltr",ref:n=>{if(n&&!n.open)n.showModal()},
    onClose:()=>show(false),"aria-labelledby":"lf-removed-title","aria-describedby":"lf-removed-help"},
    el("h2",{id:"lf-removed-title"},ar?"تم حذف حساب لورفاي":"Lorefy account deleted"),
    el("p",{id:"lf-removed-help"},ar
      ?"إذا بقي لورفاي مرتبطًا بحساب Apple، افتح إعدادات الآيفون، واضغط على اسمك، ثم «تسجيل الدخول باستخدام Apple». اختر Lorefy واضغط «حذف» لإيقاف الربط."
      :"If Lorefy is still connected, open iPhone Settings, tap your name, then Sign in with Apple. Select Lorefy and tap Delete to disconnect it."),
    el("button",{type:"button",onClick:event=>event.currentTarget.closest("dialog").close()},ar?"تم":"Done"));
}
function de({lang:e,setLang:n,onOAuth:c,onEmail,busy:g,error:r}){
  const existingEmail=d.LOREFY_FEATURES?.emailAuth?.existingSignIn===true&&d.LorefyBackend?.mode==="live";
  const t=A[e], el=React.createElement;
  return el("div",{className:"lf-page",dir:t.direction,"data-dual":existingEmail||!!(d.LOREFY_FEATURES?.oauthProviders?.apple?.enabled&&d.LOREFY_FEATURES?.oauthProviders?.google?.enabled)},
    el(AppleDeletionNotice,{lang:e}),
    el(le,{lang:e,onChange:()=>n(e==="ar"?"en":"ar")}),
    el("header",{className:"lf-welcome-title"},
      el(ce,{lang:e}),
      el("h1",{className:"lf-identity-line"},e==="en"?"Every page, a world.":"كل صفحة، عالم.")),
    // The platform provider gate in lorefy-config.js targets this grid in Google / Apple order.
    el("div",{className:"lf-welcome-actions",style:{display:"grid",gap:12},"aria-busy":!!g},
      React.createElement("button",{type:"button",className:"lf-btn lf-white",style:{display:"flex",alignItems:"center",justifyContent:"center",gap:10},disabled:!!g,onClick:()=>c("google")},React.createElement("svg",{viewBox:"0 0 24 24",width:19,height:19,"aria-hidden":!0},React.createElement("path",{fill:"#EA4335",d:"M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"}),React.createElement("path",{fill:"#4285F4",d:"M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"}),React.createElement("path",{fill:"#FBBC05",d:"M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09L2.18 7.07C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"}),React.createElement("path",{fill:"#34A853",d:"M12 23c2.97 0 5.46-.98 7.28-2.66l-3.86-3c-1.08.72-2.45 1.16-3.42 1.16-2.86 0-5.29-1.93-6.16-4.53l-3.66 2.84C3.99 20.53 7.7 23 12 23z"})),g==="google"?t.wait:t.google),
      React.createElement("button",{type:"button",className:"lf-btn",style:{display:"flex",alignItems:"center",justifyContent:"center",gap:10,background:"#101015",color:"#fff",border:"none"},disabled:!!g,onClick:()=>c("apple")},React.createElement("svg",{viewBox:"0 0 24 24",width:19,height:19,fill:"currentColor","aria-hidden":!0},React.createElement("path",{d:"M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.53 4.08zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"})),g==="apple"?t.wait:t.apple),
      existingEmail?el("button",{type:"button",className:"lf-btn",disabled:!!g,onClick:onEmail},t.email):null,
      r?React.createElement("p",{role:"alert",className:"lf-error",style:{textAlign:"center"}},d.LorefyI18n?d.LorefyI18n.translate(r,e):r):null,
React.createElement("div",{className:"lf-auth-legal"},
  React.createElement("p",null,e==="en"?"By continuing, you agree to our":"بمتابعتك، توافق على"),
  React.createElement("a",{href:"terms.html"},e==="en"?"Terms of Use":"شروط الاستخدام"),
  React.createElement("a",{href:"privacy-policy.html"},e==="en"?"Privacy Policy":"سياسة الخصوصية"))
))}
function G({label, ...input}){
  const el=React.createElement;
  return el("label",{className:"lf-ob-field"},
    el("span",{className:"lf-label"},label),
    el("input",{className:"lf-field",...input}));
}
function ReaderCard({name,handle,lang}){
  const el=React.createElement;
  return el("div",{className:"lf-reader-preview","aria-hidden":true},
    el("img",{src:K(name.trim()||"L"),alt:""}),
    el("div",null,
      el("strong",{dir:"auto"},name.trim()||(lang==="ar"?"اسمك":"Your name")),
      el("bdi",{dir:"ltr"},"@",handle||"username")),
    el("span",{className:"lf-identity-mark"}));
}

function draftOwner(){
  const backend=d.LorefyBackend;
  return backend?.mode==="demo"?S("lorefy.session.v1",{})?.userId:backend?.user?.id;
}
function readerDraft(){
  const owner=draftOwner(), draft=S($,{});
  return owner&&draft?.owner===owner&&draft.profile?.name&&draft.profile?.un ? draft : {};
}
function fe({lang:e,initialMode:n="signup",sessionAccount:i=!1,onBack:c,onAuthed:g}){const r=A[e],[t,a]=f(n==="recovery"?n:i?"profile":n),[h,o]=f(()=>i?readerDraft().profile?.name||"":""),[x,B]=f(()=>i?readerDraft().profile?.un||"":""),[p,m]=f(""),[N,y]=f(""),[L,v]=f(!1),[W,b]=f(""),[P,I]=f(""),[z,M]=f("signup");q(()=>{!i||!d.LorefyBackend||!d.LorefyBackend.getAccountDefaults||d.LorefyBackend.getAccountDefaults().then(s=>{o(prev=>prev||s.name||""),B(prev=>prev||s.username||""),m(prev=>prev||s.email||"")}).catch(()=>{})},[i]);async function C(){if(h.trim().length<2)throw new Error(r.badName);if(!oe(x))throw new Error(r.badUsername);if(!await d.LorefyBackend.checkUsernameAvailable(x)){const T=new Error(r.usernameTaken);throw T.code="LOREFY_USERNAME_TAKEN",T}}async function D(){if(!L){v(!0),b("");try{if(t==="forgot"){if(!/\S+@\S+\.\S+/.test(p))throw new Error(r.badEmail);await d.LorefyBackend.requestPasswordReset(p),M("reset"),I(p),v(!1);return}if(t==="recovery"){if(N.length<8)throw new Error(r.badPassword);await d.LorefyBackend.updatePassword(N),d.location.reload();return}if(t==="signin"){if(!/^\S+@\S+\.\S+$/.test(p.trim()))throw new Error(r.badEmail);if(N.length<8)throw new Error(r.badPassword);await d.LorefyBackend.signInWithEmail(p.trim(),N);
      // Re-enter the normal startup flow to load the authenticated account.
      if(n==="signin"){y("");d.location.reload();return}
      const k=await d.LorefyBackend.getAccountDefaults(),l={name:k.name||"",un:k.username||"",bio:"",avatar:K(k.name||"L"),banner:""},w=F();if(w.onboardingVersion===2&&k.name&&k.username){const u=S(_,{});R(_,{...u,name:k.name,un:k.username,avatar:u.avatar||K(k.name),preferences:w}),g("complete",k)}else k.name&&k.username?g("preferences",l):(o(k.name||""),B(k.username||""),a("profile"),v(!1));return}await C();const s={name:h.trim(),un:O(x),bio:"",avatar:K(h),banner:""};if(t==="profile"){await d.LorefyBackend.saveProfile(s),g("preferences",s);return}if(!/\S+@\S+\.\S+/.test(p))throw new Error(r.badEmail);if(N.length<8)throw new Error(r.badPassword);const T=await d.LorefyBackend.signUpWithEmail(p,N,{name:s.name,username:s.un});if(T&&T.needsConfirm){M("signup"),I(p),v(!1);return}await d.LorefyBackend.saveProfile(s),g("preferences",s)}catch(s){
    if(t==="signin"&&n==="signin"&&s.message!==r.badEmail&&s.message!==r.badPassword){
      b(s.code==="invalid_credentials"?(e==="ar"?"تحقّق من البريد وكلمة المرور.":"Check your email and password."):r.genericError);
    }else b(s&&s.code==="LOREFY_USERNAME_TAKEN"?r.usernameTaken:s&&s.message||r.genericError);
    v(!1)}}}if(P)return React.createElement("div",{className:"lf-page lf-ob lf-ob-ready",dir:r.direction},React.createElement("div",{className:"lf-ob-ready-body"},React.createElement("div",{className:"lf-ob-done-mark","aria-hidden":"true"},React.createElement(E,{name:"check",size:44})),React.createElement("h1",{className:"lf-title"},z==="reset"?r.resetSentTitle:r.verifyTitle),React.createElement("p",{className:"lf-sub"},z==="reset"?r.resetSentBody:r.verifyBody),React.createElement("strong",{className:"lf-ob-email",dir:"ltr"},P)),React.createElement("footer",{className:"lf-ob-dock"},React.createElement(Y,{className:"lf-ob-cta",onClick:()=>{I(""),a("signin"),y("")}},z==="reset"?r.backToLogin:r.verified)));const V=t==="signup"||t==="profile", el=React.createElement, ar=e==="ar";
  const title=t==="profile"?(ar?"كيف نناديك؟":"What should we call you?"):t==="forgot"||t==="recovery"?r.resetTitle:t==="signin"?r.signin:r.signup;
  const detail=t==="signin"?(ar?"للحسابات التي لديها كلمة مرور. إذا سجّلت عبر Apple أو Google، ارجع واختر الطريقة نفسها.":"For accounts with a password. If you joined with Apple or Google, go back and choose the same option."):t==="profile"?(ar?"هكذا ستظهر للقرّاء في لورفاي.":"This is how readers will see you on Lorefy."):t==="recovery"?r.recoveryBody:t==="forgot"?r.resetBody:r.accountBody;
  const invalidName=W===r.badName, invalidUser=W===r.badUsername||W===r.usernameTaken;
  function change(mode){a(mode);b("");y("")}
  return el("form",{className:"lf-page lf-ob lf-ob-account",dir:r.direction,"data-ob-mode":t,noValidate:true,
    onSubmit:ev=>{ev.preventDefault();D()},onChange:()=>{if(W)b("")}},
    el("div",{className:"lf-ob-bar"},
      el("button",{type:"button",className:"lf-back lf-ob-back","aria-label":r.back,disabled:L,onClick:t==="forgot"?()=>change("signin"):c},el(obIcon,{name:"back"})),
      el("span",{className:"lf-ob-nav-title"},t==="profile"?(ar?"ملفك الشخصي":"Your profile"):(ar?"حسابك":"Your account"))),
    el("div",{className:"lf-ob-scroll",key:t,onKeyDown:ev=>{
      if(ev.key!=="Enter"||ev.nativeEvent.isComposing||ev.target.enterKeyHint!=="next")return;
      const fields=Array.from(ev.currentTarget.querySelectorAll("input"));
      const next=fields[fields.indexOf(ev.target)+1];
      if(next){ev.preventDefault();next.focus()}
    }},
      el("div",{className:"lf-ob-intro"},el("h1",{className:"lf-title"},title),el("p",{className:"lf-sub"},detail)),
      t==="profile"?el(ReaderCard,{name:h,handle:x,lang:e}):null,
      !i&&n!=="signin"&&t!=="forgot"?el("div",{className:"lf-tabs"},["signup","signin"].map(mode=>el("button",{key:mode,type:"button",className:"lf-tab"+(mode===t?" on":""),"aria-pressed":mode===t,onClick:()=>change(mode)},r[mode]))):null,
      el("div",{className:"lf-ob-fields"},
        V?el(G,{label:r.name,value:h,onChange:s=>o(s.target.value),placeholder:r.namePlaceholder,autoComplete:"name",maxLength:40,enterKeyHint:"next","aria-invalid":invalidName}):null,
        V?el(G,{label:r.username,value:x,onChange:s=>B(O(s.target.value)),placeholder:r.usernamePlaceholder,autoComplete:"username",autoCapitalize:"none",spellCheck:false,dir:"ltr",maxLength:24,enterKeyHint:t==="profile"?"done":"next","aria-invalid":invalidUser,"aria-describedby":"lf-handle-help"}):null,
        t!=="profile"&&t!=="recovery"?el(G,{label:r.mail,value:p,onChange:s=>m(s.target.value),placeholder:r.mailPlaceholder,type:"email",autoComplete:"email",dir:"ltr",enterKeyHint:t==="forgot"?"done":"next","aria-invalid":W===r.badEmail}):null,
        t!=="profile"&&t!=="forgot"?el(G,{label:t==="recovery"?r.newPassword:r.password,value:N,onChange:s=>y(s.target.value),placeholder:r.passwordPlaceholder,type:"password",autoComplete:t==="signin"?"current-password":"new-password",dir:"ltr",enterKeyHint:"done","aria-invalid":W===r.badPassword}):null),
      V?el("p",{className:"lf-ob-hint",id:"lf-handle-help"},ar?"لاسم المستخدم، استخدم من 3 إلى 24 حرفًا إنجليزيًا أو رقمًا أو شرطة سفلية (_).":"Use 3–24 letters (a–z), numbers or underscores for your username."):null,
      t==="signin"&&n!=="signin"?el("button",{type:"button",onClick:()=>change("forgot"),className:"lf-ob-link"},r.forgotPassword):null),
    el("footer",{className:"lf-ob-dock"},
      W?el("p",{className:"lf-error",role:"alert"},W):null,
      el("button",{type:"submit",className:"lf-btn lf-primary lf-ob-cta",disabled:L},L?r.wait:t==="signin"?r.login:t==="forgot"?r.sendReset:t==="recovery"?r.updatePassword:t==="profile"?r.continue:r.create)));
}

const OB_ICONS={Manga:["M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2Z","M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7Z"],Manhwa:["M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z","M12 18h.01"],Manhua:["M8 21h12a2 2 0 0 0 2-2v-2H10v2a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v3h4","M19 17V5a2 2 0 0 0-2-2H4"],"Web novels":["M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0","M2 12h20","M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"],Novels:["M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"],"Light novels":["M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20","M10 2v8l3-3 3 3V2"],Books:["m16 6 4 14","M12 6v14","M8 8v12","M4 4v16"],Comics:["M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"],back:["m15 18-6-6 6-6"],search:["M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0","m20 20-4-4"],close:["M18 6 6 18","m6 6 12 12"],plus:["M12 5v14","M5 12h14"]},OB_NONFICTION=["\u062A\u0627\u0631\u064A\u062E","\u062A\u0637\u0648\u064A\u0631 \u0627\u0644\u0630\u0627\u062A","\u0633\u064A\u0631\u0629 \u0630\u0627\u062A\u064A\u0629","\u0641\u0644\u0633\u0641\u0629","\u063A\u064A\u0631 \u062E\u064A\u0627\u0644\u064A"];function obIcon({name:e,size:n=22}){return React.createElement("svg",{width:n,height:n,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":"true"},(OB_ICONS[e]||[]).map((d,k)=>React.createElement("path",{key:k,d:d})))}function obCheck({size:e=14,plus:n=!1}){return React.createElement("span",{className:"lf-ob-check","aria-hidden":"true"},n?React.createElement(obIcon,{name:"plus",size:e}):null,React.createElement(E,{name:"check",size:e}))}// Retain the existing preference keys. Catalog records use a shorter Arabic name.
function formatKey(type){
  return type==="مانها"||type==="مانهوا صينية" ? "مانهوا صيني" : type;
}
function obType(type,lang){
  const row=ne.find(item=>item[0]===formatKey(type));
  return row ? row[lang==="ar"?1:2] : "";
}
const genreSymbols={
  Romance:"Heart",Action:"Zap",Isekai:"Orbit",Fantasy:"Castle","Sci-fi":"Rocket",Thriller:"Activity",
  Comedy:"Smile",Horror:"Ghost",Adventure:"Compass",Mystery:"Fingerprint",Drama:"Drama",
  Historical:"Hourglass",Psychological:"Brain",History:"Landmark","Self-help":"Sprout",
  Biography:"User",Philosophy:"Lightbulb",Nonfiction:"BookOpen"
};
function coverArt(work,lang,style){
  const title=se(work,lang), url=ie(work), el=React.createElement;
  const hue=Array.from(title).reduce((value,char)=>(value*31+char.codePointAt(0))%360,12);
  return el("span",{key:work.id,className:"lf-ob-cover","aria-hidden":true,style:{...style,"--hue":hue}},
    el("span",null,title.charAt(0).toUpperCase()),
    url?el("img",{key:url,src:url,alt:"",loading:"lazy",onError:ev=>{ev.currentTarget.hidden=true}}):null);
}
function workResults(catalog,query,formats,genres,t){
  const w=query.trim().toLowerCase();
  const interests=new Set(ae.filter(([key])=>genres.includes(key)).flatMap(([key,ar,en])=>[key,ar,en]));
  const rows=[];
  for(const u of catalog){
    if(!u||!u.id||(!w&&formats.length&&!formats.includes(formatKey(u.type)))||!se(u,t))continue;
    let score=0;
    if(w){
      const terms=[u.title,u.ar,u.auth].concat(u.english,u.en,Array.isArray(u.alternateTitles)?u.alternateTitles:[])
        .filter(s=>typeof s==="string").map(s=>s.toLowerCase());
      if(!terms.some(s=>s.includes(w)))continue;
      score=terms.includes(w)?2:terms.some(s=>s.startsWith(w))?1:0;
    }else if(Array.isArray(u.genres)){
      score=u.genres.filter(g=>interests.has(g)).length;
    }
    rows.push({work:u,score,pop:(Number(u.baseRatings)||0)+(Number(u.pop)||0)});
  }
  return rows.sort((a,b)=>b.score-a.score||b.pop-a.pop).map(row=>row.work);
}

function pe({lang:e,step:n,onBack:i,busy}){const r=A[e];return React.createElement("div",{className:"lf-ob-bar"},React.createElement("button",{type:"button",className:"lf-ob-back","aria-label":r.back,disabled:busy,onClick:i},React.createElement(obIcon,{name:"back"})),React.createElement("div",{className:"lf-ob-progress",role:"progressbar","aria-valuemin":1,"aria-valuemax":3,"aria-valuenow":n,"aria-label":`${r.step} ${n} / 3`},React.createElement("span",{style:{"--ob-progress":n/3}})),React.createElement("span",{className:"lf-ob-count","aria-hidden":"true"},React.createElement("bdi",{dir:"ltr"},n," / ",3)))}function X({lang:e,initialProfile:n,initialPreferences:i,mode:c="onboarding",onBack:g,onDone:r}){const t=e||H(),a=A[t],h=c==="onboarding"?readerDraft():{},[o,x]=f(h.step==="genres"?2:h.step==="works"?3:1),[B]=f(()=>n||h.profile||S(_,{})),p=h.preferences||i||F(),[m,N]=f(()=>Array.isArray(p.formats)?p.formats:[]),[y,L]=f(()=>Array.isArray(p.genres)?p.genres:[]),[v,W]=f(()=>Array.isArray(p.seedWorkIds)?p.seedWorkIds.map(String):[]),[b,P]=f(""),[I,z]=f(!1),[M,C]=f(""),[catalogRevision,setCatalogRevision]=f(0),[obDir,setObDir]=f("forward"),D=ee(b),required=o===1?1:3,selectedCount=o===1?m.length:o===2?y.length:v.length,remaining=Math.max(0,required-selectedCount),
  [limit,setLimit]=f(30),list=React.useRef(null),heading=React.useRef(null),
  V=re(()=>o===3?workResults(d.LorefyMangaData||[],D,m,y,t):[],[o,D,m,y,t,catalogRevision]),
  picks=re(()=>{const l=Array.isArray(d.LorefyMangaData)?d.LorefyMangaData:[];return v.map(w=>l.find(u=>u&&String(u.id)===w)).filter(Boolean)},[v.join("|"),catalogRevision]);q(()=>{const refresh=()=>setCatalogRevision(value=>value+1);d.addEventListener("lorefy:catalog-ready",refresh);d.addEventListener("lorefy:catalog-ingested",refresh);return()=>{d.removeEventListener("lorefy:catalog-ready",refresh);d.removeEventListener("lorefy:catalog-ingested",refresh)}},[]);q(()=>{if(c!=="onboarding"||o===4)return;R($,{owner:draftOwner(),step:o===1?"formats":o===2?"genres":"works",profile:B,preferences:{version:2,formats:m,genres:y,seedWorkIds:v,discovery:p.discovery||[],onboardingVersion:0}})},[o,m,y,v,c]);
  q(()=>{heading.current?.focus({preventScroll:true})},[o]);
  function go(l){setObDir(l>o?"forward":"back"),x(l)}function s(){if(C(""),o===1&&m.length<1)return C(a.minFormats);if(o===2&&y.length<3)return C(a.minGenres);o<3&&go(o+1)}function T(){C(""),o>1?go(o-1):g&&g()}/* Six works are enough to seed recommendations; a seventh never silently replaces an earlier choice. */function pick(l){if(C(""),v.includes(l))return W(v.filter(w=>w!==l));if(v.length>=6)return C(a.maxWorks);W(v.concat(l))}async function k(){if(I)return;if(v.length<3)return C(a.minWorks);z(!0),C("");const l={version:2,formats:m,genres:y,seedWorkIds:v,discovery:p.discovery||[],onboardingVersion:2,completedAt:(new Date).toISOString()};try{d.LorefyBackend&&d.LorefyBackend.completeOnboarding?await d.LorefyBackend.completeOnboarding(B,l):(R(_,{...B,genres:y,preferences:l}),R(J,l)),c==="edit"?r(l):go(4)}catch(w){C(w&&w.message||a.genericError),z(!1)}}const el=React.createElement, ar=t==="ar";
  if(o===4){
    const covers=picks.slice(0,3);
    return el("div",{className:"lf-page lf-ob lf-ob-ready",dir:a.direction},
      el("div",{className:"lf-ob-ready-body",role:"status"},
        covers.length?el("div",{className:"lf-ob-fan","aria-hidden":true},
          covers.map((work,index)=>coverArt(work,t,{"--o":index-(covers.length-1)/2,"--k":index}))):
          el("div",{className:"lf-ob-done-mark","aria-hidden":true},el(E,{name:"check",size:44})),
        el("h1",{className:"lf-title"},a.readyTitle),el("p",{className:"lf-sub"},a.readyBody)),
      el("footer",{className:"lf-ob-dock"},el(Y,{className:"lf-ob-cta",onClick:()=>r(F())},a.done)));
  }
  const groups=[[a.fiction,ae.filter(l=>!OB_NONFICTION.includes(l[0]))],[a.nonfiction,ae.filter(l=>OB_NONFICTION.includes(l[0]))]];
  function formats(){
    return el("div",{className:"lf-chip-wrap lf-ob-formats"},ne.map(([l,arabic,english])=>
      el("button",{type:"button",key:l,"aria-pressed":m.includes(l),className:"lf-chip lf-ob-format"+(m.includes(l)?" on":""),onClick:()=>N(j(m,l))},
        el("span",{className:"lf-ob-format-icon","aria-hidden":true},el(obIcon,{name:english,size:23})),
        el("span",{className:"lf-ob-label"},ar?arabic:english),el(obCheck,null))));
  }
  function genres(){
    return el("div",{className:"lf-ob-genres"},groups.map(([title,rows])=>
      el("section",{key:title,className:"lf-ob-group"},el("h2",{className:"lf-ob-group-title"},title),
        el("div",{className:"lf-ob-tags"},rows.map(([l,arabic,english])=>
          el("button",{type:"button",key:l,"aria-pressed":y.includes(l),className:"lf-ob-tag"+(y.includes(l)?" on":""),onClick:()=>L(j(y,l))},
            el("span",{className:"lf-genre-symbol","aria-hidden":true},y.includes(l)?el(E,{name:"check",size:18}):d.NenIcons?el(d.NenIcons[genreSymbols[english]],{size:18}):el(obIcon,{name:"plus",size:16})),
            ar?arabic:english))))));
  }
  function works(){
    return el(React.Fragment,null,
      el("div",{className:"lf-ob-tools"},el("div",{className:"lf-work-search"},
        el(obIcon,{name:"search",size:20}),
        el("input",{type:"search",value:b,onChange:ev=>{P(ev.target.value);C("");setLimit(30);list.current.scrollTop=0},
          placeholder:a.search,"aria-label":a.search,enterKeyHint:"search",onKeyDown:ev=>{if(ev.key==="Enter")ev.currentTarget.blur()}}),
        b?el("button",{type:"button",className:"lf-ob-clear","aria-label":a.clear,onClick:ev=>{
          P("");C("");setLimit(30);list.current.scrollTop=0;ev.currentTarget.previousSibling.focus()
        }},el(obIcon,{name:"close",size:14})):null)),
      V.length?el("div",{className:"lf-work-grid","aria-busy":D!==b},V.slice(0,limit).map(l=>{
        const w=v.includes(String(l.id)), meta=[obType(l.type,t),typeof l.auth==="string"?l.auth:""].filter(Boolean).join(" · ");
        return el("button",{type:"button",key:l.id,"aria-pressed":w,className:`lf-work ${w?"on":""}`,disabled:I,onClick:()=>pick(String(l.id))},
          coverArt(l,t),el("span",{className:"lf-ob-work-text"},
            el("span",{className:"lf-work-title",dir:"auto"},se(l,t)),
            meta?el("span",{className:"lf-ob-meta",dir:"auto"},meta):null),el(obCheck,null));
      }),V.length>limit?el("button",{type:"button",className:"lf-ob-link",onClick:()=>setLimit(count=>count+30)},ar?"عرض المزيد":"Show more"):null):
      el("p",{className:"lf-ob-empty",role:"status"},a.noResults));
  }
  const status=remaining?(ar?"متبقّي "+remaining:"Choose "+remaining+" more"):(ar?"اخترت "+selectedCount:selectedCount+" selected");
  return el("div",{className:"lf-page lf-ob",dir:a.direction,"data-ob-step":o},
    el(pe,{lang:t,step:o,onBack:T,busy:I}),
    el("div",{className:"lf-ob-scroll",ref:list,key:o},
      el("div",{className:"lf-ob-step","data-ob-dir":obDir},
        el("header",{className:"lf-ob-intro"},
          el("h1",{className:"lf-title",tabIndex:-1,ref:heading},[a.formatsTitle,a.genresTitle,a.worksTitle][o-1]),
          el("p",{className:"lf-sub"},[a.formatsBody,a.genresBody,a.worksBody][o-1])),
        o===1?formats():o===2?genres():works())),
    el("footer",{className:"lf-ob-dock"},
      o===3&&picks.length?el("div",{className:"lf-ob-picks-row",role:"group","aria-label":a.picks},
        picks.map(l=>el("button",{type:"button",key:l.id,className:"lf-ob-pick",disabled:I,"aria-label":a.remove+" "+se(l,t),onClick:()=>pick(String(l.id))},
          coverArt(l,t),el("span",{className:"lf-ob-pick-x","aria-hidden":true},el(obIcon,{name:"close",size:11}))))):null,
      M?el("p",{className:"lf-error",role:"alert"},M):null,
      el("p",{className:"lf-selection-status",role:"status","aria-live":"polite"},
        el("span",{className:"lf-ob-meter","aria-hidden":true},Array.from({length:o===3?6:required},(_,i)=>el("i",{key:i,"data-filled":i<selectedCount}))),status),
      el(Y,{className:"lf-ob-cta",disabled:I||remaining>0,onClick:o===3?k:s},I?a.wait:o===3?c==="edit"?a.savePrefs:a.prepare:a.continue)));
}

function ue({onComplete:e,startStep:n}){const i=readerDraft(),c=S(_,{}),g=F(),r=n==="recovery"||n==="account"?"account":n==="preferences"||n==="onboard"?c.name&&c.un?"preferences":"account":n||"welcome",[t,a]=f(i.step&&n!=="recovery"&&r!=="welcome"?"preferences":r),[h,o]=f(i.profile||c||{}),[x,B]=f(H()),[p,m]=f(!1),[N,y]=f(""),L=b=>{B(b),R(Z,b)};
  React.useEffect(()=>{
    const html=d.document?.documentElement;
    if(html){html.lang=x;html.dir=A[x].direction;}
  },[x]);
  const [provider,setProvider]=f("");
  // A browser can decline navigation even after the OAuth SDK resolves.
  React.useEffect(()=>{
    if(!p||d.LorefyBackend?.mode!=="live"||d.Capacitor?.isNativePlatform?.())return;
    const back=()=>m(false);
    const timer=d.setTimeout(()=>{
      y(x==="en"?"The sign-in page didn't open. Check your browser restrictions and try again.":"لم تفتح صفحة تسجيل الدخول. تحقّق من قيود المتصفح وحاول مرة أخرى.");
      back();
    },10000);
    d.addEventListener("pageshow",back);
    return ()=>{d.clearTimeout(timer);d.removeEventListener("pageshow",back)};
  },[p,x]);
  async function v(b){m(!0),y(""),setProvider(b);try{await d.LorefyBackend.signInWithOAuth(b);const P=d.LorefyBackend;P&&P.mode==="live"||d.location.reload()}catch(P){y(P&&P.message||A[x].genericError),m(!1)}}function W(b,P){if(b==="complete")return e();o(P||{}),a("preferences")}return React.createElement("div",{className:"lf-auth",role:"main",lang:x,dir:A[x].direction,"data-lf-auth-stage":t},React.createElement(Q,null),React.createElement("div",{className:"lf-glow"}),t==="welcome"?React.createElement(de,{lang:x,setLang:L,onEmail:()=>{y("");a("email")},onOAuth:v,busy:p?provider:false,error:N}):t==="account"||t==="email"?React.createElement(fe,{lang:x,initialMode:n==="recovery"?"recovery":t==="email"?"signin":"signup",sessionAccount:n==="account"||n==="preferences"||n==="onboard"||n==="recovery",onBack:()=>a("welcome"),onAuthed:W}):React.createElement(X,{lang:x,initialProfile:h,initialPreferences:g,onBack:()=>a("account"),onDone:e}))}d.LorefyPreferencesFlow=X,d.LorefyAuthStyles=Q,d.LorefyAuthGate=ue})(typeof window<"u"?window:this);
