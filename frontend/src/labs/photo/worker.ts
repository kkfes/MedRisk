import * as ort from 'onnxruntime-web/wasm'
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import type { Picture } from './image'
import charactersText from './models/characters.txt?raw'
import detection from './models/detection.onnx?url'
import recognition from './models/recognition.onnx?url'
import { readPicture, type Model } from './readPicture'

export type PhotoAnswer = { progress: number } | { lines: string[] } | { failed: true }

// Everything comes from the site itself. Several threads would need special headers.
ort.env.wasm.wasmPaths = { wasm }
ort.env.wasm.numThreads = 1

async function load(url: string): Promise<Model> {
  const session = await ort.InferenceSession.create(url)
  return async (data, width, height) => {
    const input = new ort.Tensor('float32', data, [1, 3, height, width])
    const output = (await session.run({ [session.inputNames[0]]: input }))[session.outputNames[0]]
    return { data: output.data as Float32Array, dims: output.dims }
  }
}

let models: Promise<{ detection: Model; recognition: Model; characters: string[] }> | null = null

async function loadModels() {
  const [find, read] = await Promise.all([load(detection), load(recognition)])
  return { detection: find, recognition: read, characters: charactersText.split('\n') }
}

const answer = (message: PhotoAnswer) => self.postMessage(message)

self.onmessage = async ({ data: picture }: MessageEvent<Picture>) => {
  try {
    models ??= loadModels()
    answer({ lines: await readPicture(picture, await models, (progress) => answer({ progress })) })
  } catch {
    answer({ failed: true })
  }
}
