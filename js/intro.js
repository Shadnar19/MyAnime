// =====================================================
// INTRO tipo opening (con botón para saltarla)
// =====================================================
import { $ } from './utils.js';

const DURACION = 4800; // ms

export function iniciarIntro() {
  const el = $('intro');

  // No repetir la intro durante la misma sesión, ni si el usuario prefiere menos animación
  let yaVista = false;
  try { yaVista = sessionStorage.getItem('introVista') === '1'; } catch (e) {}
  if (yaVista || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.remove();
    return;
  }

  // Título letra a letra
  const titulo = $('intro-titulo');
  'MYANIME'.split('').forEach((letra, i) => {
    const l = document.createElement('span');
    l.className = 'l' + (i >= 2 ? ' acento' : '');
    const interior = document.createElement('i');
    interior.textContent = letra;
    interior.style.animationDelay = (1.0 + i * 0.09) + 's';
    l.appendChild(interior);
    titulo.appendChild(l);
  });

  // Contador 0 -> 100
  const num = $('intro-num');
  const inicio = performance.now();
  let raf;
  (function contar(ahora) {
    const p = Math.min((ahora - inicio) / DURACION, 1);
    num.textContent = Math.round(p * 100);
    if (p < 1) raf = requestAnimationFrame(contar);
  })(inicio);

  let cerrada = false;
  const temporizador = setTimeout(cerrar, DURACION);

  function cerrar() {
    if (cerrada) return;
    cerrada = true;
    clearTimeout(temporizador);
    cancelAnimationFrame(raf);
    document.removeEventListener('keydown', alTeclear);
    el.classList.add('saliendo');
    setTimeout(() => el.remove(), 750);
    try { sessionStorage.setItem('introVista', '1'); } catch (e) {}
  }

  function alTeclear(e) {
    if (e.key === 'Escape' || e.key === 'Enter') cerrar();
  }

  $('btn-skip').addEventListener('click', cerrar);
  document.addEventListener('keydown', alTeclear);
}
