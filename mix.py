"""Balance the separately baked daylight and lamp light. usage: mix.py [day] [lamps]"""
import sys, shutil, numpy as np
day, lamps = (float(v) for v in (sys.argv[1:3] + ['1', '1'][len(sys.argv) - 1:]))
for name in ('lightmap', 'probes'):
    a, b = (np.fromfile(f'build/{s}/{name}.bin', np.float32) for s in ('day', 'lamps'))
    (a * day + b * lamps).astype(np.float32).tofile(f'{name}.bin')
    shutil.copy(f'build/day/{name}.json', f'{name}.json')
print('mixed', day, lamps)
