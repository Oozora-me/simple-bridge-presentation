import { computed, ref, watch, type InjectionKey } from 'vue'
import { chunk, shuffle, values } from 'lodash-es'
import {
  allCards,
  BridgeBidType,
  CLOCKWISE_DIRECTIONS,
  Direction,
  getAuctionState,
  getCardKey,
  getPlayState,
  isLegalCall,
  isLegalPlay,
  type BridgeBid,
  type BridgeCall,
  type BridgeCardPair,
  type BridgeContract,
  type BridgeGamer,
  type BridgePlay,
  type BridgeStrain
} from '../utils/bridge'
import type {
  CandidateDda,
  DdaRequest,
  DdaResult,
  DdaSolveResult
} from '../utils/dda'

type Gamers = Record<Direction, BridgeGamer>
export type PresentationPhase = 'editing' | 'bidding' | 'playing' | 'finished' | 'passedOut'

export const BRIDGE_INJECTION_KEY = Symbol() as InjectionKey<ReturnType<typeof useBridge>>

export function useBridge () {
  const gamers = ref<Gamers>(dealGamers())
  const calls = ref<BridgeCall[]>([])
  const plays = ref<BridgePlay[]>([])
  const dealer = ref<Direction>(Direction.South)
  const editMode = ref(false)
  const hiddenHands = ref<Direction[]>([])
  const anyHandHidden = computed(() => hiddenHands.value.length > 0)
  const allHandsHidden = computed(() => hiddenHands.value.length === 4)
  const assumedContract = ref<BridgeContract | null>(null)

  const dda = ref<DdaSolveResult | null>(null)
  const ddaLoading = ref(false)
  const ddTable = ref<number[][] | null>(null)
  const ddPar = ref<{ score: number; contracts: string[] } | null>(null)
  const ddTableLoading = ref(false)
  const ddTableError = ref<string | null>(null)
  const autoPlay = ref(false)

  const auctionState = computed(() => getAuctionState(calls.value, dealer.value))
  /** 点击双明手表格进入的假设定约优先于叫牌结果 */
  const activeContract = computed(() => assumedContract.value ?? auctionState.value.contract)
  const playState = computed(() => getPlayState(activeContract.value, plays.value))
  const candidates = computed<Record<string, CandidateDda>>(
    () => anyHandHidden.value ? {} : (dda.value?.candidates ?? {})
  )

  /** 各家的未出手牌：打过的牌从手牌中移除，撤销后自动还原 */
  const remainingGamers = computed<Gamers>(() => {
    const playedByDirection = CLOCKWISE_DIRECTIONS.reduce((acc, dir) => {
      acc[dir] = new Set(
        plays.value.filter((p) => p.direction === dir).map((p) => getCardKey(p.card))
      )
      return acc
    }, {} as Record<Direction, Set<string>>)
    return CLOCKWISE_DIRECTIONS.reduce((acc, dir) => {
      acc[dir] = {
        direction: dir,
        cards: gamers.value[dir].cards.filter((c) => !playedByDirection[dir].has(getCardKey(c)))
      }
      return acc
    }, {} as Gamers)
  })

  const phase = computed<PresentationPhase>(() => {
    if (editMode.value) return 'editing'
    if (!assumedContract.value) {
      if (!auctionState.value.ended) return 'bidding'
      if (auctionState.value.passedOut) return 'passedOut'
    }
    return playState.value?.completed ? 'finished' : 'playing'
  })

  const allSelectedCardKeys = computed(
    () => values(gamers.value).flatMap((gamer) => gamer.cards.map(getCardKey))
  )

  const cardsSelectedMap = computed(() => allCards.reduce((acc, card) => {
    acc[getCardKey(card)] = allSelectedCardKeys.value.includes(getCardKey(card))
    return acc
  }, {} as Record<string, boolean>))

  /** 四家各 13 张、共 52 张不重复，才能计算双明手全表 */
  const isCompleteDeal = computed(() => {
    const hands = CLOCKWISE_DIRECTIONS.map((dir) => gamers.value[dir].cards)
    if (hands.some((hand) => hand.length !== 13)) return false
    const keys = hands.flat().map(getCardKey)
    return new Set(keys).size === 52
  })

  const dealSignature = computed(() =>
    `${dealer.value}|${CLOCKWISE_DIRECTIONS.map((dir) =>
      gamers.value[dir].cards.map(getCardKey).sort().join(',')
    ).join('|')}`
  )

  /* 双明手分析：在独立 Worker 中串行运行开源 DDS，避免阻塞界面 */
  let worker: Worker | null = null
  let requestId = 0
  let latestTableId = 0
  let latestSolveId = 0
  let requestedTableSignature = ''
  let queue: DdaRequest[] = []
  let inFlight = false
  let autoTimer: ReturnType<typeof setTimeout> | null = null

  function drain () {
    if (inFlight || queue.length === 0) return
    const w = ensureWorker()
    inFlight = true
    w.postMessage(queue.shift()!)
  }

  function enqueue (req: DdaRequest) {
    if (req.kind === 'solve') {
      // 局面已推进，丢弃旧的求解请求，仅保留全表请求
      queue = queue.filter((item) => item.kind === 'table')
    }
    queue.push(req)
    drain()
  }

  function ensureWorker (): Worker {
    if (!worker) {
      worker = new Worker(new URL('../utils/dda.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = (event: MessageEvent<DdaResult>) => {
        const result = event.data
        if (result.kind === 'table') {
          if (result.id === latestTableId) {
            ddTableLoading.value = false
            if (result.error) {
              ddTableError.value = result.error
              ddTable.value = null
              ddPar.value = null
              requestedTableSignature = ''
            } else {
              ddTableError.value = null
              ddTable.value = result.table
              ddPar.value = { score: result.parScore, contracts: result.parContracts }
              requestedTableSignature = dealSignature.value
            }
          }
        } else if (result.id === latestSolveId && result.plays === plays.value.length) {
          ddaLoading.value = false
          if (!result.error) dda.value = result
        }
        inFlight = false
        drain()
      }
      worker.onerror = () => {
        ddTableLoading.value = false
        ddaLoading.value = false
        inFlight = false
        queue = []
      }
    }
    return worker
  }

  function toPlainCards (cards: BridgeCardPair[]): BridgeCardPair[] {
    return cards.map((c) => ({ cardType: c.cardType, cardValue: c.cardValue }))
  }

  function plainHands (): Record<Direction, BridgeCardPair[]> {
    return CLOCKWISE_DIRECTIONS.reduce((acc, dir) => {
      acc[dir] = toPlainCards(gamers.value[dir].cards)
      return acc
    }, {} as Record<Direction, BridgeCardPair[]>)
  }

  function requestTable () {
    // 隐藏任意一家手牌时不得展示/计算双明手全表，否则等于泄露牌面
    if (!isCompleteDeal.value || editMode.value || anyHandHidden.value) {
      ddTable.value = null
      ddPar.value = null
      ddTableError.value = null
      ddTableLoading.value = false
      return
    }
    latestTableId = ++requestId
    ddTableLoading.value = true
    ddTableError.value = null
    requestedTableSignature = dealSignature.value
    enqueue({
      id: latestTableId,
      kind: 'table',
      cardsByDirection: plainHands(),
      dealer: dealer.value
    })
  }

  function requestSolve () {
    const state = playState.value
    if (anyHandHidden.value || phase.value !== 'playing' || !state?.currentTurn) {
      dda.value = null
      ddaLoading.value = false
      return
    }
    latestSolveId = ++requestId
    ddaLoading.value = true
    dda.value = null
    enqueue({
      id: latestSolveId,
      kind: 'solve',
      cardsByDirection: plainHands(),
      plays: plays.value.map((p) => ({
        direction: p.direction,
        card: { cardType: p.card.cardType, cardValue: p.card.cardValue }
      })),
      turn: state.currentTurn,
      strain: state.strain,
      declarerSide: [state.contract.declarer, state.dummy],
      targetTricks: 6 + (state.contract.bid.bidLevel ?? 1)
    })
  }

  function clearSolve () {
    cancelAutoPlay()
    dda.value = null
    ddaLoading.value = false
    queue = queue.filter((item) => item.kind === 'table')
  }

  function cancelAutoPlay () {
    autoPlay.value = false
    if (autoTimer) clearTimeout(autoTimer)
    autoTimer = null
  }

  // 牌型完整即可计算 20 个定约的双明手全表，叫牌阶段也可提前看到
  watch([isCompleteDeal, dealSignature, () => editMode.value, anyHandHidden], () => {
    if (!isCompleteDeal.value || editMode.value || anyHandHidden.value) {
      latestTableId = ++requestId
      ddTable.value = null
      ddPar.value = null
      ddTableError.value = null
      ddTableLoading.value = false
      requestedTableSignature = ''
      clearSolve()
      return
    }
    if (requestedTableSignature !== dealSignature.value) requestTable()
  }, { immediate: true })

  watch([() => plays.value.length, activeContract, phase, anyHandHidden], () => {
    if (phase.value === 'playing' && !anyHandHidden.value) {
      requestSolve()
    } else {
      clearSolve()
    }
  })

  watch(dda, scheduleAutoStep)

  function scheduleAutoStep () {
    if (!autoPlay.value) return
    if (phase.value !== 'playing') {
      cancelAutoPlay()
      return
    }
    if (autoTimer) clearTimeout(autoTimer)
    autoTimer = setTimeout(() => {
      if (!autoPlay.value) return
      if (ddaLoading.value || !dda.value || dda.value.plays !== plays.value.length) {
        scheduleAutoStep()
        return
      }
      if (!playBestCard()) cancelAutoPlay()
    }, 140)
  }

  function playBestCard (): boolean {
    const result = dda.value
    const state = playState.value
    if (!result || result.plays !== plays.value.length || !result.bestCard) return false
    if (!state?.currentTurn || state.completed) return false
    return playCard(state.currentTurn, result.bestCard, true)
  }

  function toggleAutoPlay () {
    if (autoPlay.value) {
      cancelAutoPlay()
      return
    }
    autoPlay.value = true
    if (!dda.value || dda.value.plays !== plays.value.length) {
      requestSolve()
    } else {
      scheduleAutoStep()
    }
  }

  /** 点击双明手表格格子：按该格墩数推导刚好做成的定约并进入首攻分析 */
  function applyDdContract (denom: BridgeStrain, declarer: Direction, tricks: number) {
    const level = Math.min(7, Math.max(1, Math.trunc(tricks) - 6))
    const bid: BridgeBid = { bidType: denom as BridgeBidType, bidLevel: level as BridgeBid['bidLevel'] }
    assumedContract.value = { bid, bidder: declarer, declarer, doubled: false, redoubled: false }
    cancelAutoPlay()
    plays.value = []
  }

  function restoreOriginalContract () {
    assumedContract.value = null
    cancelAutoPlay()
    plays.value = []
  }

  function dispose () {
    cancelAutoPlay()
    queue = []
    worker?.terminate()
    worker = null
  }

  return {
    gamers,
    remainingGamers,
    calls,
    plays,
    dealer,
    editMode,
    hiddenHands,
    anyHandHidden,
    allHandsHidden,
    toggleHandHidden,
    hideAllHands,
    showAllHands,
    auctionState,
    activeContract,
    assumedContract,
    playState,
    phase,
    dda,
    ddaLoading,
    ddTable,
    ddPar,
    ddTableLoading,
    ddTableError,
    isCompleteDeal,
    candidates,
    autoPlay,
    allSelectedCardKeys,
    cardsSelectedMap,
    insertGamerCards,
    removeGamerCard,
    clearGamerCards,
    clearAllCards,
    deal,
    placeBid,
    playCard,
    canPlayCard,
    undo,
    undoBid,
    undoPlay,
    resetAuction,
    resetPlay,
    setDealer,
    toggleEditMode,
    applyDdContract,
    restoreOriginalContract,
    requestTable,
    requestDda: requestSolve,
    playBestCard,
    toggleAutoPlay,
    cancelAutoPlay,
    dispose,
    getCardKey
  }

  function getEmptyGamers (): Gamers {
    return CLOCKWISE_DIRECTIONS.reduce((acc, direction) => {
      acc[direction] = { direction, cards: [] }
      return acc
    }, {} as Gamers)
  }

  function insertGamerCards (direction: Direction, cards: BridgeCardPair[]) {
    if (!editMode.value) return
    const existing = new Set(gamers.value[direction].cards.map(getCardKey))
    const fresh = cards.filter((card) => !existing.has(getCardKey(card)))
    gamers.value[direction].cards = [...gamers.value[direction].cards, ...fresh]
  }

  function removeGamerCard (direction: Direction, card: BridgeCardPair) {
    if (!editMode.value) return
    const key = getCardKey(card)
    gamers.value[direction].cards = gamers.value[direction].cards.filter(
      (x) => getCardKey(x) !== key
    )
  }

  function clearGamerCards (direction: Direction) {
    if (!editMode.value) return
    gamers.value[direction].cards = []
  }

  function clearAllCards () {
    editMode.value = false
    gamers.value = getEmptyGamers()
    calls.value = []
    plays.value = []
    assumedContract.value = null
  }

  function dealGamers (): Gamers {
    const chunks = chunk(shuffle(allCards), 13)
    return CLOCKWISE_DIRECTIONS.reduce((acc, direction, i) => {
      acc[direction] = { direction, cards: chunks[i] ?? [] }
      return acc
    }, {} as Gamers)
  }

  function deal () {
    editMode.value = false
    gamers.value = dealGamers()
    calls.value = []
    plays.value = []
    assumedContract.value = null
  }

  function placeBid (bid: BridgeBid): boolean {
    if (editMode.value || assumedContract.value) return false
    const state = auctionState.value
    if (!state.currentTurn || !isLegalCall(bid, state)) return false

    calls.value = [...calls.value, { direction: state.currentTurn, bid }]
    return true
  }

  function canPlayCard (direction: Direction, card: BridgeCardPair): boolean {
    const state = playState.value
    if (editMode.value || !state || state.completed || state.currentTurn !== direction) {
      return false
    }
    return isLegalPlay(card, remainingGamers.value[direction].cards, state.currentTrick)
  }

  function playCard (direction: Direction, card: BridgeCardPair, fromAuto = false): boolean {
    if (!canPlayCard(direction, card)) return false
    if (!fromAuto) cancelAutoPlay()
    if (autoTimer) clearTimeout(autoTimer)
    // 出牌后立即清空旧局面的双明手结果，避免自动打牌读到过期建议
    dda.value = null
    ddaLoading.value = true
    plays.value = [...plays.value, { direction, card }]
    return true
  }

  function undo () {
    cancelAutoPlay()
    if (assumedContract.value) {
      if (plays.value.length > 0) undoPlay()
      return
    }
    // 叫牌刚结束、尚未出牌时，撤销应退回最后一叫，而不是空操作
    if ((phase.value === 'playing' || phase.value === 'finished') && plays.value.length > 0) {
      undoPlay()
    } else {
      undoBid()
    }
  }

  function undoBid () {
    calls.value = calls.value.slice(0, -1)
    plays.value = []
  }

  function undoPlay () {
    cancelAutoPlay()
    dda.value = null
    ddaLoading.value = true
    plays.value = plays.value.slice(0, -1)
  }

  function resetAuction () {
    assumedContract.value = null
    calls.value = []
    plays.value = []
  }

  function resetPlay () {
    cancelAutoPlay()
    plays.value = []
  }

  function setDealer (direction: Direction) {
    editMode.value = false
    dealer.value = direction
    calls.value = []
    plays.value = []
    assumedContract.value = null
  }

  function toggleEditMode () {
    editMode.value = !editMode.value
    if (editMode.value) {
      assumedContract.value = null
      calls.value = []
      plays.value = []
    }
  }

  function toggleHandHidden (direction: Direction) {
    hiddenHands.value = hiddenHands.value.includes(direction)
      ? hiddenHands.value.filter((dir) => dir !== direction)
      : [...hiddenHands.value, direction]
  }

  function hideAllHands () {
    hiddenHands.value = [...CLOCKWISE_DIRECTIONS]
  }

  function showAllHands () {
    hiddenHands.value = []
  }
}
