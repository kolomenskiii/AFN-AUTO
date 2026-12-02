(() => {
  const triggers = document.querySelectorAll('[data-open-form]');
  if (!triggers.length || typeof HTMLDialogElement === 'undefined' ||
      typeof HTMLDialogElement.prototype.showModal !== 'function') return;

  const base = new URL('../../', document.currentScript.src);
  const dialog = document.createElement('dialog');
  dialog.className = 'request-dialog';
  dialog.id = 'request-dialog';
  dialog.setAttribute('aria-labelledby', 'request-title');
  dialog.setAttribute('aria-describedby', 'request-description request-status');
  // This form deliberately has no submission endpoint until the owner supplies
  // the recipient and approves the legal documents. Never simulate delivery.
  dialog.innerHTML = `
    <div class="request-panel">
      <button class="request-close" type="button" aria-label="Закрыть окно" autofocus><span aria-hidden="true">×</span></button>
      <h2 id="request-title"></h2>
      <p class="request-description" id="request-description"></p>
      <form class="booking-form" id="request-form">
        <p class="field-hint">Имя и телефон — обязательные поля.</p>
        <div class="form-fields">
          <label>Имя <span class="visually-hidden">(обязательно)</span><input name="name" type="text" autocomplete="given-name" placeholder="Как к вам обращаться" required maxlength="80"></label>
          <label>Номер телефона <span class="visually-hidden">(обязательно)</span><input name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="+7 (___) ___-__-__" required maxlength="24"></label>
        </div>
        <fieldset class="request-car">
          <legend class="visually-hidden">Автомобиль и описание проблемы — необязательно</legend>
          <div class="form-fields">
            <label>Марка <span class="field-optional">необязательно</span><input name="make" type="text" placeholder="Например, Audi" maxlength="60"></label>
            <label>Модель <span class="field-optional">необязательно</span><input name="model" type="text" placeholder="Например, A4" maxlength="80"></label>
          </div>
          <label>Описание проблемы <span class="field-optional">необязательно</span><textarea name="problem" placeholder="Что нужно проверить или отремонтировать" rows="3" maxlength="2000"></textarea></label>
        </fieldset>
        <label class="consent-field"><input name="consent" type="checkbox" required checked><span>Даю <a data-legal="consent.html" target="_blank" rel="noopener">согласие на обработку персональных данных</a>.</span></label>
        <p class="field-hint">Информация об обработке данных — в <a data-legal="privacy.html" target="_blank" rel="noopener">политике</a>.</p>
        <p class="form-status" id="request-status" role="status">Онлайн-заявки пока не принимаются. Для записи позвоните: <a href="tel:+79100897755">+7 (910) 089-77-55</a>. Данные формы не отправляются.</p>
        <button class="button" type="submit" disabled>Отправить заявку</button>
      </form>
    </div>`;
  dialog.querySelectorAll('[data-legal]').forEach(link => {
    link.href = new URL(`legal/${link.dataset.legal}`, base).href;
  });
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const closeButton = dialog.querySelector('.request-close');
  const viewport = window.visualViewport;
  const updateViewport = () => {
    if (!viewport || !dialog.open) return;
    dialog.style.setProperty('--viewport-top', `${viewport.offsetTop}px`);
    dialog.style.setProperty('--viewport-height', `${viewport.height}px`);
  };
  viewport?.addEventListener('resize', updateViewport);
  viewport?.addEventListener('scroll', updateViewport);
  const name = form.elements.namedItem('name');
  const phone = form.elements.namedItem('phone');
  const car = dialog.querySelector('fieldset');
  const modes = {
    callback: ['Заказать звонок', 'Оставьте имя и номер телефона для обратного звонка.'],
    booking: ['Записаться в сервис', 'Укажите имя и телефон. Данные автомобиля и описание проблемы можно добавить по желанию.'],
    estimate: ['Узнать стоимость', 'Укажите имя и телефон. Если хотите, добавьте автомобиль и опишите проблему.']
  };
  let opener;
  triggers.forEach(trigger => {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', dialog.id);
    trigger.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const mode = trigger.dataset.openForm;
      if (!modes[mode]) return;
      event.preventDefault();
      opener = trigger;
      form.reset();
      name.setCustomValidity('');
      phone.setCustomValidity('');
      car.hidden = mode === 'callback';
      car.disabled = mode === 'callback';
      // Brand pages provide a useful default while leaving the field editable.
      if (mode !== 'callback') form.elements.namedItem('make').value = document.body.dataset.carMake || '';
      dialog.querySelector('#request-title').textContent = modes[mode][0];
      dialog.querySelector('#request-description').textContent = modes[mode][1];
      dialog.showModal();
      document.body.classList.add('request-open');
      updateViewport();
      closeButton.focus({ preventScroll: true });
    });
  });
  name.addEventListener('input', () => {
    name.setCustomValidity(name.value.trim() ? '' : 'Укажите имя.');
  });
  phone.addEventListener('input', () => {
    const digits = phone.value.replace(/\D/g, '');
    const valid = /^[+\d\s()\-]+$/.test(phone.value) && digits.length >= 10 && digits.length <= 15;
    phone.setCustomValidity(valid ? '' : 'Укажите номер телефона: от 10 до 15 цифр.');
  });
  form.addEventListener('submit', event => event.preventDefault());
  closeButton.addEventListener('click', () => dialog.close());
  // Require both down and up on the backdrop so a drag from an input cannot close it.
  let backdropDown = false;
  dialog.addEventListener('pointerdown', event => { backdropDown = event.target === dialog; });
  dialog.addEventListener('click', event => {
    if (backdropDown && event.target === dialog) dialog.close();
    backdropDown = false;
  });
  // Native dialog handles Escape, inert background and focus containment.
  dialog.addEventListener('close', () => {
    document.body.classList.remove('request-open');
    form.reset();
    name.setCustomValidity('');
    phone.setCustomValidity('');
    opener?.focus({ preventScroll: true });
  });
})();
