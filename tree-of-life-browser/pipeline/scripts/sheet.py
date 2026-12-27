"""contact sheet: python3 src/sheet.py out.png scale x0,y0,x1,y1 a b c ... (crop in shot pixels, 0,0,0,0 = whole)"""
import sys; from PIL import Image
S='/tmp/claude-0/s/406107989777/scratchpad/work/shots/'; out,k,c=sys.argv[1],float(sys.argv[2]),[int(v) for v in sys.argv[3].split(',')]
a=[Image.open(S+n+'.png').convert('RGB') for n in sys.argv[4:]]; a=[x.crop(c) if any(c) else x for x in a]; a=[x.resize((int(x.width*k),int(x.height*k)),Image.LANCZOS) if k!=1 else x for x in a]
W=Image.new('RGB',(sum(x.width+8 for x in a)-8,max(x.height for x in a)),'#555'); q=0
for x in a: W.paste(x,(q,0)); q+=x.width+8
W.save(S+out)
