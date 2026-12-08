from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
cream = (251, 243, 232)
paper = (255, 253, 248)
plum = (59, 33, 54)
plum_mid = (104, 74, 95)
gold = (177, 138, 72)
rose = (244, 217, 223)
lav = (228, 221, 244)
mint = (217, 236, 226)

img = Image.new("RGB", (W, H), cream)
d = ImageDraw.Draw(img, "RGBA")

# soft blobs
d.ellipse((760, -160, 1240, 240), fill=rose + (150,))
d.ellipse((-160, 380, 360, 820), fill=lav + (140,))
d.ellipse((880, 380, 1330, 760), fill=mint + (130,))

# card
d.rounded_rectangle((70, 70, W - 70, H - 70), radius=26, fill=paper, outline=(227, 207, 168), width=2)
d.rounded_rectangle((82, 82, W - 82, H - 82), radius=20, outline=(227, 207, 168, 140), width=1)

serif = ImageFont.truetype("/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", 74)
serif_s = ImageFont.truetype("/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", 44)
sans = ImageFont.truetype("/workspace/work/fonts/Pretendard-Medium.otf", 28)
sans_s = ImageFont.truetype("/workspace/work/fonts/Pretendard-SemiBold.otf", 22)

d.text((116, 118), "DANDANKONG · FREE TOOLS", font=sans_s, fill=gold)
d.text((114, 176), "블로그 쓰는 날,", font=serif, fill=plum)
d.text((114, 264), "가장 자주 쓰는 세 가지", font=serif, fill=plum)
d.text((116, 372), "글자수 · 사진 용량 · 인스타 줄바꿈", font=serif_s, fill=plum_mid)
d.text((116, 446), "전부 브라우저 안에서만 돌아가요. 회원가입 없이 무료.", font=sans, fill=plum_mid)

# three chips
chips = [("01", "글자수·키워드", rose), ("02", "사진 용량", lav), ("03", "줄바꿈", mint)]
x = 116
for num, label, color in chips:
    cx, cy, cw, ch = x, 478, 250, 56
    d.rounded_rectangle((cx, cy, cx + cw, cy + ch), radius=28, fill=color)
    d.text((cx + 22, cy + 14), num, font=sans_s, fill=plum_mid)
    d.text((cx + 62, cy + 14), label, font=sans, fill=plum)
    x += cw + 14

# moon
d.ellipse((940, 120, 1080, 260), fill=gold + (60,))
d.ellipse((966, 104, 1106, 244), fill=paper)

img.save("/workspace/work/dandan-tools/og.png", optimize=True)
print(img.size)
