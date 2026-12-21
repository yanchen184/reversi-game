import { useEffect, useRef } from 'react';
import { t } from '../i18n.js';
import Avatar from './Avatar.jsx';

/** End-of-match overlay. result.stars is set for ladder matches; rival is the match setup. */
export default function ResultPanel({ result, rival, onContinue, onRetry, onExit }) {
  const primary = useRef(null);
  useEffect(() => { primary.current?.focus(); }, []);
  const puzzle = result.kind !== 'ladder';
  let heading;
  if (puzzle) heading = result.win ? t('puzzleSolved') : t('puzzleFailed');
  else if (result.win) heading = t('win');
  else heading = result.draw ? t('draw') : t('lose');

  return (
    <div className="cg-result-backdrop">
      <div className={`cg-result ${result.win ? 'won' : 'lost'}`} role="dialog" aria-label={heading} data-testid="result">
        {rival && (
          <div className="cg-result-rival">
            <Avatar id={rival.portrait} emoji={rival.avatar} size="lg" />
            <span className="cg-result-vs">{rival.title}</span>
          </div>
        )}
        <h2>{heading}</h2>
        <div className="cg-result-score">{t('score', { a: result.mine, b: result.theirs })}</div>
        {typeof result.stars === 'number' && (
          <div className="cg-result-stars" data-testid="result-stars" aria-label={t('stars', { n: result.stars })}>
            {[1, 2, 3].map((i) => <span key={i} className={i <= result.stars ? 'on' : ''}>★</span>)}
          </div>
        )}
        {!puzzle && <div className="cg-small">{t('starRules')}</div>}
        {result.unlocked && <div className="cg-unlock" data-testid="unlock">{t('newUnlock', { name: result.unlocked })}</div>}
        {result.bonus && <div className="cg-unlock">{result.bonus}</div>}
        <div className="cg-result-actions">
          {result.win ? (
            <>
              <button ref={primary} type="button" className="cg-btn primary" data-testid="btn-continue" onClick={onContinue}>{t('next')}</button>
              {!puzzle && <button type="button" className="cg-btn" data-testid="btn-retry" onClick={onRetry}>{t('retry')}</button>}
            </>
          ) : (
            <button ref={primary} type="button" className="cg-btn primary" data-testid="btn-retry" onClick={onRetry}>{t('retry')}</button>
          )}
          <button type="button" className="cg-btn ghost" data-testid="btn-result-menu" onClick={onExit}>{t('menu')}</button>
        </div>
      </div>
    </div>
  );
}
