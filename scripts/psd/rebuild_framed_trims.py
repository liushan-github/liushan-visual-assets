"""Vector reconstruction of the panel trim, using Photoshop layer extents and paint samples.

Requires the saved transparent cutouts and hierarchy. Run with zero or more
panel numbers. Coordinates refer to the local artboard, before responsive scaling.
"""
import argparse
import json
from author_framed_panels import ASSETS

from author_framed_panels import Panel, disk, rect, radial
from author_cockpit_glass import polygon


def stroke(width, join='round'):
    return dict(width=width, join=join, cap='round')


def metal(key):
    # Shape 50/51 horizontal separators, rectangle 12 and its two corner ticks.
    blue = key.endswith('011')
    p = Panel(key, ['#12365d' if blue else '#131f26', '#809aa8'])
    end = 884.7 if blue else 865.7
    if blue:
        # Composite the tinted header directly over the open region so that
        # the low-alpha side is not double painted.
        p.add(rect(0,3,p.w,10)+rect(0,66,p.w,517)+rect(7,10,57,66)+rect(885,10,p.w,66),
              '#09192f',59/255)
        p.add(rect(0,10,7,66),'#12365d',216/255)
        p.add(rect(57,10,885,66),p.ramp(33,list(range(57,885,16))+[884],tolerance=.8))
        p.add(rect(17.78,20,51.20,54.14),'#809aa8',.2)
        levels = [1.93,75.25,516.34]
    else:
        p.add(rect(0,9.07,864.7,64.07),'#131f26')
        p.add(rect(16.75,19,50.2,52.2),'#293840')
        levels = [1.2,72.93,588.8]
    for y in levels:
        p.add(rect(0,y,end,y+1),'#809aa8',.5)
        p.add(rect(0,y-1,26.08 if blue else 25.23,y),'#bcd2de')
    x,y = (16.4,19.50) if blue else (16.26,18.36)
    u,v = (51.51,54.7) if blue else (50.64,52.65)
    p.add(f'M{x+9.6} {y}H{x}v9.6 M{u-9.6} {v}H{u}v-9.6','#809aa8',stroke={'width':1.05,'join':'miter'})
    if blue:
        p.add(''.join(rect(x,y,x+6.05,y+6.08) for x in [27,35.06] for y in [29,37.06]),'#ffffff')
    else:
        # Personnel glyph, in the original 20 by 24 layer rectangle.
        p.add(disk(34.05,28.48,4.53),'#ffffff',stroke=stroke(1.8))
        p.add('M25.04 46.04V40.98Q25.04 36.50 29.55 36.50H38.68Q43.1 36.50 43.1 40.98V46.04'
              'M28.92 46.08V43.55 M39.18 46.08V43.55','#ffffff',stroke=stroke(1.75))
    x,y = (867.4,15.01) if blue else (849.07,14.03)
    for i,j in ((0,0),(1,0),(0,1),(1,1)):
        a,b=x+i*5.95,y+j*5.97
        p.add(rect(a,b,a+3.2,b+3.11),'#809aa8',.2 if i*j else .98)
    return p


def crown(key):
    p = Panel(key, ['#0d54a5','#00cbff'])
    # PSD shape 938 is a single interrupted crown, with six negative-space
    # vents. Its soft cast shadow is independent of the blue edge profile.
    # Control points for the diffuse drop shadow. The crest covers the
    # area between y=49 and y=68, so interpolate the samples across it.
    p.add(rect(38,130,929,720),'#0363f6',18/255)
    xs=[0,6,14,23,31,37,38,46,58,72,101,139,155,178,200,230,271,320,380,407,
        440,465,507,540,556,590,630,692,765,789,815,850,880,909,921,928,929,942,952,963]
    levels=[0,7,13,20,28,36,42,47,48,69,70,71,79,83,87,95,103,110,119,129,130]
    def shadow(x,y):
        yy=83 if 69<=y<83 and (37<=x<62 or 905<=x<928) else y
        xx=291 if 290<x<356 and yy>114 else x
        xx=685 if 606<x<664 and yy>114 else xx
        return p.pixels[yy,xx]
    p.surface(rect(0,0,964,130),xs,levels,sample=shadow,tolerance=.78)
    p.surfaces[-1]['rows'][0]['y']=0
    p.surfaces[-1]['rows'][-1]['y']=130
    shape=('M38 63.48L55.75 49H160.21L191.66 63H412.22L433.34 54.27H535.3L551.5 63H790.8'
           'L821.8 49H909.8L927.15 64.48V80.69H918.4L906.86 68.24H60.04L49.15 82.01H38Z')
    for i in range(3):
        for x,dx in ((62.47+12.56*i,-6.4),(870.8+12.56*i,6.4)):
            shape+=polygon([(x,55.2),(x+6.15,55.2),(x+6.15+dx,61.72),(x+dx,61.72)])
    p.add(shape,'#0d54a5')
    for side in (0,1):
        def project(x):
            return 964.9-x if side else x
        bars=''
        for i in range(4):
            x=309.58+10.64*i
            bars+=polygon([(project(x),117.03),(project(x+9.36),117.03),
                           (project(x+3.67),129.75),(project(x-5.69),129.75)])
        p.add(bars,[project(309),0,project(344),0,
                    [[0,'#00cbff',0],[.45,'#00cbff',.49],[1,'#00cbff',1]]])
    return p


def chart(key):
    p=Panel(key,['#4bf3f9','#0085ed'])
    # 4594 is rectangular. Recreate four soft margins separately from the
    # one-pixel inner border to keep the border crisp even on a light canvas.
    p.add(rect(52,44,908,660),'#0236b1',31/255)
    for x,r,guides in ((41,52,range(41,52)), (908,919,range(908,919))):
        p.add(rect(x,42,r,662),p.ramp(232,guides,tolerance=.34))
    for y,b in ((33,44),(660,671)):
        p.add(rect(52,y,908,b),p.ramp(300,range(y,b),vertical=True,tolerance=.34))
    p.add('M88.5 127.15H363.25L388.15 100.96H879.21','#ffffff',.284,stroke=stroke(1.63,'miter'))
    p.add(rect(88.3,125.24,98.52,127.76),'#ffffff',.92,stroke=stroke(1))
    ticks=''
    for i in range(3):
        u=372.27+20.44*i
        ticks+=polygon([(u,128.23),(u+13.15,128.23),(u+33.53,106.48),(u+20.42,106.48)])
    p.add(ticks,'#4bf3f9')
    # Histogram 4596. Keep the graph line separate from the six polygons.
    d=('M90.22 94.7V85.02H95.03V94.7L92.42 93.25Z'
       'M98.62 94.79V89.12H103.56V89.66L99.38 95.06Z'
       'M107.15 85.52V75.56H111.9V85.48L109.32 83.04Z'
       'M115.56 87.22V82.27H120.53V90.17H119.35Z'
       'M90.22 99.33L92.42 97.95L95.03 99.43V105.15H90.22Z'
       'M98.62 101.57L101.13 103.14L103.56 99.22V105.15H98.62Z'
       'M107.15 93.84L109.32 90.03L111.9 91.97V105.15H107.15Z'
       'M115.56 94.14L118.25 96.12H120.53V105.15H115.56Z'
       'M88.16 107.03H123.08V109.04H88.16Z'
       'M88.16 97.24L92.48 94.73L100.27 98.42L109.21 85.26L118.47 91.83H123.02V93.54H118.17'
       'L109.77 87.85L100.8 100.64L92.53 96.54L88.16 99.03Z')
    p.add(d,'#ffffff',outerGlow=dict(color='#0284ec',opacity=.85,radius=11.8,spread=2.5))
    return p


def luminous(key):
    p=Panel(key,['#14afff','#ecfaff'])
    # 4765-66: the soft rhombus pattern is a pair of 45-degree line
    # families fading out into the panel. Their phase shifts in the PS texture.
    body=('M52 29.8H807Q821 29.8 824 47L835 182L828 201L828 407L835 427L825 560'
          'Q823 580.6 803 580.6H52Q35 580.6 34 562L24 424L31 405L31 203L24 184L34 47Q36 29.8 52 29.8Z')
    p.add(body,'#035a8c')
    for x,y,rx,ry,phase,per in [(149,155,248,193,14.45,17.82),(729,185,234,216,9.05,17.85)]:
        grid=[]
        for i in range(-25,70):
            a,b=phase+i*per,phase-7.55+i*per
            if a<880 and a>-368:
                grid.append(f'M{a+45:.2f} 45l357 357')
            if 38<b<1280:
                grid.append(f'M{b-45:.2f} 45l-357 357')
        p.add(''.join(grid),radial(x,y,rx,ry,[[0,'#3b97c7',1],[.32,'#3b97c7',.98],
             [.6,'#3b97c7',.78],[.85,'#3b97c7',.22],[1,'#3b97c7',0]]),
             stroke={'width':1.15},paintClip={'d':body})
    p.group_count=len(p.paths)
    p.add('M114.1 35.94L183.15 35.96L206.9 41.54H650.6L667 36.42H741.2'
          'M114.1 570.77L186 570.66L205.4 565.4H650.2L669 571.29H741.2',
          '#009ee9',.27,stroke=stroke(2.84,'miter'))
    # 4769-72: two separate bent spines. The arc centres and the spacing of
    # the return near y=411 differ on the two sides of the frame.
    left=('M59.56 21.56H48.56C37.68 21.56 29.77 28.1 28.21 39.24'
          'C22.86 89.07 19.68 151.3 18.05 183.62Q17.9 188.21 20.24 191.38'
          'L24.21 197.1Q26.41 200.06 26.18 204.82L24.68 332Q24.6 337.53 24.84 348.2'
          'L26.28 406.51Q26.3 410.66 24.32 413.38L19.65 419.86Q18.07 421.84 18.18 426.06'
          'C20.2 470.12 24.85 531.17 28.52 571.63Q30.44 589.72 49.63 589.72H59.45')
    right=('M797.33 18.43H811.42C821.95 18.43 829.98 26.03 831.54 39.24'
           'C837.03 91.15 840 148.17 841.68 184.07Q841.89 188.3 839.75 191.64'
           'L835.51 198Q833.44 201.43 833.67 205.47L835.07 332Q835.19 340 834.95 348.1'
           'L833.4 406.72Q833.4 409.51 835.27 412.67L839.99 419.5Q841.62 422 841.55 426.28'
           'C839.11 476.43 835.41 530.05 831.18 571.1Q829.16 591.78 809.95 591.78H797.24')
    p.add('M65 31.12H52Q36.82 31.23 34.83 49.03C30.8 87 26 152 23.43 184L30.73 201L29.34 334'
          'L30.99 406L23.44 424Q27.53 499 35.3 563.16Q37.24 579.1 52.72 579.1H65'
          'M791 30.84H808.53Q823.21 30.84 825 49.39Q832 108 836 184L828.4 200L830.24 334'
          'L828.76 405L836.25 423Q831.12 508.2 824.5 563.8Q822.91 579.26 807.2 579.26H791',
          '#0a58a9',stroke=stroke(3.06))
    for d in (left,right):
        p.add(d,'#ecfaff',stroke={'width':3.03,'join':'round','cap':'butt'},
              outerGlow=dict(color='#14afff',opacity=.85,radius=17.5,spread=1.9))
    return p


def lattice(x, y, step, pitch, across, down):
    # One sub-path for each Y-joint, shared edges are drawn once.
    d=[]
    for j in range(down):
        v=y+j*pitch
        for i in range(across):
            u=x+step*(i+(j%2)/2)
            d.append(f'M{u:.2f} {v:.2f}v{pitch*2/3:.3f}l{step/2:.3f} {pitch/3:.3f}'
                     f'm{-step/2:.3f} {-pitch/3:.3f}l{-step/2:.3f} {pitch/3:.3f}')
    return ''.join(d)


def honeycomb(key):
    p=Panel(key,['#00a5ff','#013d76'])
    plate='M469 1H876V218L869 224V282L876 288V494H3V288L10 282V224L3 218V64H469Z'
    p.add(plate,'#032b4f',88/255)
    # 4279 and 4289 use independent honeycomb grids, with a low-contrast
    # fade on the upper-right of the header and along the lower panel.
    p.add(lattice(3.72,428.94-22*10.7107,12.33725,10.7107,73,31),
          [0,196,0,495,[[0,'#18bcdf',0],[.25,'#18bcdf',.009],[.52,'#18bcdf',.032],
                          [1,'#18bcdf',.083]]],stroke={'width':1.69},paintClip={'d':plate})
    p.add('M2.5 63.5V217.6L10.42 224.5V282.15L2.5 288.55V494.5H876.5V288.55L868.72 282.15'
          'V224.5L876.5 217.6V.5H469.15',p.ramp(876,[1,31,66,99,138,174,205,293,334,372,400,437,490],vertical=True),
          stroke={'width':1,'join':'miter'})
    p.add('M1.5 64V218.3L9.47 225V281.5L1.5 288V495.5H877.5V288L869.57 281.5V225L877.5 218.3V.5H469',
          '#1973f2',83/255,stroke={'width':1})
    p.add('M1.5 223L8.23 229.33V276.7L1.5 282.6Z M877.4 223L870.62 229.33V276.7L877.4 282.6Z',
          '#01789b',.48)
    p.add(rect(0,0,469,64),p.ramp(255,[0,1,3,5,8,12,18,38,49,54,57,60,61,62],vertical=True))
    p.group_start=len(p.paths)
    p.add('M0 0H60.55V34L32.8 54.25L0 39.4Z M94.5 0H193V57L182 64H133L126 50L94.5 33.5Z'
          'M0 39.4L32.8 54.25L19 63H0Z','#09449c')
    p.add('M0 0H60.55L32.8 18L0 .9Z M94.5 0H153L126.3 17.5Z M126.3 17.5L153.65 0H193V59.8L181 64H162.36V32.8L126.3 50Z',
          '#384d9c')
    p.add('M.5 1L32.84 18V54.1L.5 39.5Z M94.43 0H154.32L126.25 17.59Z','#311a94')
    p.add('M48 63.3L78.1 47.6L110 63.3Z','#006c9c')
    p.group_count=len(p.paths)
    p.add(lattice(4.5+27*11.96,-3.14,11.96,10.41,14,8),
          [349,0,460,44,[[0,'#18bcdf',0],[.54,'#18bcdf',.045],[1,'#18bcdf',.122]]],
          stroke={'width':1.51},paintClip={'d':rect(0,0,468,63)})
    p.add(rect(0,0,469,64)+'M1 1H468V63H1Z',p.ramp(0,[0,2,6,14,20,31,40,51,60,63],vertical=True))
    p.add(rect(0,0,12,64),[0,0,12,0,[[0,'#00a7ff',.22],[.38,'#00a7ff',.07],[1,'#00a7ff',0]]])
    p.add('M460.2 59.7L465.86 53.65V59.7Z','#00ddff')
    p.add(rect(19.1,60.92,49.12,64.03),'#ffffff')
    return p


def currency(key):
    p=Panel(key,['#00ffff','#24b4ff'])
    # Shape 4346 is a currency mark between two opposing arcs. The corner
    # lines are independent open paths and need square, aligned joins.
    p.add(rect(.45,.74,678,108.12),'#051d33')
    # The header's right lighting is a toned, raster-only PS layer. Preserve
    # this low contrast shading separately from the geometric header rails.
    p.surface(rect(678,.73,878.75,108.12),[*range(678,877,2),877],list(range(0,109,2))+[109],
              sample=lambda x,y:p.pixels[max(3,min(107,y)),x],tolerance=1.55)
    p.add(rect(1,0.5,40.24,3.08)+rect(839.21,.5,878.64,3.08),'#eef0f1')
    p.add(rect(.5,108.12,878.56,110.44),'#374a5c',.93)
    p.add('M40.03 25.24H25.53V39.9 M76.41 25.24H90.4V39.9 M25.53 73.13V87.96H40.03 M90.4 73.13V87.96H76.41',
          [0,24,0,88,[[0,'#00838b',1],[1,'#005467',1]]],stroke={'width':1.23,'join':'miter'})
    p.add('M37 72H45A20 20 0 0 1 63 36.9212 M77 40H69A20 20 0 0 1 51 75.0788'
          'M51 47L57 55L63 47 M57 55V68 M49 55H65 M49 63H65',
          '#ffffff',stroke=stroke(4.02))
    # The subdued cross-grain texture is drawn by explicit parallel
    # slants, all clipped to one layer group so the alpha stays uniform.
    p.group_start=len(p.paths)
    p.add(rect(.56,128,878.65,603),'#003b63')
    pattern=''.join(f'M{13.08+14.316*i-128*14.316/18.423:.2f} 128l-369.1 475' for i in range(6,95))
    p.add(pattern,'#00325a',stroke={'width':3.35},paintClip={'d':rect(.56,128,878.65,603)})
    p.group_count=len(p.paths)
    p.add(rect(.5,125.87,878.73,128.07),'#00ffff')
    p.add(rect(.5,600.4,878.72,602.84),'#24b4ff')
    p.add(rect(.55,125.75,114.91,132.26)+rect(764.26,125.75,878.78,132.26)+
          rect(.55,596.47,114.91,602.84)+rect(764.26,596.47,878.78,602.84),'#00ffff')
    return p


BUILDERS={10:honeycomb,14:currency,11:metal,15:metal,20:crown,25:chart,29:luminous}

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('numbers',nargs='*',type=int)
    for num in parser.parse_args().numbers or sorted(BUILDERS):
        key=f'framed-{num:03}'
        panel=BUILDERS[num](key)
        panel.save(key)
        if hasattr(panel,'group_count'):
            f=ASSETS/'psd-authored'/(key+'.json')
            d=json.loads(f.read_text())
            d['pathGroups']=[{'from':getattr(panel,'group_start',0),'to':panel.group_count,
                              'opacity':{10:.43,14:85/255,29:54/255}[num]}]
            f.write_text(json.dumps(d,separators=(',',':'))+'\n')
