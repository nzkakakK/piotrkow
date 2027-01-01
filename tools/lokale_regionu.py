"""Szyldy sieci, stacje paliw i lokale dla regionów poza miastem, z danych Overture places. W mieście te same listy są przejrzane ręcznie (firmy.txt, lokale.txt, szyldy.txt)."""
import re, math, numpy as np
SIECI = [(r'żabka|zabka', 'Żabka', ''), (r'biedronka', 'Biedronka', 'biedronka'), (r'^dino\b|dino polska|market dino', 'Dino', 'dino'), (r'\blidl\b', 'Lidl', 'lidl'), (r'\baldi\b', 'ALDI', 'aldi'), (r'kaufland', 'Kaufland', 'kaufland'), (r'rossmann', 'Rossmann', ''), (r'pepco', 'Pepco', ''), (r'bricomarch', 'Bricomarché', 'bricomarche'), (r'castorama', 'Castorama', 'castorama'), (r'lewiatan', 'Lewiatan', ''), (r'polo ?market', 'POLOmarket', ''), (r'stokrotka', 'Stokrotka', ''), (r'^action\b', 'Action', ''), (r'\bjysk\b', 'JYSK', ''), (r'media expert', 'Media Expert', ''), (r'euro agd', 'RTV Euro AGD', ''), (r"mcdonald", "McDonald's", 'mcdonalds'), (r'\bkfc\b', 'KFC', ''), (r'poczta polska', 'Poczta Polska', ''), (r'delikatesy centrum', 'Delikatesy Centrum', ''), (r'społem', 'Społem', ''), (r'groszek', 'Groszek', ''), (r'^abc\b', 'abc', ''), (r'euro ?sklep', 'Euro Sklep', ''), (r'^obi$', 'OBI', 'obi')]
STACJE = [(r'orlen', 'orlen', 'ORLEN'), (r'\bshell\b', 'shell', 'Shell'), (r'^bp\b', 'bp', 'bp'), (r'^mol\b', 'mol', 'MOL'), (r'\bmoya\b', 'moya', 'MOYA'), (r'\bavia\b', 'avia', 'AVIA'), (r'\bamic\b', 'amic', 'AMIC')]
ROD = dict(hair_salon=('f', 'FRYZJER'), barber=('f', 'FRYZJER'), beauty_salon=('f', 'STUDIO URODY'), skin_care_and_makeup=('f', 'STUDIO URODY'), nail_salon=('f', 'STUDIO URODY'), clothing_store=('m', 'ODZIEŻ'), womens_clothing_store=('m', 'ODZIEŻ'), childrens_clothing_store=('m', 'ODZIEŻ'), shoe_store=('m', 'OBUWIE'), jewelry_store=('m', 'JUBILER'), eyewear_store=('m', 'OPTYK'),
    grocery_store=('s', 'DELIKATESY'), convenience_store=('s', 'SKLEP'), butcher_shop=('s', 'MIĘSO WĘDLINY'), liquor_store=('s', 'ALKOHOLE'), furniture_store=('s', 'MEBLE'), building_supply_store=('s', 'BUDOWLANE'), hardware_store=('s', 'ŻELAZNY'), home_goods_store=('s', 'AGD DOM'), pharmacy=('a', 'APTEKA'), automotive_repair=('e', 'AUTO SERWIS'), tire_dealer_and_repair=('e', 'OPONY'), auto_parts_store=('e', 'AUTO CZĘŚCI'), florist=('k', 'KWIATY'), pet_store=('k', 'ZOOLOGICZNY'), travel_agency=('t', 'BIURO PODRÓŻY'), gym=('t', 'SIŁOWNIA'), dentist=('d', 'STOMATOLOG'), insurance_agency=('b', 'UBEZPIECZENIA'), bank=('b', 'BANK'), bakery=('g', 'PIEKARNIA'))
BAZ = dict(pharmacy_and_drug_store=('a', 'APTEKA'), vehicle_parts_store=('e', 'AUTO CZĘŚCI'), electronics_store=('e', 'ELEKTRONIKA'), sporting_goods_store=('e', 'SPORT'), flowers_and_gifts_store=('k', 'KWIATY'), animal_and_pet_store=('k', 'ZOOLOGICZNY'), dental_clinic=('d', 'STOMATOLOG'), bank_or_credit_union=('b', 'BANK'), gym=('t', 'SIŁOWNIA'), personal_care_and_beauty_store=('f', 'KOSMETYKI'))
GAS = dict(restaurant='RESTAURACJA', casual_eatery='BAR', bar='BAR', cafe='KAWIARNIA', coffee_shop='KAWIARNIA', fast_food_restaurant='BAR')
URZ = {'elementary_school', 'high_school', 'preschool', 'hospital', 'fire_station', 'police_station', 'hotel', 'library', 'government_office', 'community_center', 'museum'}
def zbierz(miejsca, budynki):
    """-> SZYLDY [(x, z, nazwa)], LOKALE [(x, z, rodzaj, napis)], FIRMY (wiaty W), do postawienia przy drodze [(rodzaj, marka, x, z, wysokość)]"""
    szy, lok, fir, slu = [], [], [], []; daszki = [(b['g'], b['g'].centroid) for b in budynki if b['class'] == 'roof' and 70 < b['g'].area < 1100 and b['g'].geom_type == 'Polygon']; bl = lambda l, x, z, r: any(abs(q[0] - x) < r and abs(q[1] - z) < r for q in l)
    for r in sorted(miejsca, key=lambda r: -(r.get('confidence') or 0)):
        n = ((r.get('names') or {}).get('primary') or '').strip(); pw = r.get('confidence') or 0; x, z = r['g'].centroid.x, r['g'].centroid.y; kat, tak = r.get('basic_category') or '', (r.get('taxonomy') or {}).get('primary') or ''; marka = ((r.get('brand') or {}).get('names') or {}).get('primary') or ''
        if not n or pw < .55 or kat == 'atm' or re.search(r'paczk|bankomat|planet cash|paczkomat|myjnia|autogaz', n, re.I): continue
        s = next((q for q in STACJE if kat == 'gas_station' and re.search(q[0], n + ' ' + marka, re.I)), None)
        if s:
            if bl([(f[2], f[3]) for f in slu], x, z, 70): continue
            d = min(daszki, key=lambda q: q[1].distance(r['g']), default=None); px, pz = x, z
            if d and d[1].distance(r['g']) < 75:
                c = np.array(d[0].minimum_rotated_rectangle.exterior.coords); u, v = c[1] - c[0], c[2] - c[1]; u, v = (u, v) if np.hypot(*u) > np.hypot(*v) else (v, u); a, b = np.hypot(*u), np.hypot(*v)
                if 8 < a < 60 and 5 < b < 26: px, pz = d[1].x, d[1].y; fir.append(['W', s[1], f'{px:.1f}', f'{pz:.1f}', f'{a:.1f}', f'{b:.1f}', f'{math.degrees(math.atan2(u[1], u[0])):.0f}'])
            slu.append(('C', s[1], px, pz, 6.5)); szy.append((x, z, s[2])); continue
        m = next((q for q in SIECI if re.search(q[0], n, re.I) or marka and re.search(q[0], marka, re.I)), None)
        if m and kat not in ('gas_station',):
            if any(q[2] == m[1] and abs(q[0] - x) < 60 and abs(q[1] - z) < 60 for q in szy): continue
            szy.append((x, z, m[1])); m[2] and slu.append(('M' if m[2] == 'mcdonalds' else 'T', m[2], x, z, 14 if m[2] == 'mcdonalds' else 5.5)); continue
        if kat in URZ and len(n) < 42 and pw > .7: n = re.sub(r'\s*(w|im\.) .*', '', n) if len(n) > 30 else n; bl(szy, x, z, 12) or szy.append((x, z, n)); continue
        k = ROD.get(tak) or BAZ.get(kat)
        if kat in GAS and pw > .7: czy = re.sub(r'\s*[-–|,(].*', '', n); k = ('g', czy if 2 < len(czy) < 19 and not re.search(r'[^\w\s\'&.]', czy) else 'PIZZERIA' if 'pizz' in n.lower() else GAS[kat])
        if not k or pw < .68 or any(abs(q[0] - x) < 25 and abs(q[1] - z) < 25 and q[3] == k[1] for q in lok): continue
        lok.append((x, z, *k))
    return szy, lok, fir, slu
