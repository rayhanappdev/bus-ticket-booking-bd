// Login / register with demo quick-fill.
import { api } from '../services/api.js';
import { setSession } from '../services/state.js';
import { esc, toast, formData } from '../utils/dom.js';

export function authPage(root, mode = 'login') {
  const isLogin = mode === 'login';
  root.innerHTML = `<div class="container page"><div class="card auth-wrap">
    <h2 class="center">${isLogin ? 'Welcome back' : 'Create your account'}</h2>
    <p class="muted center">${isLogin ? 'Login to manage bookings and faster checkout.' : 'Book faster and track every journey.'}</p>
    <form id="auth-form">
      ${isLogin ? '' : `<div class="field"><label>Full name</label><input class="input" name="name" required placeholder="Your name" /></div>
      <div class="field"><label>Mobile (01XXXXXXXXX)</label><input class="input" name="phone" required placeholder="01712345678" /></div>`}
      <div class="field"><label>Email</label><input class="input" name="email" type="email" required placeholder="you@example.com" /></div>
      <div class="field"><label>Password</label><input class="input" name="password" type="password" required minlength="6" placeholder="••••••" /></div>
      <button class="btn btn-primary btn-block" type="submit">${isLogin ? 'Login' : 'Register'}</button>
    </form>
    <p class="center muted">${isLogin ? 'New here? <a href="#/register">Create an account</a>' : 'Already registered? <a href="#/login">Login</a>'}</p>
    <div class="demo-box"><strong>Demo accounts</strong>
      <div class="row gap wrap" style="margin-top:.6rem">
        <button class="btn btn-ghost btn-sm" data-demo="demo@jatribd.com|demo1234">Passenger demo</button>
        <button class="btn btn-ghost btn-sm" data-demo="admin@jatribd.com|admin1234">Admin demo</button>
      </div><p class="muted small" style="margin:.6rem 0 0">demo@jatribd.com / demo1234 · admin@jatribd.com / admin1234</p></div>
  </div></div>`;
  root.querySelectorAll('[data-demo]').forEach((btn) => btn.addEventListener('click', () => {
    const [email, password] = btn.dataset.demo.split('|');
    const form = root.querySelector('#auth-form');
    form.email.value = email;
    form.password.value = password;
    if (!isLogin) location.hash = '#/login';
    toast('Demo credentials filled — press Login');
  }));
  root.querySelector('#auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const data = await api.post(isLogin ? '/api/auth/login' : '/api/auth/register', formData(e.target));
      setSession(data.token, data.user);
      toast(`Welcome, ${data.user.name}`);
      location.hash = data.user.role === 'admin' ? '#/admin' : '#/bookings';
      window.dispatchEvent(new Event('hashchange'));
    } catch (err) { toast(err.message, 'error'); }
  });
}
