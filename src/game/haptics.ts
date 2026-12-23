import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

class HapticsEngine {
  private enabled = true;
  private lastVibrateMs = 0;

  private isNative(): boolean {
    try {
      return Capacitor.isNativePlatform();
    } catch {
      return false;
    }
  }

  public isSupported(): boolean {
    return (
      this.isNative() ||
      (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function')
    );
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled && !this.isNative() && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(0);
      } catch {
        // Ignore browser vibration restrictions
      }
    }
  }

  public toggle(): boolean {
    this.setEnabled(!this.enabled);
    if (this.enabled) {
      this.pulse(16, 0, ImpactStyle.Light);
    }
    return this.enabled;
  }

  private pulse(pattern: number | number[], minGapMs = 30, impact?: ImpactStyle): void {
    if (!this.enabled || !this.isSupported()) return;
    const now = performance.now();
    if (now - this.lastVibrateMs < minGapMs) return;
    this.lastVibrateMs = now;

    if (this.isNative()) {
      if (impact) {
        void Haptics.impact({ style: impact }).catch(() => {});
      } else {
        const duration = Array.isArray(pattern) ? pattern.reduce((a, b) => a + b, 0) : pattern;
        void Haptics.vibrate({ duration }).catch(() => {});
      }
      return;
    }

    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore if blocked prior to user gesture
    }
  }

  public hit(heavy = false): void {
    this.pulse(heavy ? 24 : 11, 38, heavy ? ImpactStyle.Medium : ImpactStyle.Light);
  }

  public deflect(): void {
    this.pulse([16, 18, 28], 50, ImpactStyle.Medium);
  }

  public dash(): void {
    this.pulse(12, 45, ImpactStyle.Light);
  }

  public slam(): void {
    this.pulse([28, 18, 44], 80, ImpactStyle.Heavy);
  }

  public hurt(): void {
    if (!this.enabled || !this.isSupported()) return;
    const now = performance.now();
    if (now - this.lastVibrateMs < 90) return;
    this.lastVibrateMs = now;
    if (this.isNative()) {
      void Haptics.notification({ type: NotificationType.Error }).catch(() => {});
      return;
    }
    try {
      navigator.vibrate([42, 24, 42]);
    } catch {
      // Ignore
    }
  }

  public bossPhase(): void {
    if (!this.enabled || !this.isSupported()) return;
    const now = performance.now();
    if (now - this.lastVibrateMs < 120) return;
    this.lastVibrateMs = now;
    if (this.isNative()) {
      void Haptics.notification({ type: NotificationType.Warning }).catch(() => {});
      return;
    }
    try {
      navigator.vibrate([35, 25, 65]);
    } catch {
      // Ignore
    }
  }

  public waveClear(): void {
    if (!this.enabled || !this.isSupported()) return;
    const now = performance.now();
    if (now - this.lastVibrateMs < 100) return;
    this.lastVibrateMs = now;
    if (this.isNative()) {
      void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
      return;
    }
    try {
      navigator.vibrate([18, 22, 34]);
    } catch {
      // Ignore
    }
  }
}

export const hapticsEngine = new HapticsEngine();
