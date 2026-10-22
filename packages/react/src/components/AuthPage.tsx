import * as React from 'react';
import type { FullTurnOptions } from '@starlove/ui/sky';
import { cx } from './cx';
import { useFullTurn } from './Sky';

/** The heading's id, which AuthForm names itself by. */
const AuthTitle = React.createContext<string | undefined>(undefined);

export interface AuthPageProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** The image at the pole: the app's star, square, decorative. */
  star: string;
  /** The star image's width and height in pixels, so it has its room before it loads. Default 76. */
  starSize?: number;
  /** The page's heading. Default "Sign in". */
  title?: React.ReactNode;
  /** The heading's id. Default: one from useId. */
  titleId?: string;
  /** A line above the heading: the app's mark and name. */
  brand?: React.ReactNode;
  /** A sentence under the heading. */
  lede?: React.ReactNode;
  /** Another way to sign in (a passkey button, say), under a divider. */
  alt?: React.ReactNode;
  /** The divider's word. Default "or". */
  altLabel?: React.ReactNode;
  /** Whether `alt` needs JavaScript, and so is hidden without it. Default true. */
  altNeedsScript?: boolean;
  /** A footnote under the card's content. */
  note?: React.ReactNode;
  /** The card's foot: the Night/Day switch, say. */
  tools?: React.ReactNode;
  /** The full turn's options (sky.d.ts), read once, on mount. */
  sky?: FullTurnOptions;
}

/**
 * The sign-in page (`templates/auth`): the full turn of the sky, always night
 * and centred on the app's star, with a sign-in card where starscape.biz has
 * its contact block. On phones the card comes first. Server-rendered, it's
 * complete without JavaScript; the sky starts on mount and goes on unmount.
 *
 * ```tsx
 * <AuthPage star="/star.png" brand={<>…</>} tools={<ThemeSwitch />}
 *           alt={<button type="button" data-variant="ghost">Sign in with a passkey</button>}>
 *   <AuthForm action="/sign-in" error={error} forgot={<a className="auth-forgot" href="/forgot/">Forgot your password?</a>}>
 *     <input type="hidden" name="csrf" value={token} />
 *   </AuthForm>
 * </AuthPage>
 * ```
 *
 * Pair with `import '@starlove/ui/components/sky';` and
 * `import '@starlove/ui/templates/auth';`.
 */
export const AuthPage = React.forwardRef<HTMLElement, AuthPageProps>(function AuthPage(
  {
    star,
    starSize = 76,
    title = 'Sign in',
    titleId,
    brand,
    lede,
    alt,
    altLabel = 'or',
    altNeedsScript = true,
    note,
    tools,
    sky,
    className,
    children,
    ...rest
  },
  forwarded,
) {
  const generated = React.useId();
  const headingId = titleId ?? `${generated}-title`;
  const local = React.useRef<HTMLElement | null>(null);
  const setRef = React.useCallback(
    (node: HTMLElement | null) => {
      local.current = node;
      if (typeof forwarded === 'function') forwarded(node);
      else if (forwarded) forwarded.current = node;
    },
    [forwarded],
  );
  useFullTurn(local, sky);

  return (
    <main ref={setRef} className={cx('auth sky-turn', className)} data-sky-turn="arrived" {...rest}>
      <div className="sky" aria-hidden="true" />
      <div className="auth-card">
        {brand != null && <p className="auth-brand">{brand}</p>}
        <h1 id={headingId}>{title}</h1>
        {lede != null && <p className="auth-lede">{lede}</p>}
        <AuthTitle.Provider value={headingId}>{children}</AuthTitle.Provider>
        {alt != null && (
          <div className="auth-alt" data-js-only={altNeedsScript ? '' : undefined}>
            <p className="auth-or">{altLabel}</p>
            {alt}
          </div>
        )}
        {note != null && <p className="auth-note">{note}</p>}
        {tools != null && <div className="auth-tools">{tools}</div>}
      </div>
      <div className="sky-turn-star" data-sky-pole aria-hidden="true">
        <img src={star} alt="" width={starSize} height={starSize} />
      </div>
    </main>
  );
});

export interface AuthFormProps extends React.FormHTMLAttributes<HTMLFormElement> {
  /** The message after a failed try; nothing when there's none. Fields are marked invalid while it shows. */
  error?: React.ReactNode;
  /** Default "Username or email". */
  usernameLabel?: React.ReactNode;
  /** Default "Password". */
  passwordLabel?: React.ReactNode;
  /** Default "Sign in". */
  submitLabel?: React.ReactNode;
  /** The fields' names, as the server reads them. Default "username" and "password". */
  usernameName?: string;
  passwordName?: string;
  /** "email" when only an email address will do. Default "text". */
  usernameType?: 'text' | 'email';
  /** The username to fill in again after a failed try. */
  defaultUsername?: string;
  /** The forgotten-password link: `<a className="auth-forgot" href="/forgot/">…</a>`. */
  forgot?: React.ReactNode;
}

/**
 * The sign-in form of `templates/auth`: labelled by the page's heading, with
 * `autocomplete="username"` and `"current-password"` so password managers
 * fill it, and an error region (`role="alert"`) that both fields name in
 * `aria-describedby`. Children go first inside the form: a CSRF token's
 * hidden input, say. Posts by default; pass `onSubmit` to sign in without a
 * reload, and `error` to say what went wrong.
 */
export const AuthForm = React.forwardRef<HTMLFormElement, AuthFormProps>(function AuthForm(
  {
    error,
    usernameLabel = 'Username or email',
    passwordLabel = 'Password',
    submitLabel = 'Sign in',
    usernameName = 'username',
    passwordName = 'password',
    usernameType = 'text',
    defaultUsername,
    forgot,
    method = 'post',
    className,
    children,
    ...rest
  },
  ref,
) {
  const titleId = React.useContext(AuthTitle);
  const id = React.useId();
  const errorId = `${id}-error`;
  const invalid = error != null && error !== false && error !== '' ? true : undefined;
  const labelled = rest['aria-label'] == null && rest['aria-labelledby'] == null ? titleId : undefined;
  return (
    <form ref={ref} className={cx('auth-form', className)} method={method} aria-labelledby={labelled} {...rest}>
      {children}
      <p className="auth-error" id={errorId} role="alert">
        {error}
      </p>
      <div className="auth-field">
        <label htmlFor={`${id}-username`}>{usernameLabel}</label>
        <input
          id={`${id}-username`}
          name={usernameName}
          type={usernameType}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={defaultUsername}
          aria-describedby={errorId}
          aria-invalid={invalid}
        />
      </div>
      <div className="auth-field">
        <label htmlFor={`${id}-password`}>{passwordLabel}</label>
        <input
          id={`${id}-password`}
          name={passwordName}
          type="password"
          autoComplete="current-password"
          required
          aria-describedby={errorId}
          aria-invalid={invalid}
        />
      </div>
      <div className="auth-actions">
        <button type="submit">{submitLabel}</button>
        {forgot}
      </div>
    </form>
  );
});
