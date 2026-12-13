/*
 * Fiche projet en plein écran (élément <dialog>) : une feuille qui monte depuis le bas,
 * se ferme avec le bouton rond, Échap ou « Projet suivant ».
 * Le projet affiché est conservé pendant l'animation de fermeture.
 */
import { createElement as h, Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../core/motion.js';
import { localize } from '../lib/localize.js';
import { ProjectCover } from './ProjectCover.js';

const CLOSE_DURATION = 800; // ms, comme la transition CSS

export function ProjectDialog({ project, nextProject, lang, text, onNext, onClose }) {
  const dialogRef = useRef(null);
  const [shown, setShown] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!project || !dialog) return;
    setShown(project);
    dialog.scrollTop = 0;
    if (!dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => dialog.classList.add('is-open'));
    }
  }, [project]);

  const close = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open) return;
    dialog.classList.remove('is-open');
    setTimeout(() => {
      dialog.close();
      onClose();
    }, CLOSE_DURATION);
  }, [onClose]);

  // Échap : fermeture animée plutôt qu'immédiate.
  useEffect(() => {
    const dialog = dialogRef.current;
    const onCancel = (event) => {
      event.preventDefault();
      close();
    };
    dialog.addEventListener('cancel', onCancel);
    return () => dialog.removeEventListener('cancel', onCancel);
  }, [close]);

  return h(
    'dialog',
    { ref: dialogRef, className: 'case', 'aria-labelledby': 'case-title' },
    shown &&
      h(
        Fragment,
        null,
        h(
          'button',
          { type: 'button', className: 'case__close', onClick: close, 'data-magnetic': '' },
          h('span', { className: 'case__close-lines', 'aria-hidden': true }),
          h('span', { className: 'visually-hidden' }, text.close),
        ),
        h(
          'article',
          { className: 'case__inner' },
          h('h2', { className: 'case__title', id: 'case-title' }, localize(shown.fullTitle, lang)),
          h(
            'dl',
            { className: 'case__meta' },
            metaItem(text.context, localize(shown.context, lang)),
            metaItem(text.stack, shown.stack.join(', ')),
            metaItem(text.period, localize(shown.period, lang)),
          ),
          h(
            'div',
            { className: 'case__cover', style: { '--cover-bg': shown.cover.background } },
            h(ProjectCover, { key: shown.id, kind: shown.cover.kind }),
          ),
          h(
            'div',
            { className: 'case__body' },
            h('p', { className: 'case__summary' }, localize(shown.summary, lang)),
            h(
              'div',
              { className: 'case__result' },
              h('p', { className: 'case__label' }, text.result),
              h('p', { className: 'case__result-value' }, localize(shown.result.value, lang)),
              h('p', { className: 'case__result-text' }, localize(shown.result.text, lang)),
            ),
            h(
              'ul',
              { className: 'case__points' },
              localize(shown.details, lang).map((point) => h('li', { key: point }, point)),
            ),
          ),
          shown.demo &&
            h(
              'figure',
              { className: 'case__demo' },
              h(DemoVideo, { key: shown.id, demo: shown.demo, label: localize(shown.demo.caption, lang) }),
              h('figcaption', { className: 'case__demo-caption' }, localize(shown.demo.caption, lang)),
            ),
          h(
            'div',
            { className: 'case__links' },
            shown.code &&
              h(
                'a',
                { className: 'button-pill', href: shown.code, rel: 'noopener', target: '_blank', 'data-magnetic': '' },
                h('span', { className: 'button-fill', 'aria-hidden': true }),
                h('span', null, text.code),
              ),
            nextProject &&
              h(
                'button',
                { type: 'button', className: 'button-pill', onClick: onNext, 'data-magnetic': '' },
                h('span', { className: 'button-fill', 'aria-hidden': true }),
                h('span', null, text.next(localize(nextProject.title, lang))),
              ),
          ),
        ),
      ),
  );
}

/**
 * Démonstration filmée, muette et en boucle. Avec « réduire les animations »,
 * elle ne démarre pas seule : l'image d'aperçu s'affiche avec les commandes de lecture.
 */
function DemoVideo({ demo, label }) {
  const videoRef = useRef(null);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reduced) return;
    // muted en propriété : React ne pose pas l'attribut, et les navigateurs n'acceptent la lecture automatique que sans son.
    video.muted = true;
    video.play().catch(() => {}); // lecture refusée (mode économie d'énergie) : l'image d'aperçu reste affichée
  }, [reduced]);

  return h('video', {
    ref: videoRef,
    className: 'case__demo-video',
    src: demo.video,
    poster: demo.poster,
    width: demo.width,
    height: demo.height,
    muted: true,
    loop: true,
    playsInline: true,
    controls: reduced,
    preload: reduced ? 'none' : 'auto',
    'aria-label': label,
  });
}

function metaItem(label, value) {
  return h('div', null, h('dt', { className: 'case__label' }, label), h('dd', null, value));
}
