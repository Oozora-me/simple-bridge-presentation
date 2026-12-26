import { sortBy, values } from 'lodash-es'

export enum Direction {
  North = 'North',
  East = 'East',
  South = 'South',
  West = 'West'
}

/** 桥牌叫牌与出牌均按顺时针进行 */
export const CLOCKWISE_DIRECTIONS = [
  Direction.North,
  Direction.East,
  Direction.South,
  Direction.West
] as const

export const DIRECTION_LABELS: Record<Direction, { zh: string; short: string }> = {
  [Direction.North]: { zh: '北', short: 'N' },
  [Direction.East]: { zh: '东', short: 'E' },
  [Direction.South]: { zh: '南', short: 'S' },
  [Direction.West]: { zh: '西', short: 'W' }
}

export enum BridgeBidType {
  NoTrump = 'NT',
  Spade = 'S',
  Heart = 'H',
  Diamond = 'D',
  Club = 'C',
  Double = 'X',
  Redouble = 'XX',
  Pass = 'Pass'
}

export type BridgeStrain =
  | BridgeBidType.Club
  | BridgeBidType.Diamond
  | BridgeBidType.Heart
  | BridgeBidType.Spade
  | BridgeBidType.NoTrump

export interface BridgeBid {
  bidType: BridgeBidType
  bidLevel?: BridgeBidLevel
}

export interface BridgeCall {
  direction: Direction
  bid: BridgeBid
}

export enum BridgeBidLevel {
  One = 1,
  Two,
  Three,
  Four,
  Five,
  Six,
  Seven
}

/** 阶数相同按花色由低到高：C < D < H < S < NT */
export const STRAIN_ORDER: BridgeStrain[] = [
  BridgeBidType.Club,
  BridgeBidType.Diamond,
  BridgeBidType.Heart,
  BridgeBidType.Spade,
  BridgeBidType.NoTrump
]

export const STRAIN_SYMBOLS: Record<BridgeStrain, string> = {
  [BridgeBidType.Club]: '♣',
  [BridgeBidType.Diamond]: '♦',
  [BridgeBidType.Heart]: '♥',
  [BridgeBidType.Spade]: '♠',
  [BridgeBidType.NoTrump]: 'NT'
}

export const STRAIN_LABELS: Record<BridgeStrain, string> = {
  [BridgeBidType.Club]: '梅花',
  [BridgeBidType.Diamond]: '方块',
  [BridgeBidType.Heart]: '红桃',
  [BridgeBidType.Spade]: '黑桃',
  [BridgeBidType.NoTrump]: '无将'
}

export enum BridgeCardType {
  Spade = 'Spade',
  Heart = 'Heart',
  Diamond = 'Diamond',
  Club = 'Club'
}

/** 叫品花色 → 牌面花色；无将返回 undefined */
export const STRAIN_TO_CARD_TYPE: Partial<Record<BridgeStrain, BridgeCardType>> = {
  [BridgeBidType.Club]: BridgeCardType.Club,
  [BridgeBidType.Diamond]: BridgeCardType.Diamond,
  [BridgeBidType.Heart]: BridgeCardType.Heart,
  [BridgeBidType.Spade]: BridgeCardType.Spade
}

export const bridgeCardTypeSignals = [
  [BridgeCardType.Spade, '♠'],
  [BridgeCardType.Heart, '♥'],
  [BridgeCardType.Diamond, '♦'],
  [BridgeCardType.Club, '♣']
] as const

export const CARD_TYPE_SYMBOLS: Record<BridgeCardType, string> = {
  [BridgeCardType.Spade]: '♠',
  [BridgeCardType.Heart]: '♥',
  [BridgeCardType.Diamond]: '♦',
  [BridgeCardType.Club]: '♣'
}

export const RED_CARD_TYPES = [BridgeCardType.Heart, BridgeCardType.Diamond]

export interface BridgeCardPair {
  cardType: BridgeCardType
  cardValue: BridgeCardValue
}

export enum BridgeCardValue {
  A = 'A',
  King = 'K',
  Queen = 'Q',
  Jack = 'J',
  Ten = 'T',
  Nine = '9',
  Eight = '8',
  Seven = '7',
  Six = '6',
  Five = '5',
  Four = '4',
  Three = '3',
  Two = '2'
}

export const bridgeCardHcpMap: Record<BridgeCardValue, number> = {
  [BridgeCardValue.A]: 4,
  [BridgeCardValue.King]: 3,
  [BridgeCardValue.Queen]: 2,
  [BridgeCardValue.Jack]: 1,
  [BridgeCardValue.Ten]: 0,
  [BridgeCardValue.Nine]: 0,
  [BridgeCardValue.Eight]: 0,
  [BridgeCardValue.Seven]: 0,
  [BridgeCardValue.Six]: 0,
  [BridgeCardValue.Five]: 0,
  [BridgeCardValue.Four]: 0,
  [BridgeCardValue.Three]: 0,
  [BridgeCardValue.Two]: 0
}

export const allCards: BridgeCardPair[] = bridgeCardTypeSignals.flatMap(
  ([cardType]) => values(BridgeCardValue).map((cardValue) => ({ cardType, cardValue }))
)

/** 叫品表按「阶数 → 花色」升序排列，与常见叫牌盒一致 */
export const normalBids: BridgeBid[] = Array.from({ length: 7 }, (_, i) =>
  STRAIN_ORDER.map((bidType) => ({
    bidType,
    bidLevel: (i + 1) as BridgeBidLevel
  }))
).flat()

export const specialBids: BridgeBid[] = [
  { bidType: BridgeBidType.Pass },
  { bidType: BridgeBidType.Double },
  { bidType: BridgeBidType.Redouble }
]

export const allBids: BridgeBid[] = [...normalBids, ...specialBids]

export function isStrain (bidType: BridgeBidType): bidType is BridgeStrain {
  return (STRAIN_ORDER as BridgeBidType[]).includes(bidType)
}

export function getBidDescription (bid: BridgeBid): string {
  if (
    bid.bidType === BridgeBidType.Pass
    || bid.bidType === BridgeBidType.Double
    || bid.bidType === BridgeBidType.Redouble
  ) {
    return bid.bidType
  }
  return `${bid.bidLevel}${STRAIN_SYMBOLS[bid.bidType as BridgeStrain]}`
}

export function getBidSortKey (bid: BridgeBid): number | null {
  if (!isStrain(bid.bidType) || !bid.bidLevel) {
    return null
  }
  return bid.bidLevel * STRAIN_ORDER.length + STRAIN_ORDER.indexOf(bid.bidType)
}

export function isPartnership (a: Direction, b: Direction): boolean {
  return (a === Direction.North && b === Direction.South)
    || (a === Direction.South && b === Direction.North)
    || (a === Direction.East && b === Direction.West)
    || (a === Direction.West && b === Direction.East)
}

export interface BridgeContract {
  bid: BridgeBid
  bidder: Direction
  declarer: Direction
  doubled: boolean
  redoubled: boolean
}

export interface AuctionState {
  /** 连续三家不叫（或四家全不叫）后叫牌结束 */
  ended: boolean
  passedOut: boolean
  currentTurn: Direction | null
  highestBid: BridgeBid | null
  highestBidder: Direction | null
  lastNonPassCall: BridgeCall | null
  contract: BridgeContract | null
  trailingPasses: number
}

export function getAuctionState (calls: BridgeCall[], dealer: Direction): AuctionState {
  const lastNonPassCall = [...calls].reverse().find(
    (call) => call.bid.bidType !== BridgeBidType.Pass
  ) ?? null

  let trailingPasses = 0
  for (let i = calls.length - 1; i >= 0; i--) {
    if (calls[i].bid.bidType !== BridgeBidType.Pass) break
    trailingPasses++
  }

  const ended = calls.length >= 4 && trailingPasses >= 3
  const dealerIndex = CLOCKWISE_DIRECTIONS.indexOf(dealer)
  const currentTurn = ended
    ? null
    : CLOCKWISE_DIRECTIONS[(dealerIndex + calls.length) % CLOCKWISE_DIRECTIONS.length]

  const highestBidCall = [...calls].reverse().find(
    (call) => isStrain(call.bid.bidType) && call.bid.bidLevel
  ) ?? null
  const highestBid = highestBidCall?.bid ?? null
  const highestBidder = highestBidCall?.direction ?? null

  let contract: BridgeContract | null = null
  if (highestBid && highestBidder) {
    // 庄家：定约方中最先叫过该花色的人（不限阶数）
    const declarerCall = calls.find(
      (call) => call.bid.bidType === highestBid.bidType
        && isPartnership(call.direction, highestBidder)
    )
    contract = {
      bid: highestBid,
      bidder: highestBidder,
      declarer: declarerCall?.direction ?? highestBidder,
      doubled: lastNonPassCall?.bid.bidType === BridgeBidType.Double,
      redoubled: lastNonPassCall?.bid.bidType === BridgeBidType.Redouble
    }
  }

  return {
    ended,
    passedOut: ended && !highestBid,
    currentTurn,
    highestBid,
    highestBidder,
    lastNonPassCall,
    contract,
    trailingPasses
  }
}

export function isLegalCall (bid: BridgeBid, state: AuctionState): boolean {
  if (state.ended || !state.currentTurn) return false

  if (bid.bidType === BridgeBidType.Pass) return true

  if (isStrain(bid.bidType) && bid.bidLevel) {
    const nextKey = getBidSortKey(bid)
    const highestKey = state.highestBid ? getBidSortKey(state.highestBid) : null
    return nextKey !== null && (highestKey === null || nextKey > highestKey)
  }

  if (!state.highestBid || !state.highestBidder || !state.lastNonPassCall) return false

  if (bid.bidType === BridgeBidType.Double) {
    // 只能加倍对方的、尚未被加倍/再加倍的最高定约
    return !state.contract?.doubled
      && !state.contract?.redoubled
      && !isPartnership(state.currentTurn, state.highestBidder)
  }

  if (bid.bidType === BridgeBidType.Redouble) {
    // 只能再加倍对方刚刚作出的加倍
    return state.contract?.doubled === true
      && !isPartnership(state.currentTurn, state.lastNonPassCall.direction)
  }

  return false
}

export function getHcp (cards: BridgeCardPair[]): number {
  return cards.reduce((acc, x) => acc + bridgeCardHcpMap[x.cardValue], 0)
}

export type BridgeGamerSortedCards = Array<{
  cardType: BridgeCardType
  cards: BridgeCardPair[]
}>

export interface BridgeGamer {
  direction: Direction
  cards: BridgeCardPair[]
}

export function getDistribution (cards: BridgeCardPair[]): string {
  return bridgeCardTypeSignals
    .map(([cardType]) => cards.filter((c) => c.cardType === cardType).length)
    .sort((a, b) => b - a)
    .join('-')
}

export function sortCards (cards: BridgeCardPair[]): BridgeGamerSortedCards {
  return bridgeCardTypeSignals.map(([cardType]) => ({
    cardType,
    cards: sortBy(
      cards.filter((y) => y.cardType === cardType),
      (a) => -getCardNumber(a.cardValue)
    )
  }))
}

export function getCardNumber (x: BridgeCardValue): number {
  const parsed = Number.parseInt(x, 10)
  if (parsed) return parsed

  switch (x) {
    case BridgeCardValue.A: return 14
    case BridgeCardValue.King: return 13
    case BridgeCardValue.Queen: return 12
    case BridgeCardValue.Jack: return 11
    case BridgeCardValue.Ten: return 10
  }

  throw new Error('Impossible')
}

export function getCardKey (card: BridgeCardPair): string {
  return `${card.cardType}-${card.cardValue}`
}

/* -------------------------------------------------------------------------- */
/* 打牌阶段：首攻、跟花色、将牌、赢墩与计分                                      */
/* -------------------------------------------------------------------------- */

export interface BridgePlay {
  direction: Direction
  card: BridgeCardPair
}

export interface CompletedTrick {
  number: number
  plays: BridgePlay[]
  winner: Direction
}

export interface ContractScore {
  /** 得分归属：定约方或防守方 */
  side: 'declarer' | 'defender'
  declarerTricks: number
  targetTricks: number
  made: boolean
  overtricks: number
  undertricks: number
  points: number
  /** 计分摘要，如「定约成局 +450」「宕 1 墩，防守方 +50」 */
  summary: string
}

export interface PlayState {
  contract: BridgeContract
  /** 将牌花色；无将定约为 null */
  strain: BridgeCardType | null
  dummy: Direction
  openingLeader: Direction
  currentTurn: Direction | null
  /** 当前第几墩（1~13；打完后仍为 13） */
  currentTrickNumber: number
  currentTrick: BridgePlay[]
  lastCompletedTrick: CompletedTrick | null
  tricksWon: Record<Direction, number>
  declarerTricks: number
  completed: boolean
  score: ContractScore | null
}

export function getNextDirection (direction: Direction): Direction {
  const index = CLOCKWISE_DIRECTIONS.indexOf(direction)
  return CLOCKWISE_DIRECTIONS[(index + 1) % CLOCKWISE_DIRECTIONS.length]
}

/** 庄家的左手（顺时针下家）首攻 */
export function getOpeningLeader (declarer: Direction): Direction {
  return getNextDirection(declarer)
}

export function getContractStrain (bid: BridgeBid): BridgeCardType | null {
  return isStrain(bid.bidType) ? STRAIN_TO_CARD_TYPE[bid.bidType] ?? null : null
}

/**
 * 跟花色规则：首出任意；其余三家有同花色 must follow，无同花色可任意出（含将吃）
 * hand 用于判断是否持有首出花色。
 */
export function isLegalPlay (
  card: BridgeCardPair,
  hand: BridgeCardPair[],
  currentTrick: BridgePlay[]
): boolean {
  if (!hand.some((c) => getCardKey(c) === getCardKey(card))) return false
  if (currentTrick.length === 0) return true

  const leadSuit = currentTrick[0].card.cardType
  if (card.cardType === leadSuit) return true
  return !hand.some((c) => c.cardType === leadSuit)
}

/** 一墩四张齐全后判赢家：有将牌则最大将牌赢，否则首出花色最大牌赢 */
export function getTrickWinner (plays: BridgePlay[], strain: BridgeCardType | null): Direction {
  if (plays.length !== 4) {
    throw new Error('A trick must contain exactly 4 plays')
  }
  const leadSuit = plays[0].card.cardType
  const candidates = strain
    ? plays.filter((p) => p.card.cardType === strain)
    : plays.filter((p) => p.card.cardType === leadSuit)
  const pool = candidates.length ? candidates : plays.filter((p) => p.card.cardType === leadSuit)

  return pool.reduce((best, play) =>
    getCardNumber(play.card.cardValue) > getCardNumber(best.card.cardValue) ? play : best
  ).direction
}

/** 标准桥牌计分，采用无局（None Vulnerable）口径，便于演示 */
export function scoreContract (contract: BridgeContract, declarerTricks: number): ContractScore {
  const strain = contract.bid.bidType as BridgeStrain
  const level = contract.bid.bidLevel ?? 1
  const perTrick = strain === BridgeBidType.Club || strain === BridgeBidType.Diamond ? 20 : 30
  const baseTrickPoints = strain === BridgeBidType.NoTrump
    ? 40 + 30 * (level - 1)
    : perTrick * level
  const multiplier = contract.redoubled ? 4 : contract.doubled ? 2 : 1
  const contractPoints = baseTrickPoints * multiplier
  const targetTricks = 6 + level
  const made = declarerTricks >= targetTricks
  const gameBonus = baseTrickPoints >= 100 ? 300 : 50
  const slamBonus = level === 6 ? 500 : level === 7 ? 1000 : 0
  const doubleTag = contract.redoubled ? 'XX' : contract.doubled ? 'X' : ''
  const contractName = `${getBidDescription(contract.bid)}${doubleTag}`

  if (made) {
    const overtricks = declarerTricks - targetTricks
    const overPerTrick = multiplier === 1 ? perTrick : multiplier === 2 ? 100 : 200
    const points = contractPoints + gameBonus + slamBonus + overtricks * overPerTrick
    const bonusLabel = slamBonus ? (level === 7 ? '大满贯' : '小满贯') : gameBonus === 300 ? '成局' : '部分定约'
    return {
      side: 'declarer',
      declarerTricks,
      targetTricks,
      made: true,
      overtricks,
      undertricks: 0,
      points,
      summary: `${contractName} 完成（${bonusLabel}${overtricks ? `，超 ${overtricks} 墩` : ''}），定约方 +${points}`
    }
  }

  const undertricks = targetTricks - declarerTricks
  const underPerTrick = contract.redoubled ? 200 : contract.doubled ? 100 : 50
  const points = undertricks * underPerTrick
  return {
    side: 'defender',
    declarerTricks,
    targetTricks,
    made: false,
    overtricks: 0,
    undertricks,
    points,
    summary: `${contractName} 宕 ${undertricks} 墩，防守方 +${points}`
  }
}

export function getPlayState (contract: BridgeContract | null, plays: BridgePlay[]): PlayState | null {
  if (!contract) return null

  const strain = getContractStrain(contract.bid)
  const openingLeader = getOpeningLeader(contract.declarer)
  const dummy = CLOCKWISE_DIRECTIONS.find(
    (dir) => dir !== contract.declarer && isPartnership(dir, contract.declarer)
  )!

  const tricksWon: Record<Direction, number> = {
    [Direction.North]: 0,
    [Direction.East]: 0,
    [Direction.South]: 0,
    [Direction.West]: 0
  }
  const completedTricks: CompletedTrick[] = []
  for (let start = 0; start + 4 <= plays.length; start += 4) {
    const trickPlays = plays.slice(start, start + 4)
    const winner = getTrickWinner(trickPlays, strain)
    tricksWon[winner]++
    completedTricks.push({ number: completedTricks.length + 1, plays: trickPlays, winner })
  }

  const completed = plays.length >= 52
  const currentTrick = plays.slice(completedTricks.length * 4)
  const currentTurn = completed
    ? null
    : currentTrick.length === 0
      ? (completedTricks.length ? completedTricks[completedTricks.length - 1].winner : openingLeader)
      : getNextDirection(currentTrick[currentTrick.length - 1].direction)

  const declarerTricks = tricksWon[contract.declarer] + tricksWon[dummy]

  return {
    contract,
    strain,
    dummy,
    openingLeader,
    currentTurn,
    currentTrickNumber: Math.min(13, completedTricks.length + 1),
    currentTrick,
    lastCompletedTrick: completedTricks[completedTricks.length - 1] ?? null,
    tricksWon,
    declarerTricks,
    completed,
    score: completed ? scoreContract(contract, declarerTricks) : null
  }
}
