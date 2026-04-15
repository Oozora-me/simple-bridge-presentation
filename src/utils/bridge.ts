import { sortBy, values } from "lodash-es"

export enum Direction {
  North = 'North',
  East = 'East',
  South = 'South',
  West = 'West'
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

export interface BridgeBid {
  bidType: BridgeBidType,
  bidLevel?: BridgeBidLevel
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

export enum BridgeCardType {
  Spade = 'Spade',
  Heart = 'Heart',
  Diamond = 'Diamond',
  Club = 'Club'
}

export const bridgeCardTypeSignals = [
  [BridgeCardType.Spade, '♠️'],
  [BridgeCardType.Heart, '♥️'],
  [BridgeCardType.Diamond, '♦️'],
  [BridgeCardType.Club, '♣️']
] as const

export interface BridgeCardPair {
  cardType: BridgeCardType,
  cardValue: BridgeCardValue
}

export enum BridgeCardValue {
  A = 'A',
  King = 'K',
  Queen = 'Q',
  Jack = 'J',
  Ten = '10',
  Nine = '9',
  Eight = '8',
  Seven = '7',
  Six = '6',
  Five = '5',
  Four = '4',
  Three = '3',
  Two = '2'
}

export const bridgeCardHcpMap = {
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

export const allCards = bridgeCardTypeSignals.flatMap(
  (x) => values(BridgeCardValue).map((v) => ({ cardType: x[0], cardValue: v } as BridgeCardPair))
)

export const normalBids = new Array(7).fill(0).flatMap(
  (_, i) => {
    const bids: Array<BridgeBid> = [
      {
        bidType: BridgeBidType.NoTrump,
        bidLevel: i + 1
      },
      {
        bidType: BridgeBidType.Spade,
        bidLevel: i + 1
      },
      {
        bidType: BridgeBidType.Heart,
        bidLevel: i + 1
      },
      {
        bidType: BridgeBidType.Diamond,
        bidLevel: i + 1
      },
      {
        bidType: BridgeBidType.Club,
        bidLevel: i + 1
      }
    ]

    return bids
  }
)

export const allBids: Array<BridgeBid> = [
  ...normalBids,
  { bidType: BridgeBidType.Pass },
  { bidType: BridgeBidType.Double },
  { bidType: BridgeBidType.Redouble },
]

export function getHcp (cards: Array<BridgeCardPair>) {
  return cards.reduce((acc, x) => {
    return acc + bridgeCardHcpMap[x.cardValue]
  }, 0)
}

export type BridgeGamerSortedCards = Array<{
  cardType: BridgeCardType,
  cards: Array<BridgeCardPair>
}>

export interface BridgeGamer {
  direction: Direction,
  cards: Array<BridgeCardPair>
}

export interface BridgeAuction {
  direction: Direction,
  bid?: BridgeBid
}

export function getBidDescription (bid: BridgeBid) {
  if (
    bid.bidType === BridgeBidType.Pass
    || bid.bidType === BridgeBidType.Double
    || bid.bidType === BridgeBidType.Redouble
  ) {
    return bid.bidType
  }
  return `${bid.bidLevel}${bid.bidType}`
}

export function sortCards (cards: Array<BridgeCardPair>): BridgeGamerSortedCards {
  return bridgeCardTypeSignals.map((x) => {
    return {
      cardType: x[0],
      cards: sortBy(
        cards.filter((y) => y.cardType === x[0]),
        (a) => -1 * getCardNumber(a.cardValue)
      )
    }
  })
}

export function getCardNumber (x: BridgeCardValue) {
  if (Number.parseInt(x, 10)) {
    return Number.parseInt(x, 10)
  }

  switch (x) {
    case BridgeCardValue.A: return 14
    case BridgeCardValue.King: return 13
    case BridgeCardValue.Queen: return 12
    case BridgeCardValue.Jack: return 11
  }

  throw new Error('Impossible')
}
