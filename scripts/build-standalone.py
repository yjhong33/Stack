"""Build the review prototype as one portable, offline HTML file."""
from pathlib import Path
import base64
root = Path(__file__).resolve().parents[1]
asset = 'data:image/png;base64,' + base64.b64encode((root/'assets/sample-sheet.png').read_bytes()).decode()
css = (root/'src/style.css').read_text().replace('../assets/sample-sheet.png', asset)
js = (root/'src/app.js').read_text().replace('assets/sample-sheet.png', asset)
html = (root/'index.html').read_text().replace('<link rel="stylesheet" href="src/style.css">', '<style>'+css+'</style>')
html = html.replace('<script type="module" src="src/app.js"></script>', '<script>if(!location.hash)location.hash="overview"</script><script type="module">'+js+'</script>')
(root/'Stack-prototype.html').write_text(html)
print('Built Stack-prototype.html:', len(html.encode()), 'bytes')
