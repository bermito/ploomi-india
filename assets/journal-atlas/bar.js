(() => {
  'use strict';
  function enableBarTools() {
    document.querySelectorAll('[data-pb-tool]').forEach((tool) => {
      const controls = tool.querySelector('[data-pb-controls]');
      if (!controls || !controls.hidden) return;
      const buttons = Array.from(controls.querySelectorAll('[data-pb-choice]'));
      const panels = Array.from(tool.querySelectorAll('[data-pb-panel]'));
      function select(key) {
        buttons.forEach((button) => {
          button.setAttribute('aria-pressed', String(button.dataset.pbChoice === key));
        });
        panels.forEach((panel) => {
          panel.hidden = panel.dataset.pbPanel !== key;
        });
      }
      if (!buttons.length || !panels.length) return;
      controls.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-pb-choice]');
        if (button && controls.contains(button)) select(button.dataset.pbChoice);
      });
      select(buttons[0].dataset.pbChoice);
      controls.hidden = false;
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enableBarTools, {once: true});
  } else {
    enableBarTools();
  }
})();
