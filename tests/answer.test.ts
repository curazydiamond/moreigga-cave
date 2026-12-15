import { describe, expect, it } from 'vitest'
import {
  answerOpenText,
  answerQuestion,
  isPassedAttentionResponse,
  matchOptionByAnswers,
  shouldFillOpenText,
} from '../bot/answer.ts'

describe('screener answers', () => {
  it('answers male for a male persona', () => {
    const result = answerQuestion('What is your gender?', ['Woman', 'Man', 'Non-binary', 'Prefer not to say'], new Map(), 0, 8)
    expect(result.answerText).toBe('Man')
    expect(result.source).toBe('screener')
  })

  it('matches an income range', () => {
    const options = ['Under $50,000', '$50,000 - $94,999', '$95,000 - $124,999', '$125,000+']
    const result = answerQuestion('What is your household income?', options, new Map(), 0, 8)
    expect(result.answerText).toBe('$95,000 - $124,999')
  })

  it('matches education aliases', () => {
    const options = ['High school', 'Some college', "Bachelor's degree", 'Graduate degree']
    const result = answerQuestion('What is your education level?', options, new Map(), 0, 8)
    expect(result.answerText).toBe("Bachelor's degree")
  })

  it('does not cross-match male into female', () => {
    expect(matchOptionByAnswers(['Female'], ['Male', 'Man'])).toBe(-1)
    expect(matchOptionByAnswers(['Man'], ['Woman', 'Man'])).toBe(1)
  })

  it('answers a child age screener from the children mapping, not the persona age', () => {
    const result = answerQuestion(
      'How old is your oldest child?',
      ['Under 5', '5 to 12', 'No children'],
      new Map(),
      0,
      8,
    )
    expect(result.answerText).toBe('No children')
  })
})

describe('consistency and open text', () => {
  it('reuses the prior answer for an identical question', () => {
    const prior = new Map([['How satisfied are you with your bank?', 'Satisfied']])
    const result = answerQuestion('How satisfied are you with your bank?', ['Dissatisfied', 'Neutral', 'Satisfied'], prior, 3, 10)
    expect(result.source).toBe('consistency')
    expect(result.answerText).toBe('Satisfied')
  })

  it('reuses the prior answer when label casing changes between repeats', () => {
    const prior = new Map([['How satisfied are you with your bank?', 'Very satisfied']])
    const result = answerQuestion(
      'How satisfied are you with your bank?',
      ['Very dissatisfied', 'Dissatisfied', 'Neutral', 'Satisfied', 'Very Satisfied'],
      prior,
      3,
      10,
    )
    expect(result.source).toBe('consistency')
    expect(result.answerText).toBe('Very Satisfied')
  })

  it('returns persona tone for open text', () => {
    const text = answerOpenText('What do you like about your bank?')
    expect(text.length).toBeGreaterThan(40)
    expect(text.toLowerCase()).toContain('app')
  })

  it('honors leave-blank traps', () => {
    const result = answerQuestion('Leave this field blank.', ['Yes', 'No'], new Map(), 0, 5)
    expect(result.action).toBe('leaveBlank')
    expect(result.answerIndex).toBeNull()
  })

  it('counts a correctly left-blank attention trap as passed', () => {
    const trap = answerQuestion('Leave this field blank.', ['Yes', 'No'], new Map(), 0, 5)
    const normal = answerQuestion('What is your gender?', ['Woman', 'Man'], new Map(), 0, 5)

    expect(isPassedAttentionResponse(trap)).toBe(true)
    expect(isPassedAttentionResponse(normal)).toBe(false)
  })

  it('skips open-text fields whose label says to leave them blank', () => {
    expect(shouldFillOpenText('Leave this field blank.')).toBe(false)
    expect(shouldFillOpenText('Do not type anything here.')).toBe(true)
    expect(shouldFillOpenText('What do you like about your bank?')).toBe(true)
  })
})
