import json, numpy as np, random
from scipy.optimize import minimize
import os; R=json.load(open(os.environ.get('FEATS','/home/claude/bt/feats.json')))
CATS=['wr','copy','feeds','more','cash','nofeed','off','need','gapblk','gapaoe','gapdmg','gapscale','gapdraw','front','aoe2','dilute','team','other']
EXTRA=['power','skill','attack','cost0','cost2p','act1power','act3power']
def vec(o,act):
    f=[o['f'].get(k,0)/10 for k in CATS]
    t=o['type']; c=o['cost']
    f+= [t=='Power', t=='Skill', t=='Attack', c=='0', c[:1].isdigit() and int(c[:1])>=2, act==1 and t=='Power', act==3 and t=='Power']
    return np.array(f,float)
data=[]
for r in R:
    if r['picked']<0: continue
    X=np.array([vec(o,r['act']) for o in r['opts']]); data.append((r['run'],r['win'],X,r['picked'],r['act'],r['cls']))
nC=len(CATS); nF=nC+len(EXTRA)
prior=np.concatenate([np.ones(nC)*10/10*1.0, np.zeros(len(EXTRA))])  # current advisor = weight 1 per reason group (features scaled /10 -> 1.0 ~ x10)
prior[:nC]=1.0
# current scoring in these units: s/10 = sum f/10 -> weight 1 each. temperature t learned too
def nll(w, ds, lam):
    t=0
    for _,_,X,p,_,_ in ds:
        z=X@w; z-=z.max(); t-= z[p]-np.log(np.exp(z).sum())
    return t + lam*np.sum((w-prior*w[:1].mean()*0-prior)**2)
def agree(w, ds):
    return np.mean([np.argmax(X@w)==p for _,_,X,p,_,_ in ds]) if ds else 0
runs=sorted(set(d[0] for d in data)); random.seed(1); random.shuffle(runs)
folds=[set(runs[i::5]) for i in range(5)]
for lam in [0.3, 1, 3, 10]:
    aw=[];al=[]
    for fset in folds:
        tr=[d for d in data if d[0] not in fset and d[1]]
        te=[d for d in data if d[0] in fset]
        w=minimize(nll, prior*3, args=(tr,lam), method='L-BFGS-B').x
        aw.append(agree(w,[d for d in te if d[1]])); al.append(agree(w,[d for d in te if not d[1]]))
    print(f"lam={lam}: wins {np.mean(aw)*100:.1f}%  losses {np.mean(al)*100:.1f}%  lift {np.mean(aw)*100-np.mean(al)*100:.1f}")
base=prior.copy()
print("current: wins %.1f%% losses %.1f%%"%(agree(base,[d for d in data if d[1]])*100, agree(base,[d for d in data if not d[1]])*100))
w=minimize(nll, prior*3, args=([d for d in data if d[1]],3), method='L-BFGS-B').x
for k,v in zip(CATS+EXTRA,w): print(f"{k:10s} {v:6.2f}")
json.dump(dict(zip(CATS+EXTRA,[float(x) for x in w])), open('/home/claude/bt/weights.json','w'), indent=1)
