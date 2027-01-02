import re,sys
A='assets/engines/forced-induction/'; ej=open(A+'subaru_ej25_twin_scroll_turbo.mr').read(); td=open(A+'diesel_2_0_common_rail_vgt.mr').read(); O=sys.argv[1]+'/'
def z(s,*L):
    for a,b in L:
        assert s.count(a)>=1,a; s=s.replace(a,b)
    return s
def benz(n,nazwa,bore,stroke,red,cr,prim,tube,rura,ir,boost,turbo=True,kom=60,tw='true',bov='recirculating',lob=(232,236)):
    import math; V=math.pi*bore*bore/4*stroke/1000; cc=V/(cr-1)
    s=z(ej,('name: "Subaru EJ25 Turbo"',f'name: "{nazwa}"'),('redline: 6500',f'redline: {red}'),('label stroke(79 *',f'label stroke({stroke} *'),('label bore(99.5 *',f'label bore({bore} *'),
     ('input chamber_volume: 85.3',f'input chamber_volume: {cc+12:.1f}'),('primary_tube_length: 40.0 * units.inch',f'primary_tube_length: {tube} * units.mm'),('length: 500 * units.mm,\n        audio',f'length: {rura} * units.mm,\n        audio'),
     ('ir_lib.minimal_muffling_02','ir_lib.'+ir),('rev_limit: 6800',f'rev_limit: {red+150}'),('limiter_duration: 0.16','limiter_duration: 0.08'),('boost: 14.0',f'boost: {boost}'),('compressor_diameter: 60',f'compressor_diameter: {kom}'),('twin_scroll: true','twin_scroll: '+tw),('blowoff_type: "atmospheric"',f'blowoff_type: "{bov}"'),
     ('duration_at_50_thou: 232',f'duration_at_50_thou: {lob[0]}'),('duration_at_50_thou: 236',f'duration_at_50_thou: {lob[1]}'))
    it=iter(prim); s=re.sub(r'primary_length: [\d.]+ \* units\.inch',lambda m:f'primary_length: {next(it)} * units.mm',s)
    if not turbo: i=s.index('    // Forced induction'); j=s.index('engine.add_forced_induction(turbo)')+len('engine.add_forced_induction(turbo)'); s=s[:i]+s[j:]
    open(O+n+'.mr','w').write(s)
# długości rur kolektora w kolejności cylindrów: 2.5 ma nierówne (stąd bulgot), twin scroll S208 i FA20 równe
I=sys.argv[2] if len(sys.argv)>2 else 'mild_exhaust_0'
benz('ej25','EJ257 2.5 turbo',99.5,79,6700,8.2,(150,620,260,760),420,2600,I,14,tw='false',bov='recirculating')
benz('s208','EJ207 2.0 twin scroll',92,75,8000,8.0,(330,360,345,370),380,2400,I,19,kom=58,lob=(240,240))
benz('fa20','FA20DIT 2.0',86,86,6500,10.6,(300,350,310,360),340,2700,I,15.5,kom=54,lob=(222,224))
benz('eb240','2.0 EcoBoost',87.5,83.1,6500,9.3,(110,100,100,110),300,3000,I,17,kom=52,tw='false',lob=(220,224))
benz('eb160','1.5 EcoBoost',79,76.4,6500,10,(70,60,60,70),260,3200,I,14,kom=44,tw='false',lob=(214,216))
benz('hev','2.0 Atkinson',87.5,83.1,6000,12.3,(330,310,310,330),420,3300,I,0,turbo=False,lob=(236,214))
D=lambda n,nazwa,*L: open(O+n+'.mr','w').write(z(td,('name: "2.0 common rail turbodiesel I4 (variable geometry turbo)"',f'name: "{nazwa}"'),('bore(81.0','bore(84.0'),('stroke(95.5','stroke(90.0'),*L))
D('td150','2.0 TDCi 150',('redline: 4500','redline: 3800')); D('td210','2.0 TDCi Biturbo',('redline: 4500','redline: 4000'),('boost: 120','boost: 175'),('compressor_diameter: 46','compressor_diameter: 50'),('idle_speed: 800','idle_speed: 790'),('length: 2500.0','length: 2200.0'))
