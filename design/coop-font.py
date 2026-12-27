"""Make the Coop display and text faces. Run with fonttools and brotli installed."""
from pathlib import Path
from unicodedata import normalize
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

# One byte per raster row, left bearing and width computed from the ink.
# Capitals have nine rows. Lowercase letters without ascenders start on row three.
rows = {
'A':'1e3333333f33333333', 'B':'3e3333333e3333333e', 'C':'1f333030303030331f',
'D':'3e333333333333333e', 'E':'3f3030303e3030303f', 'F':'3f3030303e30303030',
'G':'1f333030373333331f', 'H':'333333333f33333333', 'I':'0f060606060606060f',
'J':'0f030303030303331e', 'K':'333336363c36363333', 'L':'30303030303030303f',
'M':'636377777f6b636363', 'N':'33333b3b3f37373333', 'O':'3c66c3c3c3c3c3663c',
'P':'3e3333333e30303030', 'Q':'1e333333333337361f', 'R':'3e3333333e36333333',
'S':'1f3330301e0303333e', 'T':'3f0c0c0c0c0c0c0c0c', 'U':'33333333333333331e',
'V':'6363633636361c1c08', 'W':'636363636b7f773622', 'X':'3333331e0c1e333333',
'Y':'333333331e0c0c0c0c', 'Z':'3f0303060c1830303f',
'a':'1e03031f33331f', 'b':'30303e33333333333e', 'c':'0f18181818180f',
'd':'03031f33333333331f', 'e':'1e33333f30301f', 'f':'070c0c1f0c0c0c0c0c',
'g':'00001f33333333331f031e', 'h':'30303e333333333333', 'i':'030003030303030303',
'j':'030003030303030303031e', 'k':'1818191b1e1c1e1b19', 'l':'060606060606060603',
'm':'766b6b6b6b6b6b', 'n':'1e1b1b1b1b1b1b', 'o':'1e33333333331e',
'p':'00003e33333333333e3030', 'q':'00001f33333333331f0303', 'r':'1b1c1818181818',
's':'0f18180e03031e', 't':'0c0c1f0c0c0c0c0c07', 'u':'1b1b1b1b1b1b0f',
'v':'636336361c1c08', 'w':'63636b6b7f3622', 'x':'1b1b0e040e1b1b',
'y':'00003333333333331f031e', 'z':'1f0303060c181f',
'0':'1e333333333333331e', '1':'060e0606060606060f', '2':'1e330303061830303f',
'3':'3e0303031e0303033e', '4':'060e1e3636667f0606', '5':'3f3030303e0303033e',
'6':'1e3030303e3333331e', '7':'3f030306060c0c1818', '8':'1e3333331e3333331e',
'9':'1e3333331f0303031e', '.':'000000000000000303', ',':'00000000000000030302',
':':'000003030000000303', '?':'1e330303060c000c0c', '!':'030303030303000303',
"'":'030302000000000000', '·':'000000000303000000', '-':'000000001f00000000',
'–':'000000003f00000000', '/':'030306060c18183030', '+':'00000c0c3f0c0c0000',
'(':'030606060606060603', ')':'060303030303030306', '%':'6363060c0c18306363',
'&':'1c36361c1b3333331f', '#':'0036367f36367f3636',
}
rows['’']=rows["'"]
rows['−']=rows['–']
rows['…']='000000000000004949'

def trace(pen, mask, step=100):
    # Unite adjacent pixels, so antialiasing can never make seams inside a stem.
    edges = set()
    for x,y in mask:
        a,b,c,d=(x,y),(x,y+1),(x+1,y+1),(x+1,y)
        for edge in ((a,b),(b,c),(c,d),(d,a)):
            rev = edge[::-1]
            if rev in edges: edges.remove(rev)
            else: edges.add(edge)
    while edges:
        first=min(edges)[0]
        here=first
        last=None
        pen.moveTo(tuple(v*step for v in here))
        while True:
            options=[b for a,b in edges if a==here]
            if len(options)>1:
                # A diagonal touch is two contours, turn right.
                dx,dy=here[0]-last[0],here[1]-last[1]
                point=(here[0]+dy,here[1]-dx)
            else:
                point=options[0]
            edges.remove((here,point))
            last,here=here,point
            if here==first: break
            pen.lineTo(tuple(v*step for v in here))
        pen.closePath()

# The text cut uses open bowls, longer descenders and a barred I. Start
# from a one-pixel skeleton. The two weights share advances so that
# highlighting a price, bird or control never changes the line breaks.
text_rows = {
    'A':'0e1111111f11111111', 'B':'1e1111111e1111111e', 'C':'0e111010101010110e',
    'D':'1e111111111111111e', 'E':'1f1010101e1010101f', 'F':'1f1010101e10101010',
    'G':'0e111010171111110f', 'H':'111111111f11111111', 'I':'070202020202020207',
    'J':'07010101010101110e', 'K':'111112141814121111', 'L':'10101010101010101f',
    'M':'212133332d2d212121', 'N':'111119191515131311', 'O':'1c224141414141221c',
    'P':'1e1111111e10101010', 'Q':'0e111111111115120d', 'R':'1e1111111e14121111',
    'S':'0e1110100e0101110e', 'T':'1f0404040404040404', 'U':'11111111111111110e',
    'V':'414122222214140808', 'W':'414141494949552222', 'X':'11110a0a040a0a1111',
    'Y':'1111110a0404040404', 'Z':'1f010102040810101f',
    'a':'0e01010f11110f', 'b':'10101619111111191e', 'c':'07080808080807',
    'd':'01010d13111111130f', 'e':'0e11111f10100f', 'f':'0304040e0404040404',
    'g':'00000f11111111110f010e', 'h':'101016191111111111', 'i':'010001010101010101',
    'j':'0100010101010101010106', 'k':'080809090a0c0a0909', 'l':'020202020202020201',
    'm':'36494949494949', 'n':'16191111111111', 'o':'0e11111111110e',
    'p':'00001e1111111119161010', 'q':'00000f11111111130d0101', 'r':'0b0c0808080808',
    's':'0f10100e01011e', 't':'04040f040404040403', 'u':'1111111111130d',
    'v':'21211212120c0c', 'w':'41414949495522', 'x':'11110a040a1111',
    'y':'00001111111111130d010e', 'z':'1f01020408101f',
    '0':'0e111111111111110e', '1':'040c1404040404041f', '2':'0e110101020408101f',
    '3':'1e010102060101110e', '4':'02060a0a12121f0202', '5':'1f10101e010101110e',
    '6':'060810101e1111110e', '7':'1f0101020204040808', '8':'0e1111110e1111110e',
    '9':'0e1111110f0101020c',
    '!':'010101010101000101', '?':'0e1101010204000404', ':':'000001010000000101',
    '.':'000000000000000101', ',':'00000000000000010102', ';':'00000101000000010102',
    '·':'000000000101000000', '…':'000000000000000049', '•':'000000020702000000',
    '+':'00000004041f040400', '-':'000000000f00000000', '–':'000000001f00000000',
    '—':'00000000ff00000000', '=':'0000001f001f000000', '×':'0000110a040a110000',
    '±':'0004041f0404001f00', '%':'626204080810202323', '/':'010102020404080810',
    chr(92):'101008080404020201', '|':'0101010101010101010101', '_':'0000000000000000001f',
    '→':'000004027f02040000', '↑':'040e15040404040404', '↓':'040404040404150e04',
    '<':'000102040804020100', '>':'000804020102040800', '≥':'08040201020408001f',
    '≤':'01020408040201001f', '(':'010202020202020201', ')':'020101010101010102',
    '[':'030202020202020203', ']':'030101010101010103', '{':'030202020402020203',
    '}':'060202020102020206', '*':'000004150e15040000', '#':'12123f12123f121200',
    '&':'0c121214081516120d', '@':'1e21212d35352e201f', '$':'040f14140e05051e04',
    '¢':'00040f1414140f0400', '£':'060908081c0808081f', '€':'0708081e081e080807',
    '^':'040a11000000000000', '~':'000000000d12000000', '`':'020100000000000000',
    "'":'010101000000000000', '"':'090909000000000000', '’':'010102000000000000',
    '“':'050a0a000000000000', '”':'05050a000000000000', '°':'020502000000000000',
    'ß':'0e1111121211111116', 'ø':'011e11131519111e10', 'æ':'7609093f484877',
    'œ':'3249494f484836', '¡':'010100010101010101', '¿':'04040004081010110e',
}
text_rows['−']=text_rows['–']
text_rows['‘']=text_rows["'"]
text_rows['›']='000004020102040000'
text_rows['‹']='000001020402010000'
text_rows['←']='000010207f20100000'
# Both text and display faces can use the same punctuation.
for char,bits in text_rows.items():
    if not char.isalnum():
        rows.setdefault(char,bits)

# Short accents above the letter leave enough room for shoulders below.
accents = {'\u0300':(4,2),'\u0301':(1,2),'\u0302':(2,5),'\u0303':(5,10),
           '\u0308':(5,), '\u030a':(2,5,2), '\u030c':(5,2)}
def face(name, filename, raster_rows, stroke=1):
    glyphs={'.notdef':TTGlyphPen(None).glyph(), 'space':TTGlyphPen(None).glyph()}
    metrics={'.notdef':(600,0),'space':(300,0)}
    mapping={32:'space',160:'space',0x3000:'space'}
    display=stroke==1
    def add(char,mask,advance):
        pen=TTGlyphPen(None)
        if display:
            trace(pen,mask)
        else:
            # Keep the top and bottom edges on integer rows at 13px.
            trace(pen,{(2*x+i,2*y+j) for x,y in mask for i in range(stroke)
                       for j in range(2)},50)
        key='uni%04X'%ord(char)
        glyphs[key]=pen.glyph()
        metrics[key]=(advance*100,min(x for x,y in mask)*100)
        mapping[ord(char)]=key

    for char,bits in raster_rows.items():
        raster=bytes.fromhex(bits)
        width=max(raster).bit_length()
        ascent=8 if len(raster)>=9 else 6
        mask={(width-1-x,ascent-y) for y,line in enumerate(raster)
              for x in range(width) if line & (1<<x)}
        advance=width+(1 if display else 2)
        add(char,mask,advance)
        if not char.isalpha():
            continue
        for mark,lines in accents.items():
            accented=normalize('NFC',char+mark)
            if len(accented)!=1 or accented in raster_rows:
                continue
            bits=mask if char!='i' else {(x,y) for x,y in mask if y<7}
            left=max(0,(width-3)//2)
            bottom=8 if char.islower() else 10
            accent={(left+x,bottom+y) for y,line in enumerate(reversed(lines))
                    for x in range(max(3,line.bit_length()))
                    if line&(1<<(max(3,line.bit_length())-x-1))}
            add(accented,bits|accent,max(advance,max(x for x,y in accent)+(2 if display else 3)))
        if char in 'CcSs':
            mid=width//2
            add(normalize('NFC',char+'\u0327'),mask|{(mid,-1),(mid-1,-2)},advance)

    em=1200 if display else 1300
    font=FontBuilder(em, isTTF=True)
    font.setupGlyphOrder(list(glyphs))
    font.setupCharacterMap(mapping)
    font.setupGlyf(glyphs)
    font.setupHorizontalMetrics(metrics)
    font.setupHorizontalHeader(ascent=em-200,descent=-200)
    style='Bold' if stroke==4 else 'Regular'
    font.setupNameTable(dict(familyName=name,styleName=style,psName=name+'-'+style,
                            fullName=name+' '+style,uniqueFontIdentifier=name+' '+style+' 1.1'))
    font.setupOS2(sTypoAscender=em-200,sTypoDescender=-200,usWinAscent=1300,
                  usWinDescent=200,usWeightClass=700 if stroke==4 else 400)
    font.setupPost()
    font.font.flavor='woff2'
    font.font.recalcTimestamp=False
    font.font['head'].created=font.font['head'].modified=3800000000
    font.save(Path(__file__).resolve().parents[1]/'assets'/filename)

face('Coop','coop.woff2',rows)
face('CoopText','coop-text.woff2',text_rows,3)
face('CoopText','coop-bold.woff2',text_rows,4)
