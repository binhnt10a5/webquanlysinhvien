from pathlib import Path
import json, re, unicodedata
from collections import Counter
import joblib
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report
BASE=Path(__file__).resolve().parent

def normalize(s):
    s=unicodedata.normalize('NFD',s.lower()).replace('đ','d')
    s=''.join(c for c in s if unicodedata.category(c)!='Mn')
    return ' '.join(re.findall(r'\w+',s))

def train():
    data=json.loads((BASE/'dataset.json').read_text(encoding='utf-8'))
    x=[];y=[];xt=[];yt=[]
    for label, groups in data.items():
        for s in groups['train']: x.append(normalize(s));y.append(label)
        for s in groups['test']: xt.append(normalize(s));yt.append(label)
    assert not set(x).intersection(xt), 'Overlap between training and evaluation'
    model=Pipeline([('features',FeatureUnion([('char',TfidfVectorizer(analyzer='char_wb',ngram_range=(2,5),sublinear_tf=True)),('word',TfidfVectorizer(ngram_range=(1,2),token_pattern=r'(?u)\b\w+\b'))])),('classifier',LogisticRegression(C=12,max_iter=2000,random_state=42))])
    model.fit(x,y)
    pred=model.predict(xt)
    p=model.predict_proba(xt);accepted=p.max(axis=1)>=0.45
    report={'train_count':len(x),'test_count':len(xt),'labels':len(data),'accuracy':accuracy_score(yt,pred),'threshold':0.45,'accepted':int(accepted.sum()),'accepted_correct':int(sum(a and b==c for a,b,c in zip(accepted,pred,yt))),'details':classification_report(yt,pred,zero_division=0,output_dict=True),'cases':[{'text':s,'expected':b,'predicted':str(c),'score':round(float(v.max()),3)} for s,b,c,v in zip(xt,yt,pred,p)]}
    joblib.dump(model,BASE/'intent_model.joblib',compress=3)
    (BASE/'evaluation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print({k:v for k,v in report.items() if k not in ('details','cases')})
if __name__=='__main__': train()
