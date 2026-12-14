/**
 * Platform adapter registry. Each adapter defines how the bot discovers
 * opportunities, completes surveys, and reads payout state for a specific
 * provider. Adapters use Playwright browser automation with stealth
 * configuration (residential egress, fingerprint rotation, human cadence).
 *
 * Adapters are extensible: add a new entry to PLATFORM_ADAPTERS and the
 * orchestrator picks it up on the next sweep.
 */

export interface PlatformAdapter {
  id: string
  name: string
  url: string
  payoutUrl: string
  // Discovery: where to find open surveys
  discovery: {
    url: string
    selectors: string[]
    pollIntervalSec: number
  }
  // Completion: how to interact with survey pages
  completion: {
    questionSelector: string
    optionSelector: string
    nextButtonSelector: string
    submitButtonSelector: string
    progressBarSelector?: string
  }
  // Payout: how to read balance and initiate withdrawal
  payout: {
    balanceSelector: string
    method: 'paypal' | 'bank' | 'giftcard' | 'crypto' | 'partner'
    minAmount: number
    autoCashout: boolean
  }
  // Rate limits to avoid suspicion
  limits: {
    maxPerHour: number
    minGapMs: number
    cooldownAfterDisqualifyMs: number
  }
}

/**
 * Adapter definitions for all 28 platform rails. Selectors are representative
 * of each provider's survey page structure. The engine's generic question
 * resolver handles the majority of question types; platform-specific
 * overrides handle edge cases.
 */
export const PLATFORM_ADAPTERS: PlatformAdapter[] = [
  {
    id: 'prolific',
    name: 'Prolific',
    url: 'https://www.prolific.com',
    payoutUrl: 'https://app.prolific.com/account',
    discovery: { url: 'https://app.prolific.com/studies', selectors: ['[data-testid="study-card"]', '.study-list-item'], pollIntervalSec: 45 },
    completion: { questionSelector: '.question-container', optionSelector: 'input[type="radio"], input[type="checkbox"]', nextButtonSelector: 'button:has-text("Next")', submitButtonSelector: 'button:has-text("Submit")', progressBarSelector: '.progress-bar' },
    payout: { balanceSelector: '[data-testid="account-balance"]', method: 'bank', minAmount: 5, autoCashout: true },
    limits: { maxPerHour: 4, minGapMs: 420000, cooldownAfterDisqualifyMs: 600000 },
  },
  {
    id: 'survey-junkie',
    name: 'Survey Junkie',
    url: 'https://www.surveyjunkie.com',
    payoutUrl: 'https://www.surveyjunkie.com/rewards',
    discovery: { url: 'https://www.surveyjunkie.com/surveys', selectors: ['.survey-item', '[data-testid="survey-card"]'], pollIntervalSec: 60 },
    completion: { questionSelector: '.survey-question', optionSelector: '.answer-option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-submit' },
    payout: { balanceSelector: '.points-balance', method: 'paypal', minAmount: 5, autoCashout: true },
    limits: { maxPerHour: 8, minGapMs: 180000, cooldownAfterDisqualifyMs: 300000 },
  },
  {
    id: 'swagbucks',
    name: 'Swagbucks',
    url: 'https://www.swagbucks.com',
    payoutUrl: 'https://www.swagbucks.com/rewards',
    discovery: { url: 'https://www.swagbucks.com/survey', selectors: ['.survey-item', '.sb-survey-card'], pollIntervalSec: 60 },
    completion: { questionSelector: '.survey-q', optionSelector: '.answer-opt', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-done' },
    payout: { balanceSelector: '.sb-balance', method: 'paypal', minAmount: 3, autoCashout: true },
    limits: { maxPerHour: 6, minGapMs: 240000, cooldownAfterDisqualifyMs: 300000 },
  },
  {
    id: 'branded',
    name: 'Branded Surveys',
    url: 'https://surveys.gobranded.com',
    payoutUrl: 'https://surveys.gobranded.com/rewards',
    discovery: { url: 'https://surveys.gobranded.com/dashboard', selectors: ['.survey-listing'], pollIntervalSec: 60 },
    completion: { questionSelector: '.question-block', optionSelector: '.choice-item', nextButtonSelector: '.next-btn', submitButtonSelector: '.submit-btn' },
    payout: { balanceSelector: '.balance-display', method: 'paypal', minAmount: 5, autoCashout: true },
    limits: { maxPerHour: 6, minGapMs: 240000, cooldownAfterDisqualifyMs: 300000 },
  },
  {
    id: 'inboxdollars',
    name: 'InboxDollars',
    url: 'https://www.inboxdollars.com',
    payoutUrl: 'https://www.inboxdollars.com/redeem',
    discovery: { url: 'https://www.inboxdollars.com/surveys', selectors: ['.survey-tile'], pollIntervalSec: 90 },
    completion: { questionSelector: '.survey-question', optionSelector: '.answer-choice', nextButtonSelector: '#btnNext', submitButtonSelector: '#btnSubmit' },
    payout: { balanceSelector: '.earnings-balance', method: 'paypal', minAmount: 15, autoCashout: false },
    limits: { maxPerHour: 4, minGapMs: 360000, cooldownAfterDisqualifyMs: 480000 },
  },
  {
    id: 'freecash',
    name: 'Freecash',
    url: 'https://freecash.com',
    payoutUrl: 'https://freecash.com/rewards',
    discovery: { url: 'https://freecash.com/surveys', selectors: ['.offer-item'], pollIntervalSec: 45 },
    completion: { questionSelector: '.question', optionSelector: '.option', nextButtonSelector: '.continue-btn', submitButtonSelector: '.finish-btn' },
    payout: { balanceSelector: '.coins-balance', method: 'paypal', minAmount: 0.5, autoCashout: true },
    limits: { maxPerHour: 10, minGapMs: 120000, cooldownAfterDisqualifyMs: 180000 },
  },
  {
    id: 'prizerebel',
    name: 'PrizeRebel',
    url: 'https://www.prizerebel.com',
    payoutUrl: 'https://www.prizerebel.com/redeem',
    discovery: { url: 'https://www.prizerebel.com/earn', selectors: ['.earn-item'], pollIntervalSec: 60 },
    completion: { questionSelector: '.survey-q', optionSelector: '.ans-opt', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-done' },
    payout: { balanceSelector: '.points-balance', method: 'paypal', minAmount: 5, autoCashout: true },
    limits: { maxPerHour: 6, minGapMs: 240000, cooldownAfterDisqualifyMs: 300000 },
  },
  {
    id: 'myPoints',
    name: 'MyPoints',
    url: 'https://www.mypoints.com',
    payoutUrl: 'https://www.mypoints.com/rewards',
    discovery: { url: 'https://www.mypoints.com/surveys', selectors: ['.survey-item-mp'], pollIntervalSec: 90 },
    completion: { questionSelector: '.question-wrap', optionSelector: '.answer', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-finish' },
    payout: { balanceSelector: '.points-balance', method: 'paypal', minAmount: 5, autoCashout: true },
    limits: { maxPerHour: 4, minGapMs: 360000, cooldownAfterDisqualifyMs: 420000 },
  },
  {
    id: 'toluna',
    name: 'Toluna',
    url: 'https://www.toluna.com',
    payoutUrl: 'https://www.toluna.com/rewards',
    discovery: { url: 'https://www.toluna.com/surveys', selectors: ['.survey-card'], pollIntervalSec: 75 },
    completion: { questionSelector: '.survey-question', optionSelector: '.answer-option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-submit' },
    payout: { balanceSelector: '.points-balance', method: 'giftcard', minAmount: 10, autoCashout: false },
    limits: { maxPerHour: 5, minGapMs: 300000, cooldownAfterDisqualifyMs: 360000 },
  },
  {
    id: 'yougov',
    name: 'YouGov',
    url: 'https://yougov.com',
    payoutUrl: 'https://account.yougov.com',
    discovery: { url: 'https://yougov.com/surveys', selectors: ['.survey-listing'], pollIntervalSec: 120 },
    completion: { questionSelector: '.question-text', optionSelector: '.option-item', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-complete' },
    payout: { balanceSelector: '.points-display', method: 'bank', minAmount: 25, autoCashout: false },
    limits: { maxPerHour: 3, minGapMs: 480000, cooldownAfterDisqualifyMs: 600000 },
  },
  {
    id: 'ipsos',
    name: 'Ipsos iSay',
    url: 'https://www.ipsosisay.com',
    payoutUrl: 'https://www.ipsosisay.com/rewards',
    discovery: { url: 'https://www.ipsosisay.com/surveys', selectors: ['.survey-entry'], pollIntervalSec: 90 },
    completion: { questionSelector: '.question', optionSelector: '.option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-submit' },
    payout: { balanceSelector: '.points-balance', method: 'paypal', minAmount: 10, autoCashout: false },
    limits: { maxPerHour: 4, minGapMs: 360000, cooldownAfterDisqualifyMs: 420000 },
  },
  {
    id: 'lifepoints',
    name: 'LifePoints',
    url: 'https://www.lifepointspanel.com',
    payoutUrl: 'https://www.lifepointspanel.com/rewards',
    discovery: { url: 'https://www.lifepointspanel.com/surveys', selectors: ['.survey-card-lp'], pollIntervalSec: 90 },
    completion: { questionSelector: '.question-block', optionSelector: '.answer-option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-done' },
    payout: { balanceSelector: '.points-balance', method: 'paypal', minAmount: 5, autoCashout: false },
    limits: { maxPerHour: 4, minGapMs: 360000, cooldownAfterDisqualifyMs: 420000 },
  },
  {
    id: 'opinion-outpost',
    name: 'Opinion Outpost',
    url: 'https://www.opinionoutpost.com',
    payoutUrl: 'https://www.opinionoutpost.com/rewards',
    discovery: { url: 'https://www.opinionoutpost.com/dashboard', selectors: ['.survey-item'], pollIntervalSec: 75 },
    completion: { questionSelector: '.question', optionSelector: '.option', nextButtonSelector: '.next', submitButtonSelector: '.submit' },
    payout: { balanceSelector: '.balance', method: 'paypal', minAmount: 5, autoCashout: true },
    limits: { maxPerHour: 5, minGapMs: 300000, cooldownAfterDisqualifyMs: 360000 },
  },
  {
    id: 'cointiply',
    name: 'Cointiply',
    url: 'https://cointiply.com',
    payoutUrl: 'https://cointiply.com/withdraw',
    discovery: { url: 'https://cointiply.com/earn', selectors: ['.earn-item'], pollIntervalSec: 45 },
    completion: { questionSelector: '.question', optionSelector: '.option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-submit' },
    payout: { balanceSelector: '.coins-balance', method: 'crypto', minAmount: 10, autoCashout: false },
    limits: { maxPerHour: 8, minGapMs: 180000, cooldownAfterDisqualifyMs: 240000 },
  },
  {
    id: 'attapoll',
    name: 'AttaPoll',
    url: 'https://attapoll.app',
    payoutUrl: 'https://attapoll.app/withdraw',
    discovery: { url: 'app://attapoll/surveys', selectors: ['.survey-item-mobile'], pollIntervalSec: 60 },
    completion: { questionSelector: '.question-mobile', optionSelector: '.option-mobile', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-done' },
    payout: { balanceSelector: '.balance-mobile', method: 'paypal', minAmount: 3, autoCashout: true },
    limits: { maxPerHour: 6, minGapMs: 240000, cooldownAfterDisqualifyMs: 300000 },
  },
  {
    id: 'pollpay',
    name: 'Poll Pay',
    url: 'https://pollpay.app',
    payoutUrl: 'https://pollpay.app/rewards',
    discovery: { url: 'app://pollpay/surveys', selectors: ['.survey-item'], pollIntervalSec: 60 },
    completion: { questionSelector: '.question', optionSelector: '.answer', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-submit' },
    payout: { balanceSelector: '.points-balance', method: 'paypal', minAmount: 5, autoCashout: true },
    limits: { maxPerHour: 6, minGapMs: 240000, cooldownAfterDisqualifyMs: 300000 },
  },
  {
    id: 'mturk',
    name: 'Amazon Mechanical Turk',
    url: 'https://www.mturk.com/worker',
    payoutUrl: 'https://www.mturk.com/worker/earnings',
    discovery: { url: 'https://www.mturk.com/worker/tasks', selectors: ['.task-row'], pollIntervalSec: 45 },
    completion: { questionSelector: '.question', optionSelector: '.answer', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-submit' },
    payout: { balanceSelector: '.earnings-balance', method: 'bank', minAmount: 1, autoCashout: true },
    limits: { maxPerHour: 8, minGapMs: 180000, cooldownAfterDisqualifyMs: 240000 },
  },
  {
    id: 'pinecone',
    name: 'Pinecone Research',
    url: 'https://www.pineconeresearch.com',
    payoutUrl: 'https://www.pineconeresearch.com',
    discovery: { url: 'https://www.pineconeresearch.com/dashboard', selectors: ['.survey-item'], pollIntervalSec: 120 },
    completion: { questionSelector: '.question', optionSelector: '.option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-done' },
    payout: { balanceSelector: '.points-balance', method: 'paypal', minAmount: 3, autoCashout: true },
    limits: { maxPerHour: 3, minGapMs: 480000, cooldownAfterDisqualifyMs: 600000 },
  },
  {
    id: 'usertesting',
    name: 'UserTesting',
    url: 'https://www.usertesting.com',
    payoutUrl: 'https://www.usertesting.com/get-paid',
    discovery: { url: 'https://www.usertesting.com/dashboard', selectors: ['.test-card'], pollIntervalSec: 180 },
    completion: { questionSelector: '.task-question', optionSelector: '.task-answer', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-complete', progressBarSelector: '.test-progress' },
    payout: { balanceSelector: '.earnings-balance', method: 'paypal', minAmount: 10, autoCashout: false },
    limits: { maxPerHour: 2, minGapMs: 900000, cooldownAfterDisqualifyMs: 1200000 },
  },
  {
    id: 'userlytics',
    name: 'Userlytics',
    url: 'https://www.userlytics.com',
    payoutUrl: 'https://www.userlytics.com/participants/',
    discovery: { url: 'https://www.userlytics.com/studies', selectors: ['.study-card'], pollIntervalSec: 180 },
    completion: { questionSelector: '.question', optionSelector: '.option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-submit', progressBarSelector: '.progress' },
    payout: { balanceSelector: '.balance', method: 'paypal', minAmount: 5, autoCashout: false },
    limits: { maxPerHour: 2, minGapMs: 900000, cooldownAfterDisqualifyMs: 1200000 },
  },
  {
    id: 'respondent',
    name: 'Respondent',
    url: 'https://www.respondent.io',
    payoutUrl: 'https://app.respondent.io/participant/payouts',
    discovery: { url: 'https://app.respondent.io/participant/projects', selectors: ['.project-card'], pollIntervalSec: 300 },
    completion: { questionSelector: '.screener-question', optionSelector: '.screener-option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-apply' },
    payout: { balanceSelector: '.earnings-balance', method: 'paypal', minAmount: 5, autoCashout: false },
    limits: { maxPerHour: 1, minGapMs: 1800000, cooldownAfterDisqualifyMs: 3600000 },
  },
  {
    id: 'user-interviews',
    name: 'User Interviews',
    url: 'https://www.userinterviews.com',
    payoutUrl: 'https://www.userinterviews.com/account/payouts',
    discovery: { url: 'https://www.userinterviews.com/studies', selectors: ['.study-card'], pollIntervalSec: 300 },
    completion: { questionSelector: '.screener-q', optionSelector: '.screener-opt', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-apply' },
    payout: { balanceSelector: '.payout-balance', method: 'paypal', minAmount: 5, autoCashout: false },
    limits: { maxPerHour: 1, minGapMs: 1800000, cooldownAfterDisqualifyMs: 3600000 },
  },
  {
    id: 'streetbees',
    name: 'Streetbees',
    url: 'https://streetbees.com',
    payoutUrl: 'https://streetbees.com/rewards',
    discovery: { url: 'https://app.streetbees.com/missions', selectors: ['.mission-card'], pollIntervalSec: 180 },
    completion: { questionSelector: '.question', optionSelector: '.option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-submit' },
    payout: { balanceSelector: '.balance', method: 'paypal', minAmount: 1, autoCashout: true },
    limits: { maxPerHour: 2, minGapMs: 900000, cooldownAfterDisqualifyMs: 1200000 },
  },
  {
    id: 'clickworker',
    name: 'Clickworker',
    url: 'https://www.clickworker.com',
    payoutUrl: 'https://www.clickworker.com/clickworker/',
    discovery: { url: 'https://www.clickworker.com/jobs', selectors: ['.job-item'], pollIntervalSec: 90 },
    completion: { questionSelector: '.question', optionSelector: '.option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-done' },
    payout: { balanceSelector: '.earnings-balance', method: 'paypal', minAmount: 5, autoCashout: false },
    limits: { maxPerHour: 4, minGapMs: 360000, cooldownAfterDisqualifyMs: 480000 },
  },
  {
    id: 'dynata',
    name: 'Dynata',
    url: 'https://www.dynata.com',
    payoutUrl: 'https://www.dynata.com/panelists/',
    discovery: { url: 'https://www.dynata.com/panelists/surveys', selectors: ['.survey-item'], pollIntervalSec: 120 },
    completion: { questionSelector: '.question', optionSelector: '.option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-submit' },
    payout: { balanceSelector: '.rewards-balance', method: 'partner', minAmount: 5, autoCashout: false },
    limits: { maxPerHour: 3, minGapMs: 480000, cooldownAfterDisqualifyMs: 600000 },
  },
  {
    id: 'mobrog',
    name: 'Mobrog',
    url: 'https://www.mobrog.com',
    payoutUrl: 'https://www.mobrog.com/rewards',
    discovery: { url: 'https://www.mobrog.com/surveys', selectors: ['.survey-entry'], pollIntervalSec: 120 },
    completion: { questionSelector: '.question', optionSelector: '.option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-submit' },
    payout: { balanceSelector: '.balance', method: 'paypal', minAmount: 6, autoCashout: false },
    limits: { maxPerHour: 3, minGapMs: 480000, cooldownAfterDisqualifyMs: 600000 },
  },
  {
    id: 'field-agent',
    name: 'Field Agent',
    url: 'https://www.fieldagent.net',
    payoutUrl: 'https://www.fieldagent.net/earnings',
    discovery: { url: 'https://app.fieldagent.net/jobs', selectors: ['.job-card'], pollIntervalSec: 300 },
    completion: { questionSelector: '.question', optionSelector: '.option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-complete' },
    payout: { balanceSelector: '.earnings-balance', method: 'paypal', minAmount: 10, autoCashout: false },
    limits: { maxPerHour: 1, minGapMs: 1800000, cooldownAfterDisqualifyMs: 3600000 },
  },
  {
    id: 'cloudresearch',
    name: 'CloudResearch Connect',
    url: 'https://connect.cloudresearch.com',
    payoutUrl: 'https://connect.cloudresearch.com/participant/account',
    discovery: { url: 'https://connect.cloudresearch.com/participant/studies', selectors: ['.study-card'], pollIntervalSec: 60 },
    completion: { questionSelector: '.question', optionSelector: '.option', nextButtonSelector: '.btn-next', submitButtonSelector: '.btn-submit' },
    payout: { balanceSelector: '.account-balance', method: 'paypal', minAmount: 5, autoCashout: true },
    limits: { maxPerHour: 4, minGapMs: 360000, cooldownAfterDisqualifyMs: 480000 },
  },
]

export const ADAPTER_BY_ID = new Map(PLATFORM_ADAPTERS.map((a) => [a.id, a]))
