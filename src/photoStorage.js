const DB_NAME = 'health-journal.photos'
const STORE_NAME = 'photos'
const DB_VERSION = 1

const openDatabase = () =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

const withStore = async (mode, action) => {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode)
    const store = transaction.objectStore(STORE_NAME)
    const result = action(store)
    transaction.oncomplete = () => resolve(result?.result)
    transaction.onerror = () => reject(transaction.error)
  })
}

export const saveLocalPhoto = async (photo) => {
  await withStore('readwrite', (store) => store.put(photo))
}

export const getLocalPhotos = async () => {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly')
    const request = transaction.objectStore(STORE_NAME).getAll()
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export const deleteLocalPhotosByNote = async (noteId) => {
  const photos = await getLocalPhotos()
  await withStore('readwrite', (store) => {
    photos
      .filter((photo) => photo.noteId === noteId)
      .forEach((photo) => store.delete(photo.id))
  })
}
