#!/usr/bin/env python3
"""Rebuild Tideintel identity assets and the review guide. See brand/README.md."""
from pathlib import Path
import sys, json, math, random, html, io, zipfile
from functools import lru_cache
sys.path.insert(0, '/tmp/tideintel-brand-deps')
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.boundsPen import BoundsPen
from reportlab.pdfgen import canvas
from reportlab.graphics import renderPDF
from svglib.svglib import svg2rlg

ROOT = Path(__file__).resolve().parents[1]
B = ROOT / 'brand'
INK, PAPER, YELLOW, CLAY = '#181D22', '#F2EBDD', '#FFC907', '#BD6044'
MUTED, LINE, WHITE, RUST = '#555B5C', '#C8C0B2', '#FFFFFF', '#96432B'
FONTS = {}
for key, source, weight in [('regular','Manrope',400), ('medium','Manrope',600),
                            ('bold','Manrope',800), ('mono','RobotoMono',400)]:
    f = instantiateVariableFont(TTFont(B / 'fonts' / f'{source}-Variable.ttf'), {'wght': weight})
    FONTS[key] = f

@lru_cache(maxsize=10000)
def glyph(ch, face='regular'):
    f = FONTS[face]; gs = f.getGlyphSet(); name = f.getBestCmap()[ord(ch)]
    pen = SVGPathPen(gs); gs[name].draw(pen)
    return pen.getCommands(), f['hmtx'][name][0], f['head'].unitsPerEm

def text(s, x, y, size=20, color=INK, face='regular', tracking=0):
    """Outline display text so exports are portable and font-independent."""
    # Each glyph has its own font-unit scale; shared upem within the face.
    scale=size/FONTS[face]['head'].unitsPerEm
    cursor=0; parts=[]
    for ch in s:
        d, adv, upem=glyph(ch,face)
        parts.append(f'<path d="{d}" transform="translate({cursor:.4f},0) scale({scale:.6f},{-scale:.6f})"/>')
        cursor += adv*scale+tracking
    return f'<g aria-label="{html.escape(s,quote=True)}" fill="{color}" transform="translate({x},{y})">'+''.join(parts)+'</g>'

def width(s,size=20,face='regular',tracking=0):
    return sum(glyph(c,face)[1]*size/glyph(c,face)[2]+tracking for c in s)

def para(s,x,y,maxw,size=20,color=INK,face='regular',leading=None):
    leading=leading or size*1.5; lines=[]; line=''
    for word in s.split():
        if line and width(line+' '+word,size,face)>maxw:
            lines.append(line);line=word
        else: line=(line+' '+word).strip()
    if line:lines.append(line)
    return ''.join(text(v,x,y+i*leading,size,color,face) for i,v in enumerate(lines))

def rect(x,y,w,h,fill,rx=0,stroke=None):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}"'+(f' stroke="{stroke}"' if stroke else '')+'/>'

def path(d,fill='none',stroke=None,sw=1):
    return f'<path d="{d}" fill="{fill}"'+(f' stroke="{stroke}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"' if stroke else '')+'/>'

def circle(x,y,r,fill):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"/>'

def svg(w,h,body,title='Tideintel brand asset',desc=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img"><title>{html.escape(title)}</title><desc>{html.escape(desc)}</desc>{body}</svg>'

# Open pincer with broad, asymmetric opposing fingers. One claw per i tittle.
# Fixed geometry, not a font character; 100 x 110 units, minimum notch 19 units.
CLAW='M 47 108 C 26 108 15 94 15 78 C -8 60 -1 20 34 0 C 20 22 19 40 34 48 L 45 59 L 60 47 C 72 32 71 13 64 0 C 99 16 109 50 88 75 C 85 94 71 108 47 108 Z'
CLAW_SMALL='M 47 108 C 24 108 13 93 13 76 C -5 56 0 22 35 0 L 27 39 L 47 62 L 70 37 L 63 0 C 100 19 105 51 89 74 C 87 94 71 108 47 108 Z'

def claw(x,y,w,color=INK,small=False):
    return f'<g transform="translate({x},{y}) scale({w/100})">'+path(CLAW_SMALL if small else CLAW,color)+'</g>'

def glyph_body(ch):
    f=FONTS['bold'];gs=f.getGlyphSet();name=f.getBestCmap()[ord(ch)]
    rec=RecordingPen();gs[name].draw(rec)
    contours=[];cur=[]
    for op,args in rec.value:
        if op=='moveTo' and cur:contours.append(cur);cur=[]
        cur.append((op,args))
        if op in ('closePath','endPath'):contours.append(cur);cur=[]
    if cur:contours.append(cur)
    parts=[]
    for contour in contours:
        r=RecordingPen();r.value=contour
        bounds=BoundsPen(gs);r.replay(bounds)
        # Keep the stem, drop only the detached tittle above the x-height.
        if ch=='i' and bounds.bounds and bounds.bounds[1]>f['head'].unitsPerEm*.5:continue
        p=SVGPathPen(gs);r.replay(p);parts.append(p.getCommands())
    return ' '.join(parts)

LOGO_PARTS=[]; CX=0; I_POS=[]
U=FONTS['bold']['head'].unitsPerEm
S=200/U
for ch in 'Tideintel':
    d,adv,_=glyph(ch,'bold')
    if ch=='T':
        # Deliberate diagonal terminal, echoing the approved field-cut lettering.
        d='M474 0V1186H20V1440H1200L946 1186H746V0Z'
    elif ch=='t':
        d=d.replace('V1380H476V474','V1250L476 1380V474')
    LOGO_PARTS.append((CX,glyph_body(ch) if ch=='i' else d,ch))
    if ch=='i':I_POS.append(CX+adv*S*.5)
    CX += adv*S-4
LW=CX+4; LH=178

def logo(x,y,w,mode='primary',small=False):
    color=PAPER if mode in ('reverse','reverse-mono') else INK
    mono=mode in ('mono','reverse-mono')
    pieces=[]
    for gx,d,ch in LOGO_PARTS:
        pieces.append(f'<path d="{d}" fill="{color}" transform="translate({gx},158) scale({S},{-S})"/>')
    # Align both claws with their stem; consistent 36 unit width and 7 unit gap.
    for n,ix in enumerate(I_POS):
        pieces.append(claw(ix-18,7,36,color if n==0 or mono else YELLOW,small))
    return f'<g transform="translate({x},{y}) scale({w/LW})" aria-label="Tideintel">'+''.join(pieces)+'</g>'

def carapace(w,h,color=CLAY,seed=23,quiet=False):
    """Periodic mottling: dots over curved lobed fields, no shell silhouette."""
    rng=random.Random(seed);out=[]
    n=int(w*h/(95 if quiet else 28))
    for _ in range(n):
        x=rng.random()*w;y=rng.random()*h
        field=(math.sin(2*math.pi*x/w*3+.8*math.sin(2*math.pi*y/h))+
               math.cos(2*math.pi*y/h*2)+.5*math.sin(2*math.pi*(x/w*5-y/h*3)))
        if field<(-.2 if quiet else -.7):continue
        r=rng.uniform(.55,2.1 if quiet else 3.1)
        x=max(r,min(w-r,x));y=max(r,min(h-r,y))
        out.append(circle(round(x,2),round(y,2),round(r,2),color))
    return ''.join(out)

def creek(x,y,w,h,color=YELLOW,weight=12):
    return f'<g transform="translate({x},{y}) scale({w/800},{h/240})">'+path('M -30 215 C 100 240 100 80 230 120 S 400 190 470 100 S 610 135 680 40 S 760 30 850 -20','none',color,weight)+path('M 470 100 C 460 10 380 55 390 -30 M 680 40 C 740 110 805 80 830 135 M 230 120 C 195 30 110 60 125 5','none',color,weight*.43)+'</g>'

def label(s,x,y,color=MUTED):return text(s.upper(),x,y,12,color,'mono',1.2)

def save(rel,content):
    p=B/rel;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(content)
    return p

def export_assets():
    for mode in ['primary','mono','reverse','reverse-mono']:
        for small in [False,True]:
            name='tideintel-'+mode+('-small' if small else '')
            save(f'assets/logos/{name}.svg',svg(round(LW+40,3),LH+32,logo(20,16,LW,mode,small),f'Tideintel {mode} wordmark', 'Transparent background. Two crab-claw tittles; no full crab symbol.'))
    for mode in ['primary','mono','reverse']:
        c=PAPER if mode=='reverse' else INK
        body=logo(20,16,LW,mode)+text('WATERWAY INTELLIGENCE',22,LH+37,15,c,'mono',3)
        save(f'assets/logos/tideintel-descriptor-{mode}.svg',svg(round(LW+40,3),LH+60,body))
    # Compact initial derived directly from the wordmark. No separate crab mascot.
    tpath=LOGO_PARTS[0][1]
    monogram=rect(0,0,128,128,INK,24)+f'<path d="{tpath}" fill="{PAPER}" transform="translate(20,111) scale({.063},{-.063})"/>'+claw(95,10,23,YELLOW,True)
    save('assets/icons/tideintel-compact.svg',svg(128,128,monogram,'Tideintel compact T and claw mark'))
    for variant,color in [('clay',CLAY),('ink',INK),('yellow',YELLOW)]:
        # Dots never extend beyond the edge so tiled exports preserve bounds.
        save(f'assets/patterns/crab-carapace-{variant}.svg',svg(480,320,carapace(480,320,color), 'Crab back-shell inspired carapace pattern', 'Abstract mottled dorsal carapace texture. No fan, spiral or shell icon.'))
    save('assets/patterns/creek-lines.svg',svg(800,240,creek(0,0,800,240), 'Branching creek graphic'))

def observation_template():
    a=rect(0,0,1122,794,PAPER)+logo(52,36,280)+label('FIELD OBSERVATION / BLANK TEMPLATE',650,68)
    a+=rect(52,145,1018,5,YELLOW)+text('Every observation counts.',52,200,32,INK,'bold')
    fields=[('Record ID',52,260,455),('Observed at / time zone',580,260,490),('Waterway / locality',52,350,455),('Observer / contact (optional)',580,350,490),('Location / source / accuracy',52,440,1018)]
    for s,x,y,w in fields:a+=label(s,x,y)+path(f'M {x} {y+42} H {x+w}',stroke=LINE)
    a+=label('OBSERVATION / CONDITION / ACTION REQUESTED',52,540)
    for yy in [581,627,673]:a+=path(f'M 52 {yy} H 1070',stroke=LINE)
    a+=label('REPORT STATUS',52,738)+text('[ ] Unverified    [ ] Reviewed    [ ] Field verified',225,738,16,INK,'mono')
    a+=label('Keep personal details separate from shared incident records.',52,775)
    return svg(1122,794,a,'Tideintel A4 landscape field observation template')

def equipment_template():
    a=rect(0,0,900,420,INK,24)+logo(60,48,490,'reverse')
    a+=rect(60,200,780,4,YELLOW)+label('FIELD EQUIPMENT',60,245,PAPER)
    a+=rect(60,277,550,82,PAPER,6)+label('ASSET ID',78,302)+text('TI-________',78,340,26,INK,'mono')
    a+=f'<g transform="translate(675,235)">{carapace(165,130,YELLOW,quiet=True)}</g>'
    a+=circle(25,210,8,PAPER)+circle(875,210,8,PAPER)
    return svg(900,420,a,'Tideintel equipment label template','90 x 42 mm nominal trim. Add stock-specific bleed with your printer. No live device claims.')

def presentation_template():
    a=rect(0,0,1600,900,PAPER)+logo(80,60,370)
    a+=label('FIELD NOTES / PRESENTATION TEMPLATE',80,300)
    a+=text('Every observation',80,420,86,INK,'bold')+text('counts.',80,525,86,INK,'bold')
    a+=text('Waterway intelligence',84,590,29,MUTED)
    a+=f'<g transform="translate(1130,80)">{carapace(390,390,CLAY)}</g>'
    a+=creek(1040,480,580,240)+label('NIGER DELTA FIRST. WATERWAYS BEYOND.',80,810)
    a+=label('REPLACE WITH TITLE / PRESENTER / DATE',80,846)
    return svg(1600,900,a,'Tideintel presentation cover template')

def social_template():
    a=rect(0,0,1080,1080,INK)+logo(64,60,370,'reverse')
    a+=label('FIELD INTELLIGENCE',64,320,PAPER)
    a+=text('Every',64,450,100,PAPER,'bold')+text('observation',64,570,100,PAPER,'bold')+text('counts.',64,690,100,YELLOW,'bold')
    a+=f'<g transform="translate(700,730)">{carapace(310,260,CLAY)}</g>'
    a+=label('MAPS / FIELD OBSERVATIONS / INCIDENT RECORDS',64,1000,PAPER)
    return svg(1080,1080,a,'Tideintel social announcement template')

def map_concept():
    a=rect(0,0,1200,780,PAPER)+rect(0,0,1200,88,INK)+logo(32,19,200,'reverse')
    a+=label('PRODUCT CONCEPT / SYNTHETIC DATA',720,50,PAPER)
    a+=rect(24,112,300,642,WHITE,12)+label('FIELD OBSERVATIONS',48,150)
    a+=text('Creek sector A',48,196,25,INK,'bold')+para('Illustrative layout only. Routes and records are synthetic.',48,230,248,16,MUTED)
    for y,title,st,cc in [(325,'Reported obstruction','UNVERIFIED',RUST),(445,'Landing point','REVIEWED',INK),(565,'Depth observation','FIELD VERIFIED',INK)]:
        a+=path(f'M 48 {y-30} H 300',stroke=LINE)+text(title,48,y,18,INK,'bold')+label(st,48,y+32,cc)
    a+=creek(360,200,850,430,'#DBE4DF',76)+creek(360,200,850,430,'#78918B',2)
    a+=path('M 400 620 C 520 660 580 400 700 460 S 900 590 1040 290',stroke=INK,sw=3)
    for x,y,n in [(555,530,'1'),(760,470,'2'),(1015,330,'3')]:
        a+=circle(x,y,19,INK)+text(n,x-5,y+6,16,PAPER,'bold')
    a+=circle(760,470,25,YELLOW)+circle(760,470,18,INK)+text('2',755,476,16,PAPER,'bold')
    a+=rect(875,585,285,140,WHITE,10)+label('SELECTED / 02',895,617)+text('Landing point',895,650,23,INK,'bold')+text('Reviewed observation',895,682,16,MUTED)
    a+=label('CONCEPT ONLY - NOT FOR NAVIGATION',360,744,RUST)
    return svg(1200,780,a,'Tideintel map interface concept','Synthetic geometry and records, not an operational navigation map.')

def mobile_concept():
    a=rect(0,0,390,844,PAPER)+rect(0,0,390,84,INK)+logo(24,23,175,'reverse')
    a+=label('CONCEPT',291,49,PAPER)+text('Field observations',24,132,25,INK,'bold')
    a+=text('Creek sector A / synthetic data',24,166,14,MUTED)
    a+=rect(16,190,358,280,'#E5EAE3',12)+creek(35,205,330,230,'#78918B',12)
    a+=circle(229,296,21,YELLOW)+circle(229,296,15,INK)+text('2',224,302,15,PAPER,'bold')
    a+=rect(24,492,342,172,WHITE,12)+label('SELECTED / 02',44,526)+text('Landing point',44,564,24,INK,'bold')
    a+=text('Reviewed observation',44,596,16,MUTED)+text('Source and time awaiting entry',44,630,14,MUTED)
    a+=rect(24,686,342,54,INK,8)+text('View observation',111,720,17,PAPER,'medium')
    a+=para('Concept only. Synthetic geometry and records. Not for navigation.',24,782,340,13,RUST)
    return svg(390,844,a,'Tideintel mobile interface concept','Synthetic records and geometry. Not an operational product screen.')

def luminance(c):
    vals=[int(c[i:i+2],16)/255 for i in (1,3,5)]
    vals=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in vals]
    return sum(a*b for a,b in zip(vals,[.2126,.7152,.0722]))
def contrast(a,b):
    x,y=sorted([luminance(a),luminance(b)])
    return (y+.05)/(x+.05)

PAGES=[]
def page(title,kicker,num,body,dark=False):
    bg=INK if dark else PAPER;fg=PAPER if dark else INK
    a=rect(0,0,1440,900,bg)
    a+=label('TIDEINTEL / IDENTITY SYSTEM 1.0',56,38,fg)+label(f'{num:02d} / {kicker}',1075,38,fg)
    a+=path('M 56 58 H 1384',stroke=LINE if not dark else '#555B5C')
    if title:a+=text(title,56,131,48,fg,'bold')
    a+=body+path('M 56 846 H 1384',stroke=LINE if not dark else '#555B5C')
    a+=label('FIELD INTELLIGENCE / CRAB CARAPACE + CLAW TITTLES',56,875,fg)+label('05 DEC 2026 / WORKING STANDARD',1040,875,fg)
    PAGES.append(svg(1440,900,a,f'Tideintel brand guide - {kicker}'))

def embed_asset(rel,x,y,w,h):
    import xml.etree.ElementTree as ET
    root=ET.fromstring((B/rel).read_text());vw,vh=map(float,root.attrib['viewBox'].split()[2:]);s=min(w/vw,h/vh)
    children=''.join(ET.tostring(c,encoding='unicode') for c in root if c.tag.split('}')[-1] not in ('title','desc'))
    return f'<g transform="translate({x},{y}) scale({s})">{children}</g>'

def make_guide():
    a=label('WATERWAY INTELLIGENCE',60,200)+logo(60,250,1250)
    a+=text('Every observation counts.',64,610,44,INK,'bold')
    a+=para('A field-led identity rooted in creek life. Niger Delta first, with a wider horizon.',64,667,720,24,MUTED)
    a+=f'<g transform="translate(1045,630)">{carapace(320,155,CLAY)}</g>'
    a+=creek(880,70,560,190)
    page('', 'THE IDENTITY',1,a)

    a=label('PURPOSE',56,200)+para('Make waterway knowledge more useful for local navigation and response.',56,254,750,37,INK,'bold')
    a+=label('POSITIONING',56,405)+para('Waterway intelligence for better maps, field observations, and incident records. The Niger Delta is our starting point.',56,450,740,25)
    a+=label('VOICE',56,623)+para('Observant. Grounded. Clear. Describe what was seen, where it came from, and what remains uncertain.',56,665,740,23)
    a+=rect(915,190,469,580,INK,12)+label('WRITE LIKE THIS',950,238,PAPER)
    a+=para('Obstruction reported near the landing point. Location not yet field verified.',950,285,390,25,PAPER,'medium')
    a+=label('CURRENT CAPABILITY',950,470,YELLOW)+para('Motion prototype and local telemetry tools. Mapping, GPS collection and incident workflows remain future milestones.',950,515,380,21,PAPER)
    page('Built around observation.', 'FOUNDATION',2,a)

    a=logo(72,210,1250)+label('A WORDMARK, NOT A CRAB MASCOT',72,568)
    a+=para('Two compact pincers replace the lowercase i dots. The first follows the wordmark colour; the second carries signal yellow. All letters are supplied as vector outlines.',72,612,800,24)
    a+=claw(1050,620,78,INK)+claw(1190,620,78,YELLOW)
    a+=label('FIRST i',1048,746)+label('SECOND i',1180,746)
    a+=label('NAME STANDARD: Tideintel / REPOSITORY NAME MAY REMAIN TideIntel',72,792)
    page('The claws belong to the letters.', 'WORDMARK',3,a)

    a=rect(56,190,825,310,WHITE,10)+logo(113,242,700)
    a+=path('M 80 210 H 850 V 445 H 80 Z',stroke=CLAY,sw=1.5)
    a+=label('x',75,254,CLAY)+label('CLEAR SPACE = ONE CLAW HEIGHT',95,481)
    a+=para('Keep one claw height clear on every side of the visible mark. Use supplied artboard padding plus additional layout space as needed.',56,550,780,23)
    a+=rect(930,190,454,195,INK,10)+logo(960,232,390,'reverse')+label('REVERSE',960,357,PAPER)
    a+=logo(960,465,390,'mono')+label('ONE INK / NO COLOUR DEPENDENCE',960,590)
    a+=para('Use the descriptor lockup only when the audience needs the category explained. Use plain wordmark when space is tight.',930,675,425,20)
    page('Give the wordmark room.', 'USAGE',4,a)

    a=label('PRIMARY / 160 PX MINIMUM VISIBLE WORDMARK WIDTH',56,200)+logo(56,225,460)
    a+=label('SMALL-SIZE / 120-159 PX / WIDER PINCER OPENINGS',56,405)+logo(56,430,350,small=True)
    a+=label('COMPACT / BELOW 120 PX / T + SINGLE CLAW',56,590)+embed_asset('assets/icons/tideintel-compact.svg',56,620,110,110)
    a+=para('Provisional minimums: primary 30 mm in print; small-size 24 mm; compact 16 px digital or 6 mm print. Validate on the intended screen, stock and process.',220,638,620,21)
    a+=rect(960,185,424,590,WHITE,10)+label('ACTUAL PIXEL SIZE CHECK',985,225)
    for y,w in [(260,160),(345,120),(430,96)]:
        a+=logo(985,y,w,small=w<160)+label(f'{w} PX'+(' / BELOW LIMIT' if w==96 else ''),985,y+60)
    a+=embed_asset('assets/icons/tideintel-compact.svg',985,600,32,32)+label('32 PX',1040,625)
    a+=embed_asset('assets/icons/tideintel-compact.svg',985,672,16,16)+label('16 PX / OPTICAL REVIEW',1040,687)
    page('Design for the smallest surface.', 'SCALE',5,a)

    a='';colors=[('Ink',INK),('Field paper',PAPER),('Signal yellow',YELLOW),('Carapace clay',CLAY),('Text rust',RUST)]
    for i,(name,c) in enumerate(colors):
        x=56+i*268;a+=rect(x,190,248,160,c,8,LINE)+text(name,x,390,22,INK,'bold')+label(c,x,422)
        rgb=tuple(int(c[j:j+2],16) for j in (1,3,5));a+=label('RGB '+' / '.join(map(str,rgb)),x,453)
    a+=label('MEASURED TEXT CONTRAST / WCAG 2.x RELATIVE LUMINANCE',56,522)
    for i,(fg,bg,name) in enumerate([(INK,PAPER,'Ink on paper'),(INK,YELLOW,'Ink on yellow'),(RUST,PAPER,'Rust on paper'),(CLAY,PAPER,'Clay on paper')]):
        yy=575+i*49;r=contrast(fg,bg)
        a+=text(name,56,yy,22,fg,'medium')+text(f'{r:.2f}:1',480,yy,22,INK,'mono')+text('PASS normal text' if r>=4.5 else 'DECORATIVE / not body text',700,yy,20,INK)
    a+=para('Yellow is a selection and brand accent. Pair report states with words and icons; colour alone never establishes verification or urgency.',56,795,1280,20)
    page('Warmth with a functional hierarchy.', 'COLOUR',6,a)

    a=label('MANROPE / PRIMARY TYPE FAMILY',56,200)+text('Clear by nature.',56,295,76,INK,'bold')
    a+=para('Use weight 800 for display, 600 for headings and actions, and 400 for body copy. Keep the custom claw treatment exclusive to the logo.',56,360,820,24)
    a+=label('ROBOTO MONO / RECORDS AND METADATA',56,520)+text('TI-0042 / 10 Hz / UTC',56,585,35,INK,'mono')
    a+=para('Use mono for record IDs, units, time, scale labels and metadata. State time zone, location source and uncertainty where relevant.',56,640,820,23)
    a+=rect(960,190,424,570,WHITE,10)
    for y,sz,s in [(245,34,'Display / 48-80'),(330,28,'Heading / 28-36'),(410,22,'Body / 16-20'),(480,16,'Label / 12-14')]:a+=text(s,988,y,sz,INK,'bold' if sz>22 else 'regular')
    a+=para('Digital body line height: 1.5. Use 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 spacing. Left-align field records.',988,560,365,20)
    a+=label('FONT LICENCES INCLUDED / SIL OFL 1.1',56,796)
    page('A clear voice, in type.', 'TYPOGRAPHY',7,a)

    a=rect(56,185,625,280,WHITE,10)+f'<g transform="translate(78,205)">{carapace(580,230,CLAY)}</g>'
    a+=label('DORSAL CARAPACE / MOTTLED + GRANULAR',56,502)
    a+=para('Use irregular spots and lobed mottling inspired by a crab back shell. No fan ribs, spirals, shell icons, full crabs or detached claw badges.',56,547,625,23)
    a+=rect(740,185,644,280,INK,10)+creek(760,200,600,245)
    a+=label('CREEK LINES / OBSERVATION MARKS',740,502)+para('Use the creek motif to frame content. Survey marks are decorative unless backed by real measurements. Never invent coordinate labels.',740,547,620,23)
    a+=rect(56,719,1328,77,YELLOW,10)+text('Use one main motif per layout. Keep patterns away from labels, routes and small text.',80,766,23,INK,'bold')
    page('Nature supplies the texture.', 'GRAPHIC LANGUAGE',8,a)

    a=embed_asset('templates/field-observation-a4.svg',56,190,760,540)
    a+=embed_asset('templates/equipment-label.svg',875,200,500,260)
    a+=para('Field observation / A4 landscape. Blank fields support traceable reports without implying a completed or verified record.',56,762,760,20)
    a+=label('90 x 42 MM / NOMINAL TRIM',875,500)+para('Equipment label. High contrast, a visible asset ID and carapace texture. No fake QR code or operational device status.',875,546,470,23)
    a+=para('Print files are vector RGB masters. Convert with the printer\'s ICC profile; approve a physical proof before production.',875,706,470,18,MUTED)
    page('Useful in the field.', 'APPLICATIONS',9,a)

    a=embed_asset('templates/map-interface-concept.svg',56,178,960,625)
    a+=label('BRAND IN PRODUCT',1050,211)+para('Quiet surfaces keep observations readable. Reserve the expressive pattern for non-map areas.',1050,255,326,21)
    a+=label('STATUS HAS WORDS',1050,455)+para('Unverified, Reviewed and Field verified describe different evidence states. The UI must explain them.',1050,498,326,21)
    a+=para('All records and geometry shown here are synthetic. This is an identity application, not a working map.',1050,690,326,18,RUST)
    page('Let the evidence lead.', 'PRODUCT CONCEPT',10,a)

    a=embed_asset('templates/presentation-cover.svg',56,185,810,456)+embed_asset('templates/social-announcement.svg',950,185,434,434)
    a+=label('PRESENTATIONS / 16:9',56,696)+para('A large title, a quiet wordmark and one natural motif. Keep field claims tied to evidence and current capability.',56,740,780,23)
    a+=label('SOCIAL / 1:1',950,696)+para('Use the full name until the audience recognises the compact mark.',950,740,425,22)
    page('One identity, different volumes.', 'COMMUNICATIONS',11,a)

    a=label('DELIVERED',56,200)
    for y,s in [(245,'Outlined SVG logos / primary, reverse, mono, small-size'),(300,'Transparent PNGs / vector PDFs / compact icons'),(355,'Carapace textures / creek motif / colour tokens'),(410,'Field form / equipment label / presentation / social'),(465,'Source builder / font licences / checks / usage guide')]:a+=text(s,56,y,24,INK,'medium')
    a+=rect(56,535,1328,240,INK,12)+label('BEFORE PUBLIC LAUNCH',88,579,YELLOW)
    a+=para('Confirm the Tideintel display spelling. Review the vector refinement against the approved concept. Test labels on real hardware and print stock. Clear the name and mark in target markets. Confirm domain and handle availability.',88,623,1200,24,PAPER)
    a+=label('STATUS: IMPLEMENTED WORKING SYSTEM / EXTERNAL CLEARANCE + PHYSICAL PROOFS PENDING',56,813)
    page('A working standard, ready to review.', 'HANDOFF',12,a)

def render_pdf(svg_paths,dest,pagesize=(960,600)):
    c=canvas.Canvas(str(dest),pagesize=pagesize)
    c.setTitle('Tideintel | Field Intelligence | Brand identity system 1.0')
    c.setAuthor('Tideintel')
    for p in svg_paths:
        d=svg2rlg(str(p));s=min(pagesize[0]/d.width,pagesize[1]/d.height)
        d.scale(s,s);renderPDF.draw(d,c,0,0);c.showPage()
    c.save()

def main():
    export_assets()
    for file,fn in [('field-observation-a4',observation_template),('equipment-label',equipment_template),('presentation-cover',presentation_template),('social-announcement',social_template),('map-interface-concept',map_concept),('mobile-interface-concept',mobile_concept)]:
        save(f'templates/{file}.svg',fn())
    make_guide();pages=[]
    for i,p in enumerate(PAGES,1):pages.append(save(f'previews/guide-{i:02d}.svg',p))
    render_pdf(pages, ROOT/'output/pdf/Tideintel-Brand-Guidelines-v1.pdf')
    # Individual print assets with physical dimensions. RGB masters, not press separations.
    for p in sorted((B/'assets/logos').glob('*.svg')):
        d=svg2rlg(str(p));render_pdf([p],p.with_suffix('.pdf'),(d.width*.6,d.height*.6))
    for name,sz in [('field-observation-a4',(841.89,595.276)),('equipment-label',(255.118,119.055))]:
        render_pdf([B/f'templates/{name}.svg'],B/f'templates/{name}.pdf',sz)
    pairs=[('ink-on-paper',INK,PAPER),('ink-on-yellow',INK,YELLOW),('paper-on-ink',PAPER,INK),('rust-on-paper',RUST,PAPER),('clay-on-paper',CLAY,PAPER),('muted-on-paper',MUTED,PAPER)]
    report={'method':'WCAG 2.x relative luminance / sRGB','pairs':[{'name':n,'foreground':f,'background':b,'ratio':round(contrast(f,b),3),'normalTextAA':contrast(f,b)>=4.5,'largeTextAA':contrast(f,b)>=3} for n,f,b in pairs]}
    save('contrast-report.json',json.dumps(report,indent=2)+'\n')
    print(f'Created {len(PAGES)} guide pages; vector logos, patterns and templates. Logo nominal view width: {LW:.2f}')

if __name__=='__main__':main()
