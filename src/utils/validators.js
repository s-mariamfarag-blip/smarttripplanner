export function validateTitle(value) {
  const text = String(value).trim();
  if (!text) return 'Title is required.';
  if (text.length > 80) return 'Title must be 80 characters or fewer.';
  return '';
}

export function validateBudget(value) {
  const number = Number(value);
  if (String(value).trim() === '' || !Number.isFinite(number) || number < 0) {
    return 'Budget must be a number of zero or more.';
  }
  return '';
}

export function validateActivity({ title, duration, cost }) {
  const errors = {};
  const titleError = validateTitle(title);
  if (titleError) errors.title = titleError;

  const minutes = Number(duration);
  if (
    String(duration).trim() === '' ||
    !Number.isFinite(minutes) ||
    minutes < 0 ||
    minutes > 1440
  ) {
    errors.duration = 'Duration must be between 0 and 1440 minutes.';
  }

  const amount = Number(cost);
  if (String(cost).trim() === '' || !Number.isFinite(amount) || amount < 0) {
    errors.cost = 'Cost must be zero or more.';
  }
  return errors;
}
