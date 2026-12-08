import type { FirestoreDataConverter } from 'firebase/firestore';

export type NotificationActor = {
  name: string;
  username?: string;
  photoURL: string;
  gender?: 'homme' | 'femme' | 'autre';
};

export type Notification = {
  id: string;
  /** Titre court (ex. « Bienvenue sur My Espace »). */
  title: string;
  /** Corps du message (peut contenir du texte simple). */
  body: string;
  /** Type pour le style/icône. */
  type?:
    | 'welcome'
    | 'info'
    | 'system'
    | 'announcement'
    | 'reply'
    | 'mention'
    | 'message';
  /** Date de création (millisecondes). */
  createdAt: number;
  /** Lu ou non. */
  read?: boolean;
  /** Lien associé à la notification (téléchargement, page…). */
  link?: string | null;
  /** Libellé du bouton qui mène au lien. */
  linkLabel?: string | null;
  /** Auteur de l'action (réponse, mention, message) : son avatar est affiché. */
  actor?: NotificationActor | null;
};

export const notificationConverter: FirestoreDataConverter<Notification> = {
  toFirestore(notification) {
    return { ...notification };
  },
  fromFirestore(snapshot, options) {
    const { id } = snapshot;
    const data = snapshot.data(options);
    return { id, ...data } as Notification;
  }
};
