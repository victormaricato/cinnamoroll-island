const TIPS = [
  'Suas orelhas guardam uma surpresa. Milk sabe qual é!',
  'Siga a estrelinha: seus amigos estão esperando por você.',
  'Sem pressa: uma boa aventura também tem pausas.',
];
export function startLoading({
  document: doc = globalThis.document,
  schedule = setInterval,
  cancel = clearInterval,
  events = globalThis,
} = {}) {
  let index = 0,
    failed = false,
    finished = false;
  const timer = schedule(() => {
    doc.querySelector('#loading-tip').textContent = TIPS[index++ % TIPS.length];
  }, 2200);
  function fail() {
    if (failed) return;
    failed = true;
    cancel(timer);
    doc.querySelector('#loading').hidden = false;
    doc.querySelector('#loading h2').textContent = 'Não foi possível preparar a ilha';
    doc.querySelector('#loading-tip').textContent =
      'Tente abrir novamente. Confira se a aceleração gráfica está disponível no seu navegador.';
    const button = doc.createElement('button');
    button.className = 'primary';
    button.textContent = 'Tentar novamente';
    button.onclick = () => globalThis.location.reload();
    doc.querySelector('#loading').append(button);
  }
  events.addEventListener('error', fail);
  events.addEventListener('unhandledrejection', fail);
  return () => {
    if (finished) return;
    finished = true;
    cancel(timer);
    events.removeEventListener('error', fail);
    events.removeEventListener('unhandledrejection', fail);
    if (!failed) doc.querySelector('#loading').hidden = true;
  };
}
