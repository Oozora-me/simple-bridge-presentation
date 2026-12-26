/// <reference lib="webworker" />
import { loadDds, Dds } from 'bridge-dds'
import {
  CLOCKWISE_DIRECTIONS,
  Direction,
  getCardKey,
  getCardNumber,
  type BridgeCardPair,
  type BridgePlay
} from './bridge'
import {
  buildDealPbn,
  DDS_SEAT,
  DDS_TABLE_ROWS,
  DDS_TRUMP,
  DD_DISPLAY_ROWS,
  expandEquals,
  PBN_RANK_TO_VALUE,
  PBN_SUITS,
  type CandidateDda,
  type DdaRequest,
  type DdaResult
} from './dda'

const ctx = self as unknown as DedicatedWorkerGlobalScope
let ddsPromise: Promise<Dds> | null = null

function getDds (): Promise<Dds> {
  if (!ddsPromise) ddsPromise = loadDds().then((module) => new Dds(module))
  return ddsPromise
}

function removePlayed (
  cardsByDirection: Record<Direction, BridgeCardPair[]>,
  plays: BridgePlay[]
): Record<Direction, BridgeCardPair[]> {
  const playedKeys = new Set(plays.map((p) => getCardKey(p.card)))
  return Object.fromEntries(
    CLOCKWISE_DIRECTIONS.map((dir) => [
      dir,
      (cardsByDirection[dir] ?? []).filter((card) => !playedKeys.has(getCardKey(card)))
    ])
  ) as Record<Direction, BridgeCardPair[]>
}

function completedTricksWonByDeclarer (
  plays: BridgePlay[],
  strain: BridgeCardPair['cardType'] | null,
  declarerSide: [Direction, Direction]
): number {
  const finished = Math.floor(plays.length / 4) * 4
  let won = 0
  for (let start = 0; start < finished; start += 4) {
    const trick = plays.slice(start, start + 4)
    const leadSuit = trick[0].card.cardType
    let bestTrumpRank = -1
    let bestTrumpIdx = -1
    let bestLeadRank = -1
    let bestLeadIdx = -1
    trick.forEach((play, i) => {
      const suit = play.card.cardType
      const rank = getCardNumber(play.card.cardValue)
      if (strain && suit === strain) {
        if (rank > bestTrumpRank) {
          bestTrumpRank = rank
          bestTrumpIdx = i
        }
      } else if (suit === leadSuit) {
        if (rank > bestLeadRank) {
          bestLeadRank = rank
          bestLeadIdx = i
        }
      }
    })
    const winner = trick[bestTrumpIdx >= 0 ? bestTrumpIdx : bestLeadIdx].direction
    if (winner === declarerSide[0] || winner === declarerSide[1]) won++
  }
  return won
}

/** 规范化 DDS 的 Par 合约串（如 3NT-EW），统一用字母方别 */
function formatParContract (raw: string): string {
  const text = raw.trim()
  if (/^pass$/i.test(text)) return 'Pass'
  const match = /^([1-7])(NT|[SHDC])([*X]{0,2})-(NS|EW|[NSEW])([+-]\d+)?$/i.exec(text)
  if (!match) return text
  const [, level, denomRaw, dbl = '', sideRaw, mod = ''] = match
  const denom = denomRaw === 'N' ? 'NT' : denomRaw!.toUpperCase()
  const doubleTag = dbl === '**' ? 'XX' : dbl.replace(/\*/g, 'X')
  return `${level}${denom}${doubleTag} ${sideRaw!.toUpperCase()}${mod}`
}

function solveTable (dds: Dds, req: Extract<DdaRequest, { kind: 'table' }>, started: number): DdaResult {
  const raw = dds.CalcDDTablePBN({ cards: buildDealPbn(req.cardsByDirection) })
  // DDS resTable 行序 S H D C NT，转换为展示行序 NT S H D C
  const table = DD_DISPLAY_ROWS.map((_, row) => {
    const sourceRow = DDS_TABLE_ROWS.indexOf(DD_DISPLAY_ROWS[row])
    return [...raw.resTable[sourceRow]]
  })
  const par = dds.DealerPar(raw, DDS_SEAT[req.dealer], 0)
  return {
    id: req.id,
    kind: 'table',
    table,
    parScore: par.score,
    parContracts: par.contracts.map(formatParContract),
    elapsedMs: Date.now() - started
  }
}

function solveBoard (dds: Dds, req: Extract<DdaRequest, { kind: 'solve' }>, started: number): DdaResult {
  const remaining = removePlayed(req.cardsByDirection, req.plays)
  const trickStart = req.plays.length - (req.plays.length % 4)
  const currentTrick = req.plays.slice(trickStart)
  // DDS 的 deal.first 是本墩首出者，futureTricks 返回的是 handId(first, 已出牌数) 即当前待出牌者的合法牌
  const trickLeader = currentTrick.length ? currentTrick[0].direction : req.turn
  const completedTrickCount = Math.floor(req.plays.length / 4)
  const remainingTricks = 13 - completedTrickCount

  const currentTrickSuit = [0, 0, 0]
  const currentTrickRank = [0, 0, 0]
  currentTrick.forEach((play, i) => {
    currentTrickSuit[i] = DDS_TRUMP[play.card.cardType]
    currentTrickRank[i] = getCardNumber(play.card.cardValue)
  })

  const deal = {
    trump: req.strain ? DDS_TRUMP[req.strain] : DDS_TRUMP.NT,
    first: DDS_SEAT[trickLeader],
    currentTrickSuit,
    currentTrickRank,
    // DDS 的 remainCards 固定按 N E S W 顺序，deal.first 指明本墩首出者
    remainCards: buildDealPbn(remaining)
  }

  // mode=1：始终返回真实墩数；mode=0 在只有唯一合法牌时会返回 -2 哨兵值
  const future = dds.SolveBoardPBN(deal, -1, 3, 1)
  const turnIsDeclarer = req.declarerSide.includes(req.turn)
  const scores = future.score.slice(0, future.cards)
  // DDS 的 score[i] 以「当前出牌者一方」为视角给出「出这张牌后」剩余墩数最大可得值
  const bestFutureScore = Math.max(...scores)
  const alreadyWon = completedTricksWonByDeclarer(req.plays, req.strain, req.declarerSide)

  const turnHandKeys = new Set(remaining[req.turn].map(getCardKey))
  const bestCards: BridgeCardPair[] = []
  const candidates: Record<string, CandidateDda> = {}

  future.suit.forEach((ddsSuit, i) => {
    if (i >= future.cards) return
    const score = scores[i]
    const futureDeclarerTricks = turnIsDeclarer
      ? score
      : remainingTricks - score
    const declarerTricks = alreadyWon + Math.max(0, Math.min(remainingTricks, futureDeclarerTricks))
    const candidate: CandidateDda = {
      declarerTricks,
      delta: declarerTricks - req.targetTricks,
      best: score === bestFutureScore
    }
    const candidatesForEntry = expandEquals(PBN_SUITS[ddsSuit], future.equals[i], future.rank[i])
      .filter((card) => turnHandKeys.has(getCardKey(card)))
    const resolved = candidatesForEntry.length
      ? candidatesForEntry
      : [{ cardType: PBN_SUITS[ddsSuit], cardValue: PBN_RANK_TO_VALUE[future.rank[i]] }]
    resolved.forEach((card) => {
      candidates[getCardKey(card)] = candidate
    })
    if (score === bestFutureScore) bestCards.push(...resolved)
  })

  const declarerTricks = alreadyWon + Math.max(
    0,
    Math.min(remainingTricks, turnIsDeclarer ? bestFutureScore : remainingTricks - bestFutureScore)
  )

  return {
    id: req.id,
    kind: 'solve',
    plays: req.plays.length,
    declarerTricks,
    defenderTricks: 13 - declarerTricks,
    bestCard: bestCards[0] ?? null,
    bestCards,
    candidates,
    elapsedMs: Date.now() - started
  }
}

ctx.onmessage = async (event: MessageEvent<DdaRequest>) => {
  const req = event.data
  const started = Date.now()
  try {
    const dds = await getDds()
    const result = req.kind === 'table'
      ? solveTable(dds, req, started)
      : solveBoard(dds, req, started)
    ctx.postMessage(result)
  } catch (error) {
    const base = {
      id: req.id,
      elapsedMs: Date.now() - started,
      error: error instanceof Error ? error.message : String(error)
    }
    if (req.kind === 'table') {
      ctx.postMessage({ ...base, kind: 'table', table: [], parScore: 0, parContracts: [] } satisfies DdaResult)
    } else {
      ctx.postMessage({
        ...base,
        kind: 'solve',
        plays: req.plays.length,
        declarerTricks: -1,
        defenderTricks: -1,
        bestCard: null,
        bestCards: [],
        candidates: {}
      } satisfies DdaResult)
    }
  }
}
