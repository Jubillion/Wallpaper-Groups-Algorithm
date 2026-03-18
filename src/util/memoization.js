let caches = [];

function memoize(fn) {
    let cache = new Map();
    caches.push(cache);
    return function (...args) {
        let key = JSON.stringify(args);
        if (cache.has(key)) {
            return cache.get(key);
        } else {
            let result = fn.apply(this, args);
            cache.set(key, result);
            return result;
        }
    };
}

function clearCaches() {
    caches.forEach(cache => cache.clear());
}

export { memoize, clearCaches };