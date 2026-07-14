
let captchaRespuesta = 0;

function generarCaptcha() {
  const a = Math.floor(Math.random() * 10) + 1;
  const b = Math.floor(Math.random() * 10) + 1;
  const operaciones = ['+', '-', 'x'];
  const op = operaciones[Math.floor(Math.random() * operaciones.length)];

  let pregunta = '';
  if (op === '+') { captchaRespuesta = a + b; pregunta = `¿Cuánto es ${a} + ${b}?`; }
  if (op === '-') { captchaRespuesta = a - b; pregunta = `¿Cuánto es ${a} - ${b}?`; }
  if (op === 'x') { captchaRespuesta = a * b; pregunta = `¿Cuánto es ${a} × ${b}?`; }

  const el = document.getElementById('captcha-question');
  if (el) el.textContent = pregunta;
}

// Comprueba si el usuario respondió bien el captcha
function validarCaptcha() {
  const resp = parseInt(document.getElementById('captcha-resp')?.value);
  return resp === captchaRespuesta;
}

// Generar el captcha al cargar la página
document.addEventListener('DOMContentLoaded', generarCaptcha);
