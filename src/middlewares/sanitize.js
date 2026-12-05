// Drops keys like "$gt" or "a.b" from user input so they can't be used
// as MongoDB operators. (express-mongo-sanitize doesn't support Express 5.)
function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') {
    const result = {};
    for (const [key, val] of Object.entries(value)) {
      if (!key.startsWith('$') && !key.includes('.')) result[key] = clean(val);
    }
    return result;
  }
  return value;
}

function sanitize(req, res, next) {
  if (req.body) req.body = clean(req.body);
  req.params = clean(req.params);
  Object.defineProperty(req, 'query', { value: clean(req.query), writable: true, configurable: true });
  next();
}

module.exports = sanitize;
module.exports.clean = clean;
