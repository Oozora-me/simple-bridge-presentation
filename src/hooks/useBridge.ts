import { computed, ref, type InjectionKey } from 'vue'
import { allCards, Direction, type BridgeAuction, type BridgeBid, type BridgeCardPair, type BridgeGamer } from '../utils/bridge'
import { chunk, shuffle, values } from 'lodash-es'

type Gamers = Record<Direction, BridgeGamer>

export const BRIDGE_INJECTION_KEY = Symbol() as InjectionKey<ReturnType<typeof useBridge>>

export function useBridge () {
  const auctions = ref<Array<BridgeAuction>>(getDefaultAuctions())
  const gamers = ref<Gamers>(getDefaultGamers())

  const allSelectedCardKeys = computed(
    () => values(gamers.value).flatMap((x) => x.cards.map((y) => getCardKey(y)))
  )
  const cardsSelectedMap = computed(() => allCards.reduce((acc, x) => {
    const k = getCardKey(x)
    acc[k] = allSelectedCardKeys.value.includes(k)

    return acc
  }, {} as Record<string, boolean>))

  return {
    allSelectedCardKeys,
    gamers,
    auctions,
    cardsSelectedMap,
    shuffle: shuffleCards,
    reset,
    clearGamerCards,
    removeGamerCard,
    insertAuction,
    insertGamerCards,
    getCardKey
  }

  function getCardKey (card: BridgeCardPair) {
    return `${card.cardType}-${card.cardValue}`
  }

  function clearGamerCards (direction: Direction) {
    gamers.value[direction].cards = []
  }

  function insertGamerCards (direction: Direction, cards: Array<BridgeCardPair>) {
    gamers.value[direction].cards = [
      ...gamers.value[direction].cards,
      ...cards
    ]
  }

  function removeGamerCard (direction: Direction, card: BridgeCardPair) {
    gamers.value[direction].cards = gamers.value[direction].cards.filter((x) => !(x.cardType === card.cardType && x.cardValue === card.cardValue))
  }

  function getDefaultGamers (): Record<Direction, BridgeGamer> {
    return {
      [Direction.North]: {
        direction: Direction.North,
        cards: []
      },
      [Direction.East]: {
        direction: Direction.East,
        cards: []
      },
      [Direction.South]: {
        direction: Direction.South,
        cards: []
      },
      [Direction.West]: {
        direction: Direction.West,
        cards: []
      }
    }
  }

  function insertAuction (auction: BridgeAuction, bid?: BridgeBid) {
    auction.bid = bid
  }

  function getDefaultAuctions () {
    function getALoop (): BridgeAuction[] {
      return [
        { direction: Direction.South, bid: undefined },
        { direction: Direction.West, bid: undefined },
        { direction: Direction.North, bid: undefined },
        { direction: Direction.East, bid: undefined },
      ]
    }

    // [
    //   { direction: Direction.South },
    //   { direction: Direction.West },
    //   { direction: Direction.North, bid: { bidType: BridgeBidType.Heart, bidLevel: BridgeBidLevel.One } },
    //   { direction: Direction.East, bid: { bidType: BridgeBidType.Pass } } ,
    //   { direction: Direction.South, bid: { bidType: BridgeBidType.Spade, bidLevel: BridgeBidLevel.One } },
    //   { direction: Direction.West, bid: { bidType: BridgeBidType.NoTrump, bidLevel: BridgeBidLevel.One } },
    // ]

    return new Array<number>(35).fill(0).flatMap(() => getALoop())
  }

  function shuffleCards (sourceCards = allCards) {
    const newCardList = shuffle(sourceCards)

    const chunks = chunk(newCardList, 13)

    gamers.value = values(Direction).reduce((acc, direction, i) => {
      acc[direction] = {
        direction,
        cards: chunks[i] || []
      }

      return acc
    }, {} as Gamers)

    auctions.value = getDefaultAuctions()
  }

  function reset () {
    shuffleCards([])
  }
}
