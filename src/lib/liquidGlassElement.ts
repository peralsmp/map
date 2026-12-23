import {
  detectSVGFilterSupport,
  getDisplacementFilter,
  getDisplacementMap,
  registerGlobalDisplacementUtils,
} from './displacementUtils';

/**
 * Upgraded Vanilla Web Component <glass-element> preserving compatibility with the user's
 * attached glass-element_2abd6bba.js while upgrading zero-blur clarity, caching, and specular rim optics.
 */
class LiquidGlassWebElement extends HTMLElement {
  private clicked = false;
  private resizeObserver?: ResizeObserver;
  private root: ShadowRoot;

  static get observedAttributes() {
    return [
      'width',
      'height',
      'radius',
      'depth',
      'blur',
      'strength',
      'chromatic-aberration',
      'debug',
      'background-color',
      'auto-size',
      'min-width',
      'min-height',
    ];
  }

  constructor() {
    super();
    this.root = this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.render();
    this.bindEvents();
  }

  disconnectedCallback() {
    this.resizeObserver?.disconnect();
  }

  attributeChangedCallback() {
    if (this.root.querySelector('.glass-box')) {
      this.applyDynamicStyles();
    }
  }

  private get numWidth() {
    return parseInt(this.getAttribute('width') || '', 10) || 200;
  }
  private get numHeight() {
    return parseInt(this.getAttribute('height') || '', 10) || 200;
  }
  private get numRadius() {
    return parseInt(this.getAttribute('radius') || '', 10) || 32;
  }
  private get numDepth() {
    const base = parseFloat(this.getAttribute('depth') || '') || 9;
    return base / (this.clicked ? 0.72 : 1);
  }
  private get numBlur() {
    const attr = this.getAttribute('blur');
    return attr !== null ? parseFloat(attr) : 0;
  }
  private get numStrength() {
    const attr = this.getAttribute('strength');
    return attr !== null ? parseFloat(attr) : 52;
  }
  private get numCA() {
    const attr = this.getAttribute('chromatic-aberration');
    return attr !== null ? parseFloat(attr) : 2.5;
  }
  private get isDebug() {
    return this.getAttribute('debug') === 'true';
  }
  private get bgColor() {
    return this.getAttribute('background-color') || 'rgba(255, 255, 255, 0.16)';
  }
  private get isAutoSize() {
    return this.hasAttribute('auto-size');
  }

  private bindEvents() {
    const box = this.root.querySelector('.glass-box') as HTMLElement | null;
    if (!box) return;

    box.addEventListener('pointerdown', () => {
      this.clicked = true;
      this.applyDynamicStyles();
    });
    const release = () => {
      if (this.clicked) {
        this.clicked = false;
        this.applyDynamicStyles();
      }
    };
    box.addEventListener('pointerup', release);
    box.addEventListener('pointerleave', release);

    if (this.isAutoSize && typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.applyDynamicStyles());
      this.resizeObserver.observe(box);
    }
  }

  private applyDynamicStyles() {
    const box = this.root.querySelector('.glass-box') as HTMLElement | null;
    if (!box) return;

    box.style.borderRadius = `${this.numRadius}px`;
    const rect = box.getBoundingClientRect();
    const w = this.isAutoSize ? Math.max(40, Math.ceil(rect.width)) : this.numWidth;
    const h = this.isAutoSize ? Math.max(32, Math.ceil(rect.height)) : this.numHeight;

    if (!this.isAutoSize) {
      box.style.width = `${w}px`;
      box.style.height = `${h}px`;
    }

    if (this.isDebug) {
      box.style.background = `url("${getDisplacementMap({
        width: w,
        height: h,
        radius: this.numRadius,
        depth: this.numDepth,
      })}") center/100% 100% no-repeat`;
      box.style.backdropFilter = 'none';
      box.style.boxShadow = 'none';
      return;
    }

    const supportsSVG = detectSVGFilterSupport();
    const blurPart = this.numBlur > 0 ? `blur(${this.numBlur}px) ` : '';

    if (supportsSVG) {
      const filterUri = getDisplacementFilter({
        width: w,
        height: h,
        radius: this.numRadius,
        depth: this.numDepth,
        strength: this.numStrength,
        chromaticAberration: this.numCA,
      });
      box.style.backdropFilter = `${blurPart}url('${filterUri}') brightness(1.07) saturate(1.35)`;
    } else {
      box.style.backdropFilter = `blur(${Math.max(4, this.numBlur * 3)}px) saturate(1.45)`;
    }

    box.style.background = this.bgColor;
    box.style.boxShadow =
      'inset 1px 1px 0px rgba(255,255,255,0.72), inset -1px -1px 0px rgba(255,255,255,0.38), inset 0 0 10px rgba(255,255,255,0.14), 0 8px 28px rgba(0,0,0,0.14)';
  }

  private render() {
    this.root.innerHTML = `
      <style>
        :host { display: ${this.isAutoSize ? 'inline-block' : 'block'}; }
        .glass-box {
          position: relative;
          overflow: hidden;
          transition: transform 140ms cubic-bezier(0.16, 1, 0.3, 1);
          ${this.isAutoSize ? 'display: inline-block; width: fit-content;' : ''}
        }
        .glass-box:active { transform: scale(0.975); }
        .content {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
          padding: var(--glass-padding, 0px);
        }
      </style>
      <div class="glass-box">
        <div class="content"><slot></slot></div>
      </div>
    `;
    requestAnimationFrame(() => this.applyDynamicStyles());
  }
}

export function registerLiquidGlassElement(): void {
  registerGlobalDisplacementUtils();
  if (typeof window !== 'undefined' && typeof customElements !== 'undefined') {
    if (!customElements.get('glass-element')) {
      customElements.define('glass-element', LiquidGlassWebElement);
    }
  }
}
