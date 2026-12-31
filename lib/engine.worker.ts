import { apply, type Game, type Order } from './simulation'
self.onmessage = ({ data }: { data: { id: number; game: Game; order: Order } }) =>
  self.postMessage({ id: data.id, game: apply(data.game, data.order) })
