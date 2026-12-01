import { COMMON_COPY } from '../copy/common'

const CLEAR_BUTTON = '.searchbar-clear-button'

async function labelSearchbar(searchbar: HTMLIonSearchbarElement) {
  const input = await searchbar.getInputElement()
  input.setAttribute('aria-label', COMMON_COPY.search)
  searchbar.querySelector(CLEAR_BUTTON)?.setAttribute('aria-label', COMMON_COPY.clearSearch)
}

export function nameSearchField(searchbar: HTMLIonSearchbarElement | null) {
  if (searchbar) {
    void labelSearchbar(searchbar)
  }
}
