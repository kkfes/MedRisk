import { describe, expect, it } from 'vitest'
import { MockMedRiskApi } from '../api/mock'
import type { AssessmentInput } from '../api/types'
import { CREDENTIALS, signedInMock } from './signedIn'

const INPUT: AssessmentInput = {
  age: 45,
  sex: 'male',
  height_cm: 180,
  weight_kg: 85,
  smoking_status: 'yes',
  physical_activity_150min: 'no',
  diagnosed_hypertension: 'no',
  family_history: 'no',
}

describe('the mock adapter', () => {
  it('is marked as mock mode', () => {
    expect(new MockMedRiskApi().mode).toBe('mock')
  })

  it('returns a fixed illustrative example that does not depend on the answers', async () => {
    const api = new MockMedRiskApi()
    const first = await api.createAssessment(INPUT)
    const second = await api.createAssessment({ ...INPUT, age: 80, smoking_status: 'former' })

    expect(first.risks[0].probability).toBe(second.risks[0].probability)
    expect(first.disclaimer).toContain('not a diagnosis')
  })

  it('lists the seeded assessments and the new ones, newest first', async () => {
    const { api } = await signedInMock()
    const before = await api.listAssessments()
    expect(before.length).toBeGreaterThanOrEqual(2)

    const created = await api.createAssessment(INPUT)
    const after = await api.listAssessments()

    expect(after.length).toBe(before.length + 1)
    expect(after[0].id).toBe(created.id)
  })

  it('deletes one record and the whole account', async () => {
    const { api } = await signedInMock()
    const list = await api.listAssessments()

    await api.deleteAssessment(list[0].id)
    const afterDelete = await api.listAssessments()
    expect(afterDelete.some((item) => item.id === list[0].id)).toBe(false)

    await api.deleteAccount()
    await expect(api.listAssessments()).rejects.toMatchObject({ status: 401 })
    await expect(api.login(CREDENTIALS)).rejects.toMatchObject({ status: 401 })
  })

  it('echoes the submitted answers in the result', async () => {
    const result = await new MockMedRiskApi().createAssessment(INPUT)
    expect(result.input).toEqual(INPUT)
  })

  it('keeps the accounts apart', async () => {
    const { api, session } = await signedInMock([])
    await api.createAssessment(INPUT)

    session.start(await api.register({ email: 'other@example.com', password: 'another password' }))

    expect(await api.listAssessments()).toHaveLength(0)
  })

  it('keeps the accounts after a reload and never stores the password itself', async () => {
    localStorage.clear()
    await new MockMedRiskApi({ storage: localStorage }).register(CREDENTIALS)

    expect(JSON.stringify({ ...localStorage })).not.toContain(CREDENTIALS.password)
    const reloaded = new MockMedRiskApi({ storage: localStorage })
    const auth = await reloaded.login({ ...CREDENTIALS, email: ' User@Example.com' })
    expect(auth.user.email).toBe(CREDENTIALS.email)
  })
})
