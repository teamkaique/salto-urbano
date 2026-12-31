import numpy as np
from PIL import Image,ImageDraw
def mascara(tris,n=1024,exp=0):
    im=Image.new('L',(n,n),0); d=ImageDraw.Draw(im)
    for t in tris: d.polygon([(float(u*n),float((1-v)*n)) for u,v in t],fill=255,outline=255)
    return np.asarray(im)>0
