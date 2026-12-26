import {
  BridgeCardType,
  BridgeCardValue,
  CLOCKWISE_DIRECTIONS,
  Direction,
  getCardNumber,
  type BridgeCardPair,
  type BridgePlay
} from './bridge'

/**
 * 双明手分析的数据契约与 PBN 编码辅助。
 * 实际求解在 dda.worker.ts 中调用开源 DDS（Bo Haglund / dds-bridge，WASM）完成。
 */

export interface DdaTableRequest {
  id: number
  kind: 'table'
  /** 四家完整手牌（N/E/S/W），与已出牌无关 */
  cardsByDirection: Record<Direction, BridgeCardPair[]>
  dealer: Direction
}

export interface DdaSolveRequest {
  id: number
  kind: 'solve'
  /** 四家原始手牌（调用方会减去已打出的牌） */
  cardsByDirection: Record<Direction, BridgeCardPair[]>
  plays: BridgePlay[]
  /** 当前轮到出牌的手（DDS futureTricks 返回其合法牌，score 也以该手一方为准） */
  turn: Direction
  strain: BridgeCardType | null
  declarerSide: [Direction, Direction]
  /** 当前定约所需墩数，用于计算候选牌相对目标 ±墩 */
  targetTricks: number
}

export type DdaRequest = DdaTableRequest | DdaSolveRequest

export interface CandidateDda {
  /** 出这张牌后，双方最优攻防下庄家方总墩数（含已赢） */
  declarerTricks: number
  /** declarerTricks - targetTricks；正数超墩，负数宕墩 */
  delta: number
  best: boolean
}

export interface DdaTableResult {
  id: number
  kind: 'table'
  /** 5 行依次 NT ♠ ♥ ♦ ♣，4 列依次 N E S W，值为该列庄家方可赢墩数 */
  table: number[][]
  parScore: number
  parContracts: string[]
  elapsedMs: number
  error?: string
}

export interface DdaSolveResult {
  id: number
  kind: 'solve'
  /** 该结果对应的已出牌数，用于防止自动打牌消费过期结果 */
  plays: number
  /** 双方最优下，庄家方从当前局面起能赢的总墩数（含已赢） */
  declarerTricks: number
  defenderTricks: number
  bestCard: BridgeCardPair | null
  bestCards: BridgeCardPair[]
  /** cardKey -> 该张合法牌的双明手结果 */
  candidates: Record<string, CandidateDda>
  elapsedMs: number
  error?: string
}

export type DdaResult = DdaTableResult | DdaSolveResult

export const DD_DISPLAY_ROWS: Array<BridgeCardType | 'NT'> = [
  'NT',
  BridgeCardType.Spade,
  BridgeCardType.Heart,
  BridgeCardType.Diamond,
  BridgeCardType.Club
]

/** DDS resTable 的行顺序 */
export const DDS_TABLE_ROWS: Array<BridgeCardType | 'NT'> = [
  BridgeCardType.Spade,
  BridgeCardType.Heart,
  BridgeCardType.Diamond,
  BridgeCardType.Club,
  'NT'
]

export const DDS_TRUMP: Record<BridgeCardType | 'NT', number> = {
  [BridgeCardType.Spade]: 0,
  [BridgeCardType.Heart]: 1,
  [BridgeCardType.Diamond]: 2,
  [BridgeCardType.Club]: 3,
  NT: 4
}

export const DDS_SEAT: Record<Direction, number> = {
  [Direction.North]: 0,
  [Direction.East]: 1,
  [Direction.South]: 2,
  [Direction.West]: 3
}

export const PBN_SUITS: BridgeCardType[] = [
  BridgeCardType.Spade,
  BridgeCardType.Heart,
  BridgeCardType.Diamond,
  BridgeCardType.Club
]

const PBN_RANK: Record<BridgeCardValue, string> = {
  [BridgeCardValue.A]: 'A',
  [BridgeCardValue.King]: 'K',
  [BridgeCardValue.Queen]: 'Q',
  [BridgeCardValue.Jack]: 'J',
  [BridgeCardValue.Ten]: 'T',
  [BridgeCardValue.Nine]: '9',
  [BridgeCardValue.Eight]: '8',
  [BridgeCardValue.Seven]: '7',
  [BridgeCardValue.Six]: '6',
  [BridgeCardValue.Five]: '5',
  [BridgeCardValue.Four]: '4',
  [BridgeCardValue.Three]: '3',
  [BridgeCardValue.Two]: '2'
}

export function getPbnRank (value: BridgeCardValue): string {
  return PBN_RANK[value]
}

export function getPbnSeatLetter (direction: Direction): string {
  return direction[0]
}

export function getDdsSuit (cardType: BridgeCardType): number {
  return DDS_TRUMP[cardType]
}

/** 按 N E S W 顺序生成 CalcDDTablePBN 所需的 remainCards 字符串 */
export function buildDealPbn (handsByDirection: Record<Direction, BridgeCardPair[]>): string {
  return CLOCKWISE_DIRECTIONS.map((dir) => {
    const suits = PBN_SUITS.map((cardType) =>
      handsByDirection[dir]
        .filter((card) => card.cardType === cardType)
        .map((card) => getPbnRank(card.cardValue))
        .sort((a, b) => 'AKQJT98765432'.indexOf(a) - 'AKQJT98765432'.indexOf(b))
        .join('')
    )
    return `${getPbnSeatLetter(dir)}:${suits.join('.')}`
  }).join(' ')
}

/** 展开 DDS futureTricks.equals 位掩码为等价牌列表（bit r 对应点数 r，r = 2..14） */
export function expandEquals (suit: BridgeCardType, equalsMask: number, rank: number): BridgeCardPair[] {
  const ranks: BridgeCardValue[] = []
  for (const value of Object.values(BridgeCardValue)) {
    const n = getCardNumber(value)
    if (equalsMask & (1 << n)) ranks.push(value)
  }
  if (!ranks.includes(PBN_RANK_TO_VALUE[rank])) ranks.push(PBN_RANK_TO_VALUE[rank])
  return ranks.sort((a, b) => getCardNumber(b) - getCardNumber(a))
    .map((cardValue) => ({ cardType: suit, cardValue }))
}

export const PBN_RANK_TO_VALUE: Record<number, BridgeCardValue> = {
  14: BridgeCardValue.A,
  13: BridgeCardValue.King,
  12: BridgeCardValue.Queen,
  11: BridgeCardValue.Jack,
  10: BridgeCardValue.Ten,
  9: BridgeCardValue.Nine,
  8: BridgeCardValue.Eight,
  7: BridgeCardValue.Seven,
  6: BridgeCardValue.Six,
  5: BridgeCardValue.Five,
  4: BridgeCardValue.Four,
  3: BridgeCardValue.Three,
  2: BridgeCardValue.Two
}
