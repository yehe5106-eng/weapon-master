import { todayKey } from '../daily.ts'

export const dailyRunLimit = 7
export const dailyCoinLimit = 20
export const stageCount = 12

export type Minigames = {
  dateKey: string
  rewardedRuns: number
  rewardedCoins: number
  best: { match3: number; vortex: number }
  clearedStages: number[]
  threeStarStages: number[]
}

export function freshMinigames(dateKey = todayKey()): Minigames {
  return {dateKey, rewardedRuns: 0, rewardedCoins: 0, best: {match3: 0, vortex: 0}, clearedStages: [], threeStarStages: []}
}

export function wageStatus(progress: Minigames, dateKey = todayKey()) {
  const currentDay = progress.dateKey === dateKey
  return {
    remainingRuns: dailyRunLimit - (currentDay ? progress.rewardedRuns : 0),
    remainingCoins: dailyCoinLimit - (currentDay ? progress.rewardedCoins : 0),
  }
}

export type WorkyardMode = keyof Minigames['best']
type Wallet = { minigames: Minigames; coins: number }

function settleRun(game: Wallet, mode: WorkyardMode, stage: number, score: number, stars: number, dateKey: string) {
  if (!Number.isInteger(stage) || stage < 0 || stage > stageCount || !Number.isSafeInteger(score) || score < 0 ||
    !Number.isInteger(stars) || stars < 0 || stars > 3) throw new Error('无法结算本局杂役成绩。')
  const progress = game.minigames
  const {remainingRuns, remainingCoins} = wageStatus(progress, dateKey)
  const coins = remainingRuns > 0 ? Math.min(stars, remainingCoins) : 0
  const firstThreeStar = coins > 0 && stage > 0 && stars === 3 && !progress.threeStarStages.includes(stage)
  // A first-clear bonus shares this run's three-coin envelope and the daily purse.
  const bonus = firstThreeStar ? Math.min(2, coins) : 0
  if (!Number.isSafeInteger(game.coins + coins)) throw new Error('铸币余额已达存档上限。')
  if (progress.dateKey !== dateKey) {
    progress.dateKey = dateKey
    progress.rewardedRuns = 0
    progress.rewardedCoins = 0
  }
  if (coins > 0) {
    progress.rewardedRuns++
    progress.rewardedCoins += coins
    game.coins += coins
  }
  if (stage > 0 && coins > 0 && !progress.clearedStages.includes(stage)) progress.clearedStages.push(stage)
  if (firstThreeStar) progress.threeStarStages.push(stage)
  progress.best[mode] = Math.max(progress.best[mode], score)
  return {coins, bonus, firstThreeStar, ...wageStatus(progress, dateKey)}
}

export function settleMatch(game: Wallet, stage: number, score: number, stars: number, dateKey = todayKey()) {
  return settleRun(game, 'match3', stage, score, stars, dateKey)
}

export function settleVortex(game: Wallet, weight: number, stars: number, dateKey = todayKey()) {
  return settleRun(game, 'vortex', 0, weight, stars, dateKey)
}
