"""Browser regression tests. Run with Python Playwright and Chromium installed."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True)
    errors=[]
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("requestfailed", lambda req: errors.append(req.url) if req.resource_type in ("script","image","stylesheet") else None)
    page.set_default_timeout(4000)
    page.goto((Path(__file__).resolve().parents[1]/"index.html").as_uri())
    ev=page.evaluate
    click=page.click
    def run(code):
        return ev("()=>{"+code+"}")
    def select(dest):
        run('const c=N[S.node].c.find(c=>c.to==="'+dest+'"&&(!c.when||c.when(S))&&!choiceBlock(c)); if(!c)throw Error(S.node); doChoice(c)')
        assert ev("S.node")==dest
    run('document.querySelector("#reelSkip").click();OPTS.reduce=true;OPTS.type=false;setSound(false);saveOpts()')
    click("#mNew")
    click(".cls-card")
    click(".cls-card")
    click("#clsBack")
    click(".cls-card")
    click(".cls-card")
    assert ev("S.maxvit===CLASSES[S.cls].vit+2")
    assert ev("""Object.values(N).every(n=>[...(n.c||[]).flatMap(c=>[c.to,c.check?.pass,c.check?.fail]),n.combat?.win,n.combat?.lose,n.combat?.flee].every(x=>!x||x.startsWith('__')||N[x]))""")
    select("deaddrop")
    select("whisper")
    run("doChoice(N.whisper.c[0])")
    assert ev("S.node")== "ch1_lamp"
    select("wards")
    click("#choices button")
    assert ev("S.node")=="radio_call"
    click("#choices button")
    click(".wheels button")
    page.reload()
    click("#mContinue")
    page.wait_for_selector(".wheels")
    assert ev("S.flags.dials")==[7,6,7]
    for i in [1,2,3]:
        click(f".wheels button:nth-child({i})")
    assert ev("S.flags.tuned")
    click("#choices .ch")
    before=ev("S.crd")
    click("#choices .ch:nth-child(2)")
    assert ev("S.crd")==before+65
    click("#journal")
    click(".rewind")
    click('[data-y="1"]')
    assert ev("S.crd")==before and ev("S.node")=="radio_live"
    click("#choices .ch")
    assert ev("S.ability===3 && S.flags.radio==='open'")
    select("wards")
    assert not ev('document.getElementById("choices").innerText.includes("pay phone")')
    select("ch2_grid_001")
    run('save(true);go("ch4_e_landfall",true)')
    assert "Mattress" in page.inner_text("#ntext")
    run('go("ch4_e_clinic",true)')
    click("#choices .ch")
    assert ev("S.flags.ferry && S.flags.clinic_evacuated")
    run('go("ch4_e_end")')
    assert ev('bookmark().node')=="ch2_grid_001"
    run('go("safehouse",true)')
    select("radio_dawn")
    select("ch2_grid_001")
    run('go("solo_end");save(true,"auto")')
    credits=ev("S.crd")
    run('load(true,"auto");go(S.node,true)')
    assert ev("S.crd")==credits
    run('localStorage.setItem("hn_taught","1");newGameWithClass("ronin");S.pet="hound";go("ch1_lamp");doChoice(N.ch1_lamp.c[0])')
    page.wait_for_timeout(850)
    click('[data-k=ability]')
    page.wait_for_function("""document.querySelector('[data-k="strike"]')?.innerText.includes("Drops target")""")
    click('[data-k=strike]')
    click('#bxDone')
    assert ev('S.node==="wards" && S.ability===1')
    assert not errors,errors
    print("Passed",ev("Object.keys(N).length"),"scenes indexed")
    browser.close()
