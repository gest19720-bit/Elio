import { signIn, signUp, redirectIfAuthenticated } from './auth.js';
import { friendlyError } from './supabase-client.js';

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
  if (!safeReturnTo()) redirectIfAuthenticated();
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const message = document.querySelector('[data-message]');
    button.disabled = true;
    message.textContent = 'Elio is getting things ready…';
    message.dataset.state = '';
    try {
      if (form.dataset.authForm === 'signup') {
        const fullName = form.fullName.value.trim();
        const result = await signUp({ fullName, email: form.email.value.trim(), password: form.password.value });
        if (result.session) window.location.href = 'onboarding.html';
        else {
          message.textContent = 'Check your email to confirm your account, then sign in to continue.';
          message.dataset.state = 'success';
          button.disabled = false;
        }
      } else {
        await signIn(form.email.value.trim(), form.password.value);
        const destination = new URL(safeReturnTo() || 'dashboard.html', window.location.href);
        window.location.assign(destination.href);
      }
    } catch (error) {
      message.textContent = friendlyError(error, 'We could not complete that request. Please check your details and try again.');
      message.dataset.state = 'error';
      button.disabled = false;
    }
  });
}
