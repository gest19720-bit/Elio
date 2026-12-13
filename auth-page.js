const safeReturnTo = () => {
  const value = new URLSearchParams(location.search).get('return_to') || '';
  if (!value.startsWith('/') || value.startsWith('//')) return '';
  try {
    const target = new URL(value, window.location.origin);
    return target.origin === window.location.origin ? `${target.pathname}${target.search}${target.hash}` : '';
  } catch {
    return '';
  }
};

const form = document.querySelector('[data-auth-form]');
if (form) {
  const message = form.querySelector('[data-message]');
  const showError = async error => {
    let text = String(error?.message || 'We could not complete that request. Please check your details and try again.');
    try {
      const { friendlyError } = await import('./supabase-client.js');
      text = friendlyError(error, text);
    } catch {
      // Keep a visible module or network error even if Supabase itself cannot load.
    }
    message.textContent = text;
    message.dataset.state = 'error';
    form.querySelector('button[type="submit"]').disabled = false;
  };

  // Bind before loading Supabase so a missing vendor/config module becomes a
  // visible error after submit instead of leaving a native form that appears inert.
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    message.textContent = 'Elio is getting things ready…';
    message.dataset.state = '';
    try {
      const { signIn, signUp } = await import('./auth.js');
      if (form.dataset.authForm === 'signup') {
        const fullName = form.fullName.value.trim();
        const result = await signUp({ fullName, email: form.email.value.trim(), password: form.password.value });
        if (result.session) window.location.assign(new URL('onboarding.html', window.location.href));
        else {
          message.textContent = 'Check your email to confirm your account, then sign in to continue.';
          message.dataset.state = 'success';
          button.disabled = false;
        }
      } else {
        const result = await signIn(form.email.value.trim(), form.password.value);
        if (!result.session) throw new Error('Sign-in did not return an active session. Confirm your email, then try again.');
        const destination = new URL(safeReturnTo() || 'dashboard.html', window.location.href);
        window.location.assign(destination.href);
      }
    } catch (error) {
      await showError(error);
    }
  });

  if (!safeReturnTo()) {
    import('./auth.js')
      .then(({ redirectIfAuthenticated }) => redirectIfAuthenticated())
      .catch(showError);
  }
}
