import re,sys
W=sys.argv[1]+'/'; r=lambda n:open(W+n+'.mr').read()
def zap(n,s): open(W+n+'.mr','w').write(s)
def d(z,n,cn,inj,extra=()):
    s=r(z); s=s.replace('combustion_noise: 1.0',f'combustion_noise: {cn}').replace('injector_noise: 1.0',f'injector_noise: {inj}')
    for a,b in extra: assert a in s,a; s=s.replace(a,b)
    zap(n,s)
d('td150','td_a',5,4); d('td150','td_b',2.5,1.5,[('length: 2500.0','length: 3200.0'),('primary_tube_length: 500.0','primary_tube_length: 320.0')])
s=r('eb240'); zap('eb_a',s.replace('ir_lib.mild_exhaust_0','ir_lib.minimal_muffling_01')); zap('eb_b',s.replace('ir_lib.mild_exhaust_0','ir_lib.sharp_0').replace('primary_tube_length: 300','primary_tube_length: 520').replace('audio_volume: 0.5 * 0.02','audio_volume: 0.5 * 0.2'))
