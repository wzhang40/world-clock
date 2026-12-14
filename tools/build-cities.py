#!/usr/bin/env python3
"""Build the World Clock city list: one "City|Country|Zone" line per city, largest first.

Rules
  1. Start from every populated place in GeoNames, except parts of towns and
     historical, abandoned or destroyed places.
  2. A town within 20 km of a city of 1 million or more, or within 5 km of a
     smaller town, counts as part of it (Brooklyn, Kowloon). Capitals are always kept.
  3. For each country: its 4 largest towns, its capital, and the largest town in
     each of its time zones (from zone.tab). If GeoNames has no town in a zone,
     the zone's own name is used.
  4. Add every Natural Earth urban area of 1 million or more people, matched to
     its GeoNames town by name for the time zone.
  5. Apply the hand-reviewed corrections in fixes.json, then sort largest first.

See README.md in this folder for where to get each input.
"""
import argparse
import json
import math
import re
import unicodedata
from collections import defaultdict

SKIP_CODES = {'PPLX', 'PPLH', 'PPLQ', 'PPLW', 'PPLCH'}
PER_COUNTRY = 4
MILLION = 1_000_000


def parse_args():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--geonames', required=True, help='GeoNames cities1000.txt')
    a.add_argument('--natural-earth', required=True, help='ne_10m_populated_places.geojson')
    a.add_argument('--zone-tab', required=True, help='IANA zone.tab')
    a.add_argument('--tzdata', required=True, help='IANA tzdata.zi (for zone aliases)')
    a.add_argument('--countries', required=True, help='countries.json from country-names.js')
    a.add_argument('--fixes', required=True, help='fixes.json')
    a.add_argument('--out', required=True, help='where to write the city list')
    a.add_argument('--picks', help='also write each chosen town with its position, for check-zones.js')
    a.add_argument('--html', help='also replace the city list inside this index.html')
    return a.parse_args()


def km(a, b):
    p1, p2 = math.radians(a['lat']), math.radians(b['lat'])
    dl = math.radians(b['lon'] - a['lon'])
    return 6371 * math.acos(min(1, math.sin(p1) * math.sin(p2) + math.cos(p1) * math.cos(p2) * math.cos(dl)))


def name_key(text):
    """Lowercase, no accents or punctuation, 'Saint' and 'St.' alike."""
    text = unicodedata.normalize('NFD', text or '')
    text = ''.join(c for c in text if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]', '', re.sub(r'\b(saint|st)\b\.?', 'st', text))


def main():
    args = parse_args()
    fixes = json.load(open(args.fixes, encoding='utf-8'))
    country_names = json.load(open(args.countries, encoding='utf-8'))

    # Zone aliases (old name -> current name), and each country's zones.
    links = {}
    for line in open(args.tzdata, encoding='utf-8'):
        if line.startswith('L '):
            _, target, alias = line.split()
            links[alias] = target

    def canonical(zone):
        for _ in range(5):
            zone = links.get(zone, zone)
        return zone

    zones_of = defaultdict(list)
    for line in open(args.zone_tab, encoding='utf-8'):
        if line.strip() and not line.startswith('#'):
            cc, _, zone = line.rstrip('\n').split('\t')[:3]
            zones_of[cc].append(zone)

    def zone_for(cc, zone):
        """The name this country's zone.tab entry uses for the zone (Oman uses Asia/Muscat, not Asia/Dubai)."""
        if zone in zones_of[cc]:
            return zone
        for own in zones_of[cc]:
            if canonical(own) == canonical(zone):
                return own
        return canonical(zone)

    # Rule 1: GeoNames towns, with the reviewed corrections.
    skip_ids = {f['id'] for f in fixes['skip_towns']}
    zone_fix = {f['id']: f['zone'] for f in fixes['town_zones']}
    name_fix = {f['id']: f['name'] for f in fixes['town_names']}
    zone_name_fix = {f['zone']: f['name'] for f in fixes['zone_names']}
    towns = defaultdict(list)
    for line in open(args.geonames, encoding='utf-8'):
        f = line.rstrip('\n').split('\t')
        if f[6] != 'P' or f[7] in SKIP_CODES or not f[17] or f[0] in skip_ids:
            continue
        towns[f[8]].append({'id': f[0], 'name': name_fix.get(f[0], f[1]), 'alt': f[3], 'code': f[7],
                            'lat': float(f[4]), 'lon': float(f[5]), 'pop': int(f[14] or 0),
                            'zone': zone_fix.get(f[0], f[17])})

    # Rules 2 and 3, country by country.
    picks = {}
    for cc in sorted(set(zones_of) | set(towns), key=lambda c: country_names.get(c, c)):
        distinct = []
        for t in sorted(towns[cc], key=lambda t: -t['pop']):
            if t['code'] == 'PPLC' or all(km(t, d) > (20 if d['pop'] >= MILLION else 5) for d in distinct):
                distinct.append(t)
        for t in distinct:
            t['zone'] = zone_for(cc, t['zone'])
        chosen = []
        def add(t):
            if t not in chosen:
                chosen.append(t)
        for t in distinct[:PER_COUNTRY]:
            add(t)
        for t in distinct:
            if t['code'] == 'PPLC':
                add(t)
        for zone in zones_of[cc]:
            town = next((t for t in distinct if t['zone'] == zone), None)
            add(town or {'name': zone_name_fix.get(zone, zone.split('/')[-1].replace('_', ' ')),
                         'pop': 0, 'zone': zone, 'code': '', 'id': 'zone:' + zone})
        chosen.sort(key=lambda t: -t['pop'])
        picks[cc] = chosen

    # Rule 4: every urban area of 1 million or more.
    ne_name = {(f['ne'], f.get('country'), f.get('region')): f['name'] for f in fixes['urban_area_names']}
    ne_special = {(f['ne'], f['country'], f.get('region')): f for f in fixes['urban_area_special']}
    places = json.load(open(args.natural_earth, encoding='utf-8'))['features']
    for p in (f['properties'] for f in places):
        if (p.get('POP_MAX') or 0) < MILLION:
            continue
        cc, region, ne = p['ISO_A2'], p['ADM1NAME'], p['NAME']
        special = ne_special.get((ne, cc, region)) or ne_special.get((ne, cc, None)) or {}
        if 'skip' in special:
            continue
        name = special.get('use') or ne_name.get((ne, cc, region)) or ne_name.get((ne, cc, None)) \
            or ne_name.get((ne, None, None)) or ' '.join(ne.split())
        wanted = {name_key(special.get('use') or ne), name_key(p['NAMEASCII'])}
        wanted |= {name_key(x) for x in re.split(r'[|,]', p.get('NAMEALT') or '') if x.strip()}
        pos = {'lat': p['LATITUDE'], 'lon': p['LONGITUDE']}
        same = [t for t in towns[cc] if km(pos, t) <= 30 and
                (name_key(t['name']) in wanted or wanted & {name_key(x) for x in t['alt'].split(',')})]
        town = max(same, key=lambda t: t['pop']) if same else None
        chosen = picks.setdefault(cc, [])
        if town is not None and any(t.get('id') == town['id'] for t in chosen):
            for t in chosen:
                if t.get('id') == town['id']:
                    t['pop'] = max(t['pop'], p['POP_MAX'])   # rank by urban-area size
            continue
        if town is None and 'zone' not in special:
            raise SystemExit(f'No GeoNames match and no reviewed zone for {ne} ({cc}). Add it to fixes.json.')
        source = town or pos
        chosen.append({'name': name, 'pop': p['POP_MAX'], 'code': 'NE',
                       'zone': zone_for(cc, town['zone']) if town else special['zone'],
                       'id': town['id'] if town else f'ne:{ne}|{cc}', 'lat': source['lat'], 'lon': source['lon']})

    # Rule 5: largest first; equal sizes keep country order.
    rows = []
    for cc, chosen in picks.items():
        for t in chosen:
            rows.append((-t['pop'], f"{t['name']}|{country_names.get(cc, cc)}|{t['zone']}"))
    lines = [line for _, line in sorted(rows, key=lambda r: r[0])]
    for line in lines:
        if '<' in line or line.count('|') != 2:
            raise SystemExit('Unsafe or malformed line: ' + line)
    open(args.out, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')

    if args.picks:
        json.dump([dict(t, country=cc) for cc, chosen in picks.items() for t in chosen if 'lat' in t],
                  open(args.picks, 'w', encoding='utf-8'), ensure_ascii=False)
    if args.html:
        html = open(args.html, encoding='utf-8').read()
        start = html.index('<script type="text/plain" id="city-data">\n') + len('<script type="text/plain" id="city-data">\n')
        end = html.index('</script>', start)
        open(args.html, 'w', encoding='utf-8').write(html[:start] + '\n'.join(lines) + '\n' + html[end:])
    print(f'{len(lines)} cities in {len(picks)} countries and territories')


if __name__ == '__main__':
    main()
