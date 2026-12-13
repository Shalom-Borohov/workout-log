import type { PostHogConfig } from 'posthog-js/no-external'
import { nameTappedControl } from './controlNames'
import { withoutLogContent } from './scrubEvent'
import './usage.css'

export const NO_CAPTURE_CLASS = 'ph-no-capture'

const POSTHOG_HOST = 'https://eu.i.posthog.com'
const POSTHOG_DEFAULTS = '2026-08-30'
const STEPPER_SELECTORS = ['.stepper-button', '.count-stepper-half']

const TRACKING_OPTIONS: Partial<PostHogConfig> = {
  api_host: POSTHOG_HOST,
  defaults: POSTHOG_DEFAULTS,
  persistence: 'localStorage',
  disable_session_recording: true,
  disable_surveys: true,
  advanced_disable_flags: true,
  disable_external_dependency_loading: true,
  capture_exceptions: false,
  capture_performance: false,
  capture_heatmaps: true,
  capture_dead_clicks: true,
  disable_capture_url_hashes: false,
  capture_pageview: { hash: true },
  rageclick: { css_selector_ignorelist: STEPPER_SELECTORS },
  before_send: withoutLogContent,
}

export async function startUsageTracking(token: string | undefined) {
  if (!token) {
    return
  }

  try {
    const { default: posthog } = await import('posthog-js/no-external')

    await import('posthog-js/dist/dead-clicks-autocapture')
    window.addEventListener('click', nameTappedControl, true)
    posthog.init(token, TRACKING_OPTIONS)
  } catch {}
}
