export class Rng {
  private state: number

  constructor(private readonly seed: number) {
    this.state = seed >>> 0
  }

  reset(): void {
    this.state = this.seed >>> 0
  }

  next(): number {
    this.state = (Math.imul(this.state, 1664525) + 1013904223) >>> 0
    return this.state / 4294967296
  }

  range(low: number, high: number): number {
    return low + (high - low) * this.next()
  }
}
