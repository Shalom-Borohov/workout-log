import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { RestSettings } from '../../src/pages/settings/RestSettings'
import { resetDb } from '../helpers/db'
import { expectInOrder, ionEvent } from '../helpers/ionic'
import { renderAt } from '../helpers/renderAt'

const restOpenToggle = (container: HTMLElement = document.body) =>
  within(container).findByText('שורת המנוחה פתוחה', { selector: 'ion-toggle' })

describe('rest row setting in Settings', () => {
  beforeEach(resetDb)

  it('offers the rest row switch, off, between history and colour', async () => {
    renderAt('/tabs/routines/settings')

    expect(await restOpenToggle()).toHaveProperty('checked', false)
    expect(screen.getByText('סימון סט פותח את שורת המנוחה. נגיעה בכפתור המנוחה מסתירה אותה עד הסט הבא.')).toBeInTheDocument()
    await expectInOrder(['היסטוריה', 'מנוחה', 'צבע'])
  })

  it('keeps the rest row open after the app reopens', async () => {
    const { unmount } = renderAt('/tabs/routines/settings')

    ionEvent(await restOpenToggle(), 'ionChange', { checked: true })

    expect(await restOpenToggle()).toHaveProperty('checked', true)

    unmount()
    renderAt('/tabs/routines/settings')

    expect(await restOpenToggle()).toHaveProperty('checked', true)
  })

  it('shows the same choice on the other tab’s Settings page', async () => {
    const { container } = render(
      <>
        <div data-testid="first">
          <RestSettings />
        </div>
        <div data-testid="second">
          <RestSettings />
        </div>
      </>,
    )

    ionEvent(await restOpenToggle(screen.getByTestId('first')), 'ionChange', { checked: true })

    expect(await restOpenToggle(within(container).getByTestId('second'))).toHaveProperty('checked', true)
  })
})
