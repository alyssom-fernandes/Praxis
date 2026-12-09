// O Storage vem sob demanda (js/firebase.js, armazenamento()). Gerado junto
// com o principal, ele reaproveita o mesmo núcleo do Firebase (o pedaço
// comum): com uma cópia própria do núcleo, o getStorage não acharia o app
export { getStorage, ref, uploadBytes, getDownloadURL, deleteObject, connectStorageEmulator } from 'firebase/storage'
