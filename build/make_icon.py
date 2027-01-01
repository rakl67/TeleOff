"""Рисует иконку TeleOff (build/icon.ico и build/icon.png). Запуск: python build/make_icon.py"""
from PIL import Image, ImageDraw, ImageFilter

S = 512


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))


img = Image.new("RGBA", (S, S), (0, 0, 0, 0))

# фон: тёмный rounded-square с фиолетовым градиентом
bg = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(bg)
d.rounded_rectangle((16, 16, S - 16, S - 16), radius=118, fill=(13, 10, 28, 255))
grad = Image.new("RGBA", (S, S), (0, 0, 0, 0))
gd = ImageDraw.Draw(grad)
for y in range(S):
    gd.line([(0, y), (S, y)], fill=(106, 72, 255, int(150 * (1 - y / S)) + 30))
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle((16, 16, S - 16, S - 16), radius=118, fill=255)
bg.paste(grad, (0, 0), Image.composite(grad.split()[3], Image.new("L", (S, S), 0), mask))
img = Image.alpha_composite(img, bg)

# ободок-линза
rim = Image.new("RGBA", (S, S), (0, 0, 0, 0))
rd = ImageDraw.Draw(rim)
for i, col in enumerate([(236, 220, 255, 230), (167, 139, 250, 150), (106, 72, 255, 90)]):
    off = 24 + i * 7
    rd.rounded_rectangle((off, off, S - off, S - off), radius=106 - i * 7, outline=col, width=5 - i)
img = Image.alpha_composite(img, rim)

# щит
d = ImageDraw.Draw(img)
cx, top, bot = S // 2, 118, 402
pts = [
    (cx, top), (cx + 118, top + 58), (cx + 118, 262),
    (cx + 96, 330), (cx + 46, 384), (cx, bot),
    (cx - 46, 384), (cx - 96, 330), (cx - 118, 262),
    (cx - 118, top + 58),
]
shield = Image.new("RGBA", (S, S), (0, 0, 0, 0))
sd = ImageDraw.Draw(shield)
sd.polygon(pts, fill=(167, 139, 250, 70), outline=(226, 210, 255, 255))
sd.line(pts + [pts[0]], fill=(232, 220, 255, 255), width=16, joint="curve")
img = Image.alpha_composite(img, shield)

# молния
bolt = [(cx + 22, 158), (cx - 62, 270), (cx - 6, 270), (cx - 26, 370), (cx + 66, 246), (cx + 8, 246)]
glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
ImageDraw.Draw(glow).polygon(bolt, fill=(190, 160, 255, 255))
glow = glow.filter(ImageFilter.GaussianBlur(18))
img = Image.alpha_composite(img, glow)
d = ImageDraw.Draw(img)
d.polygon(bolt, fill=(244, 236, 255, 255))

img.save("build/icon.png")
img.save("build/icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("ok")
