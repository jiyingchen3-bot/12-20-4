/* site-ui.js - 共用導覽、閱讀進度、預約展示、複製地址與返回頂部 */
(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  // Mobile navigation
  const menuToggle = $('#menu-toggle');
  const siteNav = $('#site-nav');
  const closeMenu = () => {
    if (!menuToggle || !siteNav) return;
    siteNav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', '開啟導覽選單');
  };

  menuToggle?.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? '開啟導覽選單' : '關閉導覽選單');
    siteNav?.classList.toggle('open', !isOpen);
  });
  $$('#site-nav a, #site-nav button').forEach((item) => item.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMenu();
      const visibleModal = $('.modal:not([hidden])');
      if (visibleModal) closeModal(visibleModal.id);
    }
  });
  document.addEventListener('click', (event) => {
    if (siteNav?.classList.contains('open') && !siteNav.contains(event.target) && !menuToggle?.contains(event.target)) {
      closeMenu();
    }
  });

  // Reading progress and back-to-top
  const progress = $('#reading-progress');
  const backToTop = $('#back-to-top');
  let ticking = false;
  const updateScrollUI = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const percentage = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    if (progress) progress.style.width = `${Math.min(100, Math.max(0, percentage))}%`;
    backToTop?.classList.toggle('show', window.scrollY > 480);
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateScrollUI);
      ticking = true;
    }
  }, { passive: true });
  window.addEventListener('resize', updateScrollUI);
  updateScrollUI();
  backToTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Toast helper
  let toastTimer;
  const showToast = (message) => {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.hidden = true; }, 2600);
  };

  // Address copy
  $('#copy-address-btn')?.addEventListener('click', async () => {
    const address = '苗栗縣公館鄉玉谷村 117-5 號';
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(address);
      } else {
        const helper = document.createElement('textarea');
        helper.value = address;
        helper.setAttribute('readonly', '');
        helper.style.position = 'absolute';
        helper.style.left = '-9999px';
        document.body.appendChild(helper);
        helper.select();
        const copied = document.execCommand('copy');
        helper.remove();
        if (!copied) throw new Error('copy unavailable');
      }
      showToast('地址已複製');
    } catch {
      showToast('複製失敗，請手動複製地址');
    }
  });

  // Modals
  const openModal = (id) => {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    const closeButton = $('.modal-close', modal);
    closeButton?.focus();
  };
  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = true;
    if (!$('.modal:not([hidden])')) document.body.classList.remove('modal-open');
  }
  $$('.open-booking-btn').forEach((button) => button.addEventListener('click', () => openModal('booking-modal')));
  $$('[data-close-modal]').forEach((button) => button.addEventListener('click', () => closeModal(button.dataset.closeModal)));

  // This is intentionally a front-end demonstration only; no booking request is sent.
  const bookingForm = $('#booking-form');
  bookingForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!bookingForm.reportValidity()) return;
    const name = $('#book-name')?.value.trim();
    const type = $('#book-type')?.value;
    const note = $('#book-note')?.value.trim();
    const result = $('#booking-result');
    if (!result) return;
    result.textContent = `已整理需求：${name}｜${type}｜${note}。這是展示用結果，尚未送交園區，請透過官方網站確認預約。`;
    result.hidden = false;
  });


  // Taotao floating guide: remembers the visitor's close preference on this device.
  const taotao = $('#taotao-widget');
  const taotaoClose = $('#taotao-close');
  const taotaoReopen = $('#taotao-reopen');
  const TAOTAO_KEY = 'wugu_taotao_hidden_v1';
  const setTaotaoVisible = (visible, persist = true) => {
    if (!taotao || !taotaoReopen) return;
    taotao.hidden = !visible;
    taotaoReopen.hidden = visible;
    if (persist) {
      try { localStorage.setItem(TAOTAO_KEY, visible ? '0' : '1'); } catch { /* optional preference */ }
    }
  };
  let taotaoHidden = false;
  try { taotaoHidden = localStorage.getItem(TAOTAO_KEY) === '1'; } catch { /* default to visible */ }
  setTaotaoVisible(!taotaoHidden, false);
  const taotaoPanel = $('#taotao-panel');
  const taotaoAvatar = $('#taotao-avatar');
  const taotaoMessage = $('.taotao-message', taotaoPanel || document);
  const taotaoMessages = {
    zones: '出發吧！這裡可以認識園區的四大特色區域。',
    checklist: '觀察任務開始！記得仔細看看器物的造型和釉面喔。',
    kiln: '來看看陶土如何經過火的淬鍊，變成堅固的陶器！',
    diy: '準備好動動雙手了嗎？一起認識玩陶體驗！',
    hero: '回到首頁啦！今天也一起發現陶藝的小驚喜。'
  };
  const toggleTaotaoPanel = (force) => {
    if (!taotaoPanel) return;
    const shouldOpen = typeof force === 'boolean' ? force : taotaoPanel.hidden;
    taotaoPanel.hidden = !shouldOpen;
    taotao?.classList.toggle('is-chatting', shouldOpen);
    if (shouldOpen) taotaoAvatar?.classList.add('is-bouncing');
    window.setTimeout(() => taotaoAvatar?.classList.remove('is-bouncing'), 650);
  };
  taotaoAvatar?.addEventListener('click', () => toggleTaotaoPanel());
  taotaoClose?.addEventListener('click', () => {
    toggleTaotaoPanel(false);
    setTaotaoVisible(false);
  });
  taotaoReopen?.addEventListener('click', () => {
    setTaotaoVisible(true);
    toggleTaotaoPanel(true);
  });
  taotaoPanel?.querySelectorAll('[data-taotao-go]').forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.dataset.taotaoGo;
      if (taotaoMessage) taotaoMessage.textContent = taotaoMessages[target] || '走吧！一起探索！';
      toggleTaotaoPanel(false);
      const section = document.getElementById(target);
      section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Taotao knowledge cards and rock-paper-scissors mini game (offline, no API key).
  const taotaoAnswers = {
    village: '五穀文化村位於苗栗公館，是認識陶藝與地方文化的園區。逛園區時可以留意陶器、製作工具與窯場，實際展示內容以現場為準喔！',
    pottery: '陶藝是運用陶土塑形，再經乾燥與燒製等過程，做成器皿或藝術作品的工藝。每件作品都可能有不同的造型與表情！',
    glaze: '釉是施作在陶器表面的材料，經燒製後會形成玻璃質般的表面效果，能帶來不同的色彩、光澤與質感。',
    kiln: '燒製能讓陶土經過高溫變化，形成更穩定、堅硬的陶器。不同陶土、釉料與燒成條件，會影響作品最後的樣子。'
  };
  const answerBox = $('#taotao-answer');
  $$('[data-taotao-question]').forEach((button) => button.addEventListener('click', () => {
    if (!answerBox) return;
    answerBox.textContent = taotaoAnswers[button.dataset.taotaoQuestion] || '這題陶陶還在學習中！';
    answerBox.hidden = false;
    if (taotaoMessage) taotaoMessage.textContent = '問得好！讓我來跟你分享小知識～';
    taotaoAvatar?.classList.add('is-bouncing');
    window.setTimeout(() => taotaoAvatar?.classList.remove('is-bouncing'), 650);
  }));
  const gameResult = $('#taotao-game-result');
  $$('[data-taotao-rps]').forEach((button) => button.addEventListener('click', () => {
    if (!gameResult) return;
    const choices = ['剪刀', '石頭', '布'];
    const mine = button.dataset.taotaoRps;
    const bot = choices[Math.floor(Math.random() * choices.length)];
    const outcome = mine === bot ? '平手！再來一局吧！' :
      ((mine === '剪刀' && bot === '布') || (mine === '石頭' && bot === '剪刀') || (mine === '布' && bot === '石頭')) ? '你贏了！好厲害！🎉' : '這局陶陶贏了！再挑戰一次！';
    gameResult.textContent = `你出「${mine}」，陶陶出「${bot}」。${outcome}`;
    gameResult.hidden = false;
    if (taotaoMessage) taotaoMessage.textContent = '猜拳時間！我可不會放水喔！';
    taotaoAvatar?.classList.add('is-bouncing');
    window.setTimeout(() => taotaoAvatar?.classList.remove('is-bouncing'), 650);
  }));

  // Keep the active temperature tab visibly and accessibly selected.
  $$('.temp-tab').forEach((tab) => {
    tab.setAttribute('aria-pressed', tab.classList.contains('active') ? 'true' : 'false');
    tab.addEventListener('click', () => {
      $$('.temp-tab').forEach((item) => item.setAttribute('aria-pressed', item === tab ? 'true' : 'false'));
    });
  });
})();
