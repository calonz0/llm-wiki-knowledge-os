function createTimer() {
  const start = Date.now();
  return {
    elapsed: () => Date.now() - start,
    mark: (label) => ({ [label]: Date.now() - start }),
  };
}

function withTiming(fn) {
  return async (...args) => {
    const timer = createTimer();
    const result = await fn(...args);
    return { result, elapsed_ms: timer.elapsed() };
  };
}

module.exports = { createTimer, withTiming };
