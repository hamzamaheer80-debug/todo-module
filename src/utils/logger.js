const isTest = process.env.NODE_ENV === 'test';

module.exports = {
  info: (...args) => !isTest && console.log(...args),
  error: (...args) => !isTest && console.error(...args),
};
