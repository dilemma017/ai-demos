"""Synthesize felt keys, bowed strings and wooden chess-piece foley."""

import json
from pathlib import Path
import wave

import numpy as np

from game import FPS, FRAMES, events

ROOT = Path(__file__).resolve().parent
RATE = 48000
LENGTH = RATE * FRAMES // FPS
RNG = np.random.default_rng(1858)
MUSIC = np.zeros((LENGTH, 2))
FOLEY = np.zeros_like(MUSIC)


def times(seconds):
    return np.arange(int(seconds*RATE))/RATE


def hz(note):
    return 440*2**((note-69)/12)


def place(bus, start, signal, gain, pan=0):
    first = round(start*RATE)
    size = min(len(signal), LENGTH-first)
    if size <= 0:
        return
    theta = (pan+1)*np.pi/4
    bus[first:first+size] += signal[:size,None] * gain * np.array([np.cos(theta),np.sin(theta)])


def felt(start, note, velocity, pan=0, sustain=2.6):
    t = times(sustain)
    freq = hz(note)
    envelope = (1-np.exp(-t/.009))*np.exp(-t/(.7+velocity*2.9))
    envelope *= np.minimum(1,(sustain-t)*8)
    s = np.zeros_like(t)
    for i,weight in enumerate([1,.35,.19,.073,.050,.027,.013],1):
        rate = freq*i*(1+.00016*i*i)
        a = np.sin(t*rate*2*np.pi + .37*i)
        b = np.sin(t*rate*2*np.pi*(1.00088+.000055*i) + .6+.59*i)
        s += weight * (.57*a+.43*b)*np.exp(-t*(i-1)*(.50-.95*velocity))
    strike = np.diff(RNG.normal(0,1,len(t)+1)) * np.exp(-t/.014)*(1-np.exp(-t/.002))
    place(MUSIC,start,(s+.013*strike)*envelope,velocity,pan)


def bowed(start, note, seconds, gain, pan, tremolo=0, attack=.82, release=.9):
    t = times(seconds)
    f = hz(note)
    vibrato = np.sin(t*2*np.pi*(4.4 + .028*note)+note) * .15
    bend = .16*np.sin(t*2*np.pi*.25+note+.8)
    phase = t*f*2*np.pi+vibrato+bend
    sound = np.zeros_like(t)
    for i,w in enumerate([1,.51,.31,.156,.083,.051,.036,.016],1):
        sound += w*np.sin(phase*i + .83*i*i + .12*np.sin(t*(2.2+.27*i)))/1.41
    envelope = np.sin(np.minimum(1,t/attack)*np.pi/2)**2
    envelope *= np.sin(np.minimum(1,(seconds-t)/release)*np.pi/2)**2
    flutter = 1 + .07*np.sin(2*np.pi*t*.83+note) + tremolo*np.sin(2*np.pi*t*6.4+note)
    place(MUSIC,start,sound*envelope*flutter,gain,pan)


def chamber_score():
    # D minor, with the open fifth returning after the queen sacrifice.
    opening = [
        (.18,50,.046),(.47,57,.036),(.96,64,.046),(1.48,65,.053),(2.15,62,.045),(2.83,57,.038),
        (3.45,46,.049),(3.79,53,.033),(4.20,60,.038),(4.56,64,.049),(5.14,62,.050),(5.74,57,.035),
        (6.09,43,.053),(6.39,50,.039),(6.84,58,.043),(7.36,62,.053),(8.00,64,.050),(8.35,60,.039),
        (8.77,45,.050),(9.05,52,.041),(9.48,57,.044),(9.95,61,.054),(10.35,64,.048),(10.81,67,.046),
        (11.24,50,.060),(11.64,57,.037),(12.04,65,.053),(12.63,69,.051),(13.16,65,.047),(13.50,64,.040),
        (13.88,46,.049),(14.14,57,.044),(14.56,62,.055),(14.95,65,.057),
    ]
    for i,(t,n,v) in enumerate(opening):
        felt(t,n,v, -.22 if n<55 else .10 + .09*np.sin(i*.5),2.8)
    for start, duration, notes in [
        (.4,3.25,[38,57]),(3.42,2.9,[34,53]),(6.02,2.8,[31,58]),
        (8.61,2.8,[33,55]),(11.0,3.06,[38,57]),(13.68,2.1,[34,53]),
    ]:
        for j,n in enumerate(notes):
            bowed(start+j*.09,n,duration,.017+.005*j,(-.45,.44)[j])
    cells = [
        (15.28,.46,[43,50,55,58,62,65]), (16.74,.405,[42,54,57,60,64,66]),
        (17.98,.378,[41,53,57,62,65,69]), (19.19,.337,[40,52,58,62,64,70]),
        (20.29,.305,[39,51,55,60,63,67]), (21.35,.28,[38,50,57,62,65,69]),
        (22.42,.249,[33,45,52,58,61,64]), (23.43,.203,[33,45,55,58,61,69]),
    ]
    for i,(start,gap,notes) in enumerate(cells):
        for j,ix in enumerate((0,2,3,1,4,2,5,3)):
            t = start+gap*.5*j
            if t < 24.55:
                v = .050 + .002*i + (.009 if j in (0,4,6) else 0)
                felt(t,notes[ix],v,-.22 if ix<=1 else .18,sustain=1.55)
        bowed(start,notes[0]-12,1.75,.032+.004*i,-.44,.08+.045*i,.23,.43)
        bowed(start+.05,notes[3],1.56,.029+.005*i,.43,.15+.052*i,.32,.49)
    t = np.arange(LENGTH)/RATE
    # Release the tension just before mate, then give the final chord room to decay.
    dip = 1 - .91*np.clip((t-24.32)/.54,0,1)*np.clip((25.09-t)/.14,0,1)
    MUSIC[:] *= dip[:,None]
    for j,(n,v) in enumerate([(38,.091),(45,.063),(50,.059),(57,.053),(64,.046),(65,.037),(69,.035)]):
        felt(25.075+j*.039,n,v,(j-3)*.105,sustain=4.65-j*.03)
    bowed(25.16,38,4.59,.062,-.40,.035,.48,2.24)
    bowed(25.24,57,4.46,.033,.48,.03,.75,2.47)
    felt(26.74,74,.025,.13,2.86)


def wood(start, weight, strength, pan, softened=False):
    t = times(.21)
    stiffness = (1.07-.32*weight)*RNG.uniform(.95,1.07)
    body = np.zeros_like(t)
    for f,v,decay in [(184,.81,.028),(330,.57,.017),(700,.27,.010),(1470,.13,.007),(2970,.09,.004)]:
        body += v*np.sin(2*np.pi*t*f*stiffness)*np.exp(-t/decay)
    noise = RNG.normal(0,1,len(t)+1)
    noise = (.51*noise[1:]+.23*noise[:-1]) * np.exp(-t/(.004 if softened else .0027))
    s = (.60*body+(.20 if softened else .32)*noise)*(1-np.exp(-t/.0008))
    place(FOLEY,start,s,strength,pan)


def brush(start, duration, strength, pan):
    t = times(duration)
    n = RNG.normal(0,1,len(t))
    s = np.convolve(n,np.hanning(25)/6, mode="same")-.14*n
    place(FOLEY,start,s*np.sin(np.pi*t/duration)**3,strength,pan)


def check_note(start, mate, pan):
    t = times(.78 if not mate else 1.40)
    tones = [(523.25,.23),(783.99,.44),(1046.5,.20)] if not mate else [(146.83,.78),(293.66,.53),(587.32,.48)]
    signal = sum(a*np.sin(2*np.pi*t*f+.21)*np.exp(-t*(3+f/350)) for f,a in tones)
    signal *= (1-np.exp(-t/.021))*np.clip(1-t/t[-1],0,1)
    place(FOLEY,start,signal,.036 if not mate else .073,pan)


def board_sounds(moves):
    weights = {"P":.20,"N":.44,"B":.46,"R":.63,"Q":.79,"K":.87}
    for m in moves:
        start, land = m["start"]/FPS,m["frame"]/FPS
        pan = (m["dst"][0]-3.5)*.095
        weight = weights[m["piece"].upper()]
        wood(start+.017,weight,.021, (m["src"][0]-3.5)*.087,True)
        brush(start+.017,.068,.017,pan)
        if m["victim"]:
            wood(start+.108,.50,.036,pan,True)
            brush(land-.17,.16,.019,pan)
        if m["rook"]:
            wood(land+.033,.64,.142,-.08)
        impact = .15+.064*weight+(.047 if m["victim"] else 0)+(.073 if m["mate"] else 0)
        wood(land,weight,impact,pan)
        if m["check"]:
            check_note(land+.036,m["mate"],(m["check"][0]-3.5)*.12)
    for move, frame, x in json.loads((ROOT/"capture_taps.json").read_text()):
        if moves[move-1]["victim"] is not None:
            wood(frame/FPS,.62,.069,np.sign(x)*.61,True)
    for f,w,a in [(774,.42,.031),(782,.46,.027),(793,.65,.045),(800,.96,.234),
                  (804,.52,.097),(810,.38,.043),(816,.35,.017)]:
        wood(f/FPS,w,a,.064,True)
    brush(799/FPS,.25,.063,.050)


def room(dry, reflections):
    wet = dry.copy()
    for delay, gain, side in reflections:
        samples = round(delay*RATE)
        wet[samples:] += dry[:-samples,::-1 if side else 1]*gain
    return wet


def main():
    chamber_score()
    board_sounds(events())
    music = room(MUSIC,[(.031,.11,True),(.053,.12,False),(.087,.085,True),
                        (.137,.072,True),(.183,.056,False),(.278,.032,True),(.412,.018,True)])
    foley = room(FOLEY,[(.021,.078,True),(.044,.066,False),(.079,.041,True),(.137,.020,False)])
    mix = .81*music + .80*foley
    end = np.linspace(1,0,RATE//2)
    mix[-len(end):] *= end[:,None]**2
    mix[:600] *= np.linspace(0,1,600)[:,None]
    with wave.open(str(ROOT/"chamber-mix.wav"),"wb") as output:
        output.setnchannels(2)
        output.setsampwidth(2)
        output.setframerate(RATE)
        output.writeframes((np.tanh(mix)*32767).astype("<i2").tobytes())


if __name__ == "__main__":
    main()
