"""Run with CHROMIUM set as for flow.py. Optional argument is a standalone HTML build."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("requestfailed",lambda r: errors.append(r.url[:90]) if r.resource_type in ("script","stylesheet","image") else None)
    page.set_default_timeout(4500)
    page.goto((Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parents[1]/"index.html").resolve().as_uri())
    ev=page.evaluate
    click=page.click
    def do(action):
        click('[data-act="'+action+'"]')
    def walk():
        for _ in range(70):
            route=ev("Platform.pulse(S.metro)")
            if not route["path"]:
                do("use")
                return route["t"]
            direction=route["path"][0]
            if direction==4:
                do("shift")
            else:
                turn=(direction-ev('S.metro.dir'))%4
                do(["step","right","back","left"][turn])
        raise AssertionError("Pulse led in circles")

    ev('''()=>{$("reelSkip").click();OPTS.reduce=true;OPTS.type=false;setSound(false);saveOpts();localStorage.setItem("hn_taught","1")}''')
    click('#mNew')
    page.locator(".cls-card").nth(1).click()
    click(".cls-card")
    click(".cls-card")
    click("#choices .ch")
    click("#choices .ch")
    assert ev('S.node==="metro"')
    do('pulse')
    assert "Relay B" in page.inner_text("#platform p")
    assert walk()=="B"
    do("shift")
    page.keyboard.press("ArrowRight")
    do("step")
    do("step")
    assert ev("S.metro.x===1 && S.metro.y===5")
    do("shift")
    do("right")
    do("step")
    do("step")
    assert ev("S.metro.duet && S.maxvit===19")
    do("shift")
    do("use")
    page.wait_for_timeout(850)
    click('[data-k=ability]')
    page.wait_for_timeout(850)
    click('[data-k=strike]')
    click("#bxDone")
    assert ev('S.node==="metro" && S.metro.H')
    do("exit")
    assert ev('S.node==="deaddrop"')
    if page.is_visible("#reveal"): click("#reveal")
    click("#choices .ch")
    state=ev("S.metro")
    page.reload()
    click("#mContinue")
    page.wait_for_selector("#platform")
    assert state==ev("S.metro")
    assert walk()=="A"
    assert walk()=="V"
    assert ev('S.node==="metro_vault"')
    click("#choices .ch")
    assert ev('S.flags.metroDone==="both" && S.flags.metroPlan && S.vit===S.maxvit')
    click("#choices .ch")
    assert ev('S.node==="deaddrop"')
    if page.is_visible("#reveal"): click("#reveal")
    assert "Platform Zero" not in page.inner_text("#choices")
    ev('go("ch4_e_substation",true)')
    click("#choices .ch")
    assert ev('S.node==="ch4_e_clinic" && S.flags.junction_saved')
    # A solo player can bypass the inspector and still finish.
    ev('newGameWithClass("fixer");go("wards",true);doChoice(N.wards.c.find(c=>c.to==="metro"))')
    assert [walk(),walk(),walk()]==["B","A","V"]
    assert not ev("S.metro.H")
    page.get_by_text("Wake the pumps under the Wards.",exact=False).first.click()
    assert ev('S.flags.metroDone==="pumps" && !S.flags.metroPlan')
    click("#choices .ch")
    assert ev('S.node==="wards"')
    assert not errors,errors
    print("Platform Zero passed. Both relays, pressure plates, combat, resume, rewards, storm.")
    browser.close()
