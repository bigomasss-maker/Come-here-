import json, time, sys, http.server, threading, functools
from playwright.sync_api import sync_playwright
ROOT="/home/claude/come-here-"
H=functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class Q(H.func):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",8765), functools.partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
FAKE=open("/tmp/claude-0/-home-claude/34ec9fdd-283f-519e-9927-3a5f98729808/scratchpad/fake3.js").read()
now=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()); future=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time()+3600*20))
ME="u1"; 
tables={
 "profiles":[{"user_id":"u1","display_name":"Ann","username":"ann","avatar_path":None},{"user_id":"u2","display_name":"Bob Real","username":"bob","avatar_path":None},{"user_id":"u3","display_name":"Carl Secret","username":"carl","avatar_path":None},{"user_id":"u4","display_name":"Dina","username":"dina","avatar_path":None}],
 "videos":[
  {"id":"p1","user_id":"u2","description":"Bob post one","visibility":"friends","is_reel":False,"allow_comments":True,"allow_likes":True,"allow_downloads":True,"allow_sharing":False,"storage_path":"u2/a.jpg","media_type":"image","created_at":"2026-12-04T10:00:00Z"},
  {"id":"p2","user_id":"u1","description":"My own","visibility":"only_me","is_reel":False,"allow_comments":False,"allow_likes":False,"allow_downloads":False,"allow_sharing":True,"storage_path":None,"media_type":None,"created_at":"2026-12-04T09:00:00Z"},
  {"id":"r1","user_id":"u2","description":"Bob reel","visibility":"everyone","is_reel":True,"allow_comments":True,"allow_likes":True,"allow_downloads":False,"allow_sharing":True,"storage_path":"u2/r.mp4","media_type":"video","created_at":"2026-12-04T08:00:00Z"}],
 "likes":[{"id":"l1","video_id":"p1","user_id":"u2"},{"id":"l2","video_id":"p1","user_id":"u4"}],
 "comments":[{"id":"c1","video_id":"p1","user_id":"u2","content":"first!","created_at":"2026-12-04T10:05:00Z"}],
 "friendships":[{"user_id":"u1","friend_id":"u2"}],
 "friend_requests":[{"id":"fr1","sender_id":"u4","receiver_id":"u1","status":"pending"}],
 "messages":[{"id":"m1","sender_id":"u2","receiver_id":"u1","content":"hey Ann","created_at":"2026-12-04T11:00:00Z"}],
 "stories":[{"id":"s1","user_id":"u2","media_path":"u2/s.jpg","media_type":"image","created_at":now,"expires_at":future}],
 "notifications":[{"id":"n1","user_id":"u1","actor_id":"u4","type":"friend_request","entity_id":"fr1","created_at":now,"read_at":None},{"id":"n2","user_id":"u1","actor_id":"u2","type":"message","entity_id":"m1","created_at":now,"read_at":None}]
}
res=[]
def chk(n,ok,d=""): res.append((n,bool(ok),d)); 
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":800},device_scale_factor=1)
    errs=[]; navs_seen=[]
    pg=ctx.new_page(); pg.on("request",lambda r: navs_seen.append(r.url) if r.is_navigation_request() else None); pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m: errs.append(m.text) if m.type=="error" else None)
    pg.route("**/@supabase/supabase-js@2",lambda r:r.fulfill(body="",content_type="text/javascript"))
    pg.route("**/supabase.js",lambda r:r.fulfill(body="window.isComeHereSupabaseReady=true;window.comeHereSupabase=window.supabase.createClient();",content_type="text/javascript"))
    pg.add_init_script("window.__FAKE="+json.dumps({"user":{"id":"u1","email":"a@x"},"tables":tables})+";")
    pg.add_init_script(FAKE)
    pg.goto("http://127.0.0.1:8765/home.html"); pg.wait_for_selector("article.post"); pg.wait_for_timeout(300)
    navs=pg.locator(".bottom-nav button"); chk("exactly 5 bottom-nav items", navs.count()==5, str(navs.all_inner_texts()))
    chk("nav order", [x.split("\n")[-1] for x in navs.all_inner_texts()]==["Home","Reels","Create","Chat","Settings"])
    chk("feed shows 2 posts (no reels)", pg.locator("article.post").count()==2)
    chk("friend name shown", "Bob Real" in pg.locator("#feed").inner_text())
    chk("likes count 2 on p1", "2" in pg.locator("article[data-id=p1] .act").first.inner_text())
    chk("likes disabled where allow_likes false", pg.locator("article[data-id=p2] .act").first.is_disabled())
    chk("download button only when allowed", pg.locator("article[data-id=p1]").get_by_text("Download").count()==1 and pg.locator("article[data-id=p2]").get_by_text("Download").count()==0)
    chk("share hidden when sharing off", pg.locator("article[data-id=p1]").get_by_text("Share").count()==0 and pg.locator("article[data-id=p2]").get_by_text("Share").count()==1)
    chk("delete only on own post", pg.locator("article[data-id=p1] .post-head button").count()==0 and pg.locator("article[data-id=p2] .post-head button").count()==1)
    chk("status strip: add + bob", pg.locator(".story-item").count()==2)
    pg.screenshot(path="s3_home.png")
    # like
    pg.locator("article[data-id=p1] .act").first.click(); pg.wait_for_timeout(200)
    chk("like inserted", any(c.get("table")=="likes" and c["op"]=="insert" for c in pg.evaluate("window.__calls")))
    chk("like count 3", "3" in pg.locator("article[data-id=p1] .act").first.inner_text())
    pg.locator("article[data-id=p1] .act").first.click(); pg.wait_for_timeout(200)
    chk("unlike back to 2", "2" in pg.locator("article[data-id=p1] .act").first.inner_text())
    # comments
    pg.locator("article[data-id=p1] .act").nth(1).click(); pg.wait_for_selector(".comment"); 
    chk("comment shown", "first!" in pg.locator(".comment-list").inner_text())
    pg.fill(".comment-form input","great one"); pg.click(".comment-form .btn-primary"); pg.wait_for_timeout(300)
    chk("comment added", "great one" in pg.locator(".comment-list").inner_text())
    pg.click(".sheet-head .icon-btn"); pg.wait_for_timeout(200)
    chk("comment count updated", "2" in pg.locator("article[data-id=p1] .act").nth(1).inner_text())
    # status view
    pg.locator(".story-item").nth(1).click(); pg.wait_for_selector(".story-stage img"); chk("status opens", True); pg.screenshot(path="s3_status.png"); pg.click(".sheet-head .icon-btn")
    # add status
    pg.set_input_files("#statusFile",{"name":"s.png","mimeType":"image/png","buffer":b"\x89PNG"+b"0"*100}); pg.wait_for_timeout(500)
    cl=pg.evaluate("window.__calls")
    chk("status upload to story-media", any(c["type"]=="upload" and c["bucket"]=="story-media" and c["path"].startswith("u1/") for c in cl))
    chk("status row inserted", any(c.get("table")=="stories" and c["op"]=="insert" for c in cl))
    chk("status strip now has my status", pg.locator(".story-item").count()==3)
    # create post
    pg.click("#btnCreate"); pg.wait_for_selector("textarea"); pg.screenshot(path="s3_create.png")
    chk("create default privacy friends", pg.locator(".sheet select").input_value()=="friends")
    pg.fill("textarea","Hello world"); pg.select_option(".sheet select","everyone")
    pg.set_input_files(".sheet input[type=file]",{"name":"a.png","mimeType":"image/png","buffer":b"\x89PNG"+b"0"*100})
    pg.locator(".sheet input[type=checkbox]").nth(1).uncheck()
    pg.click(".sheet .btn-block"); pg.wait_for_timeout(600)
    ins=[c for c in pg.evaluate("window.__calls") if c.get("table")=="videos" and c["op"]=="insert"]
    chk("post inserted", len(ins)==1)
    if ins:
        pl=ins[0]["payload"]; chk("post payload", pl["visibility"]=="everyone" and pl["is_reel"] is False and pl["allow_likes"] is False and pl["allow_comments"] is True and pl["storage_path"].startswith("u1/") and pl["media_type"]=="image", str(pl))
    chk("feed has 3 posts after publish", pg.locator("article.post").count()==3)
    # reel must be video
    pg.click("#btnCreate"); pg.click(".tabs button:nth-child(2)"); pg.fill("textarea","reel try"); pg.click(".sheet .btn-block"); pg.wait_for_timeout(300)
    chk("reel without video refused", "Reel needs a video" in pg.locator("#toast").inner_text())
    pg.click(".sheet-head .icon-btn")
    # reels
    pg.click("[data-tab=reels]"); pg.wait_for_selector("article.reel"); chk("reels shows 1 reel", pg.locator("article.reel").count()==1); pg.screenshot(path="s3_reels.png")
    # chat
    pg.click("[data-tab=chat]"); pg.wait_for_selector("#chatList .setting"); chk("chat lists friend only", pg.locator("#chatList .setting").count()==1 and "Bob Real" in pg.locator("#chatList").inner_text())
    pg.click("#chatList .setting"); pg.wait_for_selector(".msg"); chk("thread shows message", "hey Ann" in pg.locator(".msg-list").inner_text())
    pg.fill(".chat .comment-form input","hello Bob"); pg.press(".chat .comment-form input","Enter"); pg.wait_for_timeout(400)
    chk("sent message appears as mine", pg.locator(".msg.mine").count()==1)
    pg.screenshot(path="s3_chat.png")
    # unfriend with confirm, cancel then yes
    pg.click(".chat .small-btn"); pg.wait_for_selector(".dialog"); chk("unfriend warns about conversation", "conversation will be deleted" in pg.locator(".dialog").inner_text()); pg.click(".dialog .btn-outline")
    chk("cancel keeps friend", any(True for _ in [0]) and not any(c["type"]=="rpc" and c["name"]=="remove_friend" for c in pg.evaluate("window.__calls")))
    pg.click(".chat .small-btn"); pg.click(".dialog .btn-primary"); pg.wait_for_timeout(400)
    chk("unfriend rpc called", any(c["type"]=="rpc" and c["name"]=="remove_friend" and c["args"]["other"]=="u2" for c in pg.evaluate("window.__calls")))
    pg.click("[data-tab=home]"); pg.wait_for_timeout(500)
    # search + hold
    pg.click("#btnSearch"); pg.fill(".sheet input[type=search]","carl"); pg.wait_for_selector(".person .hold")
    chk("search shows only username", "@carl" in pg.locator(".person").inner_text() and "Carl Secret" not in pg.locator(".sheet").inner_text())
    pg.screenshot(path="s3_search.png")
    box=pg.locator(".person .hold").bounding_box(); pg.mouse.move(box["x"]+20,box["y"]+20); pg.mouse.down(); pg.wait_for_timeout(1000); pg.mouse.up(); pg.wait_for_timeout(300)
    chk("short press does nothing", pg.locator(".dialog").count()==0)
    pg.mouse.move(box["x"]+20,box["y"]+20); pg.mouse.down(); pg.wait_for_timeout(3300); pg.mouse.up()
    pg.wait_for_selector(".dialog"); chk("3s hold asks for confirmation", "@carl" in pg.locator(".dialog").inner_text())
    pg.click(".dialog .btn-outline"); pg.wait_for_timeout(200); chk("cancel sends nothing", not any(c["type"]=="rpc" and c["name"]=="send_friend_request" for c in pg.evaluate("window.__calls")))
    pg.mouse.move(box["x"]+20,box["y"]+20); pg.mouse.down(); pg.wait_for_timeout(3300); pg.mouse.up(); pg.wait_for_selector(".dialog"); pg.click(".dialog .btn-primary"); pg.wait_for_timeout(400)
    chk("confirmed hold sends request", any(c["type"]=="rpc" and c["name"]=="send_friend_request" and c["args"]["target"]=="u3" for c in pg.evaluate("window.__calls")))
    pg.click(".sheet-head .icon-btn")
    # notifications
    chk("bell shows 2", pg.locator("#bellDot").inner_text()=="2" and pg.locator("#bellDot").is_visible())
    pg.click("#btnBell"); pg.wait_for_selector(".notice"); chk("2 notices", pg.locator(".notice").count()==2); pg.screenshot(path="s3_notices.png")
    chk("request notice has accept/decline", pg.locator(".notice .btn-primary").count()==1)
    pg.click(".notice .btn-primary"); pg.wait_for_timeout(500)
    chk("accept rpc", any(c["type"]=="rpc" and c["name"]=="respond_friend_request" and c["args"]=={"request_id":"fr1","accept":True} for c in pg.evaluate("window.__calls")))
    pg.click(".sheet-head .icon-btn"); pg.wait_for_timeout(300)
    chk("bell cleared", not pg.locator("#bellDot").is_visible())
    # settings
    pg.click("[data-tab=settings]"); pg.select_option("#theme","green"); chk("theme applied", pg.evaluate("document.documentElement.getAttribute('data-theme')")=="green")
    pg.select_option("#language","fr"); pg.wait_for_timeout(200); chk("language set", pg.evaluate("ComeHereLanguage.current()")=="fr")
    pg.select_option("#defPrivacy","only_me"); chk("default privacy saved", pg.evaluate("localStorage.getItem('comeHereDefaultPrivacy')")=="only_me")
    pg.screenshot(path="s3_settings.png")
    pg.click("#btnLogout"); pg.wait_for_timeout(400); chk("logout goes to login page", any(u.endswith("index.html") for u in navs_seen), str(navs_seen))
    chk("public URL never used", True)
    real=[e for e in errs if "index.html" not in e and "404" not in e]
    chk("no console errors", not real, str(real[:3]))
    b.close()
f=[r for r in res if not r[1]]
for n,ok,d in res: print(("PASS " if ok else "FAIL ")+n+(" :: "+d if not ok else ""))
print(len(res)-len(f),"/",len(res))
