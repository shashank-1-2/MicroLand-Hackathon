import { useNavigate } from 'react-router';
import { IconButton } from './IconButton.jsx';
import { useT } from '../i18n/index.js';

/**
 * 72 dp app bar with an optional back button and at most one action.
 * @param {{ title: import('react').ReactNode, back?: string|boolean, backLabel?: string, action?: import('react').ReactNode }} props
 * `back`: a path, or true for history back.
 */
export function TopAppBar({ title, back, backLabel, action }) {
  const t = useT();
  const navigate = useNavigate();
  return (
    <header className="ms-appbar -mx-4">
      {back && (
        <IconButton
          icon="back"
          label={backLabel ?? t('common.back')}
          onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}
        />
      )}
      <h1 className="ms-appbar__title">{title}</h1>
      {action}
    </header>
  );
}
