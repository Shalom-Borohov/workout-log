import type { BeforeSendFn } from 'posthog-js/no-external'
import { isObject, isString } from '../data/guards'
import { CONTROL_NAME_ATTRIBUTE, CONTROL_NAME_PROPERTY } from './controlNames'

const ELEMENTS_PROPERTY = '$elements'
const ELEMENTS_CHAIN_PROPERTY = '$elements_chain'
const ELEMENT_TEXT = '$el_text'
const ATTRIBUTE_PREFIX = 'attr__'

const NAME_ATTRIBUTES = new Set(['aria-label', CONTROL_NAME_ATTRIBUTE].map((attribute) => `${ATTRIBUTE_PREFIX}${attribute}`))

const STRUCTURE_ATTRIBUTES = new Set(
  ['class', 'id', 'role', 'tab', 'aria-checked', 'aria-pressed', 'aria-selected'].map((attribute) => `${ATTRIBUTE_PREFIX}${attribute}`),
)

const NAME_PROPERTIES = new Set([ELEMENT_TEXT, CONTROL_NAME_PROPERTY])
const DIGITS = /\p{Nd}+/gu
const NO_LOCATION_LOOKUP = { $geoip_disable: true }

type Entry = [string, unknown]

const withoutDigits = (name: unknown): unknown[] => (isString(name) ? [name.replace(DIGITS, '')] : [])

function scrubbedElementEntry([key, content]: Entry): Entry[] {
  if (key === ELEMENT_TEXT || NAME_ATTRIBUTES.has(key)) {
    return withoutDigits(content).map((name) => [key, name])
  }

  if (key.startsWith(ATTRIBUTE_PREFIX) && !STRUCTURE_ATTRIBUTES.has(key)) {
    return []
  }

  return [[key, content]]
}

const scrubbedElement = (element: Record<string, unknown>) => Object.fromEntries(Object.entries(element).flatMap(scrubbedElementEntry))

function scrubbedPropertyEntry([key, content]: Entry): Entry[] {
  if (key === ELEMENTS_CHAIN_PROPERTY) {
    return []
  }

  if (key === ELEMENTS_PROPERTY) {
    return Array.isArray(content) ? [[key, content.filter(isObject).map(scrubbedElement)]] : []
  }

  if (NAME_PROPERTIES.has(key)) {
    return withoutDigits(content).map((name) => [key, name])
  }

  return [[key, content]]
}

export const withoutLogContent: BeforeSendFn = (captured) => ({
  ...captured,
  properties: { ...Object.fromEntries(Object.entries(captured.properties).flatMap(scrubbedPropertyEntry)), ...NO_LOCATION_LOOKUP },
})
