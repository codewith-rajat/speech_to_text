// Minimal toast utility that doesn't require global state or libraries
export function showToast(message, type = 'info', duration = 3000) {
  try {
    const root = document.createElement('div');
    root.className = `fixed top-4 right-4 z-50 max-w-xs p-3 rounded shadow-lg transform transition-all duration-200 ${
      type === 'error' ? 'bg-red-600 text-white' : type === 'success' ? 'bg-emerald-600 text-white' : 'bg-gray-800 text-white'
    }`;
    root.style.opacity = '0';
    root.style.pointerEvents = 'auto';
    root.innerText = message;
    document.body.appendChild(root);
    // force reflow then fade in
    requestAnimationFrame(() => {
      root.style.opacity = '1';
    });
    setTimeout(() => {
      root.style.opacity = '0';
      setTimeout(() => document.body.removeChild(root), 300);
    }, duration);
  } catch (e) {
    // fallback
  // ignore in environments without DOM
  }
}
