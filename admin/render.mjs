export function valid(key, value, limit) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= limit &&
    (!key.endsWith('_instagram') || /^[a-zA-Z0-9._]{1,30}$/.test(value));
}

export function render(template, fields, content) {
  const entities = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
  return template.replace(/{{(\w+)}}/g, (_, key) => {
    const [, , fallback, limit] = fields[key];
    const value = valid(key, content?.[key], limit) ? content[key] : fallback;
    return value.replace(/[&<>"']/g, c => entities[c]).replace(/\r?\n/g, '<br>');
  });
}
