import './support-demo.css';

const demo = document.querySelector('#support-demo');
const log = demo.querySelector('.support-log');
const welcome = log.firstElementChild;
const form = demo.querySelector('form');
const input = form.querySelector('input');
const prompts = [...demo.querySelectorAll('[data-intent]')];
const steps = [...demo.querySelectorAll('li')];
const status = demo.querySelector('.support-status');
const ticket = demo.querySelector('#support-ticket-id');
const reset = demo.querySelector('.support-reset');
const answers = {
  account: 'در صفحهٔ ورود، «فراموشی رمز عبور» رو انتخاب کنید. لینک تغییر رمز به ایمیل حسابتون می‌رسه.',
  order: 'در بخش «سفارش‌های من» حساب کاربری‌تون می‌تونید آخرین وضعیت سفارش و کد پیگیری رو ببینید.',
  agent: 'درخواست نمونه به صف کارشناس ارجاع شد. خلاصهٔ همین گفت‌وگو همراه درخواست ثبت شد.'
};
let timer;

function showStatus(message, step) {
  status.textContent = message;
  steps.forEach((element, index) => {
    element.classList.toggle('is-done', index < step);
    if (index === step) element.setAttribute('aria-current', 'step');
    else element.removeAttribute('aria-current');
  });
}

function append(message, fromUser = false) {
  const bubble = document.createElement('p');
  bubble.className = fromUser ? 'support-bubble support-bubble--user' : 'support-bubble';
  bubble.textContent = message;
  log.append(bubble);
  log.scrollTop = log.scrollHeight;
}

function send(message, intent) {
  if (!message || timer) return;
  append(message, true);
  input.value = '';
  reset.disabled = false;
  form.querySelector('button').disabled = true;
  prompts.forEach(button => { button.disabled = true; });
  ticket.textContent = 'TEM-1042';
  showStatus('ثبت شد · چت‌بات در حال بررسی است', 1);
  timer = setTimeout(() => {
    append(answers[intent]);
    showStatus(intent === 'agent' ? 'ارجاع‌شده به کارشناس' : 'پاسخ ارسال شد', 2);
    form.querySelector('button').disabled = false;
    prompts.forEach(button => { button.disabled = false; });
    timer = undefined;
  }, 650);
}

prompts.forEach(button => button.addEventListener('click', () => send(button.textContent.trim(), button.dataset.intent)));
form.addEventListener('submit', event => {
  event.preventDefault();
  const message = input.value.trim();
  const intent = /کارشناس|انسان/.test(message) ? 'agent'
    : /سفارش|مرسوله|ارسال/.test(message) ? 'order'
    : /رمز|ورود|حساب/.test(message) ? 'account' : 'agent';
  send(message, intent);
});
reset.addEventListener('click', () => {
  clearTimeout(timer);
  timer = undefined;
  log.replaceChildren(welcome);
  input.value = '';
  ticket.textContent = '—';
  showStatus('منتظر اولین پیام', -1);
  form.querySelector('button').disabled = false;
  prompts.forEach(button => { button.disabled = false; });
  input.focus({ preventScroll: true });
  reset.disabled = true;
});
