/* Reconstitue le profil Firestore d'un compte supprimé par erreur.
 * Usage : node scripts/restore-antton.cjs
 */
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

initializeApp({ credential: applicationDefault(), projectId: 'mont2-tweet' });

const db = getFirestore();

const UID = 'SKc53MO6A2MLqporlTjiuUzuQHA2';
const USERNAME = 'Craftton_123';

(async () => {
  const taken = await db
    .collection('users')
    .where('username', '==', USERNAME)
    .get();

  const userRef = db.collection('users').doc(UID);
  const existed = (await userRef.get()).exists;

  await userRef.set(
    {
      id: UID,
      name: 'Antton_Le_Caca_Diabolique✋💩🤚🥀🥀🥀',
      username: USERNAME,
      bio: 'Je suis spécialisé dans la dégustation de caca 💩 😆 😋',
      gender: 'homme',
      photoURL: null,
      theme: null,
      accent: null,
      website: null,
      phoneNumber: null,
      location: null,
      birthDate: null,
      verified: false,
      following: [],
      followers: [],
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
      totalTweets: 0,
      totalPhotos: 0,
      pinnedTweet: null,
      coverPhotoURL: null
    },
    { merge: true }
  );

  await userRef
    .collection('stats')
    .doc('stats')
    .set({ likes: [], tweets: [], updatedAt: null }, { merge: true });

  console.log(
    JSON.stringify({
      profilExistaitDeja: existed,
      pseudoPrisPar: taken.docs
        .filter((doc) => doc.id !== UID)
        .map((doc) => doc.id)
    })
  );
})();
