function download(blob, filename) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export class ExportManager {
  json(data, filename) {
    download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), filename)
  }

  png(canvas, filename) {
    canvas.toBlob((blob) => blob && download(blob, filename), 'image/png')
  }

  async webm(canvas, frames, drawFrame, fps, filename) {
    if (!canvas.captureStream || !window.MediaRecorder) {
      throw new Error('WebM export is not supported by this browser.')
    }

    const stream = canvas.captureStream(fps)
    const recorder = new MediaRecorder(stream)
    const chunks = []
    recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data)
    const stopped = new Promise((resolve) => (recorder.onstop = resolve))
    recorder.start()

    for (const frame of frames) {
      drawFrame(frame)
      await new Promise((resolve) => setTimeout(resolve, 1000 / fps))
    }

    recorder.stop()
    await stopped
    download(new Blob(chunks, { type: 'video/webm' }), filename)
  }
}
