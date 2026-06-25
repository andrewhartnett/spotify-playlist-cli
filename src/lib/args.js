function getRequiredArg(args, key, helpText) {
  const value = args[key];
  if (value === undefined || value === null || value === '') {
    throw new Error(`Missing required argument --${key}. ${helpText || ''}`.trim());
  }
  return value;
}

function toBool(value, fallback = false) {
  if (value === undefined) return fallback;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).toLowerCase().trim();
  if (['true', '1', 'yes', 'y'].includes(normalized)) return true;
  if (['false', '0', 'no', 'n'].includes(normalized)) return false;
  return fallback;
}

module.exports = {
  getRequiredArg,
  toBool
};
