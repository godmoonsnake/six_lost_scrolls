"""Match PresentMon date-time rows to contiguous gameplay windows on this host.
Pass the observed PresentMon display-clock offset from UTC in hours.
Keep unfiltered raw captures for independent verification."""
import csv, json, sys, math, bisect, datetime as dt
from pathlib import Path
from collections import Counter

def stats(values):
    if not values: return None
    a=sorted(values)
    return dict(frames=len(a), p99=round(a[math.ceil(.99*len(a))-1],3),
                worst=round(a[-1],3), over50=sum(x>50 for x in a), over16_7=sum(x>16.7 for x in a))

def summarize(folder,offset):
    with (folder/'present.csv').open(encoding='utf-8-sig') as file:
        rows=list(csv.DictReader(file))
    with (folder/'frames.csv').open() as file:
        frames=list(csv.DictReader(file))
    active=[]
    for f in frames:
        if f['active']!='True':continue
        start=float(f['epochMs'])
        if active and active[-1][2]==f['room'] and abs(active[-1][1]-start)<.01:
            active[-1][1]=start+float(f['dt'])
        else:active.append([start,start+float(f['dt']),f['room']])
    starts=[s for s,e,name in active]
    chain=Counter(r['SwapChainAddress'] for r in rows).most_common(1)[0][0]
    idx={'MsBetweenPresents':[],'MsBetweenDisplayChange':[]}
    whole={k:[] for k in idx}
    events=[]
    for r in rows:
        if r['SwapChainAddress']!=chain:continue
        ts=dt.datetime.strptime(r['TimeInDateTime'][:-3],'%Y-%m-%d %H:%M:%S.%f').replace(tzinfo=dt.timezone.utc).timestamp()*1000-offset*3600000
        for k in idx:
            if r[k]=='NA':continue
            duration=float(r[k])
            whole[k].append(duration)
            if k=='MsBetweenDisplayChange' and r['MsUntilDisplayed']=='NA':continue
            end=ts+(float(r['MsUntilDisplayed']) if k=='MsBetweenDisplayChange' else 0)
            i=bisect.bisect_right(starts,end-duration)-1
            if i<0 or end>active[i][1]:continue
            idx[k].append(duration)
            if duration>16.7:events.append([active[i][2],k,round(duration,2),round(end)])
    assert len(idx['MsBetweenPresents'])>len(frames)*.5, 'Check the host clock offset'
    report={'offsetHours':offset,'capture':{k:stats(a) for k,a in whole.items()},'active':{k:stats(a) for k,a in idx.items()},'slow':events}
    (folder/'presentation-summary.json').write_text(json.dumps(report,indent=2))
    print(folder,report["active"],report["capture"],[r[:3] for r in events if r[2]>50][:14])
for name in sys.argv[2:]: summarize(Path(name),float(sys.argv[1]))
