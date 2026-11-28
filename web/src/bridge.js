export const isNative = () => !!window.ReactNativeWebView;

export const toNative = (type, payload) =>
  window.ReactNativeWebView?.postMessage(JSON.stringify({ type, payload }));

export function onNative(type, handler) {
  const listener = (e) => e.detail.type === type && handler(e.detail.payload);
  window.addEventListener('native', listener);
  return () => window.removeEventListener('native', listener);
}

export function ask(type, replyType, payload) {
  return new Promise((resolve) => {
    const off = onNative(replyType, (data) => { off(); resolve(data); });
    toNative(type, payload);
  });
}
