// Run from the repository root. Each browser context gets its own local demo account.
const {chromium}=require(process.env.LOREFY_PLAYWRIGHT_MODULE||"playwright");
const {server}=require("../tools/lorefy-api-server.js");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const out=process.env.LOREFY_QA_OUT;
async function run(browser,base,width,height,lang){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:"block",
    reducedMotion:width===320?"reduce":"no-preference"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.route("**/*",r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  page.setDefaultTimeout(7000);
  const at=s=>page.locator(s),next=()=>at(".lf-ob-cta").click(),back=()=>at(".lf-ob-back").click();
  const stage=n=>at('[data-ob-step="'+n+'"]').waitFor();
  async function check(name){
    await page.waitForTimeout(450);
    assert.equal(await at(".lf-page").evaluate(e=>e.scrollWidth<=e.clientWidth+1),true,name+" width");
    const dock=at(".lf-ob-cta");
    if(await dock.count()){
      const box=await dock.boundingBox();
      assert.ok(box.y+box.height<=height+1,name+" dock");
    }
    if(out)await page.screenshot({path:path.join(out,lang+"-"+width+"-"+name+".png")});
  }
  await page.goto(base+"/index.html?preview=demo");
  await at(".lf-lang").waitFor();
  if(lang==="en")await at(".lf-lang").click();
  await check("welcome");
  assert.equal(await at(".lf-auth").getAttribute("lang"),lang);
  assert.equal(await at(".lf-auth-legal a").count(),2);
  if(width===320){
    // Exercise the layout with both buttons without contacting a provider.
    await page.evaluate(()=>{
      document.querySelector(".lf-page").dataset.dual="true";
      document.getElementById("lorefy-auth-provider-visibility")?.remove();
    });
    await check("both-buttons");
    assert.equal(await at(".lf-welcome-actions button:visible").count(),2);
  }
  await at(".lf-white").click();
  await at('[data-ob-mode="profile"]').waitFor();
  const name=at('input[autocomplete="name"]'),un=at('input[autocomplete="username"]');
  await name.fill(lang==="ar"?"نورة":"Nora");
  await name.press("Enter");
  assert.equal(await un.evaluate(e=>e===document.activeElement),true);
  await un.fill("x");
  await next();
  await at(".lf-error").waitFor();
  await un.fill("@Nora_Reads");
  assert.equal(await at(".lf-reader-preview bdi").innerText(),"@nora_reads");
  await un.blur();
  await check("profile");
  await next();
  await stage(1);
  assert.ok(await at(".lf-ob-cta").isDisabled());
  assert.equal(await at(".lf-ob-format").count(),8);
  if(width===390){
    await back();
    await at('[data-ob-mode="profile"]').waitFor();
    assert.equal(await un.inputValue(),"nora_reads");
    await next();
    await stage(1);
  }
  await at(".lf-ob-format").nth(2).click();
  await check("formats");
  await next();
  await stage(2);
  for(const i of [0,3])await at(".lf-ob-tag").nth(i).click();
  assert.ok(await at(".lf-ob-cta").isDisabled());
  await at(".lf-ob-tag").nth(8).click();
  await check("genres");
  await back();
  await stage(1);
  assert.equal(await at(".lf-ob-format.on").count(),1);
  await next();
  await stage(2);
  assert.equal(await at(".lf-ob-tag.on").count(),3);
  await next();
  await stage(3);
  await at(".lf-work").first().waitFor();
  const search=at(".lf-work-search input");
  assert.match(await at(".lf-ob-meta").first().innerText(),/Manhua|مانهوا صينية/);
  await search.fill("n0matches___xx");
  await at(".lf-ob-empty").waitFor();
  await at(".lf-ob-clear").click();
  assert.equal(await search.inputValue(),"");
  for(const [index,term] of ["Pride and Prejudice","One Piece","Berserk"].entries()){
    await search.fill(term);
    await at(".lf-work").filter({hasText:new RegExp(term,"i")}).first().click();
    assert.equal(await at(".lf-ob-pick").count(),index+1);
    assert.equal(await at(".lf-ob-cta").isDisabled(),index<2);
  }
  await at(".lf-ob-clear").click();
  await search.blur();
  await at(".lf-work").nth(5).waitFor();
  await check("works");
  for(let i=0;i<4;i++)await at(".lf-work").nth(i).click();
  await at(".lf-error").waitFor();
  assert.equal(await at(".lf-ob-pick").count(),6);
  for(let i=0;i<3;i++)await at(".lf-ob-pick").last().click();
  if(width===390){
    const saved=await page.evaluate(()=>{
      const key="lorefy.onboarding.draft.v2",draft=JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key,JSON.stringify({...draft,owner:"another-demo-reader"}));
      return draft;
    });
    await page.reload();
    await at('[data-ob-mode="profile"]').waitFor();
    assert.equal(await un.inputValue(),"");
    await page.evaluate(value=>localStorage.setItem("lorefy.onboarding.draft.v2",JSON.stringify(value)),saved);
  }
  await page.reload();
  await stage(3);
  await at(".lf-ob-pick").nth(2).waitFor();
  await next();
  await at(".lf-ob-ready").waitFor();
  await check("ready");
  const prefs=await page.evaluate(()=>JSON.parse(localStorage.getItem("lorefy.user.preferences.v2")));
  assert.equal(prefs.formats.length,1);
  assert.equal(prefs.genres.length,3);
  assert.equal(prefs.seedWorkIds.length,3);
  assert.equal(await page.evaluate(()=>localStorage.getItem("lorefy.onboarding.draft.v2")),null);
  await next();
  await at(".lf-app").first().waitFor();
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(lang,width,height,"OK");
}
(async()=>{
  if(out)fs.mkdirSync(out,{recursive:true});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  let browser;
  try{
    browser=await chromium.launch({executablePath:process.env.LOREFY_CHROMIUM_PATH});
    const base="http://127.0.0.1:"+server.address().port;
    for(const params of [[390,844,"ar"],[320,640,"en"],[430,932,"en"],[360,680,"ar"]])await run(browser,base,...params);
  }finally{
    await browser?.close();
    server.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});
