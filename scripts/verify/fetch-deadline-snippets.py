"""Fetch programme pages and print date-bearing deadline snippets for a person to review (used for the 2026-12-25 recheck).
usage: python3 -I snip.py targets.json out.json"""
import json,re,sys,ssl,urllib.request,urllib.parse,html,concurrent.futures as cf
ctx=ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt')
UA='Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36'
M=r'(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t|tember)?|oct(ober)?|nov(ember)?|dec(ember)?)'
D=re.compile(r'(\b\d{1,2}(st|nd|rd|th)?\s+(of\s+)?'+M+r'\b|\b'+M+r'\s+\d{1,2}(st|nd|rd|th)?\b|\b\d{1,2}[./-]\d{1,2}[./-]20\d\d|20\d\d-\d\d-\d\d)',re.I)
K=re.compile(r'(deadline|scholarship|call for applications?|application (period|round|window|campaign)|applications? (are )?(open|close)|closes?|submitted by|submit by|apply by|until|no erasmus mundus|self-funded)',re.I)
LK=re.compile(r'apply|admission|application|scholarship|how-to|deadline|candidat|call|entry|enrol|dates|calendar|funding|fees',re.I)
def get(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA,'Accept':'text/html,*/*'}),timeout=25,context=ctx)
        ct=r.headers.get('content-type','')
        b=r.read(3_000_000).decode('utf-8','ignore') if 'html' in ct or 'text' in ct else ''
        return r.status,r.geturl(),b
    except urllib.error.HTTPError as e: return e.code,u,''
    except Exception as e: return 'ERR '+type(e).__name__+' '+str(e)[:60],u,''
def text(b):
    b=re.sub(r'(?is)<(script|style|noscript)[^>]*>.*?</\1>',' ',b)
    b=re.sub(r'(?i)<br\s*/?>|</(p|li|h\d|div|tr|td)>',' . ',b)
    return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',b)))
def wins(t):
    out=[]
    for m in K.finditer(t):
        w=t[max(0,m.start()-140):m.start()+220]
        if D.search(w) and re.search(r'202[67]',w) and not any(w[120:200] in o for o in out): out.append(w)
        if len(out)>=6: break
    neg=[t[max(0,m.start()-100):m.start()+200] for m in re.finditer(r'no erasmus mundus scholarships?|not (offer|provide|award)\w* (any )?(erasmus mundus )?scholarships?|self-funded (students )?only|only self-funded',t,re.I)][:2]
    return out,neg
def links(base,b):
    host=urllib.parse.urlparse(base).hostname; seen=[]
    for m in re.finditer(r'<a\s[^>]*href="([^"#]+)"[^>]*>(.*?)</a>',b,re.S|re.I):
        u=urllib.parse.urljoin(base,html.unescape(m[1])); 
        if urllib.parse.urlparse(u).hostname!=host or u in seen or u.rstrip('/')==base.rstrip('/'): continue
        if LK.search(u+' '+re.sub('<[^>]+>','',m[2])) and not re.search(r'\.(pdf|docx?|jpg|png)$',u,re.I): seen.append(u)
    return seen[:6]
def one(t):
    res={'id':t['id'],'pages':{}}
    urls=[u for u in dict.fromkeys([t.get('source'),t.get('web')]) if u]
    sub=[]
    for u in urls:
        s,f,b=get(u); h,neg=wins(text(b)) if b else ([],[])
        res['pages'][f]={'status':s,'h':h,'neg':neg}
        if b: sub+=links(f,b)
    for u in list(dict.fromkeys(sub))[:6]:
        if u in res['pages']: continue
        s,f,b=get(u)
        if b:
            h,neg=wins(text(b))
            if h or neg: res['pages'][f]={'status':s,'h':h[:4],'neg':neg}
    return res
ts=json.load(open(sys.argv[1]))
with cf.ThreadPoolExecutor(12) as ex: out=list(ex.map(one,ts))
json.dump(out,open(sys.argv[2],'w'),indent=1,ensure_ascii=False)
print(len(out))
