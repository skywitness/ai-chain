// <ai-plate>: progressive enhancement for the 2D plates (Plate.astro). Mirrors the three.js element's public surface:
// dispatches scene:step / scene:variant / scene:hotspot and accepts scene:command {type: 'step' | 'variant' | 'focus' | 'select' | 'reset' | 'play' | 'pause'}.
class AiPlate extends HTMLElement {
  private ready = false;

  connectedCallback() {
    if (this.ready) return;
    this.ready = true;
    this.addEventListener('click', (e) => {
      const t = (e.target as Element).closest<HTMLElement>('.plate__step, [data-cmd="motion"], [data-hotspot]');
      if (!t || !this.contains(t)) return;
      if (t.classList.contains('plate__step')) this.setStep(Number(t.dataset['index']));
      else if (t.dataset['cmd'] === 'motion') this.setPaused(!this.hasAttribute('data-paused'));
      else this.emit('scene:hotspot', { id: t.dataset['hotspot'], action: 'select', source: 'plate' });
    });
    const hover = (e: Event, action: 'hover' | 'leave') => {
      const t = (e.target as Element).closest?.<HTMLElement>('[data-hotspot]');
      if (t && this.contains(t)) this.emit('scene:hotspot', { id: t.dataset['hotspot'], action, source: 'plate' });
    };
    this.addEventListener('pointerover', (e) => hover(e, 'hover'));
    this.addEventListener('focusin', (e) => hover(e, 'hover'));
    this.addEventListener('pointerout', (e) => hover(e, 'leave'));
    this.addEventListener('scene:command', (e) => {
      const c = (e as CustomEvent<{ type: string; id?: string; index?: number; variant?: string }>).detail;
      if (c.type === 'step') this.setStep(c.index ?? 0);
      else if (c.type === 'reset') this.setStep(0);
      else if (c.type === 'variant' && c.variant) this.setVariant(c.variant);
      else if (c.type === 'play' || c.type === 'pause') this.setPaused(c.type === 'pause');
      else if ((c.type === 'focus' || c.type === 'select') && c.id) this.focusHotspot(c.id);
    });
  }

  private emit(type: string, detail: unknown) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, detail }));
  }

  private setPaused(paused: boolean) {
    this.toggleAttribute('data-paused', paused);
    const b = this.querySelector('[data-cmd="motion"]');
    if (b) {
      b.setAttribute('aria-pressed', String(paused));
      b.textContent = paused ? '播放動畫' : '暫停動畫';
    }
  }

  private setVariant(v: string) {
    if (this.dataset['variant'] === v) return;
    this.dataset['variant'] = v;
    this.emit('scene:variant', { variant: v });
  }

  private setStep(index: number) {
    const buttons = [...this.querySelectorAll<HTMLButtonElement>('.plate__step')];
    const b = buttons[index];
    if (!b) return;
    this.dataset['step'] = String(index);
    for (const x of buttons) x === b ? x.setAttribute('aria-current', 'step') : x.removeAttribute('aria-current');
    const cap = this.querySelector('.plate__caption');
    if (cap) cap.textContent = b.dataset['caption'] ?? '';
    if (b.dataset['stepVariant']) this.setVariant(b.dataset['stepVariant']);
    this.emit('scene:step', { index, title: b.textContent?.trim() });
  }

  private focusHotspot(id: string) {
    this.querySelectorAll('.is-focus').forEach((x) => x.classList.remove('is-focus'));
    this.querySelectorAll(`[data-hotspot="${CSS.escape(id)}"]`).forEach((x) => x.classList.add('is-focus'));
  }

}

if (!customElements.get('ai-plate')) customElements.define('ai-plate', AiPlate);
