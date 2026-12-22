#!/usr/bin/env python3
"""Recorded-sounding effects from ElevenLabs text-to-sound. Spends credits (40 per second): only makes files that are missing.
usage: sfx.py name [name…] | all      key: ~/.elevenlabs.env"""
import sys,os,json
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from elevenlabs import call,balance
HERE=os.path.dirname(os.path.abspath(__file__));DRY=' Dry, unmusical, realistic field recording. No ringing, no bell, no chime, no music.'
L={ # name: (seconds, text, prompt influence, loop)
'blast':(4,'Electrical power transformer on a pole explodes in a snowstorm: violent arc flash bang, deep thump, then crackling sizzling electric arcs and falling sparks.',.5,0),
'signoff':(4,'A big steel shop sign is wrenched off a wooden roof by a storm: wood splintering, bolts snapping one after another, sheet metal buckling and tearing loose.',.5,0),
'pole':(2.5,'A heavy flat steel sign frame slams into a wooden utility pole: one huge dull crunching impact, thin metal crumpling, wood cracking.',.6,0),
'neon':(2,'Thin glass neon tubes burst and crumble, short brittle crunch of thin glass breaking on impact, bits falling into snow.',.6,0),
'ripoff':(3,'Corrugated iron roof sheet ripped off its rafters by hurricane wind: nails squeal and pop, metal tears, the sheet flutters away.',.5,0),
'flap':(6,'Loose corrugated iron sheet flapping and banging violently on a wooden roof in a blizzard, irregular dull clatter, continuous.',.5,0),
'snowland':(3,'Several pieces of crumpled sheet metal and debris thrown by wind land one after another in deep snow, muffled heavy thuds, soft crunch.',.6,0),
'wreck':(3,'Heavy crumpled steel wreckage crashes onto concrete, one big dull crash, then scrapes and slides to a stop.',.6,0),
'timber':(5,'Large wooden roof beams straining, creaking, then cracking and splitting under huge wind load, deep timber snaps.',.5,0),
'collapse':(3.5,'A big wooden canopy roof with tin sheets collapses and crashes on the ground, heavy low rumble, splintering timber, debris.',.5,0),
'booth':(2.5,'A glass and aluminium phone booth is knocked over by the wind and smashes on the ground, glass panes shattering, dull metal crunch.',.6,0),
'drum':(3,'Heavy full oil drum falls into snow with a dull hollow thud, bounces once and rolls, muffled.',.6,0),
'truckdrag':(4,'An old pickup truck is dragged sideways and lifted by a tornado: tyres scraping on ice, suspension creaking, car body panels groaning and buckling.',.5,0),
'truckcrash':(3.5,'A pickup truck thrown by a tornado smashes through a shop front right at the listener: enormous car crash, crushing metal, breaking wood and glass, very loud and close.',.5,0),
'flyby':(2,'A huge heavy piece of roof flies very close overhead in a storm, deep fast air whoosh passing by.',.6,0),
'planks':(3,'Dry wooden planks breaking, several separate short snaps and cracks, close.',.6,0),
'door':(5,'Old wooden shop door with glass panes shaking and rattling violently in its frame from storm wind outside, latch jumping, heard from inside a small room, continuous.',.5,0),
'blizzard':(15,'Violent blizzard wind heard by a person standing outside in deep snow, strong gusts roaring, driven snow hissing against a nylon hood. No tonal whistle.',.5,1),
'steps':(8,'Slow heavy footsteps of one person in winter boots walking through deep crusty snow, crunch and compress, close perspective, no wind.',.6,0),
# second takes: the first 'signoff' and 'timber' came out as a regular ratchet, 'blast' had no bang, 'flyby' sang
'blast2':(2.5,'One sudden very loud electrical explosion outdoors, sharp bang with a low boom that rolls away over open land.',.5,0),
'signoff2':(3,'Metal shop sign torn off a building: one long irregular screech of tearing sheet metal, then a loud snap as it breaks free.',.4,0),
'timber2':(3,'A thick wooden beam creaks slowly under load and then breaks with one loud crack and splinters.',.4,0),
'strain':(3,'Low irregular creaking and groaning of a large rusty steel structure under heavy strain, close.',.4,0),
'flyby2':(1.5,'Fast heavy whoosh of a big object passing close to the head, pure air noise.',.5,0)}
def make(n):
    s,t,pi,loop=L[n];o=f'{HERE}/sfx/{n}.mp3'
    if os.path.exists(o):return n,'exists'
    fmt='mp3_44100_192';b={'text':t+(DRY if n not in('blizzard','steps','flyby') else ' Realistic field recording, no music.'),'duration_seconds':s,'prompt_influence':pi,'loop':bool(loop),'model_id':'eleven_text_to_sound_v2'}
    c,e=call('/v1/sound-generation?output_format='+fmt,b,o+'.part')
    if c.strip()!='200':
        m=open(o+'.part','rb').read(400).decode('utf8','replace') if os.path.exists(o+'.part') else e;os.path.exists(o+'.part') and os.remove(o+'.part');return n,c+' '+m
    os.rename(o+'.part',o);return n,'ok'
if __name__=='__main__':
    want=list(L) if sys.argv[1:]==['all'] else sys.argv[1:];print('credits for this list:',round(sum(L[n][0] for n in want if not os.path.exists(f'{HERE}/sfx/{n}.mp3'))*40));print(balance())
    with ThreadPoolExecutor(3) as p:
        for r in p.map(make,want):print(*r)
    print(balance())
