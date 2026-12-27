// One beat a second. Browsers slow down a hidden page's own timers, but not a worker's.
setInterval(() => postMessage(0), 1000);
