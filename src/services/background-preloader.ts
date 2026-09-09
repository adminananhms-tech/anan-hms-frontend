import { api } from './api-client';

/**
 * Intelligent Background Resource & API Preloader
 * Warms up critical datasets and caches in the background using idle time
 * ensuring zero-wait, instant navigation across all modules.
 */
class BackgroundPreloader {
  private hasInitialized = false;
  private preloadedPaths = new Set<string>();

  public init(): void {
    if (typeof window === 'undefined' || this.hasInitialized) return;
    this.hasInitialized = true;

    // Check if user is authenticated before warming endpoints
    const token = localStorage.getItem('access_token');
    if (!token) return;

    // Run low-priority background warming after initial page paint
    if ('requestIdleCallback' in window) {
      (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback(
        () => this.warmPrimaryDatasets(),
        { timeout: 3000 }
      );
    } else {
      setTimeout(() => this.warmPrimaryDatasets(), 1500);
    }
  }

  /**
   * Warms up key primary datasets asynchronously in parallel with staggered priority
   */
  private warmPrimaryDatasets(): void {
    const todayStr = new Date().toISOString().split('T')[0];

    const warmQueue = [
      // Priority 1: High frequency operational flows
      { endpoint: 'patients', params: undefined, delay: 0 },
      { endpoint: 'appointments', params: { date: todayStr }, delay: 200 },
      { endpoint: 'consultations', params: undefined, delay: 500 },

      // Priority 2: Financial & Clinical hubs
      { endpoint: 'invoices', params: undefined, delay: 800 },
      { endpoint: 'revenue-control/summary', params: undefined, delay: 1100 },
      { endpoint: 'reports/summary', params: undefined, delay: 1400 },

      // Priority 3: Specialized departments
      { endpoint: 'labs/orders', params: undefined, delay: 1800 },
      { endpoint: 'ipd/admissions', params: undefined, delay: 2200 },
    ];

    warmQueue.forEach(({ endpoint, params, delay }) => {
      setTimeout(() => {
        try {
          api.prefetch(endpoint, params);
        } catch {
          // Ignore prefetch failures in background
        }
      }, delay);
    });
  }

  /**
   * Warms up a specific endpoint on intent (e.g. mouse hover over a sidebar link)
   */
  public warmEndpoint(endpoint: string, params?: Record<string, string>): void {
    const key = `${endpoint}_${JSON.stringify(params || {})}`;
    if (this.preloadedPaths.has(key)) return;
    this.preloadedPaths.add(key);

    try {
      api.prefetch(endpoint, params);
    } catch {
      // Ignore
    }
  }
}

export const backgroundPreloader = new BackgroundPreloader();
