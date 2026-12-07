exec(open('fit2.py').read().split("free=[")[0])
b=[(None,None)]*nF; b[CATS.index('copy')]=(0.5,None); b[CATS.index('wr')]=(0.0,None)
a,l=cv(b); print(f"chosen: wins {a:.1f} losses {l:.1f} lift {a-l:.1f}")
w=minimize(nll, prior*3, args=([d for d in data if d[1]],3), method='L-BFGS-B', bounds=b).x
W=dict(zip(CATS+EXTRA,[round(float(x),2) for x in w])); json.dump(W, open('/home/claude/bt/weights.json','w')); print(json.dumps(W))
