"""Recover the completed GOPs of an interrupted Blender MP4 render."""

from pathlib import Path
import sys


def recover(partial, completed_segment, count, output):
    reference = Path(completed_segment).read_bytes()
    avcc = reference.index(b"avcC") + 4
    configuration = reference[avcc:]
    assert configuration[0] == 1 and configuration[4] & 3 == 3
    offset = 6
    units = []
    for length in (configuration[5] & 31, None):
        if length is None:
            length = configuration[offset]
            offset += 1
        for _ in range(length):
            size = int.from_bytes(configuration[offset:offset+2], "big")
            units.append(configuration[offset+2:offset+2+size])
            offset += 2+size
    video = Path(partial).read_bytes()
    offset = video.index(b"mdat") + 4
    pictures = 0
    while offset+4 < len(video):
        size = int.from_bytes(video[offset:offset+4],"big")
        end = offset+4+size
        if not size or end > len(video):
            break
        unit = video[offset+4:end]
        kind = unit[0] & 31
        if kind in (1,5):
            if pictures == count:
                assert kind == 5, "Recovery must stop on a closed GOP boundary."
                break
            pictures += 1
        units.append(unit)
        offset = end
    assert pictures == count
    Path(output).write_bytes(b"".join(b"\x00\x00\x00\x01"+unit for unit in units))


if __name__ == "__main__":
    partial, reference, count, output = sys.argv[1:]
    recover(partial, reference, int(count), output)
