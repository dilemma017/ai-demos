from pathlib import Path
import io
import subprocess
import numpy as np
from PIL import Image

base = Path(__file__).parent
encoder = 'ffmpeg'
video = base / 'recreated.mp4'
partial = base / 'christmas-cut.mp4'
def load_frame(folder, frame):
    return (base / folder / f'{frame:04}.jpg').read_bytes()

def frame_bytes(frame, reveal):
    finished = load_frame('gpu-frames', frame)
    if not reveal or frame >= 43:
        return finished
    plain = load_frame('plain-frames', frame)
    if frame <= 10:
        return plain
    t = (frame - 10) / 33
    eased = t*t*(3-2*t)
    width = 60
    edge = -width + eased*(1920+2*width)
    gradient = np.uint8(255*np.clip((edge - np.arange(1920))/width + 0.5, 0, 1))
    mask = Image.fromarray(gradient.reshape((1,1920))).resize((1920,1080))
    with Image.open(io.BytesIO(finished)) as skin, Image.open(io.BytesIO(plain)) as model:
        result = Image.composite(skin, model, mask)
        buffer = io.BytesIO()
        result.save(buffer,format='JPEG',quality=97,subsampling=0)
        return buffer.getvalue()

sequence = [(f,False) for f in range(450,495)] + [(f,True) for f in range(450)]
audio = 'atempo=1.0909090909,volume=-19.3dB,apad,atrim=duration=16.5,afade=t=in:st=0:d=0.16,afade=t=out:st=16.38:d=0.12'
args = [str(encoder),'-v','error','-n','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0','-i',str(base/'music-18.wav'),'-map','0:v:0','-map','1:a:0','-vf','scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p','-af',audio,'-c:v','libx264','-preset','medium','-crf','16','-maxrate','12M','-bufsize','18M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-movflags','+faststart',str(partial)]
with subprocess.Popen(args,stdin=subprocess.PIPE) as process:
    for frame, reveal in sequence:
        process.stdin.write(frame_bytes(frame,reveal))
    process.stdin.close()
    if process.wait():
        raise RuntimeError('Encoding failed')
subprocess.run([str(encoder),'-v','error','-xerror','-i',str(partial),'-f','null','-'],check=True)
if video.exists():
    raise FileExistsError(video)
partial.rename(video)
print(str(video),video.stat().st_size)
