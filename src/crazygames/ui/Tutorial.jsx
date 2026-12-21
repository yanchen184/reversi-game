import { useState } from 'react';
import { t } from '../i18n.js';

const STEPS = ['tutorial1', 'tutorial2', 'tutorial3'];

/** In-match tips shown during the first match. Does not block the board. */
export default function Tutorial({ onDone }) {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  return (
    <div className="cg-tutorial" data-testid="tutorial">
      <div className="cg-tutorial-step">{step + 1}/{STEPS.length}</div>
      <p>{t(STEPS[step])}</p>
      <div className="cg-tutorial-actions">
        <button type="button" className="cg-btn small primary" data-testid="btn-tutorial-next" onClick={() => (last ? onDone() : setStep(step + 1))}>
          {t('tutorialNext')}
        </button>
        {!last && <button type="button" className="cg-btn small ghost" data-testid="btn-tutorial-skip" onClick={onDone}>{t('skip')}</button>}
      </div>
    </div>
  );
}
