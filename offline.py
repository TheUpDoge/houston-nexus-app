"""Build the standalone edition with the art, music and voiced lines embedded."""
from pathlib import Path
import base64, json, re, sys

def uri(path):
    mime={".mp3":"audio/mpeg",".webp":"image/webp",".jpg":"image/jpeg"}[path.suffix]
    return f"data:{mime};base64,"+base64.b64encode(path.read_bytes()).decode()

def script(match):
    name=match[1]
    js=Path(name).read_text()
    if name=="nexus-shell.js":
        js=js.replace("function image(path) {","function image(path){return bundled(rawImage(path))}\nfunction rawImage(path) {")
    if name in ("nexus-shell.js","nexus-battle-ui.js"):
        js=re.sub(r'(function (?:small|face|faceOf|figure)\(.*?\) \{ return )([^;]+);',r'\1bundled(\2);',js)
        js=js.replace('bg.src = (o.stage || "bg-street.jpg")+"?v=9";','bg.src = bundled(o.stage || "bg-street.jpg");')
    if name=="nexus-aria.js":
        js=js.replace('(root.ARIA_VOICE_DIR || "vo/") + c.f','bundled(c.f)')
    return "<script>\n"+js.replace("</script>",r"<\/script>")+"\n</script>"

files={p.name:uri(p) for pattern in ("*.jpg","*.webp","vo/*.mp3") for p in Path(".").glob(pattern)}
html=Path("index.html").read_text()
html=html.replace('map-houston.jpg?v=7',files['map-houston.jpg'])
html=html.replace('pl?"bg-"+pl+".jpg?v=9":','pl?bundled("bg-"+pl+".jpg"):')
css=Path("nexus-ui.css").read_text().replace("url(bg-street.jpg?v=9)","url("+files["bg-street.jpg"]+")")
html=re.sub(r'<link rel="stylesheet" href="nexus-ui.css[^"]*">',lambda m:"<style>"+css+"</style>",html)
html=html.replace('</head>','<script>const mediaFiles='+json.dumps(files)+';function bundled(key){return mediaFiles[key.split("?")[0]]||key}</script></head>')
html=re.sub(r'<script src="([\w.-]+\.js)\?v=\d+"></script>',script,html)
Path(sys.argv[1]).write_text(html)
