# Draws the cabin screens and button icons. Usage: python3 make_textures.py
import os, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
OUT = os.path.dirname(os.path.abspath(__file__))
FONT = '/System/Library/Fonts/Avenir Next.ttc'
def font(s, bold=False): return ImageFont.truetype(FONT, int(s), index=2 if bold else 5)
W = (235, 238, 242); G = (150, 156, 165); BLUE = (52, 138, 255)

class Ic:
    """Icons drawn in a unit box (-1..1) at cx, cy with half size s."""
    def __init__(s, d, w=None): s.d, s.w = d, w
    def go(self, n, cx, cy, s, c=W):
        d, w = self.d, max(2, int((self.w or .13) * s)); X = lambda p: (cx + p[0] * s, cy + p[1] * s)
        L = lambda *p, cl=c, wd=w: d.line([X(q) for q in p], fill=cl, width=wd, joint='curve')
        P = lambda *p, cl=c: d.polygon([X(q) for q in p], fill=cl)
        O = lambda x, y, r, fill=None, cl=c: d.ellipse([*X((x - r, y - r)), *X((x + r, y + r))], outline=cl, width=w, fill=fill)
        A = lambda x, y, r, a, b: d.arc([*X((x - r, y - r)), *X((x + r, y + r))], a, b, fill=c, width=w)
        R = lambda x0, y0, x1, y1, r=.15, fill=None: d.rounded_rectangle([*X((x0, y0)), *X((x1, y1))], r * s, outline=c, width=w, fill=fill)
        wave = lambda x, y0, y1: L(*[(x + .1 * math.sin(i / 10 * math.tau), y0 + (y1 - y0) * i / 10) for i in range(11)])
        if n == 'seat': L((-.5, -.8), (-.25, .25), (.45, .25)); L((-.62, .5), (.55, .5)); [wave(x, -.6, 0) for x in (.05, .35, .65)]
        elif n == 'phone': L((-.75, -.55), (-.5, .15), (.1, .7), (.65, .75)); L((-.75, -.55), (-.4, -.75), (-.2, -.3)); L((.65, .75), (.75, .4), (.3, .2)); L((-.2, -.3), (-.32, -.05), (.05, .32), (.3, .2))
        elif n == 'car': L((-.9, .2), (-.75, -.1), (-.5, -.5), (.5, -.5), (.75, -.1), (.9, .2), (.9, .55), (-.9, .55), (-.9, .2)); L((-.7, -.08), (.7, -.08)); L((-.6, .22), (-.35, .22)); L((.35, .22), (.6, .22))
        elif n == 'note': O(-.4, .55, .24, c); O(.45, .4, .24, c); L((-.18, .55), (-.18, -.6), (.67, -.78), (.67, .4))
        elif n == 'nav': L((.8, -.8), (.15, .8), (-.1, .1), (-.8, -.15), (.8, -.8))
        elif n == 'home': P((-.85, -.05), (0, -.8), (.85, -.05), (.7, -.05), (.7, .7), (-.7, .7), (-.7, -.05))
        elif n == 'homeo': L((-.8, 0), (0, -.7), (.8, 0)); L((-.6, -.1), (-.6, .65), (.6, .65), (.6, -.1))
        elif n == 'wheel': O(0, 0, .8); L((-.8, -.05), (.8, -.05)); L((0, 0), (0, .8)); O(0, 0, .22, c)
        elif n == 'fan':
            for k in range(3):
                a = k * math.tau / 3; q = [(.12, 0), (.5, -.42), (.85, -.2), (.7, .15)]; P(*[(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)) for x, y in q])
            O(0, 0, .13, c)
        elif n == 'temp': L((0, -.8), (0, .25), wd=w); O(0, .5, .28, c); L((.25, -.6), (.5, -.6)); L((.25, -.25), (.5, -.25))
        elif n in ('defF', 'defR'):
            if n == 'defF': L((-.8, .1), (-.95, -.55), (0, -.75), (.95, -.55), (.8, .1), (-.8, .1))
            else: R(-.85, -.7, .85, .1)
            for x in (-.4, 0, .4): wave(x, -.35, .7)
        elif n == 'hazard': L((0, -.75), (.85, .7), (-.85, .7), (0, -.75), (.1, -.6)); L((0, -.25), (.42, .45), (-.42, .45), (0, -.25), (.05, -.15))
        elif n == 'air': O(-.1, -.6, .2, c); L((-.1, -.3), (-.05, .3), (.4, .35), (.5, .8)); L((.9, -.2), (.35, -.2), (.5, -.35)); L((.35, -.2), (.5, -.05))
        elif n == 'vol': P((-.8, -.25), (-.4, -.25), (0, -.65), (0, .65), (-.4, .25), (-.8, .25)); A(0, 0, .45, -50, 50); A(0, 0, .8, -50, 50)
        elif n == 'star': P(*[((.85 if i % 2 == 0 else .36) * math.sin(i * math.pi / 5), -(.85 if i % 2 == 0 else .36) * math.cos(i * math.pi / 5)) for i in range(10)])
        elif n == 'voice': A(-.35, 0, .4, 40, 320); A(0, 0, .5, -45, 45); A(0, 0, .85, -45, 45)
        elif n == 'layout': R(-.8, -.35, .4, .65); L((-.4, -.65), (.8, -.65), (.8, .3))
        elif n == 'cruise': A(0, .15, .75, 150, 390); L((0, .15), (.35, -.35)); P((.6, -.9), (1, -.6), (.55, -.45))
        elif n == 'up': L((-.6, .3), (0, -.3), (.6, .3))
        elif n == 'down': L((-.6, -.3), (0, .3), (.6, -.3))
        elif n == 'left': L((.3, -.6), (-.3, 0), (.3, .6))
        elif n == 'right': L((-.3, -.6), (.3, 0), (-.3, .6))
        elif n == 'plus': L((-.6, 0), (.6, 0)); L((0, -.6), (0, .6))
        elif n == 'minus': L((-.6, 0), (.6, 0))
        elif n == 'sun': O(0, 0, .35, c); [L((.55 * math.cos(a), .55 * math.sin(a)), (.85 * math.cos(a), .85 * math.sin(a))) for a in [k * math.tau / 8 for k in range(8)]]
        elif n == 'door': L((-.6, .7), (-.6, -.1), (0, -.7), (.6, -.7), (.6, .7), (-.6, .7)); L((-.6, -.05), (.6, -.05))
        elif n == 'lamp': L((-.9, .3), (.9, .3)); A(-.2, .3, .5, 180, 360); L((.4, -.1), (.8, -.35))
        elif n == 'park': O(0, 0, .5); A(0, 0, .85, 130, 230); A(0, 0, .85, -50, 50); d.text((cx, cy), 'P', font=font(s * .75, 1), fill=c, anchor='mm')
        elif n == 'charge': O(0, 0, .7); L((.12, -.4), (-.2, .05), (.2, .05), (-.12, .45))
        elif n == 'play': O(0, 0, .8); P((-.25, -.4), (.45, 0), (-.25, .4))
        elif n == 'tri': P((0, -.8), (.75, .7), (0, .35), (-.75, .7))
        elif n == 'horn': P((-.8, -.12), (-.2, -.12), (.4, -.45), (.4, .45), (-.2, .12), (-.8, .12)); L((-.4, .2), (-.3, .5), (.1, .4))
        else: raise KeyError(n)

def rgb(w, h, c): im = Image.new('RGB', (w, h), c); return im, ImageDraw.Draw(im)
def rgba(w, h): im = Image.new('RGBA', (w * 2, h * 2), (255, 255, 255, 0)); return im, ImageDraw.Draw(im)
def save(im, n, half=False): (im.resize((im.width // 2, im.height // 2), Image.LANCZOS) if half else im).save(os.path.join(OUT, n))
def cover(im, x, y, s):
    g = Image.new('RGB', (s, s))
    for j in range(s):
        for i in range(0, s): g.putpixel((i, j), (int(90 + 120 * i / s), int(110 + 40 * j / s), int(235 - 60 * i / s)))
    im.paste(g, (x, y)); ImageDraw.Draw(im); Ic(ImageDraw.Draw(im), .2).go('note', x + s / 2, y + s / 2, s * .26)

def centre():
    w, h = 2048, 1240; im, d = rgb(w, h, (16, 18, 21)); ic = Ic(d); T = lambda x, y, t, s=30, c=W, a='lm', b=False: d.text((x, y), t, font=font(s, b), fill=c, anchor=a)
    T(60, 62, '09:00', 38, b=True); T(185, 62, '23°C   4G', 32, G); T(w - 60, 62, 'Track 1 – Artist 1', 32, G, 'rm')
    card = lambda x0, y0, x1, y1: d.rounded_rectangle([x0, y0, x1, y1], 22, fill=(38, 41, 46))
    y0, y1 = 122, 990
    card(50, y0, 500, 520); T(85, 170, 'Weather', 34); T(85, 250, 'Saturday', 28, G); T(85, 292, 'March 15', 28, G); T(85, 470, 'Jakarta', 30)
    d.ellipse([350, 210, 450, 310], fill=(255, 176, 40)); [d.ellipse(b, fill=(222, 228, 236)) for b in ([300, 285, 390, 365], [345, 255, 445, 365], [400, 290, 475, 365])]
    card(50, 550, 500, y1); T(85, 600, 'App Connect', 34)
    for x, n, t in ((165, 'play', 'Phone link'), (385, 'tri', 'Projection')): ic.go(n, x, 750, 56); T(x, 870, t, 28, G, 'mm')
    card(530, y0, 970, y1); T(565, 170, 'Climate', 34); ic.go('fan', 640, 270, 34); d.rounded_rectangle([700, 254, 880, 286], 6, fill=(70, 75, 82)); d.rounded_rectangle([700, 254, 790, 286], 6, fill=BLUE); ic.go('temp', 640, 380, 40); T(705, 380, '23°', 62, b=True)
    d.line([(590, 700), (640, 600), (760, 560), (880, 600), (915, 700)], fill=(95, 101, 110), width=8); ic.go('wheel', 830, 660, 56, (120, 127, 137)); d.rounded_rectangle([615, 640, 730, 760], 20, outline=(95, 101, 110), width=6)
    for i, t in enumerate(('AUTO', 'A/C', '')):
        x = 560 + i * 130; d.rounded_rectangle([x, 850, x + 118, 950], 12, fill=BLUE if i == 2 else (72, 78, 88))
        T(x + 59, 900, t, 32, a='mm') if t else ic.go('car', x + 59, 900, 34)
    card(1000, y0, 1470, y1); T(1035, 170, 'Music', 34); cover(im, 1125, 270, 220); d.rounded_rectangle([1070, 560, 1400, 568], 4, fill=(80, 86, 95)); d.rounded_rectangle([1070, 560, 1210, 568], 4, fill=BLUE); T(1235, 640, 'Track 1', 38, a='mm', b=True); T(1235, 695, 'Artist 1', 28, G, 'mm')
    d.polygon([(1100, 860), (1140, 830), (1140, 890)], fill=W); d.line([(1096, 830), (1096, 890)], fill=W, width=7); d.ellipse([1190, 815, 1280, 905], fill=(72, 78, 88)); [d.line([(x, 840), (x, 880)], fill=W, width=9) for x in (1222, 1248)]; d.polygon([(1370, 860), (1330, 830), (1330, 890)], fill=W); d.line([(1374, 830), (1374, 890)], fill=W, width=7)
    card(1500, y0, w - 50, y1); T(1535, 170, 'Navigation', 34)
    for k in (-1, 1): d.line([(1750 + k * 210, 820), (1750 + k * 35, 330)], fill=(88, 95, 105), width=6); d.line([(1750 + k * 70, 820), (1750 + k * 14, 330)], fill=(60, 65, 72), width=5)
    d.polygon([(1750, 390), (1840, 760), (1750, 700), (1660, 760)], fill=BLUE); d.polygon([(1750, 390), (1750, 700), (1660, 760)], fill=(130, 190, 255))
    for x, n in ((1640, 'homeo'), (1860, 'star')): d.rounded_rectangle([x - 100, 860, x + 100, 955], 12, fill=(60, 65, 73)); ic.go(n, x, 907, 28)
    d.rounded_rectangle([960, 1030, 1090, 1036], 3, fill=(90, 95, 104)); d.rounded_rectangle([1025, 1030, 1090, 1036], 3, fill=W)
    for x, n in ((130, 'seat'), (760, 'phone'), (920, 'car'), (1080, 'note'), (1240, 'nav'), (1400, 'home'), (1740, 'wheel'), (1910, 'seat')): ic.go(n, x, 1135, 38, BLUE if n == 'home' else W)
    T(600, 1135, '360', 38, a='mm', b=True); save(im, 'screen_centre.png')

def driver():
    w, h = 2048, 780; im, d = rgb(w, h, (7, 8, 10)); T = lambda x, y, t, s=30, c=W, b=False: d.text((x, y), t, font=font(s, b), fill=c, anchor='mm')
    T(880, 62, 'READY', 36, (60, 215, 140), True); T(1000, 62, 'P', 44, W, True); T(1130, 62, 'NORMAL', 34, G)
    for k in (-1, 1): d.line([(520 + k * 130, 660), (520 + k * 38, 180)], fill=(110, 118, 130), width=6)
    def car(x, y, s, c): d.rounded_rectangle([x - 44 * s, y - 80 * s, x + 44 * s, y + 80 * s], 22 * s, fill=c); d.rounded_rectangle([x - 34 * s, y - 34 * s, x + 34 * s, y + 48 * s], 12 * s, fill=(35, 38, 44)); d.rounded_rectangle([x - 28 * s, y - 14 * s, x + 28 * s, y + 34 * s], 8 * s, fill=c)
    car(520, 520, 1.1, (232, 235, 240)); car(520, 215, .45, (150, 156, 166)); car(350, 370, .62, (120, 126, 136)); car(690, 370, .62, (120, 126, 136))
    T(960, 350, '0', 150, W, True); T(960, 465, 'km/h', 32, G); cover(im, 1270, 235, 190); d.line([(1250, 470), (1480, 470)], fill=(70, 76, 86), width=5); d.line([(1250, 470), (1350, 470)], fill=BLUE, width=5); T(1365, 520, 'Track 1', 36); T(1365, 566, 'Artist 1', 26, G)
    T(1790, 350, '0', 84, W, True); T(1790, 430, '% pwr', 30, G); d.arc([1560, 120, 2000, 660], -52, 52, fill=(40, 160, 190), width=7); T(540, 725, '09:00', 38); d.line([(880, 780), (930, 700), (1180, 700), (1230, 780)], fill=(120, 127, 138), width=6); T(1330, 725, '90%   430 km', 34, G); save(im, 'screen_driver.png')

def climate():  # 250 x 32 mm bar, 10 px/mm
    im, d = rgba(2500, 320); k = 2; ic = Ic(d); V = (190, 196, 255, 255); D = (70, 74, 84, 255); m = lambda x: (x + 125) * 10 * k; cy = 320
    for x, n in ((-96, 'temp'), (-88, 'fan'), (89, 'air'), (99, 'vol')): ic.go(n, m(x), cy, 68, V)
    for x, a, b in ((-70, 'plus', 'minus'), (70, 'up', 'down')): ic.go(a, m(x), cy - 215, 36, V); ic.go(b, m(x), cy + 215, 36, V)
    for x, n in ((-24, 'defF'), (0, 'hazard'), (24, 'defR')): ic.go(n, m(x), cy, 100, (215, 40, 35, 255) if n == 'hazard' else D)
    save(im, 'climate.png', True)
    im, d = rgba(512, 512); d.text((512, 660), 'ON/OFF', font=font(130, 1), fill=D, anchor='mm'); Ic(d).go('fan', 512, 430, 150, D); save(im, 'knob_l.png', True)
    im, d = rgba(512, 512); Ic(d).go('homeo', 512, 512, 190, D); save(im, 'knob_r.png', True)

def wheel():  # pods 86 x 46 mm, 20 px/mm; the outer pad is on the outer side
    V = (190, 196, 255, 255)
    for n, side, col in (('wheel_l', -1, ('cruise', 'wheel', 'star')), ('wheel_r', 1, ('voice', 'layout', 'star'))):
        im, d = rgba(1720, 920); ic = Ic(d); X = lambda x: 1720 + x * 40; Y = lambda y: 920 - y * 40
        for i, g in enumerate(col): ic.go(g, X(-side * 25), Y(13 - 13 * i), 130, V)
        for g, dx, dy in (('up', 0, 14), ('down', 0, -14), ('left', -17, 0), ('right', 17, 0)):
            g = {'up': 'plus', 'down': 'minus'}.get(g, g) if side < 0 else g; ic.go(g, X(side * 11 + dx), Y(dy), 72, V)
        save(im, n + '.png', True)
    im, d = rgba(1024, 256); d.text((1024, 256), 'AIRBAG', font=font(330, 1), fill=(120, 124, 132, 255), anchor='mm'); save(im, 'airbag.png', True)
    im, d = rgba(256, 256); Ic(d).go('horn', 256, 256, 190, (150, 154, 162, 255)); save(im, 'horn.png', True)

def console():
    im, d = rgba(1024, 256)
    for i, t in enumerate('RND'): d.text((350 + i * 674, 256), t, font=font(300, 1), fill=(225, 228, 235, 255), anchor='mm')
    save(im, 'rnd.png', True)
    im, d = rgba(256, 256); d.text((256, 256), 'P', font=font(330, 1), fill=(255, 150, 50, 255), anchor='mm'); save(im, 'p.png', True)
    im, d = rgba(256, 256); Ic(d).go('park', 200, 256, 150, (215, 218, 226, 255)); d.rounded_rectangle([400, 190, 440, 330], 16, fill=(255, 60, 45, 255)); save(im, 'epb.png', True)
    im, d = rgba(256, 256); Ic(d).go('charge', 256, 256, 170, (95, 98, 105, 255)); save(im, 'charge.png', True)

def roof():
    V = (170, 205, 255, 255)
    for n, a in (('roof_l', 'sun'), ('roof_r', 'door')):
        im, d = rgba(256, 640); ic = Ic(d); ic.go(a, 256, 330, 120, V); ic.go('lamp', 256, 950, 120, V); save(im, n + '.png', True)
    im, d = rgba(512, 256); d.text((512, 256), 'SOS', font=font(200, 1), fill=(235, 80, 70, 255), anchor='mm'); save(im, 'sos.png', True)

for f in (centre, driver, climate, wheel, console, roof): f()
