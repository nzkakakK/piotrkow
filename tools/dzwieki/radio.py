#!/usr/bin/env python3
"""Utwory radia z nagrań CC0 (Freesound): python3 radio.py <katalog z id.mp3>. Wyrównuje głośność, przycina ciszę, zapisuje assets/radio i src/radio.json"""
import sys, os, json, re, subprocess
from concurrent.futures import ThreadPoolExecutor
S, R = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); O = os.path.join(R, 'assets/radio'); os.makedirs(O, exist_ok=True)
ST = [('Trybunał Rock', '88,4', 'gitary', [(607381, 'Rock Song 13', 'bainmack'), (684875, 'Compressed Rock', 'Seth_Makes_Sounds'), (693602, 'Rock Song 32', 'bainmack'), (654048, 'RockPunk', 'Greenbird11'), (581557, 'Rock Song 9', 'bainmack'), (679186, 'Punk Rock 31', 'bainmack')]),
 ('Nocny Kurs', '93,7', 'syntezatory i elektronika', [(515778, 'Retro Wave', 'JackyLaCracotte'), (789408, 'Cruising Road', 'SG80_MED1A'), (678272, 'Dance Song 29', 'bainmack'), (683200, '101 bpm Fonk', 'itinerantmonk108')]),
 ('Fala Bugaj', '97,1', 'pop i lekkie granie', [(660452, 'Free Commercial Song', 'Seth_Makes_Sounds'), (579700, 'Jazz Song 7', 'bainmack'), (722428, 'Fun Little Happy Song', 'Seth_Makes_Sounds'), (736465, 'Slapdash', 'MadGravityStudio')]),
 ('Blok FM', '101,9', 'hip-hop', [(790926, 'Lullaby', 'kontraamusic'), (672038, 'Soul Beat', 'Seth_Makes_Sounds'), (791244, 'SikuDayo', 'kontraamusic'), (790942, 'Over Loaded', 'kontraamusic'), (790954, 'Outside The Box', 'kontraamusic'), (790933, 'Reminder', 'kontraamusic')]),
 ('Spokojna', '105,2', 'lo-fi i chill', [(685302, 'Real Chill Beat', 'Seth_Makes_Sounds'), (595788, 'Old Car Lo-Fi', 'szegvari'), (664145, 'Lofi Beat 70', 'Seth_Makes_Sounds'), (795418, 'Quiet Night', 'ZhuFengQue'), (686644, 'Chance', 'Seth_Makes_Sounds'), (843428, 'Nostalgic Mall', 'NotMeat2020')])]
def f(*a): return subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-y', *a], capture_output=True, text=True).stderr
def jeden(i):
    c = 'silenceremove=start_periods=1:start_threshold=-50dB'; m = json.loads(re.search(r'\{[^{}]*\}\s*$', f('-i', f'{S}/{i}.mp3', '-af', c + ',loudnorm=I=-16:TP=-1.5:print_format=json', '-f', 'null', '-').strip())[0])
    f('-i', f'{S}/{i}.mp3', '-map_metadata', '-1', '-vn', '-af', c + f',loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={m["input_i"]}:measured_TP={m["input_tp"]}:measured_LRA={m["input_lra"]}:measured_thresh={m["input_thresh"]},afade=t=in:d=0.05', '-ar', '44100', '-b:a', '112k', f'{O}/{i}.mp3')
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{O}/{i}.mp3'], capture_output=True, text=True).stdout); v = f('-i', f'{O}/{i}.mp3', '-af', 'ebur128,silencedetect=n=-45dB:d=2.5', '-f', 'null', '-')
    return i, round(d, 2), re.findall(r'I:\s+(-?[\d.]+)', v)[-1], len(re.findall('silence_start', v)), m['input_i']
with ThreadPoolExecutor(3) as p: W = {r[0]: r for r in p.map(jeden, [u[0] for s in ST for u in s[3]])}
for r in W.values(): print(*r)
json.dump([{'n': n, 'f': c, 'o': o, 'u': [{'p': f'{i}.mp3', 't': t, 'a': a, 'd': W[i][1]} for i, t, a in u]} for n, c, o, u in ST], open(os.path.join(R, 'src/radio.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
