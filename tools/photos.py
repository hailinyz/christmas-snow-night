"""换照片以后运行一次：python tools/photos.py（需要 pip install pillow）
把 photos/ 里的图片做成 photos/photos.js，这样双击 index.html 也能看到照片效果。"""
import base64, io, json, pathlib
from PIL import Image, ImageOps
D = pathlib.Path(__file__).resolve().parent.parent / 'photos'
def pack(im, size, q):
    im = im.copy(); im.thumbnail((size, size)); b = io.BytesIO(); im.save(b, 'JPEG', quality=q)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
thumbs, photos = {}, {}
for f in sorted(p for p in D.iterdir() if p.suffix.lower() in ('.jpg', '.jpeg', '.png', '.webp')):
    im = ImageOps.exif_transpose(Image.open(f)).convert('RGB')
    thumbs['photos/' + f.name], photos['photos/' + f.name] = pack(im, 256, 80), pack(im, 1280, 86)
(D / 'photos.js').write_text('// 自动生成：python tools/photos.py\nwindow.THUMBS = ' + json.dumps(thumbs) + ';\nwindow.PHOTOS = ' + json.dumps(photos)
    + ';\nfor (const k in PHOTOS) { const i = new Image(); i.src = PHOTOS[k]; PHOTOS[k] = i; }\n', encoding='utf8')
print(f'好了，{len(photos)} 张照片')
