export interface PlatformAdapter {
  id: string
  discovery: { url: string }
  payout: { balanceSelector: string }
  limits: { maxPerHour: number }
  listingMode?: 'links' | 'survey-buttons'
}

export const PLATFORM_ADAPTERS: PlatformAdapter[] = [
  { id: 'prolific', discovery: { url: 'https://app.prolific.com/studies' }, payout: { balanceSelector: '[data-testid="account-balance"]' }, limits: { maxPerHour: 4 } },
  { id: 'survey-junkie', discovery: { url: 'https://app.surveyjunkie.com/' }, payout: { balanceSelector: '.points-balance' }, limits: { maxPerHour: 8 }, listingMode: 'survey-buttons' },
  { id: 'swagbucks', discovery: { url: 'https://www.swagbucks.com/survey' }, payout: { balanceSelector: '.sb-balance' }, limits: { maxPerHour: 6 } },
  { id: 'branded', discovery: { url: 'https://surveys.gobranded.com/dashboard' }, payout: { balanceSelector: '.balance-display' }, limits: { maxPerHour: 6 } },
  { id: 'inboxdollars', discovery: { url: 'https://www.inboxdollars.com/surveys' }, payout: { balanceSelector: '.earnings-balance' }, limits: { maxPerHour: 4 } },
  { id: 'freecash', discovery: { url: 'https://freecash.com/surveys' }, payout: { balanceSelector: '.coins-balance' }, limits: { maxPerHour: 10 } },
  { id: 'prizerebel', discovery: { url: 'https://www.prizerebel.com/earn' }, payout: { balanceSelector: '.points-balance' }, limits: { maxPerHour: 6 } },
  { id: 'mypoints', discovery: { url: 'https://www.mypoints.com/surveys' }, payout: { balanceSelector: '.points-balance' }, limits: { maxPerHour: 4 } },
  { id: 'toluna', discovery: { url: 'https://www.toluna.com/surveys' }, payout: { balanceSelector: '.points-balance' }, limits: { maxPerHour: 5 } },
  { id: 'yougov', discovery: { url: 'https://yougov.com/surveys' }, payout: { balanceSelector: '.points-display' }, limits: { maxPerHour: 3 } },
  { id: 'ipsos', discovery: { url: 'https://www.ipsosisay.com/surveys' }, payout: { balanceSelector: '.points-balance' }, limits: { maxPerHour: 4 } },
  { id: 'lifepoints', discovery: { url: 'https://www.lifepointspanel.com/surveys' }, payout: { balanceSelector: '.points-balance' }, limits: { maxPerHour: 4 } },
  { id: 'opinion-outpost', discovery: { url: 'https://www.opinionoutpost.com/dashboard' }, payout: { balanceSelector: '.balance' }, limits: { maxPerHour: 5 } },
  { id: 'cointiply', discovery: { url: 'https://cointiply.com/earn' }, payout: { balanceSelector: '.coins-balance' }, limits: { maxPerHour: 8 } },
  { id: 'attapoll', discovery: { url: 'https://attapoll.app/' }, payout: { balanceSelector: '.balance-mobile' }, limits: { maxPerHour: 6 } },
  { id: 'pollpay', discovery: { url: 'https://pollpay.app/' }, payout: { balanceSelector: '.points-balance' }, limits: { maxPerHour: 6 } },
  { id: 'mturk', discovery: { url: 'https://www.mturk.com/worker/tasks' }, payout: { balanceSelector: '.earnings-balance' }, limits: { maxPerHour: 8 } },
  { id: 'pinecone', discovery: { url: 'https://www.pineconeresearch.com/dashboard' }, payout: { balanceSelector: '.points-balance' }, limits: { maxPerHour: 3 } },
  { id: 'usertesting', discovery: { url: 'https://www.usertesting.com/dashboard' }, payout: { balanceSelector: '.earnings-balance' }, limits: { maxPerHour: 2 } },
  { id: 'userlytics', discovery: { url: 'https://www.userlytics.com/studies' }, payout: { balanceSelector: '.balance' }, limits: { maxPerHour: 2 } },
  { id: 'respondent', discovery: { url: 'https://app.respondent.io/participant/projects' }, payout: { balanceSelector: '.earnings-balance' }, limits: { maxPerHour: 1 } },
  { id: 'user-interviews', discovery: { url: 'https://www.userinterviews.com/studies' }, payout: { balanceSelector: '.payout-balance' }, limits: { maxPerHour: 1 } },
  { id: 'streetbees', discovery: { url: 'https://app.streetbees.com/missions' }, payout: { balanceSelector: '.balance' }, limits: { maxPerHour: 2 } },
  { id: 'clickworker', discovery: { url: 'https://www.clickworker.com/jobs' }, payout: { balanceSelector: '.earnings-balance' }, limits: { maxPerHour: 4 } },
  { id: 'dynata', discovery: { url: 'https://www.dynata.com/panelists/surveys' }, payout: { balanceSelector: '.rewards-balance' }, limits: { maxPerHour: 3 } },
  { id: 'mobrog', discovery: { url: 'https://www.mobrog.com/surveys' }, payout: { balanceSelector: '.balance' }, limits: { maxPerHour: 3 } },
  { id: 'field-agent', discovery: { url: 'https://app.fieldagent.net/jobs' }, payout: { balanceSelector: '.earnings-balance' }, limits: { maxPerHour: 1 } },
  { id: 'cloudresearch', discovery: { url: 'https://connect.cloudresearch.com/participant/studies' }, payout: { balanceSelector: '.account-balance' }, limits: { maxPerHour: 4 } },
]
