/*
 * Supprime des comptes Firebase : utilisateur Auth + profil Firestore et
 * toutes ses sous-collections (suppression récursive).
 *
 * Authentification (aucune clé JSON nécessaire) :
 *   gcloud auth application-default login
 * ou avec une clé de compte de service :
 *   $env:GOOGLE_APPLICATION_CREDENTIALS = 'scripts/serviceAccountKey.json'
 *
 * Utilisation :
 *   node scripts/delete-accounts.cjs --list
 *   node scripts/delete-accounts.cjs --users KipliTest
 *   node scripts/delete-accounts.cjs --users KipliTest --confirm
 */
const path = require('path');
const fs = require('fs');
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

function readEnvFile(key) {
  const files = ['.env.local', '.env.production', '.env.development', '.env'];

  for (const file of files) {
    const full = path.join(__dirname, '..', file);
    if (!fs.existsSync(full)) continue;

    const match = fs
      .readFileSync(full, 'utf8')
      .match(new RegExp('^' + key + '=(.*)$', 'm'));

    if (match) return match[1].trim().replace(/^["']|["']$/g, '');
  }

  return undefined;
}

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const valueOf = (flag) =>
  has(flag) ? args[args.indexOf(flag) + 1] : undefined;

const listOnly = has('--list');
const confirm = has('--confirm');
const targets = (valueOf('--users') ?? '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);

const projectId =
  process.env.FIREBASE_PROJECT_ID ?? readEnvFile('NEXT_PUBLIC_PROJECT_ID');

initializeApp({
  credential: applicationDefault(),
  ...(projectId ? { projectId } : {})
});

const auth = getAuth();
const db = getFirestore();

async function listUsers() {
  const { users } = await auth.listUsers(1000);

  console.log(`${users.length} compte(s) :\n`);

  for (const user of users)
    console.log(
      `${user.uid}  ${user.email ?? '(sans email)'}  ${user.displayName ?? ''}`
    );
}

/* Identifiant accepté : e-mail, uid, ou nom d'utilisateur de l'application. */
async function resolveUser(identifier) {
  if (identifier.includes('@')) return auth.getUserByEmail(identifier);

  try {
    return await auth.getUser(identifier);
  } catch {
    const snapshot = await db
      .collection('users')
      .where('username', '==', identifier)
      .limit(1)
      .get();

    if (snapshot.empty)
      throw new Error(`Aucun compte trouvé pour « ${identifier} »`);

    return auth.getUser(snapshot.docs[0].data().id);
  }
}

(async () => {
  if (listOnly) {
    await listUsers();
    return;
  }

  if (!targets.length) {
    console.log(
      'Aucun compte indiqué. Utilise --users pseudo1,pseudo2 (ou --list).'
    );
    process.exitCode = 1;
    return;
  }

  for (const target of targets) {
    try {
      const user = await resolveUser(target);

      console.log(`\n→ ${target} = ${user.email ?? ''} (${user.uid})`);

      if (!confirm) {
        console.log(
          `  (simulation) serait supprimé : utilisateur Auth + users/${user.uid} (récursif)`
        );
        continue;
      }

      await auth.deleteUser(user.uid);
      await db.recursiveDelete(db.collection('users').doc(user.uid));
      console.log('  supprimé.');
    } catch (error) {
      console.error(`  échec pour ${target} : ${error.message}`);
    }
  }

  if (confirm)
    console.log(
      '\nNote : les publications, statuts et messages de ces comptes ne sont pas supprimés automatiquement.'
    );
})();
