const path = require('node:path')
const { execFileSync } = require('node:child_process')

// Keep both encoded streams and add the BT.709 tags to the bitstream and container.
execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', [
  '-n', '-nostdin', '-hide_banner', '-loglevel', 'error',
  '-i', 'Cathedral-of-Tides.mp4', '-map', '0', '-c', 'copy',
  '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0',
  '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
  '-movflags', '+faststart+write_colr', 'Cathedral-of-Tides-4K60.mp4'
], { cwd: path.join(__dirname, '../out'), stdio: 'inherit' })
