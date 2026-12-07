exec(open('fit.py').read().split("runs=sorted")[0])
import random
runs=sorted(set(d[0] for d in data)); random.seed(1); random.shuffle(runs); folds=[set(runs[i::5]) for i in range(5)]
def cv(bounds, lam=3):
    aw=[];al=[]
    for fset in folds:
        tr=[d for d in data if d[0] not in fset and d[1]]; te=[d for d in data if d[0] in fset]
        w=minimize(nll, np.clip(prior*3,[b[0] if b[0] is not None else -9 for b in bounds],None), args=(tr,lam), method='L-BFGS-B', bounds=bounds).x
        aw.append(agree(w,[d for d in te if d[1]])); al.append(agree(w,[d for d in te if not d[1]]))
    return np.mean(aw)*100, np.mean(al)*100
free=[(None,None)]*nF
cons=list(free); cons[CATS.index('wr')]=(0.3,None); cons[CATS.index('copy')]=(0.5,None); cons[CATS.index('off')]=(0.5,None)
for name,b in [("free",free),("floors wr.3 copy.5 off.5",cons)]:
    a,l=cv(b); print(f"{name}: wins {a:.1f} losses {l:.1f} lift {a-l:.1f}")
w=minimize(nll, prior*3, args=([d for d in data if d[1]],3), method='L-BFGS-B', bounds=cons).x
json.dump(dict(zip(CATS+EXTRA,[round(float(x),2) for x in w])), open('/home/claude/bt/weights.json','w'), indent=1)
print(json.load(open('/home/claude/bt/weights.json')))
