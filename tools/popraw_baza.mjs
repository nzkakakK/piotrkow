// Czy prywatne kafle powstały z obecnych publicznych: sh tools/popraw.sh --sprawdz. Pilnuje też, żeby w publicznych nie było śladu poprawek ze zdjęć
import fs from 'fs'; import zlib from 'zlib'; import { createHash } from 'crypto';
const P = process.env.PRYW + '/mapa/c/', K = 'data/c/', W = f => { const b = zlib.gunzipSync(fs.readFileSync(f)); return JSON.parse(b.toString('utf8', 4, 4 + b.readUInt32LE(0))).W; }; let zle = 0;
for (const n of fs.readdirSync(P).filter(f => f.endsWith('.bin'))) { const w = W(P + n), s = createHash('sha1').update(fs.readFileSync(K + n)).digest('hex').slice(0, 12), ok = w.baza === s; if (!ok) zle++; console.log(n, (w.popr || []).join(', '), ok ? 'aktualny' : 'publiczny kafel się zmienił: sh tools/popraw.sh --od-nowa'); }
for (const n of fs.readdirSync(K).filter(f => f.endsWith('.bin'))) if (W(K + n).popr) { zle++; console.log('PUBLICZNY kafel z poprawkami ze zdjęć:', n); }
console.log(zle ? `do poprawy: ${zle}` : 'wszystko w porządku'); process.exitCode = zle ? 1 : 0;
