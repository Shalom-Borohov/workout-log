import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { resetDb } from '../helpers/db'
import { renderAt } from '../helpers/renderAt'

describe('rest row in Settings', () => {
  beforeEach(resetDb)

  it('has no rest row switch, since ⏱ in the workout opens and hides it', async () => {
    renderAt('/tabs/routines/settings')

    expect(await screen.findByText('היסטוריה')).toBeInTheDocument()
    expect(screen.queryByText('שורת המנוחה פתוחה')).not.toBeInTheDocument()
    expect(screen.queryByText('מנוחה', { selector: 'ion-list-header, ion-list-header *' })).not.toBeInTheDocument()
  })
})
