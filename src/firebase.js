import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { firebaseConfig, firebaseAtivo } from './firebaseConfig'

export { firebaseAtivo }

let app = null
let auth = null
let db = null

if (firebaseAtivo) {
  app = initializeApp(firebaseConfig)
  auth = getAuth(app)
  db = getFirestore(app)
}

export { auth, db }

// Chama o callback sempre que o estado de login mudar: com o usuário (logado)
// ou com null (deslogado). Usado pelo App para decidir entre mostrar a tela
// de login ou o sistema.
export function aoMudarAutenticacao(callback) {
  if (!firebaseAtivo) {
    callback(null)
    return () => {}
  }
  return onAuthStateChanged(auth, callback)
}

export function entrar(email, senha) {
  return signInWithEmailAndPassword(auth, email, senha)
}

export function entrarComGoogle() {
  const provedor = new GoogleAuthProvider()
  provedor.setCustomParameters({ prompt: 'select_account' })
  auth.languageCode = 'pt-BR'
  return signInWithPopup(auth, provedor)
}

export function sair() {
  return signOut(auth)
}
