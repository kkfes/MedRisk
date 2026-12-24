import PhotoWorker from './worker?worker'

export function createPhotoWorker(): Worker {
  return new PhotoWorker()
}
