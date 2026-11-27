from pathlib import Path
import json, joblib
from train import train, BASE
train()
m=joblib.load(BASE/'intent_model.joblib')
f=m.named_steps['features']; c=m.named_steps['classifier']
blocks=[]; offset=0
for name,v in f.transformer_list:
    n=len(v.vocabulary_)
    blocks.append({'name':name,'vocab':{k:int(i) for k,i in v.vocabulary_.items()},'idf':v.idf_.tolist(),'offset':offset})
    offset+=n
out={'labels':c.classes_.tolist(),'intercept':c.intercept_.tolist(),'coef':c.coef_.tolist(),'blocks':blocks}
path=BASE.parent/'backend/src/main/resources/edulms-intent.json'
path.parent.mkdir(parents=True,exist_ok=True)
path.write_text(json.dumps(out,separators=(',',':')),encoding='utf-8')
print('Exported',path)
