"""Join renderer timestamps to native Chromium events without modifying game timing."""
import sys,json,math,csv,statistics as stats
from pathlib import Path
def events(path):
    f=path/"trace.json"
    if not f.exists():return [],None
    trace=[];sync=[]
    with f.open(encoding="utf8") as stream:
        for line in stream:
            if not any(k in line for k in ['scrolls-sync-', '"Decode Image"', '"Decode LazyPixelRef"', '"GPUTask"', '"Commit"', '"MinorGC"', '"MajorGC"', '"RasterTask"', '"UpdateLayoutTree"', '"Layout"']):continue
            try:e=json.loads(line.strip().rstrip(','))
            except ValueError:continue
            name=e.get('name','')
            if name.startswith("scrolls-sync-"):
                sync.append(float(name[13:])-e['ts']/1000)
            elif e.get("dur",0)>0 and name in ('Decode Image','Decode LazyPixelRef','GPUTask','Commit','MinorGC','MajorGC','RasterTask','UpdateLayoutTree','Layout'):
                trace.append((e["ts"]/1000,e["dur"]/1000,name))
    if not sync:return [],None
    offset=stats.median(sync)
    return sorted((t+offset,d,n) for t,d,n in trace),max(sync)-min(sync)
def pct(a,q):return round(sorted(a)[math.ceil(q*len(a))-1],3) if a else None
def dist(a):return dict(n=len(a),p50=pct(a,.5),p99=pct(a,.99),worst=pct(a,1),over16_7=sum(x>16.70001 for x in a),over50=sum(x>50.00001 for x in a))
def run(path):
    rows=[json.loads(s) for s in (path/"canvas-session.jsonl").read_text(encoding='utf8').splitlines() if s]
    hw=next(r for r in rows if r["type"]=="hardware")
    data=[f for r in rows if r["type"]=="frames" for f in r["frames"]]
    data.sort()
    trace,drift=events(path)
    reads=[r for r in rows if r["type"]=="read"]
    mem=[r for r in rows if r["type"]=="memory"]
    rooms=[r for r in rows if r["type"]=="room"]
    result=dict(gpu=hw["active"],canvas=hw.get("canvas"),battery=hw["battery"],clockDriftMs=drift,
        traceCoverage=[min((e[0] for e in trace),default=None),max((e[0] for e in trace),default=None)],
        frameCoverage=[data[0][0],data[-1][0]],rendererPeakMiB=max((e["rendererMB"] for e in mem),default=None),
        appPeakMiB=max((e["totalMB"] for e in mem),default=None),
        decode=dist([d for _,d,n in trace if n=="Decode Image"]),
        reads=dist([r["ms"] for r in reads]),rooms=rooms)
    # Exclude time spent saving the Chromium trace after the final reload.
    if any(e["room"]=="warden" for e in rooms):
        limit=max(e["at"] for e in rooms if e["room"]=="lane")+1100
        data=[r for r in data if r[0]<limit]
        result["rooms"]=[r for r in rooms if r['at']<limit]
        result["frameCoverage"][1]=data[-1][0]
    groups={};out=[];i=0;loading=[]
    for start,dt,room,state,draw,calls,layers,coverage,x,nextRoom in data:
        active=room==nextRoom and state in ("active","running") and room in ("lane","bazaar","patrol","pillars","escape","warden","wheels","echo")
        end=start+dt
        while i<len(trace) and trace[i][0]+trace[i][1]<start:i+=1
        j=i;work={}
        while j<len(trace) and trace[j][0]<end:
            t,d,n=trace[j];j+=1
            overlap=max(0,min(end,t+d)-max(start,t))
            work[n]=max(work.get(n,0),overlap)
        assets=[r for r in reads if start<=r["at"]<end]
        if active:
            for r in assets:loading.append([room,r["asset"],round(r["ms"],3)])
        record=dict(epochMs=start,dt=round(dt,4),room=room,state=state,next=nextRoom,active=active,x=x,drawMs=round(draw,3),images=calls,fullRects=layers,screenAreas=round(coverage,2),
             gpuTaskMs=round(work.get("GPUTask",0),3),commitMs=round(work.get("Commit",0),3),lazyDecodeMs=round(work.get("Decode LazyPixelRef",0),3),decodeMs=round(work.get("Decode Image",0),3),gcMs=round(max(work.get("MinorGC",0),work.get("MajorGC",0)),3),
             rasterMs=round(work.get("RasterTask",0),3),layoutMs=round(max(work.get("Layout",0),work.get("UpdateLayoutTree",0)),3),
             assets='|'.join(r['asset'] for r in assets))
        out.append(record)
        if active:groups.setdefault(room,[]).append(record)
    def summary(fr):
        return dict(**dist([r['dt'] for r in fr]),seconds=round(sum(r['dt'] for r in fr)/1000,2),drawP99=pct([r['drawMs'] for r in fr],.99),
           over50Decode=sum(r['dt']>50 and r['decodeMs']>0 for r in fr),over50GC=sum(r['dt']>50 and r['gcMs']>0 for r in fr),
           over50Reads=sum(r['dt']>50 and bool(r['assets']) for r in fr),maxAreas=max((r['screenAreas'] for r in fr),default=0))
    result['gameplay']={k:summary(v) for k,v in groups.items()}
    result['allActive']=summary([r for r in out if r['active']])
    result['gameplayReads']=loading
    result['other']=summary([r for r in out if not r['active']])
    result['slowest']=sorted((r for r in out if r['active']),key=lambda r:-r["dt"])[:8]
    with (path/"frames.csv").open("w",newline="",encoding='utf8') as stream:
        writer=csv.DictWriter(stream,fieldnames=out[0].keys());writer.writeheader();writer.writerows(out)
    (path/'summary.json').write_text(json.dumps(result,indent=2),encoding="utf8")
    print(path,hw.get('canvas'),result["allActive"],result["decode"],"assets",len(loading),"drift",drift)
for name in sys.argv[1:]:run(Path(name))

