import { supabase, requireSession, ensureProfile, friendlyError } from './supabase-client.js';
import { logActivity } from './activity-service.js';

const session = await requireSession({ redirect: 'login.html' });

if (session) {
  const form = document.querySelector('#onboarding-form');
  const steps = [...document.querySelectorAll('[data-step]')];
  const nextButton = form.querySelector('[data-next]');
  const finishButton = form.querySelector('[data-finish]');
  const backButton = form.querySelector('[data-back]');
  const progressLabel = document.querySelector('#step-caption');
  const progressBar = document.querySelector('[role="progressbar"]');
  const progressFill = document.querySelector('[data-progress-fill]');
  const state = {
    businessName: '',
    industry: '',
    size: '',
    helpAreas: [],
    automationLevel: 'Assisted'
  };
  let step = 1;

  const setMessage = (text, kind = '') => {
    const message = form.querySelector('[data-message]');
    message.textContent = text;
    message.dataset.state = kind;
  };

  const setChoice = (button, selected) => {
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  };

  const showStep = nextStep => {
    step = Math.max(1, Math.min(3, nextStep));
    steps.forEach(panel => {
      const active = Number(panel.dataset.step) === step;
      panel.hidden = !active;
      panel.classList.remove('is-current');
      if (active) requestAnimationFrame(() => panel.classList.add('is-current'));
    });
    progressLabel.textContent = `${['Your business', 'Choose your focus', 'Owner review'][step - 1]} · Step ${step} of 3`;
    progressBar.setAttribute('aria-valuenow', String(step));
    progressFill.style.width = `${(step / 3) * 100}%`;
    backButton.hidden = step === 1;
    nextButton.hidden = step === 3;
    finishButton.hidden = step !== 3;
    if (step === 1) document.querySelector('#businessName').focus({ preventScroll: true });
    else steps[step - 1].querySelector('button')?.focus({ preventScroll: true });
  };

  const restoreExistingBusiness = async () => {
    const { data: business, error } = await supabase.from('businesses').select('*').maybeSingle();
    if (error) throw error;
    if (!business) return;
    state.businessName = business.name || '';
    state.industry = business.industry || '';
    state.size = business.size || '';
    state.helpAreas = [...(business.help_areas || [])];
    state.automationLevel = business.automation_level === 'Manual' ? 'Manual' : 'Assisted';
    form.businessName.value = state.businessName;
    form.industry.value = state.industry;
    document.querySelectorAll('[data-choice="size"]').forEach(button => setChoice(button, button.dataset.value === state.size));
    document.querySelectorAll('[data-choice="helpAreas"]').forEach(button => setChoice(button, state.helpAreas.includes(button.dataset.value)));
    document.querySelectorAll('[data-choice="automationLevel"]').forEach(button => setChoice(button, button.dataset.value === state.automationLevel));
  };

  document.querySelectorAll('[data-choice]').forEach(button => {
    button.addEventListener('click', () => {
      const { choice, value } = button.dataset;
      if (choice === 'helpAreas') {
        state.helpAreas = state.helpAreas.includes(value)
          ? state.helpAreas.filter(area => area !== value)
          : [...state.helpAreas, value];
        setChoice(button, state.helpAreas.includes(value));
      } else {
        state[choice] = value;
        document.querySelectorAll(`[data-choice="${choice}"]`).forEach(option => setChoice(option, option === button));
      }
      setMessage('');
    });
  });

  nextButton.addEventListener('click', () => {
    setMessage('');
    if (step === 1) {
      state.businessName = form.businessName.value.trim();
      state.industry = form.industry.value.trim();
      if (!state.businessName || !state.industry || !state.size) {
        setMessage('Add your business name and industry, then choose your team size.', 'error');
        if (!state.businessName) form.businessName.focus();
        else if (!state.industry) form.industry.focus();
        else document.querySelector('[data-choice="size"]')?.focus();
        return;
      }
    }
    if (step === 2 && !state.helpAreas.length) {
      setMessage('Choose at least one area to continue.', 'error');
      document.querySelector('[data-choice="helpAreas"]')?.focus();
      return;
    }
    showStep(step + 1);
  });

  backButton.addEventListener('click', () => {
    setMessage('');
    showStep(step - 1);
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (step !== 3 || !['Assisted', 'Manual'].includes(state.automationLevel)) return;
    const submit = form.querySelector('[data-finish]');
    submit.disabled = true;
    submit.querySelector('span').textContent = 'Creating your workspace…';
    setMessage('Saving your workspace and review preference…');

    try {
      await ensureProfile(session.user, session.user.user_metadata?.full_name || '');
      const { data: business, error } = await supabase.from('businesses').upsert({
        owner_id: session.user.id,
        name: state.businessName,
        industry: state.industry,
        size: state.size,
        help_areas: state.helpAreas,
        communication_style: 'Friendly',
        automation_level: state.automationLevel
      }, { onConflict: 'owner_id' }).select().single();
      if (error) throw error;

      const { error: workflowError } = await supabase.rpc('seed_elio_workflows', { target_business_id: business.id });
      if (workflowError) throw workflowError;
      await logActivity({ businessId: business.id, actor: 'System', action: 'Completed workspace setup', entityType: 'business', entityId: business.id });
      window.location.href = 'dashboard.html';
    } catch (error) {
      setMessage(friendlyError(error, 'Elio could not save your workspace. Check your connection and try again.'), 'error');
      submit.disabled = false;
      submit.querySelector('span').textContent = 'Create my workspace';
    }
  });

  try {
    await restoreExistingBusiness();
  } catch (error) {
    setMessage(friendlyError(error, 'Elio could not load your existing workspace details.'), 'error');
  }
  showStep(1);
}
