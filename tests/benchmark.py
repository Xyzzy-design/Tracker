"""Independent reference calculations. Pass an owner backup explicitly."""
import json
import math
import sys
from collections import Counter
from statistics import mean

def positive(value):
    try:
        number = float(value)
        return number if math.isfinite(number) and number > 0 else 0
    except (ValueError, TypeError):
        return 0

def reps(value):
    n = positive(value)
    return int(n) if n and n.is_integer() else 0

def estimate(load, count):
    return load if count == 1 else load * (30 + count) / 30

def reference():
    prior = {}
    best_load = best_estimate = 0
    events = 0
    for load, count in [(40,8),(40,10),(40,10),(45,8),(45,10),(40,12)]:
        est = estimate(load,count)
        events += bool(best_load and load > best_load)
        events += bool(best_estimate and est > best_estimate)
        events += load in prior and count > prior[load]
        best_load, best_estimate = max(best_load,load), max(best_estimate,est)
        prior[load] = max(prior.get(load,0),count)
    return dict(pr=events, e1rm=estimate(40,12), single=estimate(40,1),
                volume=sum(45*n for n in (12,10,8)), pace=30/3,
                planned=8/9, schedule=2/3, direct=3, secondary=3)

def historical(data):
    sessions = []
    frequency = Counter()
    load_max, estimates, volumes = {}, {}, {}
    plans = []
    lat_row = {"Dumbbell Bent-Over Row","Assisted Pull-Up","Chest-Supported Dumbbell Row","Single-Arm Dumbbell Row","Lat Pulldown","Machine Lat Row","Lat Row","Dumbbell Pullover"}
    direct_lats = 0
    n_sets = n_reps = body = missing = invalid = comparable_loads = 0
    body_names = {"Captain's Chair Knee Raise","Hanging Knee Raise","Hanging Leg Raise","Push-Up","Pull-Up"}
    for session in sorted(data['sessions'], key=lambda s:(s['date'],s['day'])):
        present = set()
        valid_counts = Counter()

        for exercise in session['exercises']:
            name = exercise['name']
            mode = (exercise.get('spec') or ['',0,0,0,''])[4]
            for item in exercise['sets']:
                count = reps(item.get('reps'))
                if not count:
                    continue
                present.add(name)
                valid_counts[name] += 1
                direct_lats += name in lat_row
                n_sets += 1
                n_reps += count
                load = positive(item.get('weight'))
                if load and mode == 'load':
                    comparable_loads += 1
                    load_max[name] = max(load,load_max.get(name,0))
                    volumes[name] = volumes.get(name,0) + load * count
                    if count <= 12:
                        estimates[name] = max(estimates.get(name,0),estimate(load,count))
                if mode in ('body','time') or name in body_names:
                    body += 1
                elif not load:
                    if item.get('weight') in ('',None):
                        missing += 1
                    else:
                        invalid += 1
        if present:
            sessions.append(session)
            frequency.update(present)
            snapshot=session.get('planSnapshot',{}).get('work')
            if snapshot:
                counts=Counter()
                for item in snapshot:
                    counts[item[0]] += item[1]
                plans.append((sum(counts.values()),sum(min(n,valid_counts[name]) for name,n in counts.items())))
    durations = [positive(s.get('durationSeconds')) for s in sessions]
    cardio = [c for c in data['cardio'] if positive(c.get('durationSeconds'))]
    return dict(strength=len(sessions), cardio=len(cardio), sets=n_sets, repetitions=n_reps,
                bodyweight=body, missingLoad=missing, invalidLoad=invalid, unitsKnownSets=comparable_loads,
                durationCount=sum(n>0 for n in durations), durationMean=mean(filter(bool,durations)),
                planCount=sum(bool(s.get('planSnapshot',{}).get('work')) for s in sessions),
                cardioSeconds=sum(c['durationSeconds'] for c in cardio),
                cardioDistanceCount=sum(positive(c.get('distance'))>0 for c in cardio),
                frequency=dict(frequency), loadMax=load_max, estimates=estimates, volumes=volumes,
                directLats=direct_lats, planned=sum(p[0] for p in plans), credited=sum(p[1] for p in plans))

if __name__ == '__main__':
    print(json.dumps({'synthetic':reference(), **({'historical':historical(json.load(open(sys.argv[1])))} if len(sys.argv)>1 else {})}))
