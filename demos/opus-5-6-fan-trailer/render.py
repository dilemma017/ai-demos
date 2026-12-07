"""Encode the procedural frames from opus.py as a silent H.264 film."""
import argparse
import subprocess

from opus import FPS, H, NF, W, frame, to_u8


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", help="Path to a new MP4 file")
    args = parser.parse_args()
    command = [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-n",
        "-f", "rawvideo", "-pixel_format", "rgb24", "-video_size", f"{W}x{H}",
        "-framerate", str(FPS), "-i", "pipe:0", "-an", "-c:v", "libx264",
        "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", args.output,
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        try:
            for index in range(NF):
                encoder.stdin.write(to_u8(frame(index)).tobytes())
        finally:
            encoder.stdin.close()
        if encoder.wait():
            raise SystemExit("FFmpeg failed to encode the film.")


if __name__ == "__main__":
    main()
