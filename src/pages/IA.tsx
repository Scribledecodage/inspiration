import { useEffect, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  doc,
  setDoc
} from 'firebase/firestore';
import { db } from '@lib/firebase/app';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { motion, useReducedMotion } from 'framer-motion';
import type { PanInfo, Variants } from 'framer-motion';
import { useAuth } from '@lib/context/auth-context';
import { useWindow } from '@lib/context/window-context';
import { Modal } from '@components/modal/modal';
import { HeroIcon } from '@components/ui/hero-icon';
import { SEO } from '@components/common/seo';
import {
  InspirationAILayout,
  ProtectedLayout
} from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { ProgressBar } from '@components/input/progress-bar';
import type { MarkdownMessageProps } from '@components/ia/markdown-message';
import type { ReactElement, FormEvent, KeyboardEvent } from 'react';

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

type SavedConversation = {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
};

const MAX_PROMPT_LENGTH = 280;
type ConversationIdea = {
  category: string;
  emoji: string;
  title: string;
  prompt: string;
};

const conversationIdeas: ConversationIdea[] = [
  {
    category: 'Créer',
    emoji: '✍️',
    title: 'Inventer une histoire',
    prompt:
      'Aide-moi à inventer une histoire originale. Commence par me proposer trois idées de départ très différentes.'
  },
  {
    category: 'Créer',
    emoji: '🎨',
    title: 'Idée de dessin',
    prompt:
      'Propose-moi une idée de dessin amusante et détaillée, adaptée à mon niveau. Demande-moi d’abord ce que j’aime dessiner.'
  },
  {
    category: 'Créer',
    emoji: '🎬',
    title: 'Créer un personnage',
    prompt:
      'Aide-moi à créer un personnage mémorable pour une histoire ou un jeu : pose-moi quelques questions et construis sa fiche.'
  },
  {
    category: 'Créer',
    emoji: '💡',
    title: 'Trouver une idée',
    prompt:
      'Aide-moi à trouver une idée originale pour un projet personnel. Demande-moi le thème et les contraintes avant de proposer.'
  },
  {
    category: 'Apprendre',
    emoji: '🇬🇧',
    title: 'Pratiquer l’anglais',
    prompt:
      'Fais-moi pratiquer l’anglais avec une conversation simple. Corrige mes erreurs avec bienveillance et explique-les en français.'
  },
  {
    category: 'Apprendre',
    emoji: '🔭',
    title: 'Explorer l’espace',
    prompt:
      'Raconte-moi un fait fascinant sur l’espace, explique-le simplement, puis propose une question pour continuer.'
  },
  {
    category: 'Apprendre',
    emoji: '🧪',
    title: 'Comprendre la science',
    prompt:
      'Explique-moi une notion scientifique étonnante avec des mots simples et un exemple concret. Demande-moi le sujet qui m’intéresse.'
  },
  {
    category: 'Apprendre',
    emoji: '📚',
    title: 'Réviser autrement',
    prompt:
      'Aide-moi à réviser un sujet en me posant des questions une par une, puis explique les réponses que je rate.'
  },
  {
    category: 'Culture',
    emoji: '✨',
    title: 'Parler de Genshin',
    prompt:
      'Parlons de Genshin Impact : propose-moi un sujet amusant sur les personnages, les équipes ou Teyvat, puis demande-moi mon avis.'
  },
  {
    category: 'Culture',
    emoji: '🧱',
    title: 'Défi Minecraft',
    prompt:
      'Imagine un défi Minecraft original pour ma prochaine partie, avec un objectif clair et quelques règles amusantes.'
  },
  {
    category: 'Culture',
    emoji: '🎌',
    title: 'Découvrir un anime',
    prompt:
      'Aide-moi à trouver un anime à regarder selon les genres et les ambiances que j’aime. Commence par me poser trois questions.'
  },
  {
    category: 'Culture',
    emoji: '🎵',
    title: 'Découvrir de la musique',
    prompt:
      'Aide-moi à découvrir un nouveau style musical ou des artistes à explorer selon mes goûts. Demande-moi ce que j’écoute.'
  },
  {
    category: 'Quotidien',
    emoji: '🪴',
    title: 'Soigner mes plantes',
    prompt:
      'Aide-moi à prendre soin de mes plantes. Demande-moi leur type, leur emplacement et ce qui m’inquiète.'
  },
  {
    category: 'Quotidien',
    emoji: '🐾',
    title: 'Mieux comprendre les animaux',
    prompt:
      'Parlons des animaux : donne-moi une information surprenante et fiable, ou aide-moi à mieux comprendre le comportement d’un animal.'
  },
  {
    category: 'Quotidien',
    emoji: '🍳',
    title: 'Cuisiner avec mes restes',
    prompt:
      'Aide-moi à imaginer un repas simple avec ce que j’ai déjà dans mon réfrigérateur. Demande-moi la liste des ingrédients.'
  },
  {
    category: 'Quotidien',
    emoji: '🧳',
    title: 'Préparer une escapade',
    prompt:
      'Aide-moi à organiser une petite escapade selon mon budget, la durée et l’ambiance souhaitée. Demande-moi d’abord où je pars.'
  },
  {
    category: 'Loisirs',
    emoji: '🎲',
    title: 'Trouver un jeu',
    prompt:
      'Aide-moi à choisir un jeu vidéo ou de société selon mes goûts, mon matériel et le temps dont je dispose.'
  },
  {
    category: 'Loisirs',
    emoji: '🍿',
    title: 'Choisir un film',
    prompt:
      'Aide-moi à choisir un film pour ce soir. Demande-moi l’ambiance, le genre et les plateformes que j’ai.'
  },
  {
    category: 'Loisirs',
    emoji: '📖',
    title: 'Choisir un livre',
    prompt:
      'Aide-moi à trouver un livre qui pourrait me plaire selon les histoires et les sujets que j’aime.'
  },
  {
    category: 'Loisirs',
    emoji: '🏃',
    title: 'Bouger un peu',
    prompt:
      'Propose-moi une courte activité physique sans équipement, adaptée à mon niveau et à l’espace dont je dispose.'
  },
  {
    category: 'Tech',
    emoji: '💻',
    title: 'Déboguer mon code',
    prompt:
      'Aide-moi à déboguer mon code. Demande-moi le langage, le résultat attendu et le message d’erreur.'
  },
  {
    category: 'Tech',
    emoji: '🤖',
    title: 'Comprendre l’IA',
    prompt:
      'Explique-moi simplement comment fonctionne un aspect de l’intelligence artificielle, avec une analogie facile à retenir.'
  },
  {
    category: 'Tech',
    emoji: '🛠️',
    title: 'Choisir un outil',
    prompt:
      'Aide-moi à choisir un outil ou une application pour un besoin précis. Demande-moi mon budget et mes critères.'
  },
  {
    category: 'Organisation',
    emoji: '🗓️',
    title: 'Organiser ma semaine',
    prompt:
      'Aide-moi à organiser ma semaine de façon réaliste. Demande-moi mes priorités, mes contraintes et mes temps libres.'
  },
  {
    category: 'Organisation',
    emoji: '🧹',
    title: 'Ranger sans stress',
    prompt:
      'Aide-moi à ranger un espace en petites étapes faciles. Demande-moi quelle pièce ou quel coin je veux commencer.'
  },
  {
    category: 'Organisation',
    emoji: '🎯',
    title: 'Avancer sur un objectif',
    prompt:
      'Aide-moi à transformer un objectif en étapes concrètes et motivantes. Demande-moi ce que je veux accomplir.'
  },
  {
    category: 'Curiosité',
    emoji: '🏛️',
    title: 'Voyager dans l’histoire',
    prompt:
      'Fais-moi découvrir une histoire étonnante du passé, raconte-la clairement et propose-moi un autre sujet lié.'
  },
  {
    category: 'Curiosité',
    emoji: '🌍',
    title: 'Découvrir une culture',
    prompt:
      'Fais-moi découvrir une coutume, une fête ou une tradition d’un pays que tu choisiras, avec son contexte.'
  },
  {
    category: 'Curiosité',
    emoji: '🧩',
    title: 'Résoudre une énigme',
    prompt:
      'Propose-moi une énigme adaptée, attends ma réponse avant de révéler la solution et donne-moi un indice si je le demande.'
  },
  {
    category: 'Curiosité',
    emoji: '🌱',
    title: 'Agir pour la planète',
    prompt:
      'Propose-moi des gestes écologiques faciles à appliquer dans mon quotidien, adaptés à ma situation.'
  },
  {
    category: 'Expression',
    emoji: '📝',
    title: 'Améliorer un texte',
    prompt:
      'Aide-moi à rendre un texte plus clair et naturel tout en gardant mon ton. Demande-moi le texte et le public visé.'
  },
  {
    category: 'Expression',
    emoji: '💬',
    title: 'Préparer un message',
    prompt:
      'Aide-moi à écrire un message adapté à une situation précise. Demande-moi à qui je l’envoie et le ton que je veux.'
  },
  {
    category: 'Expression',
    emoji: '🎤',
    title: 'Préparer une présentation',
    prompt:
      'Aide-moi à préparer une présentation claire et vivante. Demande-moi le sujet, la durée et le public.'
  },
  {
    category: 'Travail',
    emoji: '💼',
    title: 'Débloquer une tâche',
    prompt:
      'Aide-moi à avancer sur une tâche de travail. Demande-moi le résultat attendu et ce qui me bloque.'
  },
  {
    category: 'Travail',
    emoji: '📨',
    title: 'Rédiger un courriel',
    prompt:
      'Aide-moi à rédiger un courriel professionnel clair et cordial. Demande-moi son objectif et le ton souhaité.'
  },
  {
    category: 'Détente',
    emoji: '🧘',
    title: 'Faire une pause',
    prompt:
      'Guide-moi dans une courte pause de respiration ou de détente, sans diagnostic ni conseil médical.'
  },
  {
    category: 'Détente',
    emoji: '😄',
    title: 'Une dose de rire',
    prompt:
      'Raconte-moi une blague originale ou propose un petit jeu de mots, puis demande-moi si je veux une autre.'
  }
];

const ideaCategories = Array.from(
  new Set(conversationIdeas.map(({ category }) => category))
);

function shuffleIdeas(ideas: ConversationIdea[]): ConversationIdea[] {
  const shuffled = [...ideas];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [
      shuffled[swapIndex],
      shuffled[index]
    ];
  }

  return shuffled;
}

function pickConversationIdeas(): ConversationIdea[] {
  const selected = ideaCategories.map((category) => {
    const options = conversationIdeas.filter(
      (idea) => idea.category === category
    );
    return options[Math.floor(Math.random() * options.length)];
  });

  return shuffleIdeas(selected);
}

const chatMenuAnimation: Variants = {
  initial: { y: '100%' },
  animate: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', damping: 30, stiffness: 300 }
  },
  exit: { y: '100%', transition: { duration: 0.2 } }
};

const historySheetAnimation: Variants = {
  initial: { y: '100%' },
  animate: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', damping: 30, stiffness: 300 }
  },
  exit: { y: '100%', transition: { duration: 0.2 } }
};

const historyPanelAnimation: Variants = {
  initial: { opacity: 0, x: '100%' },
  animate: {
    opacity: 1,
    x: 0,
    transition: { type: 'spring', damping: 30, stiffness: 300 }
  },
  exit: { opacity: 0, x: '100%', transition: { duration: 0.2 } }
};

const blueIconFilter =
  'brightness(0) saturate(100%) invert(48%) sepia(88%) saturate(1890%) hue-rotate(177deg) brightness(98%) contrast(101%)';

const MarkdownMessage = dynamic<MarkdownMessageProps>(
  () =>
    import('@components/ia/markdown-message').then(
      (module) => module.MarkdownMessage
    ),
  { ssr: false }
);

export default function InspirationAI(): JSX.Element {
  const { user } = useAuth();
  const { isMobile } = useWindow();
  const prefersReducedMotion = useReducedMotion();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [visibleConversationIdeas, setVisibleConversationIdeas] = useState<
    ConversationIdea[]
  >([]);
  const [conversations, setConversations] = useState<SavedConversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const [chatMenuExpanded, setChatMenuExpanded] = useState(false);
  const [historyMenuExpanded, setHistoryMenuExpanded] = useState(false);
  const [historyMenuOpen, setHistoryMenuOpen] = useState(false);
  const [conversationToDelete, setConversationToDelete] =
    useState<SavedConversation | null>(null);
  const [deletingConversation, setDeletingConversation] = useState(false);
  const [swipeOpenId, setSwipeOpenId] = useState<string | null>(null);
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right'>(
    'left'
  );
  const [conversationTitle, setConversationTitle] = useState(
    'Nouvelle conversation'
  );
  const [titleDraft, setTitleDraft] = useState('');
  const [editingTitle, setEditingTitle] = useState(false);
  const conversationEnd = useRef<HTMLDivElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const generationController = useRef<AbortController | null>(null);

  useEffect(() => {
    const nextSelection = pickConversationIdeas();
    const nextSignature = JSON.stringify(
      nextSelection.map(({ title }) => title)
    );

    try {
      const storageKey = 'inspiration-ia:recent-suggestions';
      const previousSelection = window.sessionStorage.getItem(storageKey);

      if (nextSignature === previousSelection && nextSelection.length > 1) {
        const firstIdea = nextSelection.shift();
        if (firstIdea) nextSelection.push(firstIdea);
      }

      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify(nextSelection.map(({ title }) => title))
      );
    } catch {
      // Suggestions still work when browser storage is unavailable.
    }

    setVisibleConversationIdeas(nextSelection);
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setConversations([]);
      setConversationId(null);
      setMessages([]);
      setConversationTitle('Nouvelle conversation');
      return undefined;
    }
    setConversations([]);
    setConversationId(null);
    setMessages([]);
    setConversationTitle('Nouvelle conversation');
    const conversationsQuery = query(
      collection(db, `aiConversations/${user.id}/conversations`),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    let didCheckLegacyConversations = false;
    const unsubscribe = onSnapshot(
      conversationsQuery,
      (snapshot) => {
        const saved = snapshot.docs.map((item) => ({
          ...(item.data() as Omit<SavedConversation, 'id'>),
          id: item.id
        }));
        setConversations(saved);
        if (!didCheckLegacyConversations) {
          didCheckLegacyConversations = true;
          const legacyKeys = [
            `inspiration-ai-conversations:${user.id}`,
            `inspiration-ai-conversations:${user.username}`
          ];
          const legacyConversations = legacyKeys.flatMap((key) => {
            try {
              const parsed = JSON.parse(
                window.localStorage.getItem(key) ?? '[]'
              ) as SavedConversation[];
              return Array.isArray(parsed)
                ? parsed.filter(
                    (item) =>
                      item &&
                      typeof item.id === 'string' &&
                      Array.isArray(item.messages) &&
                      item.messages.length > 0
                  )
                : [];
            } catch {
              return [];
            }
          });
          if (legacyConversations.length > 0) {
            void Promise.all(
              legacyConversations.map((conversation) => {
                const existing = saved.some(
                  (item) => item.id === conversation.id
                );
                return existing
                  ? Promise.resolve()
                  : setDoc(
                      doc(
                        db,
                        `aiConversations/${user.id}/conversations`,
                        conversation.id
                      ),
                      conversation
                    );
              })
            )
              .then(() => {
                legacyKeys.forEach((key) =>
                  window.localStorage.removeItem(key)
                );
              })
              .catch(() => undefined);
          }
        }
      },
      () => undefined
    );
    return unsubscribe;
  }, [user?.id, user?.username]);

  const saveConversation = async (
    conversation: SavedConversation
  ): Promise<void> => {
    if (!user?.id) return;
    await setDoc(
      doc(db, `aiConversations/${user.id}/conversations`, conversation.id),
      conversation
    );
  };

  useEffect(() => {
    conversationEnd.current?.scrollIntoView({
      behavior: loading ? 'auto' : 'smooth'
    });
  }, [messages, loading]);

  useEffect(() => {
    if (!chatMenuOpen) return undefined;
    const focusTimeout = window.setTimeout(
      () => promptRef.current?.focus(),
      100
    );
    return () => window.clearTimeout(focusTimeout);
  }, [chatMenuOpen]);

  const openChatMenu = (): void => {
    setChatMenuExpanded(false);
    setChatMenuOpen(true);
  };

  const closeChatMenu = (): void => {
    setChatMenuExpanded(false);
    setChatMenuOpen(false);
  };

  const startNewConversation = (): void => {
    generationController.current?.abort();
    generationController.current = null;
    setLoading(false);
    setMessages([]);
    setConversationId(null);
    setSwipeOpenId(null);
    setDraft('');
    setError('');
    setConversationTitle('Nouvelle conversation');
    setEditingTitle(false);
    setHistoryMenuOpen(false);
  };

  const openConversation = (conversation: SavedConversation): void => {
    generationController.current?.abort();
    generationController.current = null;
    setLoading(false);
    setConversationId(conversation.id);
    setConversationTitle(conversation.title);
    setMessages(conversation.messages);
    setSwipeOpenId(null);
    setError('');
    setHistoryMenuOpen(false);
  };

  const confirmDeleteConversation = async (): Promise<void> => {
    if (!user?.id || !conversationToDelete || deletingConversation) return;
    setDeletingConversation(true);
    try {
      await deleteDoc(
        doc(
          db,
          `aiConversations/${user.id}/conversations`,
          conversationToDelete.id
        )
      );
      if (conversationId === conversationToDelete.id) {
        generationController.current?.abort();
        generationController.current = null;
        setLoading(false);
        setConversationId(null);
        setConversationTitle('Nouvelle conversation');
        setMessages([]);
      }
      setConversations((current) =>
        current.filter((item) => item.id !== conversationToDelete.id)
      );
      setSwipeOpenId(null);
      setConversationToDelete(null);
    } catch {
      setError('La conversation n’a pas pu être supprimée. Réessayez.');
    } finally {
      setDeletingConversation(false);
    }
  };

  const submitConversationTitle = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const nextTitle = titleDraft.trim();
    if (nextTitle) {
      const title = nextTitle.slice(0, 60);
      setConversationTitle(title);
      if (conversationId) {
        void saveConversation({
          id: conversationId,
          title,
          messages,
          updatedAt: Date.now()
        }).catch(() =>
          setError('Le nouveau titre n’a pas pu être enregistré.')
        );
      }
    }
    setEditingTitle(false);
  };

  const handleHistoryDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ): void => {
    if (info.offset.y < -60) {
      setHistoryMenuExpanded(true);
      return;
    }

    if (historyMenuExpanded && info.offset.y > 70) {
      setHistoryMenuExpanded(false);
      return;
    }

    if (info.offset.y > 90 || info.velocity.y > 550) {
      setHistoryMenuExpanded(false);
      setHistoryMenuOpen(false);
    }
  };

  const stopGeneration = (): void => {
    generationController.current?.abort();
    generationController.current = null;
    setLoading(false);
  };

  const handleChatMenuDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ): void => {
    if (info.offset.y < -60) {
      setChatMenuExpanded(true);
      return;
    }

    if (chatMenuExpanded && info.offset.y > 70) {
      setChatMenuExpanded(false);
      return;
    }

    if (info.offset.y > 120 || info.velocity.y > 550) closeChatMenu();
  };

  const sendMessage = async (
    event?: FormEvent<HTMLFormElement>,
    prompt?: string
  ): Promise<void> => {
    event?.preventDefault();
    const content = (prompt ?? draft).trim().slice(0, MAX_PROMPT_LENGTH);
    if (!content || loading) return;

    const controller = new AbortController();
    generationController.current = controller;

    const nextMessages = [...messages, { role: 'user' as const, content }];
    const activeId =
      conversationId ??
      `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    let activeTitle =
      messages.length === 0 ? 'Nouvelle conversation' : conversationTitle;
    setConversationId(activeId);
    if (messages.length === 0) setConversationTitle('Nouvelle conversation');
    setMessages(nextMessages);
    setDraft('');
    setError('');
    setLoading(true);

    try {
      await saveConversation({
        id: activeId,
        title: activeTitle,
        messages: nextMessages,
        updatedAt: Date.now()
      });
      const response = await fetch('/api/inspiration-ia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages }),
        signal: controller.signal
      });
      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        throw new Error(result.error ?? 'La réponse n’a pas pu être générée.');
      }

      if (!response.body) {
        throw new Error('Le flux de réponse est indisponible. Réessayez.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let assistantText = '';

      const readEvent = (line: string): void => {
        if (!line.startsWith('data:')) return;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') return;

        let chunk: { text?: string; error?: string };
        try {
          chunk = JSON.parse(payload) as { text?: string; error?: string };
        } catch {
          return;
        }
        if (chunk.error) throw new Error(chunk.error);
        if (typeof chunk.text === 'string') {
          assistantText += chunk.text;
          setMessages([
            ...nextMessages,
            { role: 'assistant', content: assistantText }
          ]);
        }
      };

      let streamDone = false;
      while (!streamDone) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        lines.forEach((line) => readEvent(line.trimEnd()));
        if (done) streamDone = true;
      }

      if (buffer.trim()) readEvent(buffer.trimEnd());
      if (!assistantText.trim()) {
        throw new Error('La réponse de l’IA est indisponible. Réessayez.');
      }

      if (
        messages.length === 0 &&
        generationController.current === controller
      ) {
        const titleResponse = await fetch('/api/inspiration-ia', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'title', message: content }),
          signal: controller.signal
        });
        if (titleResponse.ok) {
          const result = (await titleResponse.json()) as { title?: string };
          if (result.title?.trim())
            activeTitle = result.title.trim().slice(0, 60);
        }
      }
      if (messages.length === 0 && activeTitle === 'Nouvelle conversation') {
        activeTitle =
          content.length > 42 ? `${content.slice(0, 42).trimEnd()}…` : content;
      }
      setConversationTitle(activeTitle);
      await saveConversation({
        id: activeId,
        title: activeTitle,
        messages: [
          ...nextMessages,
          { role: 'assistant', content: assistantText }
        ],
        updatedAt: Date.now()
      });
    } catch (requestError) {
      if (controller.signal.aborted) return;
      const message =
        requestError instanceof Error
          ? requestError.message
          : 'Une erreur est survenue. Réessayez.';
      setError(message);
    } finally {
      if (generationController.current === controller) {
        generationController.current = null;
        setLoading(false);
      }
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (loading) {
        event.preventDefault();
        stopGeneration();
      } else if (draft.trim()) {
        void sendMessage(undefined);
        if (isMobile) closeChatMenu();
      }
    }
  };

  const welcomeText = `En quoi puis-je vous aider${
    user?.username ? `, @${user.username}` : ''
  } ?`;
  const welcomeVariants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: prefersReducedMotion ? 0 : 0.08,
        staggerChildren: prefersReducedMotion ? 0 : 0.018
      }
    }
  };
  const welcomeLetterVariants = {
    hidden: {
      opacity: prefersReducedMotion ? 1 : 0,
      y: prefersReducedMotion ? 0 : 4
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: prefersReducedMotion ? 0 : 0.12 }
    }
  };

  const composer = (): JSX.Element => (
    <div className='w-full'>
      <form
        className='w-full rounded-2xl border border-[#c4ced8] bg-white p-3 transition-colors focus-within:border-accent-blue dark:border-[#52606d] dark:bg-[#18212a] dark:focus-within:border-accent-blue sm:rounded-[20px] sm:p-4'
        onSubmit={(event) => {
          if (loading) {
            event.preventDefault();
            stopGeneration();
            return;
          }
          void sendMessage(event);
          if (isMobile) closeChatMenu();
        }}
      >
        <label className='sr-only' htmlFor='inspiration-ia-prompt'>
          Votre message
        </label>
        <textarea
          ref={promptRef}
          className='min-h-12 max-h-40 w-full resize-none bg-transparent px-1 py-1 text-[15px] leading-6 text-light-primary outline-none placeholder:text-light-secondary focus:ring-0 dark:text-dark-primary dark:placeholder:text-dark-secondary sm:text-base'
          id='inspiration-ia-prompt'
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder='Posez n’importe quelle question à Inspiration IA…'
          value={draft}
          maxLength={MAX_PROMPT_LENGTH}
          rows={2}
        />
        <div className='mt-1 flex items-center justify-between gap-3 pt-1'>
          <div
            aria-hidden='true'
            className='flex items-center gap-2 text-main-accent'
          >
            <span className='flex h-8 w-8 items-center justify-center rounded-full bg-accent-blue/10'>
              <HeroIcon className='h-5 w-5' iconName='PlusIcon' />
            </span>
            <span className='flex h-8 w-8 items-center justify-center rounded-full bg-accent-blue/10'>
              <HeroIcon className='h-5 w-5' iconName='MicrophoneIcon' />
            </span>
          </div>
          <div className='flex items-center gap-4'>
            {draft.length > 0 && (
              <ProgressBar
                inputLimit={MAX_PROMPT_LENGTH}
                inputLength={draft.length}
                isCharLimitExceeded={draft.length > MAX_PROMPT_LENGTH}
              />
            )}
            <button
              aria-label={
                loading ? 'Arrêter la génération' : 'Envoyer le message'
              }
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition duration-150 hover:brightness-95 active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 ${
                loading ? 'bg-[#e5484d]' : 'bg-main-accent'
              }`}
              disabled={!draft.trim() && !loading}
              type='submit'
            >
              {loading ? (
                <HeroIcon className='h-4 w-4' iconName='StopIcon' />
              ) : (
                <HeroIcon className='h-5 w-5' iconName='ArrowUpIcon' />
              )}
            </button>
          </div>
        </div>
      </form>
      <p className='px-2 pt-2 text-center text-[11px] leading-4 text-light-secondary dark:text-dark-secondary'>
        Inspiration IA peut faire des erreurs. Vérifiez les informations
        importantes. Propulsée par{' '}
        <a
          className='font-medium underline underline-offset-2 hover:text-main-accent'
          href='https://pollinations.ai'
          rel='noreferrer'
          target='_blank'
        >
          Pollinations AI
        </a>
        .
      </p>
    </div>
  );

  const mobileComposerTrigger = (
    <button
      aria-label={
        loading
          ? 'Arrêter la génération'
          : 'Ouvrir le champ de discussion Inspiration IA'
      }
      className={`w-full rounded-2xl border border-[#c4ced8] bg-white p-3 text-left text-light-secondary shadow-sm transition-colors hover:border-accent-blue active:scale-[0.99] dark:border-[#52606d] dark:bg-[#18212a] dark:text-dark-secondary sm:rounded-[20px] ${
        loading ? 'border-accent-blue/60' : ''
      }`}
      onClick={loading ? stopGeneration : openChatMenu}
      type='button'
    >
      <span className='block truncate px-1 text-[15px] leading-6'>
        {loading
          ? 'Inspiration IA répond… Touchez pour arrêter.'
          : draft || 'Posez votre question à Inspiration IA…'}
      </span>
      <span className='mt-2 flex items-center justify-between gap-3'>
        <span
          aria-hidden='true'
          className='flex items-center gap-2 text-main-accent'
        >
          <HeroIcon className='h-5 w-5' iconName='PlusIcon' />
          <HeroIcon className='h-5 w-5' iconName='MicrophoneIcon' />
        </span>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition duration-150 ${
            loading ? 'bg-[#e5484d]' : 'bg-main-accent'
          }`}
        >
          <HeroIcon
            className={loading ? 'h-3.5 w-3.5' : 'h-4 w-4'}
            iconName={loading ? 'StopIcon' : 'ArrowUpIcon'}
          />
        </span>
      </span>
    </button>
  );

  return (
    <>
      <Modal
        className={
          isMobile
            ? 'flex items-end justify-center p-0'
            : 'flex items-stretch justify-end p-0'
        }
        modalAnimation={
          isMobile ? historySheetAnimation : historyPanelAnimation
        }
        modalClassName={`fixed overflow-y-auto overscroll-contain bg-white shadow-2xl transition-[height,max-height,border-radius] duration-300 ease-out ${
          isMobile
            ? `inset-x-0 bottom-0 w-full border-t border-light-border pb-[max(1rem,env(safe-area-inset-bottom))] ${
                historyMenuExpanded
                  ? 'h-[100dvh] max-h-[100dvh] rounded-none pt-[max(1rem,env(safe-area-inset-top))]'
                  : 'max-h-[82dvh] rounded-t-3xl'
              }`
            : 'inset-y-0 right-0 h-dvh w-96 max-w-[94vw] border-l border-light-border'
        }`}
        drag={isMobile ? 'y' : false}
        dragListener={false}
        dragElastic={0.2}
        dragMomentum={false}
        onDrag={(_, info) => {
          if (info.offset.y < -32) setHistoryMenuExpanded(true);
        }}
        onDragEnd={handleHistoryDragEnd}
        open={historyMenuOpen}
        closeModal={() => {
          setHistoryMenuExpanded(false);
          setHistoryMenuOpen(false);
          setSwipeOpenId(null);
        }}
      >
        <div
          className='flex min-h-full flex-col p-5 sm:p-6'
          onClick={(event) => {
            if (!isMobile || !swipeOpenId) return;
            const target = event.target as HTMLElement;
            const row = target.closest('[data-conversation-row]');
            if (row?.getAttribute('data-conversation-row') !== swipeOpenId) {
              setSwipeOpenId(null);
            }
          }}
        >
          <div className='mb-6 flex items-start justify-between gap-3'>
            <div>
              <h2 className='text-xl font-semibold text-light-primary'>
                Conversations
              </h2>
              <p className='mt-1 text-sm text-light-secondary'>
                Retrouvez vos échanges avec Inspiration IA.
              </p>
            </div>
            <button
              aria-label='Fermer les conversations'
              className='-mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-light-secondary transition hover:bg-black/5'
              onClick={() => {
                setHistoryMenuExpanded(false);
                setHistoryMenuOpen(false);
                setSwipeOpenId(null);
              }}
              type='button'
            >
              <HeroIcon className='h-5 w-5' iconName='XMarkIcon' />
            </button>
          </div>

          <button
            className='min-h-12 flex w-full items-center justify-center gap-2 rounded-full bg-main-accent px-4 py-3 text-sm font-semibold text-white transition hover:brightness-95 active:scale-[0.99]'
            onClick={startNewConversation}
            type='button'
          >
            <HeroIcon className='h-5 w-5' iconName='PlusIcon' />
            Nouvelle conversation
          </button>

          {messages.length > 0 && (
            <section className='mt-7' aria-label='Conversation en cours'>
              <h3 className='mb-2 text-xs font-semibold uppercase tracking-wide text-light-secondary'>
                En cours
              </h3>
              <div className='rounded-2xl border border-light-border p-3'>
                {editingTitle ? (
                  <form
                    className='flex items-center gap-2'
                    onSubmit={submitConversationTitle}
                  >
                    <input
                      aria-label='Nom de la conversation'
                      autoFocus
                      className='min-w-0 flex-1 rounded-lg border border-light-border bg-transparent px-3 py-2 text-sm text-light-primary outline-none focus:border-accent-blue'
                      maxLength={60}
                      onChange={(event) => setTitleDraft(event.target.value)}
                      value={titleDraft}
                    />
                    <button
                      aria-label='Enregistrer le nom'
                      className='rounded-full px-3 py-2 text-sm font-semibold text-main-accent hover:bg-accent-blue/10'
                      type='submit'
                    >
                      OK
                    </button>
                  </form>
                ) : (
                  <div className='flex items-center gap-2'>
                    <HeroIcon
                      className='h-5 w-5 shrink-0 text-main-accent'
                      iconName='ChatBubbleLeftIcon'
                    />
                    <span className='min-w-0 flex-1 truncate text-sm text-light-primary'>
                      {conversationTitle}
                    </span>
                    <button
                      aria-label='Renommer la conversation en cours'
                      className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-light-secondary transition hover:bg-black/5 hover:text-main-accent'
                      onClick={() => {
                        setTitleDraft(conversationTitle);
                        setEditingTitle(true);
                      }}
                      type='button'
                    >
                      <HeroIcon
                        className='h-4 w-4'
                        iconName='PencilSquareIcon'
                      />
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          <section
            aria-label='Historique des conversations'
            className='mt-7 flex flex-1 flex-col'
          >
            {conversations.length > 0 ? (
              <div className='space-y-2'>
                <h3 className='mb-2 text-xs font-semibold uppercase tracking-wide text-light-secondary'>
                  Récentes
                </h3>
                {conversations.map((conversation) => (
                  <div
                    className='group relative overflow-hidden rounded-xl'
                    data-conversation-row={conversation.id}
                    key={conversation.id}
                  >
                    {isMobile && swipeOpenId === conversation.id && (
                      <button
                        aria-label={`Supprimer ${conversation.title}`}
                        className={`absolute inset-y-0 flex w-[84px] items-center justify-center bg-[#e5484d] text-white transition-colors hover:bg-[#d7373b] ${
                          swipeDirection === 'left' ? 'right-0' : 'left-0'
                        }`}
                        onClick={() => setConversationToDelete(conversation)}
                        type='button'
                      >
                        <HeroIcon className='h-5 w-5' iconName='TrashIcon' />
                      </button>
                    )}
                    <motion.div
                      animate={{
                        x:
                          isMobile && swipeOpenId === conversation.id
                            ? swipeDirection === 'left'
                              ? -84
                              : 84
                            : 0
                      }}
                      className='relative flex items-center bg-white dark:bg-[#101820]'
                      drag={isMobile ? 'x' : false}
                      dragConstraints={{ left: -84, right: 84 }}
                      dragElastic={0.08}
                      dragMomentum={false}
                      onDragEnd={(_, info) => {
                        if (info.offset.x < -48) {
                          setSwipeDirection('left');
                          setSwipeOpenId(conversation.id);
                        } else if (info.offset.x > 48) {
                          setSwipeDirection('right');
                          setSwipeOpenId(conversation.id);
                        } else if (
                          Math.abs(info.offset.x) > 8 ||
                          swipeOpenId === conversation.id
                        ) {
                          setSwipeOpenId(null);
                        }
                      }}
                      transition={{
                        type: 'spring',
                        stiffness: 450,
                        damping: 36
                      }}
                    >
                      <button
                        aria-current={
                          conversation.id === conversationId
                            ? 'true'
                            : undefined
                        }
                        className={`min-h-12 flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-3 text-left transition ${
                          conversation.id === conversationId
                            ? 'bg-accent-blue/10 text-main-accent'
                            : 'text-light-primary hover:bg-black/5 dark:text-dark-primary dark:hover:bg-white/5'
                        }`}
                        onClick={() => {
                          if (swipeOpenId === conversation.id) {
                            setSwipeOpenId(null);
                            return;
                          }
                          openConversation(conversation);
                        }}
                        type='button'
                      >
                        <HeroIcon
                          className='h-5 w-5 shrink-0'
                          iconName='ChatBubbleLeftIcon'
                        />
                        <span className='min-w-0 flex-1 truncate text-sm font-medium'>
                          {conversation.title}
                        </span>
                      </button>
                      {!isMobile && (
                        <button
                          aria-label={`Supprimer ${conversation.title}`}
                          className='dark:hover:bg-red-950/40 mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-light-secondary opacity-0 transition hover:bg-red-50 hover:text-[#e5484d] group-focus-within:opacity-100 group-hover:opacity-100'
                          onClick={() => setConversationToDelete(conversation)}
                          type='button'
                        >
                          <HeroIcon className='h-4 w-4' iconName='TrashIcon' />
                        </button>
                      )}
                    </motion.div>
                  </div>
                ))}
              </div>
            ) : (
              <div className='flex flex-col items-center justify-start px-5 pb-8 pt-10 text-center'>
                <Image
                  alt=''
                  aria-hidden='true'
                  className='mb-4 h-24 w-24 object-contain'
                  height={96}
                  src='/assets/Historique.png'
                  width={96}
                />
                <p className='text-sm font-medium text-light-primary'>
                  Pas encore d’historique
                </p>
                <p className='mt-1 max-w-[15rem] text-sm leading-5 text-light-secondary'>
                  Vos échanges apparaîtront ici après votre premier message.
                </p>
              </div>
            )}
          </section>
        </div>
      </Modal>
      <Modal
        className='flex items-center justify-center'
        modalClassName='w-full max-w-[26rem] rounded-[20px] bg-white px-8 py-8 shadow-2xl sm:px-10 sm:py-9 dark:bg-[#18212a]'
        open={conversationToDelete !== null}
        closeModal={() => {
          if (!deletingConversation) setConversationToDelete(null);
        }}
      >
        <div
          role='alertdialog'
          aria-modal='true'
          aria-labelledby='delete-conversation-title'
        >
          <h2
            id='delete-conversation-title'
            className='text-[22px] font-bold leading-7 text-light-primary dark:text-dark-primary'
          >
            Supprimer cette conversation ?
          </h2>
          <p className='mt-3 text-base leading-[1.6] text-[#536471] dark:text-dark-secondary'>
            « {conversationToDelete?.title} » sera supprimée de votre historique
            sur tous vos appareils. Cette action est définitive.
          </p>
          <div className='mt-7 flex flex-col gap-3'>
            <button
              className='min-h-[50px] w-full rounded-full bg-[#e5484d] px-5 text-base font-bold text-white transition hover:bg-[#d7373b] disabled:opacity-60'
              disabled={deletingConversation}
              onClick={() => void confirmDeleteConversation()}
              type='button'
            >
              {deletingConversation
                ? 'Suppression…'
                : 'Supprimer la conversation'}
            </button>
            <button
              className='min-h-[50px] w-full rounded-full border border-[#cfd9de] bg-white px-5 text-base font-bold text-light-primary transition hover:bg-black/[0.03] disabled:opacity-60 dark:border-[#52606d] dark:bg-[#18212a] dark:text-dark-primary dark:hover:bg-white/5'
              disabled={deletingConversation}
              onClick={() => setConversationToDelete(null)}
              type='button'
            >
              Annuler
            </button>
          </div>
        </div>
      </Modal>
      <Modal
        className='flex items-end justify-center p-0'
        modalAnimation={chatMenuAnimation}
        modalClassName={`fixed inset-x-0 bottom-0 max-h-[88dvh] w-full max-w-xl overflow-y-auto overscroll-contain border-t border-light-border bg-main-background pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl transition-[height,max-height,border-radius] duration-300 ease-out dark:border-dark-border ${
          chatMenuExpanded
            ? 'h-[100dvh] max-h-[100dvh] rounded-none pt-[max(1rem,env(safe-area-inset-top))]'
            : 'rounded-t-3xl'
        }`}
        drag='y'
        dragListener={false}
        dragElastic={0.25}
        dragMomentum={false}
        dragSnapToOrigin
        onDrag={(_, info) => {
          if (info.offset.y < -32) setChatMenuExpanded(true);
        }}
        onDragEnd={handleChatMenuDragEnd}
        open={isMobile && chatMenuOpen}
        closeModal={closeChatMenu}
      >
        <div className='p-4 sm:p-6'>
          <div className='mb-4 flex items-center justify-between gap-3'>
            <div className='flex min-w-0 items-center gap-3'>
              <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-blue/10'>
                <Image
                  alt=''
                  aria-hidden='true'
                  className='h-6 w-6 object-contain'
                  height={24}
                  src='/IA.png'
                  style={{ filter: blueIconFilter }}
                  width={24}
                />
              </span>
              <div className='min-w-0'>
                <h2 className='truncate text-base font-semibold text-light-primary dark:text-dark-primary'>
                  Inspiration IA
                </h2>
                <p className='truncate text-sm text-light-secondary dark:text-dark-secondary'>
                  Votre espace de discussion
                </p>
              </div>
            </div>
            <button
              aria-label='Fermer la discussion IA'
              className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-light-secondary transition hover:bg-black/5 dark:text-dark-secondary dark:hover:bg-white/10'
              onClick={closeChatMenu}
              type='button'
            >
              <HeroIcon className='h-5 w-5' iconName='XMarkIcon' />
            </button>
          </div>
          {composer()}
        </div>
      </Modal>
      <main className='relative flex h-[100dvh] min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white text-light-primary dark:bg-[#101820] dark:text-dark-primary'>
        <SEO
          title='Inspiration IA / Inspiration'
          description='Discutez avec Inspiration IA, trouvez des idées et explorez de nouveaux points de vue.'
          image='/LogoSite.png'
        />
        <header className='relative flex h-14 shrink-0 items-center justify-start px-4 sm:px-7'>
          <button
            aria-label='Ouvrir les conversations'
            className='flex h-11 w-11 items-center justify-center rounded-xl text-light-secondary transition hover:bg-black/5 active:scale-95 dark:text-dark-secondary dark:hover:bg-white/10'
            onClick={() => {
              setHistoryMenuExpanded(false);
              setHistoryMenuOpen(true);
            }}
            type='button'
          >
            <HeroIcon className='h-7 w-7' iconName='Bars3Icon' />
          </button>
        </header>

        {messages.length === 0 ? (
          <section className='flex min-h-0 flex-1 flex-col items-center justify-center px-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))] xs:pb-10'>
            <div className='mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-blue/10'>
              <Image
                alt='Inspiration IA'
                className='h-8 w-8 object-contain'
                height={32}
                src='/IA.png'
                style={{ filter: blueIconFilter }}
                width={32}
              />
            </div>
            <motion.h1
              animate='visible'
              aria-label={welcomeText}
              className='mb-8 max-w-2xl text-center text-2xl font-medium tracking-tight text-light-primary dark:text-dark-primary sm:text-3xl'
              initial={prefersReducedMotion ? false : 'hidden'}
              variants={welcomeVariants}
            >
              {Array.from(welcomeText).map((character, index) => (
                <motion.span
                  aria-hidden='true'
                  key={`${index}-${character}`}
                  variants={welcomeLetterVariants}
                >
                  {character === ' ' ? '\u00a0' : character}
                </motion.span>
              ))}
            </motion.h1>
            <div
              aria-label='Suggestions pour commencer une discussion'
              className='mb-5 flex w-full max-w-3xl snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-2 sm:flex-wrap sm:justify-center sm:overflow-visible'
            >
              {visibleConversationIdeas.map(({ emoji, title, prompt }) => (
                <button
                  aria-label={`${title} : démarrer une suggestion`}
                  className='flex min-h-[72px] min-w-[145px] snap-start flex-col items-start justify-center gap-1.5 rounded-2xl border border-[#e1e7ec] bg-white px-3.5 py-2.5 text-left transition hover:border-accent-blue/60 hover:bg-accent-blue/[0.04] active:scale-[0.98] dark:border-[#36434e] dark:bg-[#18212a] dark:hover:bg-accent-blue/10 sm:min-w-[158px]'
                  key={title}
                  onClick={() => void sendMessage(undefined, prompt)}
                  type='button'
                >
                  <span aria-hidden='true' className='text-lg leading-none'>
                    {emoji}
                  </span>
                  <span className='whitespace-nowrap text-xs font-medium text-light-primary dark:text-dark-primary sm:text-sm'>
                    {title}
                  </span>
                </button>
              ))}
            </div>
            {!isMobile && <div className='w-full max-w-3xl'>{composer()}</div>}
          </section>
        ) : (
          <section
            aria-label='Conversation Inspiration IA'
            className='min-h-0 flex-1 overflow-y-auto px-4 sm:px-7'
          >
            <div className='mx-auto flex w-full max-w-3xl flex-col gap-6 py-7 sm:gap-8 sm:py-10'>
              {messages.map((message, index) => (
                <article
                  className={`flex gap-3 sm:gap-4 ${
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                  key={`${index}-${message.role}`}
                >
                  {message.role === 'assistant' && (
                    <div className='mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center'>
                      <Image
                        alt=''
                        aria-hidden='true'
                        className='h-6 w-6 object-contain'
                        height={24}
                        src='/IA.png'
                        style={{ filter: blueIconFilter }}
                        width={24}
                      />
                    </div>
                  )}
                  {message.role === 'user' ? (
                    <p className='max-w-[88%] whitespace-pre-wrap break-words rounded-3xl bg-black/[0.06] px-4 py-3 text-[15px] leading-7 text-[#202124] dark:bg-white/10 dark:text-white sm:max-w-[80%] sm:text-base'>
                      {message.content}
                    </p>
                  ) : (
                    <div className='min-w-0 flex-1 pt-1 text-[#30343a] dark:text-white/90'>
                      <MarkdownMessage content={message.content} />
                    </div>
                  )}
                </article>
              ))}
              {loading && messages[messages.length - 1]?.role !== 'assistant' && (
                <div
                  className='flex items-center gap-3 text-sm text-[#62676c] dark:text-white/50'
                  role='status'
                >
                  <div className='flex h-8 w-8 items-center justify-center'>
                    <Image
                      alt=''
                      aria-hidden='true'
                      className='h-6 w-6 animate-pulse object-contain'
                      height={24}
                      src='/IA.png'
                      style={{ filter: blueIconFilter }}
                      width={24}
                    />
                  </div>
                  Inspiration IA réfléchit…
                </div>
              )}
              <div ref={conversationEnd} />
            </div>
          </section>
        )}
        {(messages.length > 0 || isMobile) && (
          <div
            className={`shrink-0 px-3 pt-3 sm:px-7 ${
              isMobile
                ? 'pb-[calc(6rem+env(safe-area-inset-bottom))]'
                : 'xs:pb-5'
            }`}
          >
            <div className='mx-auto max-w-3xl'>
              {isMobile ? mobileComposerTrigger : composer()}
            </div>
          </div>
        )}
        {error && (
          <p
            className='mx-auto mb-3 max-w-3xl px-3 text-center text-xs text-[#ff8b7d]'
            role='alert'
          >
            {error}
          </p>
        )}
      </main>
    </>
  );
}

InspirationAI.getLayout = (page: ReactElement): ReactElement => (
  <ProtectedLayout>
    <MainLayout>
      <InspirationAILayout>{page}</InspirationAILayout>
    </MainLayout>
  </ProtectedLayout>
);
