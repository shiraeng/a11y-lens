import { useI18n } from '../i18n/I18nProvider';
import { BLUR_STD_DEVIATION, filterId, MATRICES, SIM_MODES, toFeColorMatrixValues, type SimMode } from '../simulations';

/** The SVG filters that the screenshot refers to with `filter: url(#…)`. Rendered once, invisible. */
export function SimulationFilters() {
  return (
    <svg className="visually-hidden" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {(Object.keys(MATRICES) as (keyof typeof MATRICES)[]).map((mode) => (
          <filter key={mode} id={filterId(mode)} colorInterpolationFilters="linearRGB">
            <feColorMatrix type="matrix" values={toFeColorMatrixValues(MATRICES[mode])} />
          </filter>
        ))}
        <filter id={filterId('blur')}>
          <feGaussianBlur stdDeviation={BLUR_STD_DEVIATION} />
        </filter>
      </defs>
    </svg>
  );
}

/**
 * "View as" picker: native radio buttons, so arrow keys and screen readers work with no extra code.
 * The explanation below is a polite live region, so each change is announced with its meaning.
 */
export function ViewAs({ value, onChange }: { value: SimMode; onChange: (mode: SimMode) => void }) {
  const { t } = useI18n();
  return (
    <div className="view-as">
      <fieldset>
        <legend>{t('view.label')}</legend>
        <div className="view-options">
          {SIM_MODES.map((mode) => (
            <label key={mode}>
              <input type="radio" name="view-as" value={mode} checked={value === mode} onChange={() => onChange(mode)} />
              <span>{t(`view.${mode}` as const)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="view-desc small" role="status">
        <strong>{t(`view.${value}` as const)}.</strong> {t(`view.${value}.desc` as const)}
        {value !== 'normal' && <> {t('view.note')}</>}
      </p>
    </div>
  );
}
