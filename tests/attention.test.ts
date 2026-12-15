import { describe, expect, it } from 'vitest'
import { ATTENTION_FIXTURES, checkConsistency, isHoneypotField, resolveTrap, selfTestAttention } from '../bot/attention.ts'

describe('attention traps', () => {
  for (const fixture of ATTENTION_FIXTURES) {
    it(`resolves: ${fixture.text}`, () => {
      const result = resolveTrap({ text: fixture.text, options: fixture.options })
      if (fixture.expected === -1) {
        expect(result.isTrap).toBe(false)
        return
      }
      if (fixture.expected === 'leaveBlank') {
        expect(result.isTrap).toBe(true)
        expect(result.action).toBe('leaveBlank')
        return
      }
      expect(result.answerIndex).toBe(fixture.expected)
    })
  }

  it('passes the full self-test matrix', () => {
    const result = selfTestAttention()
    expect(result.failures).toEqual([])
    expect(result.passed).toBe(result.total)
  })

  it('does not flag ordinary survey questions', () => {
    expect(resolveTrap({ text: 'Which brand do you use most often?', options: ['Nike', 'Adidas'] }).isTrap).toBe(false)
    expect(resolveTrap({ text: 'Select all that apply.', options: ['A', 'B'] }).isTrap).toBe(false)
    expect(resolveTrap({ text: 'Which brand did you use first? Select one.', options: ['Nike', 'Adidas'] }).isTrap).toBe(false)
    expect(resolveTrap({ text: 'Select the brand you used first.', options: ['Nike', 'Adidas'] }).isTrap).toBe(false)
    expect(resolveTrap({ text: 'Which color do you prefer? Select one.', options: ['Red', 'Blue'] }).isTrap).toBe(false)
    expect(resolveTrap({ text: 'Which do you prefer, red or blue? Select one.', options: ['Red', 'Blue'] }).isTrap).toBe(false)
    expect(resolveTrap({ text: 'Which brand is marketed as "Nike"? Select one.', options: ['Nike', 'Adidas'] }).isTrap).toBe(false)
    expect(resolveTrap({ text: 'How relevant is option 3 to you? Select one.', options: ['A', 'B', 'C', 'D'] }).isTrap).toBe(false)
    expect(resolveTrap({ text: 'Which answer B is correct? Select one.', options: ['Answer A', 'Answer B'] }).isTrap).toBe(false)
  })

  it('still honors explicit ordinal and color instructions', () => {
    expect(resolveTrap({ text: 'Select the third option to continue.', options: ['Red', 'Blue', 'Green', 'Yellow'] }).answerIndex).toBe(2)
    expect(resolveTrap({ text: 'Attention check: select the blue option.', options: ['Red', 'Blue'] }).answerIndex).toBe(1)
  })
})

describe('honeypot fields', () => {
  it('detects hidden fields', () => {
    expect(isHoneypotField({ style: { display: 'none' }, attributes: {} })).toBe(true)
    expect(isHoneypotField({ style: { visibility: 'hidden' }, attributes: {} })).toBe(true)
    expect(isHoneypotField({ style: {}, attributes: { 'aria-hidden': 'true' } })).toBe(true)
  })

  it('ignores visible fields', () => {
    expect(isHoneypotField({ style: { display: 'block' }, attributes: {} })).toBe(false)
  })
})

describe('consistency guard', () => {
  it('matches the same question with punctuation differences', () => {
    const prior = new Map([['How satisfied are you with your bank', 'Very satisfied']])
    const result = checkConsistency('How satisfied are you with your bank?', prior)
    expect(result.isRepeat).toBe(true)
    expect(result.priorAnswer).toBe('Very satisfied')
  })

  it('does not conflate a product with its app', () => {
    const prior = new Map([['How satisfied are you with your bank app?', 'Very satisfied']])
    const result = checkConsistency('How satisfied are you with your bank?', prior)
    expect(result.isRepeat).toBe(false)
  })
})
