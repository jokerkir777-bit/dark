"""Regenerate the double-click assets after editing posts.json or the audio."""
from pathlib import Path
import base64, json
root = Path(__file__).resolve().parent.parent
posts = json.loads((root / 'posts.json').read_text())
audio = base64.b64encode((root / 'public/media/intro.mp3').read_bytes()).decode()
(root / 'public/local-data.js').write_text('window.DARK_GAME_LOCAL = ' + json.dumps({'posts': posts, 'audio': 'data:audio/mpeg;base64,' + audio}, ensure_ascii=False) + ';\n')
