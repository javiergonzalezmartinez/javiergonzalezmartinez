# EfficientNet-Lite0 hasta el bloque 11, con los pesos de ImageNet del paquete efficientnet_lite0_pytorch_model (Apache 2.0).
import torch,torch.nn as nn,torch.nn.functional as F
CFG=[(1,3,1,1,32,16),(2,3,2,6,16,24),(2,5,2,6,24,40),(3,3,2,6,40,80),(3,5,1,6,80,112),(4,5,2,6,112,192),(1,3,1,6,192,320)]
class C(nn.Conv2d):
    def forward(s,x):
        k,st=s.kernel_size[0],s.stride[0]; t=k-st if st>1 else k-1   # SAME, para lados pares
        return s._conv_forward(F.pad(x,(t//2,t-t//2)*2) if t>0 else x,s.weight,s.bias)
class B(nn.Module):
    def __init__(s,k,st,e,i,o):
        super().__init__(); h=i*e; s.e=e
        if e>1: s._expand_conv=C(i,h,1,bias=False); s._bn0=nn.BatchNorm2d(h,eps=1e-3)
        s._depthwise_conv=C(h,h,k,st,groups=h,bias=False); s._bn1=nn.BatchNorm2d(h,eps=1e-3)
        s._project_conv=C(h,o,1,bias=False); s._bn2=nn.BatchNorm2d(o,eps=1e-3); s.r=st==1 and i==o
    def forward(s,x):
        y=x
        if s.e>1: y=F.relu6(s._bn0(s._expand_conv(y)))
        y=s._bn2(s._project_conv(F.relu6(s._bn1(s._depthwise_conv(y)))))
        return x+y if s.r else y
class Net(nn.Module):
    def __init__(s,cut=11):
        super().__init__(); s._conv_stem=C(3,32,3,2,bias=False); s._bn0=nn.BatchNorm2d(32,eps=1e-3); L=[]
        for r,k,st,e,i,o in CFG:
            for j in range(r): L.append(B(k,st if j==0 else 1,e,i if j==0 else o,o))
        s._blocks=nn.ModuleList(L[:cut])
    def forward(s,x):  # x 0..255 RGB -> salidas de paso 8 y 16
        x=F.relu6(s._bn0(s._conv_stem((x-127.)/128.))); o=[]
        for n,b in enumerate(s._blocks):
            x=b(x)
            if n in (4,10): o.append(x)
        return o
def load(p,cut=11): # el formato del archivo es antiguo y pide weights_only=False: revisa antes sus globales con pickletools
    sd=torch.load(p,map_location='cpu',weights_only=False); m=Net(cut); r=m.load_state_dict(sd,strict=False); assert not r.missing_keys,r.missing_keys[:5]
    return m.eval()
