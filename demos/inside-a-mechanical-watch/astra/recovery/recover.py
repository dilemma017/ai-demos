import datetime
import json
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
BLENDER = "blender"
FINAL = ROOT / "Calibre Nocturne.mp4"
RECORD = HERE / "RECOVERY.txt"


def record(s):
    with RECORD.open("a", encoding="utf-8") as f:
        print(datetime.datetime.now().isoformat(timespec="seconds"), s, file=f)
    print(s, flush=True)


def run():
    RECORD.touch(exist_ok=False)
    record("Recovery attempt 01, separate from the original single-pass run. No retries.")
    scene = ROOT / "Nocturne.blend"
    audio = ROOT / "Nocturne-stereo.wav"
    assert scene.is_file() and audio.is_file() and not FINAL.exists()
    orig = ROOT / "frames"
    first = next(i for i in range(600) if not (orig / f"frame_{i:04}.jpg").exists())
    assert first == 113 and len(list(orig.glob("frame_*.jpg"))) == first
    record(f"Original frames 0000-0112, {scene.name}, and {audio.name} are read-only inputs. First missing: {first}.")
    record("Cycles CUDA; persistent data off; fresh process every 40 frames. Saved camera, geometry, samples, denoiser and color settings retained.")
    for start in range(first, 600, 40):
        end = min(start + 39, 599)
        with (HERE / f"cycles-{start:04}-{end:04}.log").open("xb") as log:
            subprocess.run([BLENDER, "-b", "--factory-startup", scene, "--python-exit-code", "1",
                            "-P", HERE / "render_range.py", "--", str(start), str(end)],
                           stdout=log, stderr=subprocess.STDOUT, check=True)
        assert all((HERE / "frames" / f"frame_{i:04}.jpg").stat().st_size > 0 for i in range(start, end+1))
        record(f"Rendered {start:04}-{end:04}.")
    with (HERE / "assembly.log").open("xb") as log:
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "warning", "-n",
                        "-framerate", "30", "-start_number", "0", "-i", orig / "frame_%04d.jpg",
                        "-framerate", "30", "-start_number", str(first), "-i", HERE / "frames" / "frame_%04d.jpg",
                        "-i", audio, "-filter_complex",
                        "[0:v][1:v]concat=n=2:v=1:a=0,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]",
                        "-map", "[v]", "-map", "2:a:0", "-r", "30", "-c:v", "libx264",
                        "-preset", "medium", "-crf", "17", "-colorspace", "bt709", "-color_trc", "bt709",
                        "-color_primaries", "bt709", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart",
                        FINAL], stdout=log, stderr=subprocess.STDOUT, check=True)
    data = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_streams",
                                                "-show_format", "-of", "json", FINAL]))
    v, a = data["streams"]
    assert (v["width"], v["height"], v["avg_frame_rate"], v["nb_frames"]) == (1920, 1080, "30/1", "600")
    assert a["codec_name"] == "aac" and a["channels"] == 2 and abs(float(a["duration"])-20)<.001
    assert abs(float(data["format"]["duration"])-20)<.001
    record(f"SUCCESS: {FINAL}; 1920x1080, 600 frames, 30 fps, 20.000 s, stereo AAC.")


if __name__ == "__main__":
    try:
        run()
    except Exception as exc:
        record("STOPPED: " + repr(exc))
        raise
