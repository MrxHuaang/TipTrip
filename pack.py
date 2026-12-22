from base64 import b64encode
from pathlib import Path
src=Path(__file__).resolve().parent
html=(src/'index.html').read_text('utf8')
for file in (src/'assets').iterdir():
    if file.suffix=='.txt':
        html+='<!--'+file.read_text('utf8').replace('--','—')+'-->'
    else:
        mime='image/svg+xml' if file.suffix=='.svg' else 'font/ttf'
        html=html.replace('assets/'+file.name,'data:'+mime+';base64,'+b64encode(file.read_bytes()).decode())
(src/'TipTrip.html').write_text(html,encoding='utf8')
